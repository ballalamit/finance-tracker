import { lazy, Suspense } from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AppLayout } from '@/layouts/AppLayout';
import { Skeleton } from '@/components/ui/skeleton';

const LoginPage = lazy(() => import('@/pages/LoginPage'));
const RegisterPage = lazy(() => import('@/pages/RegisterPage'));
const ForgotPasswordPage = lazy(() => import('@/pages/ForgotPasswordPage'));
const DashboardPage = lazy(() => import('@/pages/DashboardPage'));
const UploadPage = lazy(() => import('@/pages/UploadPage'));
const TransactionsPage = lazy(() => import('@/pages/TransactionsPage'));
const AnalyticsPage = lazy(() => import('@/pages/AnalyticsPage'));
const SettingsPage = lazy(() => import('@/pages/SettingsPage'));

const Loader = () => <div className="p-6 space-y-4"><Skeleton className="h-8 w-48" /><Skeleton className="h-64" /></div>;

export const router = createBrowserRouter([
  { path: '/login', element: <Suspense fallback={<Loader />}><LoginPage /></Suspense> },
  { path: '/register', element: <Suspense fallback={<Loader />}><RegisterPage /></Suspense> },
  { path: '/forgot-password', element: <Suspense fallback={<Loader />}><ForgotPasswordPage /></Suspense> },
  {
    path: '/',
    element: <AppLayout />,
    children: [
      { index: true, element: <Navigate to="/dashboard" replace /> },
      { path: 'dashboard', element: <Suspense fallback={<Loader />}><DashboardPage /></Suspense> },
      { path: 'upload', element: <Suspense fallback={<Loader />}><UploadPage /></Suspense> },
      { path: 'transactions', element: <Suspense fallback={<Loader />}><TransactionsPage /></Suspense> },
      { path: 'analytics', element: <Suspense fallback={<Loader />}><AnalyticsPage /></Suspense> },
      { path: 'settings', element: <Suspense fallback={<Loader />}><SettingsPage /></Suspense> },
    ],
  },
]);
