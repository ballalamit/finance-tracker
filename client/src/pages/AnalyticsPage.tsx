import { useGetAnalyticsQuery } from '@/services/api';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/shared/EmptyState';
import { DateRangeSelector } from '@/components/shared/DateRangeSelector';
import { ChartInfo } from '@/components/shared/ChartInfo';
import { BarChart3, TrendingDown, Calendar, Wallet, ShoppingBag, Repeat } from 'lucide-react';
import { formatCurrency } from '@/utils/format';
import { useState, useMemo } from 'react';
import { AppPieChart, AppBarChart, AppAreaChart, COLORS, StatCard, CategoryLegend, ProgressList } from '@/components/charts';
import {
  ResponsiveContainer, RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  LineChart, Line, Tooltip, Legend, XAxis, YAxis,
} from 'recharts';
import { ChartTooltip } from '@/components/charts';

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

  if (isLoading) return <AnalyticsSkeleton />;
  if (!analytics) return <EmptyState icon={BarChart3} title="No analytics yet" description="Upload statements to see your spending insights" />;

  const { kpis, categoryBreakdown, monthlyIncomeVsExpense, topMerchants, dailySpend, dayOfWeekSpend, categoryTrend, topCategories, spendDistribution, accountBreakdown } = analytics;

  const spendChangePercent = kpis.lastMonthExpense > 0
    ? Math.round((kpis.thisMonthExpense - kpis.lastMonthExpense) / kpis.lastMonthExpense * 100)
    : 0;

  return (
    <div className="space-y-6">
      {/* Date Range Selector */}
      <DateRangeSelector
        value={range}
        onChange={setRange}
        customFrom={customFrom}
        customTo={customTo}
        onCustomFromChange={setCustomFrom}
        onCustomToChange={setCustomTo}
      />

      {/* KPI Cards */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Avg. Daily Spend"
          value={formatCurrency(kpis.avgDailySpend)}
          subtitle="This period"
          icon={<Calendar className="h-4 w-4" />}
          color="blue"
        />
        <StatCard
          title="Total Spent"
          value={formatCurrency(kpis.thisMonthExpense)}
          subtitle={spendChangePercent !== 0 ? `${spendChangePercent > 0 ? '↑' : '↓'} ${Math.abs(spendChangePercent)}% vs previous period` : 'Same as previous period'}
          icon={<TrendingDown className="h-4 w-4" />}
          color="red"
          delay={0.05}
        />
        <StatCard
          title="Savings Rate"
          value={`${kpis.savingsRate}%`}
          subtitle="(Income - Expense) / Income"
          icon={<Wallet className="h-4 w-4" />}
          color={kpis.savingsRate >= 20 ? 'green' : 'orange'}
          delay={0.1}
        />
        <StatCard
          title="Most Visited"
          value={kpis.frequentMerchant?._id || '—'}
          subtitle={kpis.frequentMerchant ? `${kpis.frequentMerchant.count} times • ${formatCurrency(kpis.frequentMerchant.total)}` : 'No data'}
          icon={<Repeat className="h-4 w-4" />}
          color="purple"
          delay={0.15}
        />
      </div>

      {/* Row 1: Income vs Expense + Category Donut */}
      <div className="grid gap-6 grid-cols-1 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader><CardTitle className="flex items-center gap-2">Income vs Expenses <ChartInfo text="Compares your real income against actual spending each month. Transfers excluded. 💡 Tip: If the expense line is close to income, you're not saving enough. Aim for at least 20% gap between the two." /></CardTitle></CardHeader>
          <CardContent>
            {monthlyIncomeVsExpense.length > 0 ? (
              <AppAreaChart
                data={monthlyIncomeVsExpense}
                xKey="month"
                series={[
                  { dataKey: 'income', name: 'Income', color: '#22c55e' },
                  { dataKey: 'expense', name: 'Expense', color: '#ef4444' },
                ]}
              />
            ) : <EmptyChart />}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2">Where Money Goes <ChartInfo text="Shows what percentage of your spending goes to each category. 💡 Tip: If any single category is above 30%, look for ways to reduce it. Small daily expenses (food delivery, snacks) often add up the most." /></CardTitle></CardHeader>
          <CardContent>
            {categoryBreakdown.length > 0 ? (
              <div className="flex flex-col items-center gap-4">
                <div className="w-full">
                  <AppPieChart data={categoryBreakdown} dataKey="total" nameKey="_id" height={160} showLegend={false} />
                </div>
                <div className="w-full">
                  <CategoryLegend data={categoryBreakdown} maxItems={6} showPercent />
                </div>
              </div>
            ) : <EmptyChart />}
          </CardContent>
        </Card>
      </div>

      {/* Row 2: Top Merchants + Day of Week */}
      <div className="grid gap-6 grid-cols-1 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2">Top Merchants <ChartInfo text="The stores/apps where you spend the most. 💡 Tip: Check if your top merchant is a 'want' or 'need'. If Swiggy/Zomato is #1, cooking more could save thousands per month." /></CardTitle></CardHeader>
          <CardContent>
            {topMerchants.length > 0 ? (
              <AppBarChart data={topMerchants} dataKey="total" xKey="_id" name="Total Spent" layout="vertical" height={300} />
            ) : <EmptyChart />}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2">Spending by Day of Week <ChartInfo text="Shows which days you spend the most. 💡 Tip: If weekends are significantly higher, try setting a weekend spending limit. Awareness alone reduces impulse spending by 20%." /></CardTitle></CardHeader>
          <CardContent>
            {dayOfWeekSpend.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <RadarChart data={dayOfWeekSpend}>
                  <PolarGrid strokeDasharray="3 3" />
                  <PolarAngleAxis dataKey="day" tick={{ fontSize: 12 }} />
                  <PolarRadiusAxis tick={{ fontSize: 10 }} tickFormatter={v => `₹${(v/1000).toFixed(0)}K`} />
                  <Tooltip content={<ChartTooltip />} />
                  <Radar name="Total Spent" dataKey="total" stroke="#8b5cf6" fill="#8b5cf6" fillOpacity={0.3} strokeWidth={2} />
                </RadarChart>
              </ResponsiveContainer>
            ) : <EmptyChart />}
          </CardContent>
        </Card>
      </div>

      {/* Row 3: Category Trend + Daily Spend */}
      <div className="grid gap-6 grid-cols-1 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">Category Trends <ChartInfo text="Tracks how your spending categories change month to month. 💡 Tip: Rising lines = growing habit. If a category keeps increasing, set a budget cap before it becomes uncontrollable." /></CardTitle>
            <p className="text-xs text-muted-foreground">How your top spending categories change month to month</p>
          </CardHeader>
          <CardContent>
            {categoryTrend.length > 0 ? (
              <ResponsiveContainer width="100%" height={280}>
                <LineChart data={categoryTrend} margin={{ top: 5, right: 5, bottom: 5, left: 5 }}>
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} tickFormatter={(v: number) => `₹${(v/1000).toFixed(0)}K`} />
                  <Tooltip content={({ active, payload, label }: any) => {
                    if (!active || !payload?.length) return null;
                    const currentIndex = categoryTrend.findIndex((d: any) => d.month === label);
                    const prevData = currentIndex > 0 ? categoryTrend[currentIndex - 1] : null;
                    return (
                      <div className="rounded-lg border bg-card px-3 py-2 shadow-lg text-xs">
                        <p className="font-medium mb-1.5">{label}</p>
                        {payload.map((p: any) => {
                          const prevVal = prevData ? (prevData as any)[p.dataKey] || 0 : 0;
                          const diff = p.value - prevVal;
                          const pct = prevVal > 0 ? Math.round((diff / prevVal) * 100) : 0;
                          return (
                            <div key={p.dataKey} className="flex items-center justify-between gap-4 py-0.5">
                              <div className="flex items-center gap-1.5">
                                <div className="h-2 w-2 rounded-full" style={{ backgroundColor: p.color }} />
                                <span>{p.name}</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="font-semibold">{formatCurrency(p.value)}</span>
                                {prevData && pct !== 0 && (
                                  <span className={`text-[10px] ${diff > 0 ? 'text-red-500' : 'text-green-500'}`}>
                                    {diff > 0 ? '↑' : '↓'}{Math.abs(pct)}%
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    );
                  }} />
                  <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: '11px' }} />
                  {topCategories.map((cat: string, i: number) => (
                    <Line key={cat} type="monotone" dataKey={cat} name={cat} stroke={COLORS[i]} strokeWidth={2} dot={{ r: 3, fill: COLORS[i] }} />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            ) : <EmptyChart />}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2">Daily Spending <ChartInfo text="Shows how much you spent each day. 💡 Tip: Identify spike days and recall what caused them. Avoiding 2-3 high-spend days per month can save ₹5,000-10,000." /></CardTitle></CardHeader>
          <CardContent>
            {dailySpend.length > 0 ? (
              <AppBarChart data={dailySpend} dataKey="total" xKey="_id" name="Spent" color="#f97316" formatXAxis={v => v.split('-')[2]} />
            ) : <EmptyChart />}
          </CardContent>
        </Card>
      </div>

      {/* Row 4: Distribution + Account Breakdown */}
      <div className="grid gap-6 grid-cols-1 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">Transaction Size <ChartInfo text="Groups transactions by amount range. 💡 Tip: Many small transactions (₹0-500) often add up more than a few big ones. Track those daily ₹100-200 spends — they're the silent budget killers." /></CardTitle>
            <p className="text-xs text-muted-foreground">How many transactions fall in each range</p>
          </CardHeader>
          <CardContent>
            {spendDistribution.length > 0 ? (
              <AppBarChart data={spendDistribution} dataKey="count" xKey="range" name="Transactions" color="#06b6d4" />
            ) : <EmptyChart />}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2">Spending by Account <ChartInfo text="Shows which account you use most for spending. 💡 Tip: If credit cards dominate, watch for interest charges. Using debit/UPI for daily expenses helps stay within actual balance." /></CardTitle></CardHeader>
          <CardContent>
            {accountBreakdown.length > 0 ? (
              <ProgressList data={accountBreakdown} showCount />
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
