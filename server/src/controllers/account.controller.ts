import { Response } from 'express';
import { Account } from '../models';
import { asyncHandler } from '../utils/asyncHandler';
import { AuthRequest } from '../middlewares/auth';

export const accountController = {
  getAll: asyncHandler(async (req: AuthRequest, res: Response) => {
    const accounts = await Account.find({ userId: req.userId! });
    res.json({ success: true, data: accounts });
  }),

  create: asyncHandler(async (req: AuthRequest, res: Response) => {
    const account = await Account.create({ ...req.body, userId: req.userId! });
    res.status(201).json({ success: true, data: account });
  }),

  update: asyncHandler(async (req: AuthRequest, res: Response) => {
    const account = await Account.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId! },
      req.body,
      { new: true }
    );
    res.json({ success: true, data: account });
  }),
};
