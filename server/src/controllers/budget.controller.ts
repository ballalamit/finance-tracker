import { Response } from 'express';
import { Budget } from '../models';
import { asyncHandler } from '../utils/asyncHandler';
import { AuthRequest } from '../middlewares/auth';

export const budgetController = {
  getAll: asyncHandler(async (req: AuthRequest, res: Response) => {
    const { month } = req.query;
    const filter: any = { userId: req.userId! };
    if (month) filter.month = month;
    const budgets = await Budget.find(filter);
    res.json({ success: true, data: budgets });
  }),

  upsert: asyncHandler(async (req: AuthRequest, res: Response) => {
    const { category, limit, month } = req.body;
    const budget = await Budget.findOneAndUpdate(
      { userId: req.userId!, category, month },
      { limit },
      { upsert: true, new: true }
    );
    res.json({ success: true, data: budget });
  }),
};
