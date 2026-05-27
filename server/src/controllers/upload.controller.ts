import { Response } from 'express';
import { uploadService } from '../services/upload.service';
import { asyncHandler } from '../utils/asyncHandler';
import { AuthRequest } from '../middlewares/auth';
import { AppError } from '../utils/AppError';

export const uploadController = {
  parse: asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.file) throw new AppError('No file uploaded', 400);
    const { accountId, password } = req.body;
    if (!accountId) throw new AppError('Account ID is required', 400);

    const result = await uploadService.parseForPreview(req.file.buffer, req.file.originalname, req.userId!, accountId, password || undefined);
    res.json({ success: true, data: result });
  }),

  confirm: asyncHandler(async (req: AuthRequest, res: Response) => {
    const { transactions, filename, accountId } = req.body;
    if (!transactions?.length) throw new AppError('No transactions to save', 400);
    if (!accountId) throw new AppError('Account ID is required', 400);

    const result = await uploadService.confirmAndSave(transactions, filename, req.userId!, accountId);
    res.json({ success: true, data: result });
  }),

  getUploads: asyncHandler(async (req: AuthRequest, res: Response) => {
    const uploads = await uploadService.getUploads(req.userId!);
    res.json({ success: true, data: uploads });
  }),
};
