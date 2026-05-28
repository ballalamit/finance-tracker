import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Loader2, ArrowLeft, CheckCircle, Eye, EyeOff } from 'lucide-react';
import { motion } from 'framer-motion';
import { apiClient } from '@/lib/axios';

const emailSchema = z.object({
  email: z.string().min(1, 'Email is required').email('Please enter a valid email'),
});

const resetSchema = z.object({
  email: z.string().email(),
  newPassword: z.string().min(6, 'Password must be at least 6 characters'),
  confirmPassword: z.string().min(1, 'Please confirm your password'),
}).refine(data => data.newPassword === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

type EmailForm = z.infer<typeof emailSchema>;
type ResetForm = z.infer<typeof resetSchema>;

export default function ForgotPasswordPage() {
  const [step, setStep] = useState<'email' | 'reset' | 'done'>('email');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const emailForm = useForm<EmailForm>({ resolver: zodResolver(emailSchema) });
  const resetForm = useForm<ResetForm>({ resolver: zodResolver(resetSchema) });

  const handleEmailSubmit = async (data: EmailForm) => {
    setError('');
    setLoading(true);
    try {
      await apiClient.post('/auth/verify-email', { email: data.email });
      setEmail(data.email);
      setStep('reset');
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Email not found');
    }
    setLoading(false);
  };

  const handleResetSubmit = async (data: ResetForm) => {
    setError('');
    setLoading(true);
    try {
      await apiClient.post('/auth/reset-password', { email, newPassword: data.newPassword });
      setStep('done');
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to reset password');
    }
    setLoading(false);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-background to-muted p-4">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
        <Card className="shadow-lg">
          <CardHeader className="text-center pb-2">
            <span className="text-5xl mb-2 block">🔑</span>
            <CardTitle className="text-2xl">
              {step === 'email' && 'Reset Password'}
              {step === 'reset' && 'Set New Password'}
              {step === 'done' && 'Password Reset!'}
            </CardTitle>
            <p className="text-sm text-muted-foreground mt-1">
              {step === 'email' && 'Enter your email to reset your password'}
              {step === 'reset' && `Resetting password for ${email}`}
              {step === 'done' && 'You can now sign in with your new password'}
            </p>
          </CardHeader>
          <CardContent>
            {error && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="rounded-lg bg-destructive/10 border border-destructive/20 p-3 mb-4">
                <p className="text-sm text-destructive">{error}</p>
              </motion.div>
            )}

            {step === 'email' && (
              <form onSubmit={emailForm.handleSubmit(handleEmailSubmit)} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-sm font-medium">Email</label>
                  <Input type="email" placeholder="you@example.com" autoComplete="email" {...emailForm.register('email')} className={emailForm.formState.errors.email ? 'border-destructive' : ''} />
                  {emailForm.formState.errors.email && <p className="text-xs text-destructive">{emailForm.formState.errors.email.message}</p>}
                </div>
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Verifying...</> : 'Continue'}
                </Button>
              </form>
            )}

            {step === 'reset' && (
              <form onSubmit={resetForm.handleSubmit(handleResetSubmit)} className="space-y-4">
                <input type="hidden" {...resetForm.register('email')} value={email} />
                <div className="space-y-1">
                  <label className="text-sm font-medium">New Password</label>
                  <div className="relative">
                    <Input
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Enter new password"
                      autoComplete="new-password"
                      {...resetForm.register('newPassword')}
                      className={resetForm.formState.errors.newPassword ? 'border-destructive pr-10' : 'pr-10'}
                    />
                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-2.5 text-muted-foreground hover:text-foreground">
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {resetForm.formState.errors.newPassword && <p className="text-xs text-destructive">{resetForm.formState.errors.newPassword.message}</p>}
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-medium">Confirm New Password</label>
                  <Input type={showPassword ? 'text' : 'password'} placeholder="Re-enter new password" {...resetForm.register('confirmPassword')} className={resetForm.formState.errors.confirmPassword ? 'border-destructive' : ''} />
                  {resetForm.formState.errors.confirmPassword && <p className="text-xs text-destructive">{resetForm.formState.errors.confirmPassword.message}</p>}
                </div>
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Resetting...</> : 'Reset Password'}
                </Button>
              </form>
            )}

            {step === 'done' && (
              <div className="text-center space-y-4">
                <CheckCircle className="h-12 w-12 text-green-500 mx-auto" />
                <Link to="/login">
                  <Button className="w-full">Go to Sign In</Button>
                </Link>
              </div>
            )}

            <p className="text-center text-sm text-muted-foreground mt-6">
              <Link to="/login" className="text-primary font-medium hover:underline inline-flex items-center gap-1">
                <ArrowLeft className="h-3 w-3" /> Back to Sign In
              </Link>
            </p>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
