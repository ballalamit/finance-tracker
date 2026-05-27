import { useGetAnalyticsQuery } from '@/services/api';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/shared/EmptyState';
import { BarChart3, TrendingDown, Calendar, Wallet, ShoppingBag, Repeat } from 'lucide-react';
import { formatCurrency } from '@/utils/format';
import { motion } from 'framer-motion';
import { useState, useMemo } from 'react';
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  Legend, AreaChart, Area, RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  LineChart, Line,
} from 'recharts';

const COLORS = ['#6366f1', '#ec4899', '#f97316', '#22c55e', '#06b6d4', '#eab308', '#8b5cf6', '#ef4444', '#64748b', '#10b981', '#d946ef', '#0ea5e9'];

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border bg-card p-3 shadow-md text-sm">
      <p className="font-medium mb-1">{label}</p>
      {payload.map((p: any, i: number) => (
        <p key={i} style={{ color: p.color }} className="text-xs">{p.name}: {formatCurrency(p.value)}</p>
      ))}
    </div>
  );
};

export default function AnalyticsPage() {
  const [range, setRange] = useState('this-month');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');

  const dateParams = useMemo(() => {
    const now = new Date();
    const today = now.toISOString().split('T')[0];
    switch (range) {
      case 'this-month': return { from: new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0], to: today };
      case 'last-month': {
        const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        const end = new Date(now.getFullYear(), now.getMonth(), 0);
        return { from: start.toISOString().split('T')[0], to: end.toISOString().split('T')[0] };
      }
      case '90-days': {
        const start = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
        return { from: start.toISOString().split('T')[0], to: today };
      }
      case '6-months': {
        const start = new Date(now.getFullYear(), now.getMonth() - 5, 1);
        return { from: start.toISOString().split('T')[0], to: today };
      }
      case 'this-year': return { from: `${now.getFullYear()}-01-01`, to: today };
      case 'all': return {};
      case 'custom': return customFrom && customTo ? { from: customFrom, to: customTo } : {};
      default: return {};
    }
  }, [range, customFrom, customTo]);

  const { data, isLoading } = useGetAnalyticsQuery(dateParams);
  const analytics = data?.data;

  const rangeOptions = [
    { value: 'this-month', label: 'This Month' },
    { value: 'last-month', label: 'Last Month' },
    { value: '90-days', label: 'Last 90 Days' },
    { value: '6-months', label: '6 Months' },
    { value: 'this-year', label: 'This Year' },
    { value: 'all', label: 'All Time' },
    { value: 'custom', label: 'Custom' },
  ];

  if (isLoading) return <AnalyticsSkeleton />;
  if (!analytics) return <EmptyState icon={BarChart3} title="No analytics yet" description="Upload statements to see your spending insights" />;

  const { kpis, categoryBreakdown, monthlyIncomeVsExpense, topMerchants, dailySpend, dayOfWeekSpend, categoryTrend, topCategories, spendDistribution, accountBreakdown } = analytics;

  const spendChangePercent = kpis.lastMonthExpense > 0
    ? Math.round((kpis.thisMonthExpense - kpis.lastMonthExpense) / kpis.lastMonthExpense * 100)
    : 0;

  return (
    <div className="space-y-6">
      {/* Date Range Selector */}
      <div className="flex flex-wrap items-center gap-2">
        {rangeOptions.map(opt => (
          <Button
            key={opt.value}
            variant={range === opt.value ? 'default' : 'outline'}
            size="sm"
            onClick={() => setRange(opt.value)}
            className="text-xs"
          >
            {opt.label}
          </Button>
        ))}
        {range === 'custom' && (
          <div className="flex items-center gap-2 ml-2">
            <input type="date" value={customFrom} onChange={e => setCustomFrom(e.target.value)} className="rounded-md border border-input bg-background px-2 py-1 text-xs" />
            <span className="text-xs text-muted-foreground">to</span>
            <input type="date" value={customTo} onChange={e => setCustomTo(e.target.value)} className="rounded-md border border-input bg-background px-2 py-1 text-xs" />
          </div>
        )}
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          title="Avg. Daily Spend"
          value={formatCurrency(kpis.avgDailySpend)}
          subtitle="This month"
          icon={<Calendar className="h-4 w-4" />}
          color="blue"
        />
        <KpiCard
          title="This Month"
          value={formatCurrency(kpis.thisMonthExpense)}
          subtitle={spendChangePercent !== 0 ? `${spendChangePercent > 0 ? '↑' : '↓'} ${Math.abs(spendChangePercent)}% vs last month` : 'Same as last month'}
          icon={<TrendingDown className="h-4 w-4" />}
          color="red"
        />
        <KpiCard
          title="Savings Rate"
          value={`${kpis.savingsRate}%`}
          subtitle="(Income - Expense) / Income"
          icon={<Wallet className="h-4 w-4" />}
          color={kpis.savingsRate >= 20 ? 'green' : 'orange'}
        />
        <KpiCard
          title="Most Visited"
          value={kpis.frequentMerchant?._id || '—'}
          subtitle={kpis.frequentMerchant ? `${kpis.frequentMerchant.count} times • ${formatCurrency(kpis.frequentMerchant.total)}` : 'No data'}
          icon={<Repeat className="h-4 w-4" />}
          color="purple"
        />
      </div>

      {/* Row 1: Income vs Expense + Category Donut */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader><CardTitle>Income vs Expenses</CardTitle></CardHeader>
          <CardContent>
            {monthlyIncomeVsExpense.length > 0 ? (
              <ResponsiveContainer width="100%" height={280}>
                <AreaChart data={monthlyIncomeVsExpense}>
                  <defs>
                    <linearGradient id="incomeGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="expenseGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `₹${(v/1000).toFixed(0)}K`} />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Area type="monotone" dataKey="income" name="Income" stroke="#22c55e" fill="url(#incomeGrad)" strokeWidth={2} />
                  <Area type="monotone" dataKey="expense" name="Expense" stroke="#ef4444" fill="url(#expenseGrad)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            ) : <EmptyChart />}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Where Money Goes</CardTitle></CardHeader>
          <CardContent>
            {categoryBreakdown.length > 0 ? (
              <>
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie data={categoryBreakdown} dataKey="total" nameKey="_id" cx="50%" cy="50%" innerRadius={50} outerRadius={80}>
                      {categoryBreakdown.map((_: any, i: number) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <Tooltip formatter={(v: number) => formatCurrency(v)} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="space-y-1.5 mt-2">
                  {categoryBreakdown.slice(0, 5).map((c: any, i: number) => (
                    <div key={c._id} className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <div className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: COLORS[i] }} />
                        <span>{c._id}</span>
                      </div>
                      <span className="font-medium">{formatCurrency(c.total)}</span>
                    </div>
                  ))}
                </div>
              </>
            ) : <EmptyChart />}
          </CardContent>
        </Card>
      </div>

      {/* Row 2: Top Merchants + Day of Week */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Top Merchants</CardTitle></CardHeader>
          <CardContent>
            {topMerchants.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={topMerchants} layout="vertical" margin={{ left: 20 }}>
                  <XAxis type="number" tick={{ fontSize: 11 }} tickFormatter={v => `₹${(v/1000).toFixed(0)}K`} />
                  <YAxis type="category" dataKey="_id" tick={{ fontSize: 11 }} width={100} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="total" name="Total Spent" fill="#6366f1" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : <EmptyChart />}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Spending by Day of Week</CardTitle></CardHeader>
          <CardContent>
            {dayOfWeekSpend.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <RadarChart data={dayOfWeekSpend}>
                  <PolarGrid strokeDasharray="3 3" />
                  <PolarAngleAxis dataKey="day" tick={{ fontSize: 12 }} />
                  <PolarRadiusAxis tick={{ fontSize: 10 }} tickFormatter={v => `₹${(v/1000).toFixed(0)}K`} />
                  <Tooltip content={<CustomTooltip />} />
                  <Radar name="Total Spent" dataKey="total" stroke="#8b5cf6" fill="#8b5cf6" fillOpacity={0.3} strokeWidth={2} />
                </RadarChart>
              </ResponsiveContainer>
            ) : <EmptyChart />}
          </CardContent>
        </Card>
      </div>

      {/* Row 3: Category Trend + Daily Spend */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Category Trends (6 months)</CardTitle></CardHeader>
          <CardContent>
            {categoryTrend.length > 0 ? (
              <ResponsiveContainer width="100%" height={280}>
                <LineChart data={categoryTrend}>
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `₹${(v/1000).toFixed(0)}K`} />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  {topCategories.map((cat: string, i: number) => (
                    <Line key={cat} type="monotone" dataKey={cat} name={cat} stroke={COLORS[i]} strokeWidth={2} dot={false} />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            ) : <EmptyChart />}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Daily Spending (This Month)</CardTitle></CardHeader>
          <CardContent>
            {dailySpend.length > 0 ? (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={dailySpend}>
                  <XAxis dataKey="_id" tick={{ fontSize: 10 }} tickFormatter={v => v.split('-')[2]} />
                  <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `₹${(v/1000).toFixed(0)}K`} />
                  <Tooltip content={<CustomTooltip />} labelFormatter={l => `Date: ${l}`} />
                  <Bar dataKey="total" name="Spent" fill="#f97316" radius={[2, 2, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : <EmptyChart />}
          </CardContent>
        </Card>
      </div>

      {/* Row 4: Distribution + Account Breakdown */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Transaction Size Distribution</CardTitle>
            <p className="text-xs text-muted-foreground">How many transactions fall in each range</p>
          </CardHeader>
          <CardContent>
            {spendDistribution.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={spendDistribution}>
                  <XAxis dataKey="range" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v: number, name: string) => name === 'count' ? `${v} transactions` : formatCurrency(v)} />
                  <Bar dataKey="count" name="count" fill="#06b6d4" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : <EmptyChart />}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Spending by Account</CardTitle></CardHeader>
          <CardContent>
            {accountBreakdown.length > 0 ? (
              <div className="space-y-3">
                {accountBreakdown.map((a: any, i: number) => {
                  const maxTotal = accountBreakdown[0]?.total || 1;
                  const percent = Math.round((a.total / maxTotal) * 100);
                  return (
                    <div key={a._id} className="space-y-1">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-medium">{a._id}</span>
                        <span className="text-muted-foreground">{formatCurrency(a.total)} ({a.count} txns)</span>
                      </div>
                      <div className="h-2 rounded-full bg-muted overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${percent}%` }}
                          transition={{ duration: 0.8, delay: i * 0.1 }}
                          className="h-full rounded-full"
                          style={{ backgroundColor: COLORS[i % COLORS.length] }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : <EmptyChart />}
          </CardContent>
        </Card>
      </div>

      {/* Biggest Expense Callout */}
      {kpis.biggestExpense && (
        <Card className="border-orange-200 dark:border-orange-800/50 bg-orange-50/50 dark:bg-orange-950/20">
          <CardContent className="p-4 flex items-center gap-4">
            <div className="rounded-full bg-orange-100 dark:bg-orange-900/50 p-3">
              <ShoppingBag className="h-5 w-5 text-orange-500" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Biggest Single Expense</p>
              <p className="font-semibold">{kpis.biggestExpense.merchant} — {formatCurrency(kpis.biggestExpense.amount)}</p>
              <p className="text-xs text-muted-foreground">{new Date(kpis.biggestExpense.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function KpiCard({ title, value, subtitle, icon, color }: { title: string; value: string; subtitle: string; icon: React.ReactNode; color: string }) {
  const colorMap: Record<string, string> = {
    blue: 'bg-blue-100 dark:bg-blue-900/30 text-blue-600',
    red: 'bg-red-100 dark:bg-red-900/30 text-red-600',
    green: 'bg-green-100 dark:bg-green-900/30 text-green-600',
    orange: 'bg-orange-100 dark:bg-orange-900/30 text-orange-600',
    purple: 'bg-purple-100 dark:bg-purple-900/30 text-purple-600',
  };
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs text-muted-foreground">{title}</p>
            <div className={`rounded-full p-1.5 ${colorMap[color]}`}>{icon}</div>
          </div>
          <p className="text-xl font-bold truncate">{value}</p>
          <p className="text-[11px] text-muted-foreground mt-0.5">{subtitle}</p>
        </CardContent>
      </Card>
    </motion.div>
  );
}

function EmptyChart() {
  return <p className="text-center text-muted-foreground py-12 text-sm">Not enough data yet</p>;
}

function AnalyticsSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{[1,2,3,4].map(i => <Skeleton key={i} className="h-24 rounded-xl" />)}</div>
      <div className="grid gap-6 lg:grid-cols-3"><Skeleton className="h-80 rounded-xl lg:col-span-2" /><Skeleton className="h-80 rounded-xl" /></div>
      <div className="grid gap-6 lg:grid-cols-2"><Skeleton className="h-72 rounded-xl" /><Skeleton className="h-72 rounded-xl" /></div>
    </div>
  );
}
