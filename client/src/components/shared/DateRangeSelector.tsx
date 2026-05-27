import { useState } from 'react';
import { Calendar } from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';
import { DatePicker } from '@/components/ui/date-picker';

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
            className=""
          >
            <div className="flex items-center gap-3 rounded-lg border bg-card p-3">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-3 flex-1">
                <DatePicker
                  label="Start Date"
                  value={customFrom}
                  onChange={onCustomFromChange}
                  placeholder="Pick start"
                  className="flex-1"
                />
                <DatePicker
                  label="End Date"
                  value={customTo}
                  onChange={onCustomToChange}
                  placeholder="Pick end"
                  className="flex-1"
                />
              </div>
              {customFrom && customTo && (
                <div className="text-xs text-muted-foreground sm:mt-6 whitespace-nowrap">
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
