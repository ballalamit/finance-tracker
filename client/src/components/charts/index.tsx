import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
  AreaChart, Area,
} from 'recharts';
import { formatCurrency } from '@/utils/format';

const COLORS = ['#6366f1', '#ec4899', '#f97316', '#22c55e', '#06b6d4', '#eab308', '#8b5cf6', '#ef4444', '#64748b', '#10b981', '#d946ef', '#0ea5e9'];

// Shared custom tooltip
function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border bg-card px-3 py-2 shadow-lg text-xs">
      {label && <p className="font-medium text-foreground mb-1">{label}</p>}
      {payload.map((p: any, i: number) => (
        <div key={i} className="flex items-center gap-2">
          <div className="h-2 w-2 rounded-full" style={{ backgroundColor: p.color }} />
          <span className="text-muted-foreground">{p.name}:</span>
          <span className="font-semibold text-foreground">{typeof p.value === 'number' && p.value > 100 ? formatCurrency(p.value) : p.value}</span>
        </div>
      ))}
    </div>
  );
}

// Shared axis styles
const axisStyle = { fontSize: 11, fill: 'hsl(var(--muted-foreground))' };

// ─── Bar Chart ───────────────────────────────────────────────────────────────

interface AppBarChartProps {
  data: any[];
  dataKey: string;
  xKey: string;
  name?: string;
  color?: string;
  height?: number;
  layout?: 'horizontal' | 'vertical';
  formatXAxis?: (v: any) => string;
  gradient?: boolean;
}

export function AppBarChart({ data, dataKey, xKey, name, color = '#6366f1', height = 280, layout = 'horizontal', formatXAxis, gradient = true }: AppBarChartProps) {
  const gradientId = `bar-grad-${dataKey}`;

  if (layout === 'vertical') {
    return (
      <ResponsiveContainer width="100%" height={height}>
        <BarChart data={data} layout="vertical" margin={{ left: 10, right: 10 }}>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor={color} stopOpacity={0.8} />
              <stop offset="100%" stopColor={color} stopOpacity={1} />
            </linearGradient>
          </defs>
          <XAxis type="number" tick={axisStyle} axisLine={false} tickLine={false} tickFormatter={v => `₹${(v/1000).toFixed(0)}K`} />
          <YAxis type="category" dataKey={xKey} tick={axisStyle} axisLine={false} tickLine={false} width={100} />
          <Tooltip content={<ChartTooltip />} cursor={{ fill: 'hsl(var(--muted))', opacity: 0.5 }} />
          <Bar dataKey={dataKey} name={name || dataKey} fill={gradient ? `url(#${gradientId})` : color} radius={[0, 6, 6, 0]} barSize={20} />
        </BarChart>
      </ResponsiveContainer>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 5, right: 5, bottom: 5, left: 5 }}>
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={1} />
            <stop offset="100%" stopColor={color} stopOpacity={0.6} />
          </linearGradient>
        </defs>
        <XAxis dataKey={xKey} tick={axisStyle} axisLine={false} tickLine={false} tickFormatter={formatXAxis} />
        <YAxis tick={axisStyle} axisLine={false} tickLine={false} tickFormatter={v => `₹${(v/1000).toFixed(0)}K`} />
        <Tooltip content={<ChartTooltip />} cursor={{ fill: 'hsl(var(--muted))', opacity: 0.3 }} />
        <Bar dataKey={dataKey} name={name || dataKey} fill={gradient ? `url(#${gradientId})` : color} radius={[6, 6, 0, 0]} barSize={28} />
      </BarChart>
    </ResponsiveContainer>
  );
}

// ─── Pie/Donut Chart ─────────────────────────────────────────────────────────

interface AppPieChartProps {
  data: any[];
  dataKey: string;
  nameKey: string;
  height?: number;
  donut?: boolean;
  showLegend?: boolean;
}

export function AppPieChart({ data, dataKey, nameKey, height = 280, donut = true, showLegend = true }: AppPieChartProps) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <PieChart>
        <Pie
          data={data}
          dataKey={dataKey}
          nameKey={nameKey}
          cx="50%"
          cy="50%"
          innerRadius={donut ? '55%' : 0}
          outerRadius="80%"
          strokeWidth={2}
          stroke="hsl(var(--background))"
        >
          {data.map((_: any, i: number) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
        </Pie>
        <Tooltip content={<ChartTooltip />} />
        {showLegend && (
          <Legend
            layout="vertical"
            align="right"
            verticalAlign="middle"
            iconType="circle"
            iconSize={8}
            wrapperStyle={{ fontSize: '11px', lineHeight: '20px' }}
          />
        )}
      </PieChart>
    </ResponsiveContainer>
  );
}

// ─── Area Chart ──────────────────────────────────────────────────────────────

interface AreaSeries {
  dataKey: string;
  name: string;
  color: string;
}

interface AppAreaChartProps {
  data: any[];
  xKey: string;
  series: AreaSeries[];
  height?: number;
}

export function AppAreaChart({ data, xKey, series, height = 280 }: AppAreaChartProps) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 5, right: 5, bottom: 5, left: 5 }}>
        <defs>
          {series.map(s => (
            <linearGradient key={s.dataKey} id={`area-${s.dataKey}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={s.color} stopOpacity={0.2} />
              <stop offset="95%" stopColor={s.color} stopOpacity={0} />
            </linearGradient>
          ))}
        </defs>
        <XAxis dataKey={xKey} tick={axisStyle} axisLine={false} tickLine={false} />
        <YAxis tick={axisStyle} axisLine={false} tickLine={false} tickFormatter={v => `₹${(v/1000).toFixed(0)}K`} />
        <Tooltip content={<ChartTooltip />} />
        <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: '11px' }} />
        {series.map(s => (
          <Area key={s.dataKey} type="monotone" dataKey={s.dataKey} name={s.name} stroke={s.color} fill={`url(#area-${s.dataKey})`} strokeWidth={2} />
        ))}
      </AreaChart>
    </ResponsiveContainer>
  );
}

export { COLORS, ChartTooltip };
export { CategoryLegend } from './CategoryLegend';
export { StatCard } from './StatCard';
export { ProgressList } from './ProgressList';
