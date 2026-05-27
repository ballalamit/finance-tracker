import mongoose from 'mongoose';
import { Transaction, Budget } from '../models';
import { appCache } from '../utils/cache';
import { EXPENSE_FILTER } from '../utils/constants';

export const dashboardService = {
  async getStats(userId: string) {
    const cacheKey = `dashboard:${userId}`;
    const cached = appCache.get(cacheKey);
    if (cached) return cached;

    const userObjId = new mongoose.Types.ObjectId(userId);
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);

    const [
      monthlySpending,
      lastMonthSpending,
      totalIncome,
      byCategory,
      byAccount,
      monthlyTrend,
      recentTransactions,
    ] = await Promise.all([
      Transaction.aggregate([
        { $match: { userId: userObjId, type: 'debit', ...EXPENSE_FILTER, date: { $gte: startOfMonth } } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      Transaction.aggregate([
        { $match: { userId: userObjId, type: 'debit', ...EXPENSE_FILTER, date: { $gte: startOfLastMonth, $lt: startOfMonth } } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      Transaction.aggregate([
        { $match: { userId: userObjId, type: 'credit', category: { $ne: 'Transfer' }, date: { $gte: startOfMonth } } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      Transaction.aggregate([
        { $match: { userId: userObjId, type: 'debit', ...EXPENSE_FILTER, date: { $gte: startOfMonth } } },
        { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } },
        { $sort: { total: -1 } },
      ]),
      Transaction.aggregate([
        { $match: { userId: userObjId, type: 'debit', ...EXPENSE_FILTER, date: { $gte: startOfMonth } } },
        { $lookup: { from: 'accounts', localField: 'accountId', foreignField: '_id', as: 'account' } },
        { $unwind: '$account' },
        { $group: { _id: '$account.name', total: { $sum: '$amount' } } },
        { $sort: { total: -1 } },
      ]),
      Transaction.aggregate([
        { $match: { userId: userObjId, type: 'debit', ...EXPENSE_FILTER } },
        { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$date' } }, total: { $sum: '$amount' } } },
        { $sort: { _id: -1 } },
        { $limit: 12 },
      ]),
      Transaction.find({ userId }).populate('accountId', 'name').sort({ date: -1 }).limit(10),
    ]);

    // Budget warnings
    const budgets = await Budget.find({ userId, month: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}` });
    const budgetWarnings = budgets.map(b => {
      const spent = byCategory.find(c => c._id === b.category)?.total || 0;
      return { category: b.category, limit: b.limit, spent, exceeded: spent > b.limit };
    }).filter(b => b.spent > b.limit * 0.8);

    const result = {
      monthlySpending: monthlySpending[0]?.total || 0,
      lastMonthSpending: lastMonthSpending[0]?.total || 0,
      totalIncome: totalIncome[0]?.total || 0,
      byCategory,
      byAccount,
      monthlyTrend: monthlyTrend.reverse(),
      recentTransactions,
      budgetWarnings,
    };

    appCache.set(cacheKey, result, 120); // cache 2 minutes
    return result;
  },
};
