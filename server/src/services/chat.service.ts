import mongoose from 'mongoose';
import { Transaction } from '../models';
import { ChatSession } from '../models/ChatSession';
import { aiService } from '../ai/gemini.service';

const MAX_SESSIONS = 3;

export const chatService = {
  async getSessions(userId: string) {
    return ChatSession.find({ userId }).select('title createdAt updatedAt messages').sort({ updatedAt: -1 });
  },

  async createSession(userId: string) {
    // Delete oldest if at max
    const count = await ChatSession.countDocuments({ userId });
    if (count >= MAX_SESSIONS) {
      const oldest = await ChatSession.findOne({ userId }).sort({ updatedAt: 1 });
      if (oldest) await oldest.deleteOne();
    }
    return ChatSession.create({ userId, title: 'New Chat', messages: [] });
  },

  async deleteSession(userId: string, sessionId: string) {
    await ChatSession.findOneAndDelete({ _id: sessionId, userId });
  },

  async askAI(userId: string, sessionId: string, question: string) {
    const session = await ChatSession.findOne({ _id: sessionId, userId });
    if (!session) throw new Error('Session not found');

    // Add user message
    session.messages.push({ role: 'user', text: question, timestamp: new Date() });

    // Set title from first question
    if (session.messages.length === 1) {
      session.title = question.length > 40 ? question.substring(0, 40) + '...' : question;
    }

    // Build financial context
    const userObjId = new mongoose.Types.ObjectId(userId);
    const threeMonthsAgo = new Date(new Date().getFullYear(), new Date().getMonth() - 3, 1);

    const [categoryTotals, topMerchants, monthlyTotals] = await Promise.all([
      Transaction.aggregate([
        { $match: { userId: userObjId, type: 'debit', date: { $gte: threeMonthsAgo } } },
        { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } },
        { $sort: { total: -1 } },
      ]),
      Transaction.aggregate([
        { $match: { userId: userObjId, type: 'debit', date: { $gte: threeMonthsAgo } } },
        { $group: { _id: '$merchant', total: { $sum: '$amount' }, count: { $sum: 1 } } },
        { $sort: { total: -1 } },
        { $limit: 15 },
      ]),
      Transaction.aggregate([
        { $match: { userId: userObjId, date: { $gte: threeMonthsAgo } } },
        { $group: { _id: { month: { $dateToString: { format: '%Y-%m', date: '$date' } }, type: '$type' }, total: { $sum: '$amount' } } },
        { $sort: { '_id.month': 1 } },
      ]),
    ]);

    const context = `User's financial data (last 3 months):
Categories: ${categoryTotals.map(c => `${c._id}: ₹${c.total} (${c.count} txns)`).join(', ')}
Top merchants: ${topMerchants.map(m => `${m._id}: ₹${m.total} (${m.count}x)`).join(', ')}
Monthly: ${monthlyTotals.map(m => `${m._id.month} ${m._id.type}: ₹${m.total}`).join(', ')}`;

    // Include recent chat history for context
    const recentMessages = session.messages.slice(-6).map(m => `${m.role}: ${m.text}`).join('\n');

    const prompt = `You are a helpful personal finance assistant. Answer concisely. Use ₹ for amounts. Be specific with numbers.

${context}

Recent conversation:
${recentMessages}

Answer the user's latest question helpfully.`;

    const answer = await aiService.generateChatResponse(prompt);

    // Add AI response
    session.messages.push({ role: 'ai', text: answer, timestamp: new Date() });
    await session.save();

    return { answer, session };
  },
};
