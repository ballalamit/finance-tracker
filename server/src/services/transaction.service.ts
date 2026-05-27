import { Transaction } from '../models';
import { AppError } from '../utils/AppError';

interface TransactionQuery {
  userId: string;
  account?: string;
  category?: string;
  type?: string;
  from?: string;
  to?: string;
  search?: string;
  page?: number;
  limit?: number;
  sort?: string;
}

export const transactionService = {
  async getAll(query: TransactionQuery) {
    const { userId, account, category, type, from, to, search, page = 1, limit = 20, sort = '-date' } = query;
    const filter: any = { userId };

    if (account) filter.accountId = account;
    if (category) filter.category = category;
    if (type) filter.type = type;
    if (search) filter.$or = [
      { description: { $regex: search, $options: 'i' } },
      { merchant: { $regex: search, $options: 'i' } },
    ];
    if (from || to) {
      filter.date = {};
      if (from) filter.date.$gte = new Date(from);
      if (to) filter.date.$lte = new Date(to);
    }

    const skip = (page - 1) * limit;
    const [transactions, total, summary] = await Promise.all([
      Transaction.find(filter).populate('accountId', 'name bank').sort(sort).skip(skip).limit(limit),
      Transaction.countDocuments(filter),
      Transaction.aggregate([
        { $match: filter },
        { $group: {
          _id: null,
          totalDebit: { $sum: { $cond: [{ $eq: ['$type', 'debit'] }, '$amount', 0] } },
          totalCredit: { $sum: { $cond: [{ $eq: ['$type', 'credit'] }, '$amount', 0] } },
        }},
      ]),
    ]);

    const totals = summary[0] || { totalDebit: 0, totalCredit: 0 };

    return { transactions, total, page, totalPages: Math.ceil(total / limit), summary: { totalDebit: totals.totalDebit, totalCredit: totals.totalCredit, net: totals.totalCredit - totals.totalDebit } };
  },

  async updateCategory(transactionId: string, userId: string, category: string) {
    const txn = await Transaction.findOneAndUpdate(
      { _id: transactionId, userId },
      { category },
      { new: true }
    );
    if (!txn) throw new AppError('Transaction not found', 404);
    return txn;
  },

  async addTag(transactionId: string, userId: string, tag: string) {
    const txn = await Transaction.findOneAndUpdate(
      { _id: transactionId, userId },
      { $addToSet: { tags: tag } },
      { new: true }
    );
    if (!txn) throw new AppError('Transaction not found', 404);
    return txn;
  },
};
