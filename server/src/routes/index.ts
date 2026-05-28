import { Router } from 'express';
import { authenticate } from '../middlewares/auth';
import { asyncHandler } from '../utils/asyncHandler';
import { upload } from '../middlewares/upload';
import { authController } from '../controllers/auth.controller';
import { uploadController } from '../controllers/upload.controller';
import { transactionController } from '../controllers/transaction.controller';
import { dashboardController } from '../controllers/dashboard.controller';
import { accountController } from '../controllers/account.controller';
import { categoryController } from '../controllers/category.controller';
import { analyticsController } from '../controllers/analytics.controller';
import { chatController } from '../controllers/chat.controller';
import { vaultController } from '../controllers/vault.controller';
import { rulesService } from '../categorization';
import { budgetController } from '../controllers/budget.controller';
import { agentController } from '../controllers/agent.controller';

const router = Router();

// Auth
router.post('/auth/register', authController.register);
router.post('/auth/login', authController.login);
router.get('/auth/profile', authenticate, authController.getProfile);
router.post('/auth/verify-email', authController.verifyEmail);
router.post('/auth/reset-password', authController.resetPassword);
router.post('/auth/google', authController.googleLogin);

// Upload
router.post('/uploads/parse', authenticate, upload.single('file'), uploadController.parse);
router.post('/uploads/confirm', authenticate, uploadController.confirm);
router.get('/uploads', authenticate, uploadController.getUploads);

// Transactions
router.get('/transactions', authenticate, transactionController.getAll);
router.patch('/transactions/:id/category', authenticate, transactionController.updateCategory);
router.patch('/transactions/:id/tag', authenticate, transactionController.addTag);

// Dashboard
router.get('/dashboard/stats', authenticate, dashboardController.getStats);
router.get('/dashboard/insights', authenticate, dashboardController.getInsights);

// Analytics
router.get('/analytics', authenticate, analyticsController.getAnalytics);

// AI Chat
router.post('/chat', authenticate, chatController.ask);
router.get('/chat/sessions', authenticate, chatController.getSessions);
router.post('/chat/sessions', authenticate, chatController.createSession);
router.delete('/chat/sessions/:id', authenticate, chatController.deleteSession);

// Accounts
router.get('/accounts', authenticate, accountController.getAll);
router.post('/accounts', authenticate, accountController.create);
router.patch('/accounts/:id', authenticate, accountController.update);

// Categories
router.get('/categories', authenticate, categoryController.getAll);
router.post('/categories', authenticate, categoryController.create);
router.patch('/categories/:id', authenticate, categoryController.update);
router.delete('/categories/:id', authenticate, categoryController.delete);

// Budgets
router.get('/budgets', authenticate, budgetController.getAll);
router.post('/budgets', authenticate, budgetController.upsert);

// Password Vault
router.get('/vault', authenticate, vaultController.getAll);
router.post('/vault', authenticate, vaultController.save);
router.delete('/vault/:accountId', authenticate, vaultController.delete);

// Merchant Category Rules
router.get('/rules', authenticate, asyncHandler(async (req: any, res: any) => {
  const rules = await rulesService.getRules(req.userId);
  res.json({ success: true, data: rules });
}));
router.delete('/rules/:id', authenticate, asyncHandler(async (req: any, res: any) => {
  await rulesService.deleteRule(req.userId, req.params.id);
  res.json({ success: true, message: 'Rule deleted' });
}));

// Agents (no auth — internal CEO tool)
router.post('/agents/run', agentController.runAgent);
router.get('/agents/status', agentController.getStatus);
router.get('/agents/tasks/:id', agentController.getTask);

export default router;
