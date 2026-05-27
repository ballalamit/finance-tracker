import { motion } from 'framer-motion';
import { COLORS } from '@/components/charts';
import { formatCurrency } from '@/utils/format';

interface ProgressItem {
  _id: string;
  total: number;
  count?: number;
}

interface ProgressListProps {
  data: ProgressItem[];
  showCount?: boolean;
}

export function ProgressList({ data, showCount = true }: ProgressListProps) {
  const maxTotal = data[0]?.total || 1;

  return (
    <div className="space-y-3">
      {data.map((item, i) => {
        const percent = Math.round((item.total / maxTotal) * 100);
        return (
          <div key={item._id} className="space-y-1">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium truncate">{item._id}</span>
              <span className="text-muted-foreground shrink-0 ml-2">
                {formatCurrency(item.total)}{showCount && item.count ? ` (${item.count})` : ''}
              </span>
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
  );
}
