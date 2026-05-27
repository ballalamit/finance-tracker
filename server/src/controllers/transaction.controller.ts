import { Response } from 'express';
import { transactionService } from '../services/transaction.service';
import { asyncHandler } from '../utils/asyncHandler';
import { AuthRequest } from '../middlewares/auth';

export const transactionController = {
  getAll: asyncHandler(async (req: AuthRequest, res: Response) => {
    const { page, limit, search, account, category, type, from, to, sort } = req.query;
    const result = await transactionService.getAll({
      userId: req.userId!,
      page: page ? Number(page) : undefined,
      limit: limit ? Number(limit) : undefined,
      search: search as string | undefined,
      account: account as string | undefined,
      category: category as string | undefined,
      type: type as string | undefined,
      from: from as string | undefined,
      to: to as string | undefined,
      sort: sort as string | undefined,
    });
    res.json({ success: true, data: result });
  }),

  updateCategory: asyncHandler(async (req: AuthRequest, res: Response) => {
    const id = req.params.id as string;
    const txn = await transactionService.updateCategory(id, req.userId!, String(req.body.category));
    res.json({ success: true, data: txn });
  }),

  addTag: asyncHandler(async (req: AuthRequest, res: Response) => {
    const id = req.params.id as string;
    const txn = await transactionService.addTag(id, req.userId!, String(req.body.tag));
    res.json({ success: true, data: txn });
  }),
};
