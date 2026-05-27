import { ReactNode } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

const colorMap: Record<string, string> = {
  blue: 'bg-blue-100 dark:bg-blue-900/30 text-blue-600',
  red: 'bg-red-100 dark:bg-red-900/30 text-red-600',
  green: 'bg-green-100 dark:bg-green-900/30 text-green-600',
  orange: 'bg-orange-100 dark:bg-orange-900/30 text-orange-600',
  purple: 'bg-purple-100 dark:bg-purple-900/30 text-purple-600',
};

interface StatCardProps {
  title: string;
  value: string;
  subtitle?: string;
  icon?: ReactNode;
  color?: keyof typeof colorMap;
  delay?: number;
}

export function StatCard({ title, value, subtitle, icon, color = 'blue', delay = 0 }: StatCardProps) {
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay }}>
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs text-muted-foreground">{title}</p>
            {icon && <div className={cn('rounded-full p-1.5', colorMap[color])}>{icon}</div>}
          </div>
          <p className="text-xl font-bold truncate">{value}</p>
          {subtitle && <p className="text-[11px] text-muted-foreground mt-0.5">{subtitle}</p>}
        </CardContent>
      </Card>
    </motion.div>
  );
}
