import { useState, ReactNode, useMemo } from 'react';
import { ChevronLeft, ChevronRight, ArrowUpDown, ArrowUp, ArrowDown, Columns, Filter, X } from 'lucide-react';
import { Button } from './button';
import { Input } from './input';
import { Skeleton } from './skeleton';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';

export interface Column<T> {
  key: string;
  header: string;
  sortable?: boolean;
  filterable?: boolean;
  hideable?: boolean;
  className?: string;
  headerClassName?: string;
  width?: string;
  align?: 'left' | 'center' | 'right';
  render?: (row: T, index: number) => ReactNode;
}

interface FilterState {
  [key: string]: string;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  isLoading?: boolean;
  page?: number;
  totalPages?: number;
  total?: number;
  onPageChange?: (page: number) => void;
  onSort?: (key: string, direction: 'asc' | 'desc') => void;
  emptyState?: ReactNode;
  rowKey?: (row: T) => string;
  onRowClick?: (row: T) => void;
  stickyHeader?: boolean;
  striped?: boolean;
  compact?: boolean;
  showColumnToggle?: boolean;
  showInlineFilters?: boolean;
  pageSize?: number;
  pageSizeOptions?: number[];
  onPageSizeChange?: (size: number) => void;
  headerActions?: ReactNode;
}

