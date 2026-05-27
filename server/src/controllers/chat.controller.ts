import { Response } from 'express';
import { chatService } from '../services/chat.service';
import { asyncHandler } from '../utils/asyncHandler';
import { AuthRequest } from '../middlewares/auth';
import { AppError } from '../utils/AppError';

export const chatController = {
  ask: asyncHandler(async (req: AuthRequest, res: Response) => {
    const { question } = req.body;
    if (!question || !question.trim()) throw new AppError('Question is required', 400);

    const answer = await chatService.askAI(req.userId!, question.trim());
    res.json({ success: true, data: { answer } });
  }),
};
