import mongoose from 'mongoose';
import { Transaction } from '../models';

export const analyticsService = {
  async getFullAnalytics(userId: string) {
    const userObjId = new mongoose.Types.ObjectId(userId);
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);

    const [
      categoryBreakdown,
      monthlyIncomeVsExpense,
      topMerchants,
      dailySpend,
      dayOfWeekSpend,
      categoryTrend,
      spendDistribution,
      thisMonthStats,
      lastMonthStats,
      biggestExpense,
      frequentMerchant,
      accountBreakdown,
    ] = await Promise.all([
      // Category breakdown (current month)
      Transaction.aggregate([
        { $match: { userId: userObjId, type: 'debit', date: { $gte: startOfMonth } } },
        { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } },
        { $sort: { total: -1 } },
      ]),

      // Monthly income vs expense (last 6 months)
      Transaction.aggregate([
        { $match: { userId: userObjId, date: { $gte: sixMonthsAgo } } },
        { $group: {
          _id: { month: { $dateToString: { format: '%Y-%m', date: '$date' } }, type: '$type' },
          total: { $sum: '$amount' },
        }},
        { $sort: { '_id.month': 1 } },
      ]),

      // Top 10 merchants by spend
      Transaction.aggregate([
        { $match: { userId: userObjId, type: 'debit' } },
        { $group: { _id: '$merchant', total: { $sum: '$amount' }, count: { $sum: 1 } } },
        { $sort: { total: -1 } },
        { $limit: 10 },
      ]),

      // Daily spend (current month)
      Transaction.aggregate([
        { $match: { userId: userObjId, type: 'debit', date: { $gte: startOfMonth } } },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } }, total: { $sum: '$amount' } } },
        { $sort: { _id: 1 } },
      ]),

      // Spending by day of week
      Transaction.aggregate([
        { $match: { userId: userObjId, type: 'debit' } },
        { $group: { _id: { $dayOfWeek: '$date' }, total: { $sum: '$amount' }, count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]),

      // Category trend (last 6 months, top 5 categories)
      Transaction.aggregate([
        { $match: { userId: userObjId, type: 'debit', date: { $gte: sixMonthsAgo } } },
        { $group: {
          _id: { month: { $dateToString: { format: '%Y-%m', date: '$date' } }, category: '$category' },
          total: { $sum: '$amount' },
        }},
        { $sort: { '_id.month': 1 } },
      ]),

      // Spend distribution (buckets)
      Transaction.aggregate([
        { $match: { userId: userObjId, type: 'debit' } },
        { $bucket: {
          groupBy: '$amount',
          boundaries: [0, 100, 500, 1000, 2000, 5000, 10000, 50000, Infinity],
          default: 'Other',
          output: { count: { $sum: 1 }, total: { $sum: '$amount' } },
        }},
      ]),

      // This month totals
      Transaction.aggregate([
        { $match: { userId: userObjId, date: { $gte: startOfMonth } } },
        { $group: {
          _id: '$type',
          total: { $sum: '$amount' },
          count: { $sum: 1 },
        }},
      ]),

      // Last month totals
      Transaction.aggregate([
        { $match: { userId: userObjId, date: { $gte: startOfLastMonth, $lt: startOfMonth } } },
        { $group: { _id: '$type', total: { $sum: '$amount' } } },
      ]),

      // Biggest single expense
      Transaction.findOne({ userId, type: 'debit' }).sort({ amount: -1 }).select('merchant amount date'),

      // Most frequent merchant
      Transaction.aggregate([
        { $match: { userId: userObjId, type: 'debit' } },
        { $group: { _id: '$merchant', count: { $sum: 1 }, total: { $sum: '$amount' } } },
        { $sort: { count: -1 } },
        { $limit: 1 },
      ]),

      // Account breakdown
      Transaction.aggregate([
        { $match: { userId: userObjId, type: 'debit' } },
        { $lookup: { from: 'accounts', localField: 'accountId', foreignField: '_id', as: 'account' } },
        { $unwind: '$account' },
        { $group: { _id: '$account.name', total: { $sum: '$amount' }, count: { $sum: 1 } } },
        { $sort: { total: -1 } },
      ]),
    ]);

    // Process income vs expense into chart-friendly format
    const monthlyMap: Record<string, { month: string; income: number; expense: number }> = {};
    monthlyIncomeVsExpense.forEach((item: any) => {
      if (!monthlyMap[item._id.month]) monthlyMap[item._id.month] = { month: item._id.month, income: 0, expense: 0 };
      if (item._id.type === 'credit') monthlyMap[item._id.month].income = item.total;
      else monthlyMap[item._id.month].expense = item.total;
    });

    // Process category trend
    const topCategories = categoryBreakdown.slice(0, 5).map((c: any) => c._id);
    const categoryTrendMap: Record<string, any> = {};
    categoryTrend.forEach((item: any) => {
      if (!topCategories.includes(item._id.category)) return;
      if (!categoryTrendMap[item._id.month]) categoryTrendMap[item._id.month] = { month: item._id.month };
      categoryTrendMap[item._id.month][item._id.category] = item.total;
    });

    // Day of week labels
    const dayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const dayOfWeekData = dayOfWeekSpend.map((d: any) => ({
      day: dayLabels[d._id - 1] || 'Unknown',
      total: d.total,
      count: d.count,
      avg: Math.round(d.total / d.count),
    }));

    // KPIs
    const thisMonthExpense = thisMonthStats.find((s: any) => s._id === 'debit')?.total || 0;
    const thisMonthIncome = thisMonthStats.find((s: any) => s._id === 'credit')?.total || 0;
    const lastMonthExpense = lastMonthStats.find((s: any) => s._id === 'debit')?.total || 0;
    const daysInMonth = now.getDate();
    const avgDailySpend = daysInMonth > 0 ? Math.round(thisMonthExpense / daysInMonth) : 0;
    const savingsRate = thisMonthIncome > 0 ? Math.round((thisMonthIncome - thisMonthExpense) / thisMonthIncome * 100) : 0;

    // Distribution labels
    const distLabels = ['₹0-100', '₹100-500', '₹500-1K', '₹1K-2K', '₹2K-5K', '₹5K-10K', '₹10K-50K', '₹50K+'];
    const distributionData = spendDistribution.map((d: any, i: number) => ({
      range: distLabels[i] || 'Other',
      count: d.count,
      total: d.total,
    }));

    return {
      kpis: {
        avgDailySpend,
        thisMonthExpense,
        lastMonthExpense,
        savingsRate,
        biggestExpense: biggestExpense ? { merchant: biggestExpense.merchant, amount: biggestExpense.amount, date: biggestExpense.date } : null,
        frequentMerchant: frequentMerchant[0] || null,
      },
      categoryBreakdown,
      monthlyIncomeVsExpense: Object.values(monthlyMap).sort((a: any, b: any) => a.month.localeCompare(b.month)),
      topMerchants,
      dailySpend,
      dayOfWeekSpend: dayOfWeekData,
      categoryTrend: Object.values(categoryTrendMap).sort((a: any, b: any) => a.month.localeCompare(b.month)),
      topCategories,
      spendDistribution: distributionData,
      accountBreakdown,
    };
  },
};
