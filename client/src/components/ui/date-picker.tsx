import * as React from 'react';
import { useState, useRef, useEffect } from 'react';
import { cn } from '@/lib/utils';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface DatePickerProps {
  label?: string;
  value?: string;
  onChange?: (value: string) => void;
  error?: string;
  placeholder?: string;
  className?: string;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

const DatePicker = React.forwardRef<HTMLDivElement, DatePickerProps>(
  ({ label, value, onChange, error, placeholder = 'Select date', className }, _ref) => {
    const [open, setOpen] = useState(false);
    const [viewDate, setViewDate] = useState(() => value ? new Date(value) : new Date());
    const containerRef = useRef<HTMLDivElement>(null);

    const selectedDate = value ? new Date(value) : null;

    useEffect(() => {
      const handleClickOutside = (e: MouseEvent) => {
        if (containerRef.current && !containerRef.current.contains(e.target as Node)) setOpen(false);
      };
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const days: (number | null)[] = [];
    for (let i = 0; i < firstDay; i++) days.push(null);
    for (let i = 1; i <= daysInMonth; i++) days.push(i);

    const handleSelect = (day: number) => {
      const date = new Date(year, month, day);
      const formatted = date.toISOString().split('T')[0];
      onChange?.(formatted);
      setOpen(false);
    };

    const prevMonth = () => setViewDate(new Date(year, month - 1, 1));
    const nextMonth = () => setViewDate(new Date(year, month + 1, 1));

    const isSelected = (day: number) => {
      if (!selectedDate) return false;
      return selectedDate.getFullYear() === year && selectedDate.getMonth() === month && selectedDate.getDate() === day;
    };

    const isToday = (day: number) => {
      return today.getFullYear() === year && today.getMonth() === month && today.getDate() === day;
    };

    const displayValue = selectedDate
      ? selectedDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
      : '';

    return (
      <div ref={containerRef} className={cn('relative', className)}>
        {label && <label className="text-xs font-medium text-muted-foreground mb-1 block">{label}</label>}

        {/* Trigger */}
        <button
          type="button"
          onClick={() => setOpen(!open)}
          className={cn(
            'flex h-9 w-full items-center justify-between rounded-md border bg-background px-3 text-sm transition-colors',
            'hover:border-ring focus:outline-none focus:ring-1 focus:ring-ring',
            error ? 'border-destructive' : 'border-input',
            !displayValue && 'text-muted-foreground'
          )}
        >
          <span>{displayValue || placeholder}</span>
          <Calendar className="h-4 w-4 text-muted-foreground" />
        </button>

        {error && <p className="text-xs text-destructive mt-1">{error}</p>}

        {/* Calendar Popup */}
        <AnimatePresence>
          {open && (
            <motion.div
              initial={{ opacity: 0, y: -4, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -4, scale: 0.97 }}
              transition={{ duration: 0.15 }}
              className="absolute top-full left-0 z-50 mt-1.5 w-[280px] rounded-xl border bg-card p-4 shadow-xl backdrop-blur-sm"
            >
              {/* Header */}
              <div className="flex items-center justify-between mb-3">
                <button
                  type="button"
                  onClick={prevMonth}
                  className="rounded-lg p-1.5 hover:bg-muted transition-colors"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="text-sm font-semibold">
                  {MONTHS[month]} {year}
                </span>
                <button
                  type="button"
                  onClick={nextMonth}
                  className="rounded-lg p-1.5 hover:bg-muted transition-colors"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              {/* Day Headers */}
              <div className="grid grid-cols-7 mb-1">
                {DAYS.map(d => (
                  <div key={d} className="text-center text-[11px] font-medium text-muted-foreground py-1">
                    {d}
                  </div>
                ))}
              </div>

              {/* Days Grid */}
              <div className="grid grid-cols-7 gap-0.5">
                {days.map((day, i) => (
                  <div key={i} className="aspect-square flex items-center justify-center">
                    {day && (
                      <button
                        type="button"
                        onClick={() => handleSelect(day)}
                        className={cn(
                          'h-8 w-8 rounded-lg text-sm font-medium transition-all',
                          'hover:bg-accent hover:text-accent-foreground',
                          isSelected(day) && 'bg-primary text-primary-foreground hover:bg-primary/90',
                          isToday(day) && !isSelected(day) && 'border border-primary/50 text-primary',
                        )}
                      >
                        {day}
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {/* Footer */}
              <div className="mt-3 pt-3 border-t flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => { const t = new Date().toISOString().split('T')[0]; onChange?.(t); setOpen(false); }}
                  className="text-xs text-primary font-medium hover:underline"
                >
                  Today
                </button>
                {value && (
                  <button
                    type="button"
                    onClick={() => { onChange?.(''); setOpen(false); }}
                    className="text-xs text-muted-foreground hover:text-foreground"
                  >
                    Clear
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }
);
DatePicker.displayName = 'DatePicker';

export { DatePicker };
