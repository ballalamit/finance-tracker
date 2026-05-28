import { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/AppError';
import { logger } from '../utils/logger';

export const errorHandler = (err: Error, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({ success: false, message: err.message });
  }

  // Known operational errors (PDF password, validation, upload, AI)
  const knownPatterns = ['password', 'insufficient text', 'scanned', 'image-based', 'transaction data', 'could not extract', 'unavailable', 'try again'];
  if (knownPatterns.some(p => err.message?.toLowerCase().includes(p))) {
    return res.status(400).json({ success: false, message: err.message });
  }

  logger.error('Unhandled error:', err);
  res.status(500).json({ success: false, message: 'Internal server error' });
};
