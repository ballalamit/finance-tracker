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

    // Build financial context - ALL user data grouped by month
    const userObjId = new mongoose.Types.ObjectId(userId);

    const [categoryTotals, topMerchants, monthlyTotals] = await Promise.all([
      Transaction.aggregate([
        { $match: { userId: userObjId, type: 'debit' } },
        { $group: { _id: { category: '$category', month: { $dateToString: { format: '%Y-%m', date: '$date' } } }, total: { $sum: '$amount' }, count: { $sum: 1 } } },
        { $sort: { '_id.month': -1, total: -1 } },
      ]),
      Transaction.aggregate([
        { $match: { userId: userObjId, type: 'debit' } },
        { $group: { _id: '$merchant', total: { $sum: '$amount' }, count: { $sum: 1 } } },
        { $sort: { total: -1 } },
        { $limit: 20 },
      ]),
      Transaction.aggregate([
        { $match: { userId: userObjId } },
        { $group: { _id: { month: { $dateToString: { format: '%Y-%m', date: '$date' } }, type: '$type' }, total: { $sum: '$amount' } } },
        { $sort: { '_id.month': 1 } },
      ]),
    ]);

    // Summarize monthly data compactly
    const monthlyMap: Record<string, { income: number; expense: number }> = {};
    monthlyTotals.forEach((m: any) => {
      if (!monthlyMap[m._id.month]) monthlyMap[m._id.month] = { income: 0, expense: 0 };
      if (m._id.type === 'credit') monthlyMap[m._id.month].income = m.total;
      else monthlyMap[m._id.month].expense = m.total;
    });

    const monthlySummary = Object.entries(monthlyMap).map(([month, data]) => `${month}: spent ₹${data.expense}, received ₹${data.income}, saved ₹${data.income - data.expense}`).join('\n');

    const context = `User's complete financial data:

Monthly summary:
${monthlySummary}

Top merchants (all time): ${topMerchants.map(m => `${m._id}: ₹${m.total} (${m.count}x)`).join(', ')}

Spending by category per month (recent): ${categoryTotals.slice(0, 30).map(c => `${c._id.month} ${c._id.category}: ₹${c.total}`).join(', ')}`;

    // Include recent chat history for context
    const recentMessages = session.messages.slice(-6).map(m => `${m.role}: ${m.text}`).join('\n');

    const prompt = `You are a helpful personal finance assistant. You have access to the user's COMPLETE transaction history across all months.
Answer concisely. Use ₹ for amounts. Be specific with numbers. If asked about a specific month, use the monthly summary data.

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
