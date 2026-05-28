import { Response } from 'express';
import { AccountPassword } from '../models/AccountPassword';
import { asyncHandler } from '../utils/asyncHandler';
import { AuthRequest } from '../middlewares/auth';
import { AppError } from '../utils/AppError';

export const vaultController = {
  // Get all saved passwords with account info
  getAll: asyncHandler(async (req: AuthRequest, res: Response) => {
    const entries = await AccountPassword.find({ userId: req.userId! }).populate('accountId', 'name bank');
    res.json({ success: true, data: entries });
  }),

  // Save or update password for an account
  save: asyncHandler(async (req: AuthRequest, res: Response) => {
    const { accountId, password } = req.body;
    if (!accountId || !password) throw new AppError('Account and password are required', 400);

    await AccountPassword.findOneAndUpdate(
      { userId: req.userId!, accountId },
      { password },
      { upsert: true, new: true }
    );
    res.json({ success: true, message: 'Password saved' });
  }),

  // Delete a saved password
  delete: asyncHandler(async (req: AuthRequest, res: Response) => {
    await AccountPassword.findOneAndDelete({ userId: req.userId!, accountId: req.params.accountId });
    res.json({ success: true, message: 'Password removed' });
  }),
};
