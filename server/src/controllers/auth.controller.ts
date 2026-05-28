import { Request, Response } from 'express';
import { authService } from '../services/auth.service';
import { asyncHandler } from '../utils/asyncHandler';
import { AuthRequest } from '../middlewares/auth';
import { config } from '../config';
import { AppError } from '../utils/AppError';

export const authController = {
  register: asyncHandler(async (req: Request, res: Response) => {
    const { name, email, password } = req.body;
    const result = await authService.register(name, email, password);
    res.status(201).json({ success: true, data: result });
  }),

  login: asyncHandler(async (req: Request, res: Response) => {
    const { email, password } = req.body;
    const result = await authService.login(email, password);
    res.json({ success: true, data: result });
  }),

  getProfile: asyncHandler(async (req: AuthRequest, res: Response) => {
    const user = await authService.getProfile(req.userId!);
    res.json({ success: true, data: user });
  }),

  verifyEmail: asyncHandler(async (req: Request, res: Response) => {
    const { email } = req.body;
    const result = await authService.verifyEmail(email);
    res.json({ success: true, data: result });
  }),

  resetPassword: asyncHandler(async (req: Request, res: Response) => {
    const { email, newPassword } = req.body;
    const result = await authService.resetPassword(email, newPassword);
    res.json({ success: true, data: result });
  }),

  googleLogin: asyncHandler(async (req: Request, res: Response) => {
    const { credential } = req.body;
    if (!credential) throw new AppError('Google credential is required', 400);

    // Verify Google token
    const response = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${credential}`);
    if (!response.ok) throw new AppError('Invalid Google token', 401);

    const payload = await response.json() as { aud: string; sub: string; email: string; name?: string };
    if (payload.aud !== config.googleClientId) throw new AppError('Invalid token audience', 401);

    const { sub: googleId, email, name } = payload;
    if (!email) throw new AppError('Email not provided by Google', 400);

    const result = await authService.googleLogin(googleId, email, name || email.split('@')[0]);
    res.json({ success: true, data: result });
  }),
};
