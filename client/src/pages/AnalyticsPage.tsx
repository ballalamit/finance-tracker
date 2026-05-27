import { useGetDashboardQuery } from '@/services/api';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, Legend } from 'recharts';

const COLORS = ['#6366f1', '#ec4899', '#f97316', '#22c55e', '#06b6d4', '#eab308', '#8b5cf6', '#ef4444', '#64748b', '#10b981'];

export default function AnalyticsPage() {
  const { data, isLoading } = useGetDashboardQuery(undefined);
  const stats = data?.data;

  if (isLoading) return <div className="space-y-6">{[1,2,3].map(i => <Skeleton key={i} className="h-80 rounded-xl" />)}</div>;
  if (!stats) return <p className="text-muted-foreground">No data available. Upload statements first.</p>;

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Category Breakdown */}
        <Card>
          <CardHeader><CardTitle>Category Breakdown</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={350}>
              <PieChart>
                <Pie data={stats.byCategory} dataKey="total" nameKey="_id" cx="50%" cy="50%" outerRadius={100}>
                  {stats.byCategory.map((_: any, i: number) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={(v: number) => `₹${v.toLocaleString('en-IN')}`} />
                <Legend layout="vertical" align="right" verticalAlign="middle" wrapperStyle={{ fontSize: '12px' }} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Account Comparison */}
        <Card>
          <CardHeader><CardTitle>Account Comparison</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={350}>
              <BarChart data={stats.byAccount} layout="vertical">
                <XAxis type="number" tick={{ fontSize: 12 }} />
                <YAxis type="category" dataKey="_id" tick={{ fontSize: 11 }} width={140} />
                <Tooltip formatter={(v: number) => `₹${v.toLocaleString('en-IN')}`} />
                <Bar dataKey="total" fill="#6366f1" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Monthly Spending Trend */}
        <Card className="lg:col-span-2">
          <CardHeader><CardTitle>Spending Over Time</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={stats.monthlyTrend}>
                <XAxis dataKey="_id" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip formatter={(v: number) => `₹${v.toLocaleString('en-IN')}`} />
                <Line type="monotone" dataKey="total" stroke="#6366f1" strokeWidth={2} dot={{ fill: '#6366f1' }} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Category Table */}
      <Card>
        <CardHeader><CardTitle>Category Details</CardTitle></CardHeader>
        <CardContent>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b"><th className="p-3 text-left">Category</th><th className="p-3 text-right">Amount</th><th className="p-3 text-right">Transactions</th><th className="p-3 text-right">% of Total</th></tr>
            </thead>
            <tbody>
              {stats.byCategory.map((c: any) => (
                <tr key={c._id} className="border-b">
                  <td className="p-3 font-medium">{c._id}</td>
                  <td className="p-3 text-right">₹{c.total.toLocaleString('en-IN')}</td>
                  <td className="p-3 text-right">{c.count}</td>
                  <td className="p-3 text-right">{(c.total / stats.monthlySpending * 100).toFixed(1)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
