import { Response } from 'express';
import { chatService } from '../services/chat.service';
import { asyncHandler } from '../utils/asyncHandler';
import { AuthRequest } from '../middlewares/auth';
import { AppError } from '../utils/AppError';

export const chatController = {
  getSessions: asyncHandler(async (req: AuthRequest, res: Response) => {
    const sessions = await chatService.getSessions(req.userId!);
    res.json({ success: true, data: sessions });
  }),

  createSession: asyncHandler(async (req: AuthRequest, res: Response) => {
    const session = await chatService.createSession(req.userId!);
    res.status(201).json({ success: true, data: session });
  }),

  deleteSession: asyncHandler(async (req: AuthRequest, res: Response) => {
    await chatService.deleteSession(req.userId!, req.params.id as string);
    res.json({ success: true, message: 'Session deleted' });
  }),

  ask: asyncHandler(async (req: AuthRequest, res: Response) => {
    const { question, sessionId } = req.body;
    if (!question?.trim()) throw new AppError('Question is required', 400);
    if (!sessionId) throw new AppError('Session ID is required', 400);

    const { answer } = await chatService.askAI(req.userId!, sessionId, question.trim());
    res.json({ success: true, data: { answer } });
  }),
};
