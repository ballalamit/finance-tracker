import { Response } from 'express';
import { Category } from '../models';
import { asyncHandler } from '../utils/asyncHandler';
import { AuthRequest } from '../middlewares/auth';

export const categoryController = {
  getAll: asyncHandler(async (req: AuthRequest, res: Response) => {
    const categories = await Category.find({ userId: req.userId! });
    res.json({ success: true, data: categories });
  }),

  create: asyncHandler(async (req: AuthRequest, res: Response) => {
    const category = await Category.create({ ...req.body, userId: req.userId! });
    res.status(201).json({ success: true, data: category });
  }),

  update: asyncHandler(async (req: AuthRequest, res: Response) => {
    const category = await Category.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId! },
      req.body,
      { new: true }
    );
    res.json({ success: true, data: category });
  }),

  delete: asyncHandler(async (req: AuthRequest, res: Response) => {
    await Category.findOneAndDelete({ _id: req.params.id, userId: req.userId!, isDefault: false });
    res.json({ success: true, message: 'Category deleted' });
  }),
};
