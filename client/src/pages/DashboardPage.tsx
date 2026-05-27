import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGetDashboardQuery, useGetInsightsQuery } from '@/services/api';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { TrendingDown, TrendingUp, Wallet, AlertTriangle, Sparkles, Upload, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { motion } from 'framer-motion';

const COLORS = ['#6366f1', '#ec4899', '#f97316', '#22c55e', '#06b6d4', '#eab308', '#8b5cf6', '#ef4444', '#64748b', '#10b981'];

export default function DashboardPage() {
  const { data, isLoading } = useGetDashboardQuery(undefined);
  const [showInsights, setShowInsights] = useState(false);
  const { data: insightsData, isFetching: insightsLoading } = useGetInsightsQuery(undefined, { skip: !showInsights });
  const navigate = useNavigate();
  const stats = data?.data;
  const insights = insightsData?.data || [];

  if (isLoading) return <DashboardSkeleton />;

  // Empty state
  if (!stats || (stats.monthlySpending === 0 && stats.totalIncome === 0 && stats.recentTransactions.length === 0)) {
    return (
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col items-center justify-center py-20 text-center">
        <div className="rounded-full bg-muted p-6 mb-6">
          <Upload className="h-10 w-10 text-muted-foreground" />
        </div>
        <h2 className="text-2xl font-bold mb-2">No data yet</h2>
        <p className="text-muted-foreground mb-6 max-w-md">Upload your first bank or credit card statement to see your spending dashboard.</p>
        <Button onClick={() => navigate('/upload')} size="lg" className="gap-2">
          <Upload className="h-4 w-4" /> Upload Statement
        </Button>
      </motion.div>
    );
  }

  const spendChange = stats.lastMonthSpending
    ? ((stats.monthlySpending - stats.lastMonthSpending) / stats.lastMonthSpending * 100).toFixed(1)
    : null;
  const isSpendUp = spendChange ? parseFloat(spendChange) > 0 : false;

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-3">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0 }}>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted-foreground">Monthly Spending</p>
                <div className="rounded-full bg-red-100 dark:bg-red-900/30 p-2">
                  <TrendingDown className="h-4 w-4 text-red-500" />
                </div>
              </div>
              <p className="mt-2 text-2xl font-bold">₹{stats.monthlySpending.toLocaleString('en-IN')}</p>
              {spendChange && (
                <p className={`mt-1 text-xs flex items-center gap-1 ${isSpendUp ? 'text-red-500' : 'text-green-500'}`}>
                  {isSpendUp ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                  {Math.abs(parseFloat(spendChange))}% vs last month
                </p>
              )}
            </CardContent>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted-foreground">Monthly Income</p>
                <div className="rounded-full bg-green-100 dark:bg-green-900/30 p-2">
                  <TrendingUp className="h-4 w-4 text-green-500" />
                </div>
              </div>
              <p className="mt-2 text-2xl font-bold">₹{stats.totalIncome.toLocaleString('en-IN')}</p>
              <p className="mt-1 text-xs text-muted-foreground">Credits this month</p>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted-foreground">Net Balance</p>
                <div className="rounded-full bg-blue-100 dark:bg-blue-900/30 p-2">
                  <Wallet className="h-4 w-4 text-blue-500" />
                </div>
              </div>
              <p className="mt-2 text-2xl font-bold">₹{(stats.totalIncome - stats.monthlySpending).toLocaleString('en-IN')}</p>
              <p className="mt-1 text-xs text-muted-foreground">Income - Expenses</p>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Charts */}
      <div className="grid gap-6 grid-cols-1 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Spending by Category</CardTitle></CardHeader>
          <CardContent>
            {stats.byCategory.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie data={stats.byCategory} dataKey="total" nameKey="_id" cx="50%" cy="50%" outerRadius={90}>
                    {stats.byCategory.map((_: any, i: number) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip formatter={(v: number) => `₹${v.toLocaleString('en-IN')}`} />
                  <Legend layout="vertical" align="right" verticalAlign="middle" wrapperStyle={{ fontSize: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
            ) : <EmptyChart message="No spending data" />}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Monthly Trend</CardTitle></CardHeader>
          <CardContent>
            {stats.monthlyTrend.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={stats.monthlyTrend}>
                  <XAxis dataKey="_id" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip formatter={(v: number) => `₹${v.toLocaleString('en-IN')}`} />
                  <Bar dataKey="total" fill="#6366f1" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : <EmptyChart message="No trend data" />}
          </CardContent>
        </Card>
      </div>

      {/* Budget Warnings & AI Insights */}
      <div className="grid gap-6 grid-cols-1 lg:grid-cols-2">
        {stats.budgetWarnings.length > 0 && (
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><AlertTriangle className="h-4 w-4 text-orange-500" /> Budget Alerts</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {stats.budgetWarnings.map((b: any) => (
                <div key={b.category} className="flex items-center justify-between rounded-lg bg-orange-50 dark:bg-orange-950/20 p-3">
                  <span className="font-medium text-sm">{b.category}</span>
                  <span className="text-sm text-destructive font-medium">₹{b.spent.toLocaleString('en-IN')} / ₹{b.limit.toLocaleString('en-IN')}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        <Card>
          <CardContent className="p-6">
            {!showInsights ? (
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">AI Insights</p>
                  <p className="text-sm text-muted-foreground">Get AI-powered spending analysis</p>
                </div>
                <Button onClick={() => setShowInsights(true)} className="gap-2">
                  <Sparkles className="h-4 w-4" /> Generate
                </Button>
              </div>
            ) : insightsLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-5 w-32" />
                <Skeleton className="h-16" />
                <Skeleton className="h-16" />
              </div>
            ) : insights.length > 0 ? (
              <div className="space-y-3">
                <p className="font-medium flex items-center gap-2"><Sparkles className="h-4 w-4 text-primary" /> AI Insights</p>
                {insights.map((insight: any, i: number) => (
                  <div key={i} className="rounded-lg border p-3">
                    <p className="font-medium text-sm">{insight.title}</p>
                    <p className="text-xs text-muted-foreground mt-1">{insight.description}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No insights available yet.</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Transactions */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Recent Transactions</CardTitle>
          <Button variant="ghost" size="sm" onClick={() => navigate('/transactions')}>View all</Button>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {stats.recentTransactions.map((t: any) => (
              <div key={t._id} className="flex items-center gap-3 rounded-lg border p-3 hover:bg-muted/50 transition-colors">
                <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${t.type === 'debit' ? 'bg-red-100 dark:bg-red-900/30' : 'bg-green-100 dark:bg-green-900/30'}`}>
                  {t.type === 'debit' ? <TrendingDown className="h-3.5 w-3.5 text-red-500" /> : <TrendingUp className="h-3.5 w-3.5 text-green-500" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm truncate">{t.merchant}</p>
                  <p className="text-xs text-muted-foreground">{new Date(t.date).toLocaleDateString('en-IN')} • {t.category}</p>
                </div>
                <span className={`font-semibold text-sm ${t.type === 'debit' ? 'text-destructive' : 'text-green-500'}`}>
                  {t.type === 'debit' ? '−' : '+'}₹{t.amount.toLocaleString('en-IN')}
                </span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function EmptyChart({ message }: { message: string }) {
  return <p className="text-muted-foreground text-center py-12 text-sm">{message}</p>;
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-3">
        {[1, 2, 3].map(i => <Skeleton key={i} className="h-32 rounded-xl" />)}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Skeleton className="h-80 rounded-xl" />
        <Skeleton className="h-80 rounded-xl" />
      </div>
    </div>
  );
}
