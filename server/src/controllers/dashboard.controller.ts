import { Response } from 'express';
import { dashboardService } from '../services/dashboard.service';
import { aiService } from '../ai/gemini.service';
import { asyncHandler } from '../utils/asyncHandler';
import { AuthRequest } from '../middlewares/auth';

export const dashboardController = {
  getStats: asyncHandler(async (req: AuthRequest, res: Response) => {
    const stats = await dashboardService.getStats(req.userId!);
    res.json({ success: true, data: stats });
  }),

  getInsights: asyncHandler(async (req: AuthRequest, res: Response) => {
    const stats = await dashboardService.getStats(req.userId!);
    const insights = await aiService.generateInsights({
      monthlySpending: stats.monthlySpending,
      byCategory: stats.byCategory,
      monthlyTrend: stats.monthlyTrend,
    });
    res.json({ success: true, data: insights });
  }),
};
