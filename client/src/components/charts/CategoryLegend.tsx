import { COLORS } from '@/components/charts';
import { formatCurrency } from '@/utils/format';

interface CategoryItem {
  _id: string;
  total: number;
  count?: number;
}

interface CategoryLegendProps {
  data: CategoryItem[];
  maxItems?: number;
  showPercent?: boolean;
  showCount?: boolean;
}

export function CategoryLegend({ data, maxItems = 6, showPercent = true, showCount = false }: CategoryLegendProps) {
  const totalSpend = data.reduce((sum, cat) => sum + cat.total, 0);

  return (
    <div className="space-y-2">
      {data.slice(0, maxItems).map((c, i) => {
        const percent = totalSpend > 0 ? ((c.total / totalSpend) * 100).toFixed(1) : '0';
        return (
          <div key={c._id} className="flex items-center gap-2 text-xs">
            <div className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
            <span className="flex-1 truncate">{c._id}</span>
            {showCount && c.count && <span className="text-muted-foreground shrink-0">{c.count}x</span>}
            <span className="font-medium shrink-0">{formatCurrency(c.total)}</span>
            {showPercent && <span className="text-muted-foreground shrink-0 w-10 text-right">{percent}%</span>}
          </div>
        );
      })}
    </div>
  );
}
