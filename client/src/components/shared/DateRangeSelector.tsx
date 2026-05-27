import { useState } from 'react';
import { Calendar, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';

export interface DateRange {
  from?: string;
  to?: string;
}

interface Preset {
  value: string;
  label: string;
}

const presets: Preset[] = [
  { value: 'this-month', label: 'This Month' },
  { value: 'last-month', label: 'Last Month' },
  { value: '90-days', label: '90 Days' },
  { value: '6-months', label: '6 Months' },
  { value: 'this-year', label: 'This Year' },
  { value: 'all', label: 'All Time' },
];

interface DateRangeSelectorProps {
  value: string;
  onChange: (range: string) => void;
  customFrom: string;
  customTo: string;
  onCustomFromChange: (val: string) => void;
  onCustomToChange: (val: string) => void;
}

export function DateRangeSelector({ value, onChange, customFrom, customTo, onCustomFromChange, onCustomToChange }: DateRangeSelectorProps) {
  const [showCustom, setShowCustom] = useState(value === 'custom');

  const handlePreset = (preset: string) => {
    setShowCustom(false);
    onChange(preset);
  };

  const handleCustomClick = () => {
    setShowCustom(true);
    onChange('custom');
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 flex-wrap">
        {/* Preset Pills - scrollable on mobile */}
        <div className="flex items-center gap-1 rounded-lg border bg-muted/50 p-1 overflow-x-auto scrollbar-hide max-w-full">
          {presets.map(preset => (
            <button
              key={preset.value}
              onClick={() => handlePreset(preset.value)}
              className={cn(
                'rounded-md px-3 py-1.5 text-xs font-medium transition-all',
                value === preset.value
                  ? 'bg-background text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              {preset.label}
            </button>
          ))}
          <button
            onClick={handleCustomClick}
            className={cn(
              'flex items-center gap-1 rounded-md px-3 py-1.5 text-xs font-medium transition-all',
              value === 'custom'
                ? 'bg-background text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            <Calendar className="h-3 w-3" />
            Custom
          </button>
        </div>
      </div>

      {/* Custom Date Picker */}
      <AnimatePresence>
        {showCustom && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="flex items-center gap-3 rounded-lg border bg-card p-3">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
                <div className="space-y-1 flex-1">
                  <label className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">Start Date</label>
                  <input
                    type="date"
                    value={customFrom}
                    onChange={e => onCustomFromChange(e.target.value)}
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
                  />
                </div>
                <ChevronDown className="h-4 w-4 text-muted-foreground rotate-[-90deg] hidden sm:block mt-5" />
                <div className="space-y-1 flex-1">
                  <label className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">End Date</label>
                  <input
                    type="date"
                    value={customTo}
                    onChange={e => onCustomToChange(e.target.value)}
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
                  />
                </div>
              </div>
              {customFrom && customTo && (
                <div className="text-xs text-muted-foreground mt-5 whitespace-nowrap">
                  {daysBetween(customFrom, customTo)} days
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function daysBetween(from: string, to: string): number {
  return Math.max(1, Math.ceil((new Date(to).getTime() - new Date(from).getTime()) / (1000 * 60 * 60 * 24)));
}
