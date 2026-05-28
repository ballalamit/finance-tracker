import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { config } from '../config';
import { User } from '../models';
import { AppError } from '../utils/AppError';
import { DEFAULT_CATEGORIES, DEFAULT_ACCOUNTS } from '../utils/constants';
import { Category } from '../models/Category';
import { Account } from '../models/Account';

const generateToken = (userId: string) =>
  jwt.sign({ userId }, config.jwtSecret, { expiresIn: '7d' });

export const authService = {
  async register(name: string, email: string, password: string) {
    const exists = await User.findOne({ email });
    if (exists) throw new AppError('Email already registered', 400);

    const user = await User.create({ name, email, password });

    // Seed default categories and accounts
    await Category.insertMany(DEFAULT_CATEGORIES.map(c => ({ ...c, userId: user._id, isDefault: true })));
    await Account.insertMany(DEFAULT_ACCOUNTS.map(a => ({ ...a, userId: user._id })));

    const token = generateToken(String(user._id));
    return { token, user: { id: user._id, name: user.name, email: user.email } };
  },

  async login(email: string, password: string) {
    const user = await User.findOne({ email });
    if (!user || !(await user.comparePassword(password)))
      throw new AppError('Invalid email or password', 401);

    // Re-seed defaults if missing (e.g., after data reset)
    const accountCount = await Account.countDocuments({ userId: user._id });
    if (accountCount === 0) {
      await Account.insertMany(DEFAULT_ACCOUNTS.map(a => ({ ...a, userId: user._id })));
      await Category.insertMany(DEFAULT_CATEGORIES.map(c => ({ ...c, userId: user._id, isDefault: true })));
    }

    const token = generateToken(String(user._id));
    return { token, user: { id: user._id, name: user.name, email: user.email } };
  },

  async getProfile(userId: string) {
    const user = await User.findById(userId).select('-password');
    if (!user) throw new AppError('User not found', 404);
    return user;
  },

  async googleLogin(googleId: string, email: string, name: string) {
    let user = await User.findOne({ email });

    if (!user) {
      user = await User.create({ name, email, password: crypto.randomUUID() });
      await Category.insertMany(DEFAULT_CATEGORIES.map(c => ({ ...c, userId: user!._id, isDefault: true })));
      await Account.insertMany(DEFAULT_ACCOUNTS.map(a => ({ ...a, userId: user!._id })));
    } else {
      // Re-seed if missing
      const accountCount = await Account.countDocuments({ userId: user._id });
      if (accountCount === 0) {
        await Account.insertMany(DEFAULT_ACCOUNTS.map(a => ({ ...a, userId: user!._id })));
        await Category.insertMany(DEFAULT_CATEGORIES.map(c => ({ ...c, userId: user!._id, isDefault: true })));
      }
    }

    const token = generateToken(String(user._id));
    return { token, user: { id: user._id, name: user.name, email: user.email } };
  },

  async verifyEmail(email: string) {
    const user = await User.findOne({ email });
    if (!user) throw new AppError('No account found with this email', 404);
    return { exists: true };
  },

  async resetPassword(email: string, newPassword: string) {
    const user = await User.findOne({ email });
    if (!user) throw new AppError('No account found with this email', 404);
    user.password = newPassword;
    await user.save();
    return { success: true };
  },
};
