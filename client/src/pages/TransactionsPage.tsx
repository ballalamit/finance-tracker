import { useState } from 'react';
import { useGetTransactionsQuery, useGetAccountsQuery, useGetCategoriesQuery, useUpdateCategoryMutation } from '@/services/api';
import { useToast } from '@/components/shared/Toast';
import { EmptyState } from '@/components/shared/EmptyState';
import { Card, CardHeader, CardTitle, CardContent, Input, Button, Select, DatePicker, DataTable, type Column, type SelectOption } from '@/components/ui';
import { Search, Download, X, Receipt } from '@/components/icons';
import { formatCurrency } from '@/utils/format';

export default function TransactionsPage() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [search, setSearch] = useState('');
  const [account, setAccount] = useState('');
  const [category, setCategory] = useState('');
  const [type, setType] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [dateError, setDateError] = useState('');

  const { data, isLoading } = useGetTransactionsQuery({ page, limit: pageSize, search, account, category, type, from, to });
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

  const hasFilters = search || account || category || type || from || to;

  const accountOptions: SelectOption[] = accounts.map((a: any) => ({ value: a._id, label: a.name }));
  const categoryOptions: SelectOption[] = categories.map((c: any) => ({ value: c.name, label: c.name }));
  const typeOptions: SelectOption[] = [{ value: 'debit', label: 'Debit' }, { value: 'credit', label: 'Credit' }];

  const handleDateChange = (field: 'from' | 'to', value: string) => {
    if (field === 'from') {
      setFrom(value);
      if (to && value > to) { setDateError('Start date cannot be after end date'); return; }
    } else {
      setTo(value);
      if (from && value < from) { setDateError('End date cannot be before start date'); return; }
    }
    setDateError('');
    setPage(1);
  };

  const clearFilters = () => {
    setSearch(''); setAccount(''); setCategory(''); setType(''); setFrom(''); setTo(''); setDateError(''); setPage(1);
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
    const headers = 'Date,Merchant,Description,Amount,Type,Category,Account\n';
    const rows = transactions.map((t: any) =>
      `${new Date(t.date).toLocaleDateString('en-IN')},"${t.merchant}","${t.description}",${t.amount},${t.type},${t.category},${t.accountId?.name || ''}`
    ).join('\n');
    const blob = new Blob([headers + rows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'transactions.csv'; a.click();
    toast('CSV exported', 'success');
  };

  const columns: Column<any>[] = [
    {
      key: 'date', header: 'Date', sortable: true, width: '110px', filterable: false,
      render: (t) => <span className="whitespace-nowrap text-muted-foreground">{new Date(t.date).toLocaleDateString('en-IN')}</span>
    },
    {
      key: 'merchant', header: 'Merchant', sortable: true,
      render: (t) => (
        <div>
          <p className="font-medium">{t.merchant}</p>
          {t.description !== t.merchant && <p className="text-xs text-muted-foreground truncate max-w-[200px]">{t.description}</p>}
        </div>
      )
    },
    {
      key: 'amount', header: 'Amount', sortable: true, align: 'right', width: '130px',
      render: (t) => (
        <span className={`font-semibold ${t.type === 'debit' ? 'text-destructive' : 'text-green-500'}`}>
          {t.type === 'debit' ? '−' : '+'}{formatCurrency(t.amount)}
        </span>
      )
    },
    {
      key: 'category', header: 'Category', width: '160px',
      render: (t) => (
        <Select
          options={categoryOptions}
          value={t.category}
          onChange={(val) => handleCategoryUpdate(t._id, val)}
          className="h-7 text-xs"
        />
      )
    },
    {
      key: 'account', header: 'Account', hideable: true, width: '140px',
      render: (t) => <span className="text-xs text-muted-foreground">{t.accountId?.name}</span>
    },
  ];

  return (
    <div className="space-y-6">
      {/* Filters */}
      <Card>
        <CardContent className="p-4 space-y-3">
          <div className="flex flex-wrap gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search merchant or description..." value={search} onChange={e => { setSearch((e.target as HTMLInputElement).value); setPage(1); }} className="pl-9" />
            </div>
            <Select options={accountOptions} placeholder="All Accounts" value={account} onChange={v => { setAccount(v); setPage(1); }} />
            <Select options={categoryOptions} placeholder="All Categories" value={category} onChange={v => { setCategory(v); setPage(1); }} />
            <Select options={typeOptions} placeholder="All Types" value={type} onChange={v => { setType(v); setPage(1); }} />
          </div>
          <div className="flex flex-wrap items-end gap-3">
            <DatePicker label="From" value={from} onChange={v => handleDateChange('from', v)} error={dateError && from ? dateError : undefined} />
            <DatePicker label="To" value={to} onChange={v => handleDateChange('to', v)} error={dateError && to ? dateError : undefined} />
            {hasFilters && (
              <Button variant="ghost" size="sm" onClick={clearFilters} className="gap-1 mb-0.5">
                <X className="h-3 w-3" /> Clear all
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Summary */}
      {total > 0 && (
        <div className="grid gap-4 grid-cols-3">
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-xs text-muted-foreground">Total Spent{hasFilters ? ' (filtered)' : ''}</p>
              <p className="text-lg font-bold text-destructive">{formatCurrency(summary.totalDebit)}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-xs text-muted-foreground">Total Received{hasFilters ? ' (filtered)' : ''}</p>
              <p className="text-lg font-bold text-green-500">{formatCurrency(summary.totalCredit)}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-xs text-muted-foreground">Net{hasFilters ? ' (filtered)' : ''}</p>
              <p className={`text-lg font-bold ${summary.net >= 0 ? 'text-green-500' : 'text-destructive'}`}>
                {summary.net >= 0 ? '+' : '−'}{formatCurrency(Math.abs(summary.net))}
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Table */}
      <Card>
        <CardHeader>
          <CardTitle>Transactions</CardTitle>
        </CardHeader>
        <CardContent>
          <DataTable
            columns={columns}
            data={transactions}
            isLoading={isLoading}
            page={page}
            totalPages={totalPages}
            total={total}
            onPageChange={setPage}
            pageSize={pageSize}
            onPageSizeChange={(size) => { setPageSize(size); setPage(1); }}
            rowKey={(t) => t._id}
            showColumnToggle
            showInlineFilters={false}
            compact
            headerActions={
              <Button variant="outline" size="sm" onClick={exportCSV} className="gap-1.5">
                <Download className="h-3.5 w-3.5" /> Export
              </Button>
            }
            emptyState={
              <EmptyState
                icon={Receipt}
                title="No transactions found"
                description={hasFilters ? 'Try adjusting your filters' : 'Upload a statement to see transactions'}
                action={hasFilters ? { label: 'Clear Filters', onClick: clearFilters } : undefined}
              />
            }
          />
        </CardContent>
      </Card>
    </div>
  );
}
