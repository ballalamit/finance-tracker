import { Response } from 'express';
import { uploadService } from '../services/upload.service';
import { asyncHandler } from '../utils/asyncHandler';
import { AuthRequest } from '../middlewares/auth';
import { AppError } from '../utils/AppError';

export const uploadController = {
  upload: asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.file) throw new AppError('No file uploaded', 400);
    const { accountId, password } = req.body;
    if (!accountId) throw new AppError('Account ID is required', 400);

    const result = await uploadService.processUpload(req.file.buffer, req.file.originalname, req.userId!, accountId, password || undefined);
    res.json({ success: true, data: result });
  }),

  getUploads: asyncHandler(async (req: AuthRequest, res: Response) => {
    const uploads = await uploadService.getUploads(req.userId!);
    res.json({ success: true, data: uploads });
  }),
};