export function DataTable<T>({
  columns,
  data,
  isLoading,
  page = 1,
  totalPages = 1,
  total,
  onPageChange,
  onSort,
  emptyState,
  rowKey,
  onRowClick,
  stickyHeader = false,
  striped = false,
  compact = false,
  showColumnToggle = true,
  showInlineFilters = false,
  pageSize = 20,
  pageSizeOptions = [10, 20, 50, 100],
  onPageSizeChange,
  headerActions,
}: DataTableProps<T>) {
  const [sortKey, setSortKey] = useState('');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [hiddenColumns, setHiddenColumns] = useState<Set<string>>(new Set());
  const [showColMenu, setShowColMenu] = useState(false);
  const [inlineFilters, setInlineFilters] = useState<FilterState>({});
  const [showFilters, setShowFilters] = useState(showInlineFilters);

  const visibleColumns = useMemo(
    () => columns.filter(col => !hiddenColumns.has(col.key)),
    [columns, hiddenColumns]
  );

  const filteredData = useMemo(() => {
    if (Object.keys(inlineFilters).every(k => !inlineFilters[k])) return data;
    return data.filter(row =>
      Object.entries(inlineFilters).every(([key, value]) => {
        if (!value) return true;
        const cellValue = String((row as any)[key] || '').toLowerCase();
        return cellValue.includes(value.toLowerCase());
      })
    );
  }, [data, inlineFilters]);

  const handleSort = (key: string) => {
    const dir = sortKey === key && sortDir === 'asc' ? 'desc' : 'asc';
    setSortKey(key);
    setSortDir(dir);
    onSort?.(key, dir);
  };

  const toggleColumn = (key: string) => {
    setHiddenColumns(prev => {
      const next = new Set(prev);
      next.has(key) ? next.delete(key) : next.add(key);
      return next;
    });
  };

  const clearInlineFilters = () => setInlineFilters({});
  const hasInlineFilters = Object.values(inlineFilters).some(v => v);

  const cellPadding = compact ? 'px-3 py-2' : 'px-4 py-3';

  if (isLoading) {
    return (
      <div className="space-y-2">
        <Skeleton className="h-10 w-full" />
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className={compact ? 'h-10' : 'h-12'} />
        ))}
      </div>
    );
  }

  if (filteredData.length === 0 && data.length === 0) {
    return <>{emptyState || <p className="text-center text-muted-foreground py-12">No data found</p>}</>;
  }

  return (
    <div className="space-y-3">
      {/* Toolbar */}
      {(showColumnToggle || headerActions) && (
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {showColumnToggle && (
              <div className="relative">
                <Button variant="outline" size="sm" onClick={() => setShowColMenu(!showColMenu)} className="gap-1.5">
                  <Columns className="h-3.5 w-3.5" /> Columns
                </Button>
                <AnimatePresence>
                  {showColMenu && (
                    <motion.div
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      className="absolute left-0 top-full mt-1 z-20 w-48 rounded-lg border bg-card p-2 shadow-lg"
                    >
                      {columns.filter(c => c.hideable !== false).map(col => (
                        <label key={col.key} className="flex items-center gap-2 rounded px-2 py-1.5 text-sm hover:bg-muted cursor-pointer">
                          <input
                            type="checkbox"
                            checked={!hiddenColumns.has(col.key)}
                            onChange={() => toggleColumn(col.key)}
                            className="rounded border-input"
                          />
                          {col.header}
                        </label>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}
            <Button
              variant={showFilters ? 'secondary' : 'outline'}
              size="sm"
              onClick={() => setShowFilters(!showFilters)}
              className="gap-1.5"
            >
              <Filter className="h-3.5 w-3.5" /> Filters
              {hasInlineFilters && <span className="ml-1 rounded-full bg-primary text-primary-foreground px-1.5 text-xs">!</span>}
            </Button>
            {hasInlineFilters && (
              <Button variant="ghost" size="sm" onClick={clearInlineFilters} className="gap-1 text-xs">
                <X className="h-3 w-3" /> Clear
              </Button>
            )}
          </div>
          <div className="flex items-center gap-2">
            {headerActions}
            {total !== undefined && <span className="text-xs text-muted-foreground">{total} results</span>}
          </div>
        </div>
      )}

      {/* Table */}
      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full text-sm">
          <thead className={cn(stickyHeader && 'sticky top-0 z-10')}>
            {/* Header Row */}
            <tr className="border-b bg-muted/50">
              {visibleColumns.map(col => (
                <th
                  key={col.key}
                  style={col.width ? { width: col.width } : undefined}
                  className={cn(
                    cellPadding,
                    'font-medium text-muted-foreground',
                    col.align === 'right' && 'text-right',
                    col.align === 'center' && 'text-center',
                    col.headerClassName
                  )}
                >
                  {col.sortable ? (
                    <button
                      onClick={() => handleSort(col.key)}
                      className="flex items-center gap-1 hover:text-foreground transition-colors"
                    >
                      {col.header}
                      {sortKey === col.key
                        ? (sortDir === 'asc' ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />)
                        : <ArrowUpDown className="h-3 w-3 opacity-40" />}
                    </button>
                  ) : (
                    col.header
                  )}
                </th>
              ))}
            </tr>

            {/* Inline Filter Row */}
            {showFilters && (
              <tr className="border-b bg-muted/30">
                {visibleColumns.map(col => (
                  <th key={`filter-${col.key}`} className="px-2 py-1.5">
                    {col.filterable !== false ? (
                      <Input
                        placeholder={`Filter...`}
                        value={inlineFilters[col.key] || ''}
                        onChange={e => setInlineFilters(prev => ({ ...prev, [col.key]: (e.target as HTMLInputElement).value }))}
                        className="h-7 text-xs"
                      />
                    ) : null}
                  </th>
                ))}
              </tr>
            )}
          </thead>

          <tbody>
            {filteredData.map((row, i) => (
              <motion.tr
                key={rowKey ? rowKey(row) : i}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: i * 0.02 }}
                onClick={() => onRowClick?.(row)}
                className={cn(
                  'border-b transition-colors',
                  onRowClick && 'cursor-pointer',
                  striped && i % 2 === 1 && 'bg-muted/30',
                  'hover:bg-muted/50'
                )}
              >
                {visibleColumns.map(col => (
                  <td
                    key={col.key}
                    className={cn(
                      cellPadding,
                      col.align === 'right' && 'text-right',
                      col.align === 'center' && 'text-center',
                      col.className
                    )}
                  >
                    {col.render ? col.render(row, i) : (row as any)[col.key]}
                  </td>
                ))}
              </motion.tr>
            ))}

            {/* Inline filtered empty */}
            {filteredData.length === 0 && data.length > 0 && (
              <tr>
                <td colSpan={visibleColumns.length} className="py-8 text-center text-muted-foreground">
                  No rows match inline filters
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Footer: Pagination + Page Size */}
      {(totalPages > 1 || onPageSizeChange) && (
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {onPageSizeChange && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <span>Rows:</span>
                <select
                  value={pageSize}
                  onChange={e => onPageSizeChange(Number(e.target.value))}
                  className="rounded border border-input bg-background px-2 py-1 text-xs"
                >
                  {pageSizeOptions.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            )}
            <span className="text-sm text-muted-foreground">
              Page {page} of {totalPages}
            </span>
          </div>
          <div className="flex gap-1">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => onPageChange?.(1)} className="px-2">
              ««
            </Button>
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => onPageChange?.(page - 1)}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => onPageChange?.(page + 1)}>
              <ChevronRight className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => onPageChange?.(totalPages)} className="px-2">
              »»
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
