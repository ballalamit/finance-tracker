import mongoose from 'mongoose';
import { Transaction } from '../models';
import { aiService } from '../ai/gemini.service';

export const chatService = {
  async askAI(userId: string, question: string) {
    const userObjId = new mongoose.Types.ObjectId(userId);
    const now = new Date();
    const threeMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 3, 1);

    // Build financial context summary (not raw transactions)
    const [categoryTotals, topMerchants, monthlyTotals, recentLarge] = await Promise.all([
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
      Transaction.find({ userId, type: 'debit' }).sort({ amount: -1 }).limit(5).select('merchant amount date category'),
    ]);

    const context = `User's financial data (last 3 months):
Spending by category: ${JSON.stringify(categoryTotals.map(c => `${c._id}: ₹${c.total} (${c.count} txns)`).join(', '))}
Top merchants: ${JSON.stringify(topMerchants.map(m => `${m._id}: ₹${m.total} (${m.count}x)`).join(', '))}
Monthly totals: ${JSON.stringify(monthlyTotals.map(m => `${m._id.month} ${m._id.type}: ₹${m.total}`).join(', '))}
Largest expenses: ${JSON.stringify(recentLarge.map(t => `${t.merchant}: ₹${t.amount} on ${new Date(t.date).toLocaleDateString('en-IN')} [${t.category}]`).join(', '))}`;

    const prompt = `You are a helpful personal finance assistant. You have access to the user's transaction data.
Answer their question concisely and helpfully. Use ₹ for amounts. Be specific with numbers.
If suggesting savings, be practical and actionable.

${context}

User's question: ${question}`;

    const response = await aiService.generateChatResponse(prompt);
    return response;
  },
};
