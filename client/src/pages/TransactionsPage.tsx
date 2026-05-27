import { useState } from 'react';
import { useGetTransactionsQuery, useGetAccountsQuery, useGetCategoriesQuery, useUpdateCategoryMutation } from '@/services/api';
import { useToast } from '@/components/shared/Toast';
import { EmptyState } from '@/components/shared/EmptyState';
import { Card, CardContent, Button, Select, DataTable, DatePicker, Skeleton, type Column, type SelectOption } from '@/components/ui';
import { Search, Download, X, Receipt, Filter, TrendingDown, TrendingUp } from '@/components/icons';
import { formatCurrency } from '@/utils/format';
import { Input } from '@/components/ui/input';
import { motion, AnimatePresence } from 'framer-motion';

export default function TransactionsPage() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [search, setSearch] = useState('');
  const [account, setAccount] = useState('');
  const [category, setCategory] = useState('');
  const [type, setType] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [sort, setSort] = useState('-date');

  const { data, isLoading } = useGetTransactionsQuery({ page, limit: pageSize, search, account, category, type, from, to, sort });
  const { data: accountsData } = useGetAccountsQuery(undefined);
  const { data: categoriesData } = useGetCategoriesQuery(undefined);
  const [updateCategory] = useUpdateCategoryMutation();
  const { toast } = useToast();

  const transactions = data?.data?.transactions || [];
  const totalPages = data?.data?.totalPages || 1;
  const total = data?.data?.total || 0;
  const summary = data?.data?.summary || { totalDebit: 0, totalCredit: 0, net: 0 };
  const accounts = accountsData?.data || [];
  const categories = categoriesData?.data || [];

  const activeFilterCount = [account, category, type, from, to].filter(Boolean).length;

  const accountOptions: SelectOption[] = accounts.map((a: any) => ({ value: a._id, label: a.name }));
  const categoryOptions: SelectOption[] = categories.map((c: any) => ({ value: c.name, label: c.name }));
  const typeOptions: SelectOption[] = [{ value: 'debit', label: 'Expenses' }, { value: 'credit', label: 'Income' }];

  const clearFilters = () => {
    setAccount(''); setCategory(''); setType(''); setFrom(''); setTo(''); setPage(1);
  };

  const handleCategoryUpdate = async (id: string, newCategory: string) => {
    try {
      await updateCategory({ id, category: newCategory }).unwrap();
      toast('Category updated', 'success');
    } catch {
      toast('Failed to update category', 'error');
    }
  };

  const exportCSV = () => {
    if (transactions.length === 0) { toast('No transactions to export', 'error'); return; }
    const headers = 'Date,Merchant,Amount,Type,Category,Account\n';
    const rows = transactions.map((t: any) =>
      `${new Date(t.date).toLocaleDateString('en-IN')},"${t.merchant}",${t.amount},${t.type},${t.category},${t.accountId?.name || ''}`
    ).join('\n');
    const blob = new Blob([headers + rows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'transactions.csv'; a.click();
    toast('CSV exported', 'success');
  };

  const columns: Column<any>[] = [
    {
      key: 'info', header: 'Transaction', sortable: true, filterable: false,
      render: (t) => (
        <div className="flex items-center gap-3">
          <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${t.type === 'debit' ? 'bg-red-100 dark:bg-red-900/30' : 'bg-green-100 dark:bg-green-900/30'}`}>
            {t.type === 'debit' ? <TrendingDown className="h-3.5 w-3.5 text-red-500" /> : <TrendingUp className="h-3.5 w-3.5 text-green-500" />}
          </div>
          <div className="min-w-0">
            <p className="font-medium truncate">{t.merchant}</p>
            <p className="text-xs text-muted-foreground">{new Date(t.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })} • {t.accountId?.name || ''}</p>
          </div>
        </div>
      )
    },
    {
      key: 'category', header: 'Category', filterable: false, width: '150px',
      render: (t) => (
        <Select
          options={categoryOptions}
          value={t.category}
          onChange={(val) => handleCategoryUpdate(t._id, val)}
          className="h-7 text-xs w-[140px]"
        />
      )
    },
    {
      key: 'amount', header: 'Amount', sortable: true, align: 'right', width: '120px', filterable: false,
      render: (t) => (
        <span className={`font-semibold tabular-nums ${t.type === 'debit' ? 'text-destructive' : 'text-green-500'}`}>
          {t.type === 'debit' ? '−' : '+'}{formatCurrency(t.amount)}
        </span>
      )
    },
  ];

  return (
    <div className="space-y-4">
      {/* Header: Search + Actions */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search transactions..."
            value={search}
            onChange={e => { setSearch((e.target as HTMLInputElement).value); setPage(1); }}
            className="pl-9"
          />
        </div>
        <Button
          variant={showFilters ? 'secondary' : 'outline'}
          size="sm"
          onClick={() => setShowFilters(!showFilters)}
          className="gap-1.5 shrink-0"
        >
          <Filter className="h-3.5 w-3.5" />
          Filters
          {activeFilterCount > 0 && (
            <span className="ml-1 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[10px] text-primary-foreground">{activeFilterCount}</span>
          )}
        </Button>
        <Button variant="outline" size="sm" onClick={exportCSV} className="gap-1.5 shrink-0">
          <Download className="h-3.5 w-3.5" /> Export
        </Button>
      </div>

      {/* Expandable Filters */}
      <AnimatePresence>
        {showFilters && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }}>
            <Card>
              <CardContent className="p-4">
                <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-5">
                  <div>
                    <label className="text-xs font-medium text-muted-foreground mb-1 block">Account</label>
                    <Select options={accountOptions} placeholder="All" value={account} onChange={v => { setAccount(v); setPage(1); }} />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-muted-foreground mb-1 block">Category</label>
                    <Select options={categoryOptions} placeholder="All" value={category} onChange={v => { setCategory(v); setPage(1); }} />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-muted-foreground mb-1 block">Type</label>
                    <Select options={typeOptions} placeholder="All" value={type} onChange={v => { setType(v); setPage(1); }} />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-muted-foreground mb-1 block">From</label>
                    <DatePicker value={from} onChange={v => { setFrom(v); setPage(1); }} placeholder="Start date" />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-muted-foreground mb-1 block">To</label>
                    <DatePicker value={to} onChange={v => { setTo(v); setPage(1); }} placeholder="End date" />
                  </div>
                </div>
                {activeFilterCount > 0 && (
                  <Button variant="ghost" size="sm" onClick={clearFilters} className="mt-3 gap-1 text-xs">
                    <X className="h-3 w-3" /> Clear {activeFilterCount} filter{activeFilterCount > 1 ? 's' : ''}
                  </Button>
                )}
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Summary Strip */}
      {total > 0 && (
        <div className="flex flex-wrap items-center gap-4 sm:gap-6 rounded-lg border bg-card px-4 sm:px-5 py-3">
          <div>
            <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Spent</p>
            <p className="text-sm sm:text-base font-bold text-destructive">{formatCurrency(summary.totalDebit)}</p>
          </div>
          <div className="h-8 w-px bg-border hidden sm:block" />
          <div>
            <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Received</p>
            <p className="text-sm sm:text-base font-bold text-green-500">{formatCurrency(summary.totalCredit)}</p>
          </div>
          <div className="h-8 w-px bg-border hidden sm:block" />
          <div>
            <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Net</p>
            <p className={`text-sm sm:text-base font-bold ${summary.net >= 0 ? 'text-green-500' : 'text-destructive'}`}>
              {summary.net >= 0 ? '+' : '−'}{formatCurrency(Math.abs(summary.net))}
            </p>
          </div>
          <div className="ml-auto text-xs text-muted-foreground hidden sm:block">
            {total} transaction{total !== 1 ? 's' : ''}{activeFilterCount > 0 ? ' (filtered)' : ''}
          </div>
        </div>
      )}

      {/* Transactions */}
      {isLoading ? (
        <div className="space-y-3">{[1,2,3,4,5].map(i => <Skeleton key={i} className="h-16 rounded-lg" />)}</div>
      ) : transactions.length === 0 ? (
        <EmptyState
          icon={Receipt}
          title="No transactions found"
          description={activeFilterCount > 0 || search ? 'Try adjusting your search or filters' : 'Upload a bank statement to see your transactions here'}
          action={activeFilterCount > 0 ? { label: 'Clear Filters', onClick: clearFilters } : undefined}
        />
      ) : (
        <>
          {/* Phone view: Card list */}
          <div className="block sm:hidden space-y-2">
            {transactions.map((t: any) => (
              <div key={t._id} className="flex items-center gap-3 rounded-lg border bg-card p-3">
                <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${t.type === 'debit' ? 'bg-red-100 dark:bg-red-900/30' : 'bg-green-100 dark:bg-green-900/30'}`}>
                  {t.type === 'debit' ? <TrendingDown className="h-4 w-4 text-red-500" /> : <TrendingUp className="h-4 w-4 text-green-500" />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-medium text-sm truncate">{t.merchant}</p>
                    <span className={`font-semibold text-sm whitespace-nowrap ${t.type === 'debit' ? 'text-destructive' : 'text-green-500'}`}>
                      {t.type === 'debit' ? '−' : '+'}{formatCurrency(t.amount)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 mt-0.5">
                    <p className="text-xs text-muted-foreground">
                      {new Date(t.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} • {t.accountId?.name}
                    </p>
                    <Select
                      options={categoryOptions}
                      value={t.category}
                      onChange={(val) => handleCategoryUpdate(t._id, val)}
                      className="h-6 text-[11px] max-w-[130px]"
                    />
                  </div>
                </div>
              </div>
            ))}
            <div className="flex items-center justify-between pt-2">
              <span className="text-xs text-muted-foreground">Page {page} of {totalPages}</span>
              <div className="flex gap-1">
                <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Prev</Button>
                <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Next</Button>
              </div>
            </div>
          </div>

          {/* Desktop view: Table */}
          <div style={{ display: 'none' }} className="sm:!block">
            <DataTable
              columns={columns}
              data={transactions}
              isLoading={false}
              page={page}
              totalPages={totalPages}
              total={total}
              onPageChange={setPage}
              onSort={(key, dir) => {
                const fieldMap: Record<string, string> = { info: 'date', amount: 'amount' };
                const field = fieldMap[key] || key;
                setSort(dir === 'asc' ? field : `-${field}`);
                setPage(1);
              }}
              pageSize={pageSize}
              onPageSizeChange={(size) => { setPageSize(size); setPage(1); }}
              rowKey={(t) => t._id}
              showColumnToggle={false}
              compact
            />
          </div>
        </>
      )}
    </div>
  );
}
