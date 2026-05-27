import { Response } from 'express';
import { analyticsService } from '../services/analytics.service';
import { asyncHandler } from '../utils/asyncHandler';
import { AuthRequest } from '../middlewares/auth';
import { appCache } from '../utils/cache';

export const analyticsController = {
  getAnalytics: asyncHandler(async (req: AuthRequest, res: Response) => {
    const cacheKey = `analytics:${req.userId}`;
    const cached = appCache.get(cacheKey);
    if (cached) return res.json({ success: true, data: cached });

    const data = await analyticsService.getFullAnalytics(req.userId!);
    appCache.set(cacheKey, data, 120);
    res.json({ success: true, data });
  }),
};
