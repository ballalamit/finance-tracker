import { useState } from 'react';
import { useGetTransactionsQuery, useGetAccountsQuery, useGetCategoriesQuery, useUpdateCategoryMutation } from '@/services/api';
import { useToast } from '@/components/shared/Toast';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Search, ChevronLeft, ChevronRight, Download, Receipt, X } from 'lucide-react';

export default function TransactionsPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [account, setAccount] = useState('');
  const [category, setCategory] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [dateError, setDateError] = useState('');

  const { data, isLoading } = useGetTransactionsQuery({ page, limit: 20, search, account, category, from, to });
  const { data: accountsData } = useGetAccountsQuery(undefined);
  const { data: categoriesData } = useGetCategoriesQuery(undefined);
  const [updateCategory] = useUpdateCategoryMutation();
  const { toast } = useToast();

  const transactions = data?.data?.transactions || [];
  const totalPages = data?.data?.totalPages || 1;
  const total = data?.data?.total || 0;
  const accounts = accountsData?.data || [];
  const categories = categoriesData?.data || [];

  const hasFilters = search || account || category || from || to;

  const handleDateChange = (type: 'from' | 'to', value: string) => {
    if (type === 'from') {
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
    setSearch(''); setAccount(''); setCategory(''); setFrom(''); setTo(''); setDateError(''); setPage(1);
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

  return (
    <div className="space-y-6">
      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search merchant..." value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} className="pl-9" />
            </div>
            <select value={account} onChange={e => { setAccount(e.target.value); setPage(1); }} className="rounded-md border border-input bg-background px-3 py-2 text-sm">
              <option value="">All Accounts</option>
              {accounts.map((a: any) => <option key={a._id} value={a._id}>{a.name}</option>)}
            </select>
            <select value={category} onChange={e => { setCategory(e.target.value); setPage(1); }} className="rounded-md border border-input bg-background px-3 py-2 text-sm">
              <option value="">All Categories</option>
              {categories.map((c: any) => <option key={c._id} value={c.name}>{c.name}</option>)}
            </select>
            <Input type="date" value={from} onChange={e => handleDateChange('from', e.target.value)} className="w-auto" />
            <Input type="date" value={to} onChange={e => handleDateChange('to', e.target.value)} className="w-auto" />
            <Button variant="outline" size="sm" onClick={exportCSV}><Download className="mr-1 h-4 w-4" /> CSV</Button>
            {hasFilters && (
              <Button variant="ghost" size="sm" onClick={clearFilters}><X className="mr-1 h-3 w-3" /> Clear</Button>
            )}
          </div>
          {dateError && <p className="text-xs text-destructive mt-2">{dateError}</p>}
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardHeader><CardTitle>Transactions ({total})</CardTitle></CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">{[1,2,3,4,5].map(i => <Skeleton key={i} className="h-12" />)}</div>
          ) : transactions.length === 0 ? (
            <div className="flex flex-col items-center py-12 text-center">
              <Receipt className="h-10 w-10 text-muted-foreground mb-3" />
              <p className="font-medium">No transactions found</p>
              <p className="text-sm text-muted-foreground mt-1">
                {hasFilters ? 'Try adjusting your filters' : 'Upload a statement to see transactions'}
              </p>
              {hasFilters && <Button variant="outline" size="sm" className="mt-3" onClick={clearFilters}>Clear Filters</Button>}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left">
                    <th className="p-3 font-medium text-muted-foreground">Date</th>
                    <th className="p-3 font-medium text-muted-foreground">Merchant</th>
                    <th className="p-3 font-medium text-muted-foreground">Amount</th>
                    <th className="p-3 font-medium text-muted-foreground">Category</th>
                    <th className="p-3 font-medium text-muted-foreground">Account</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((t: any) => (
                    <tr key={t._id} className="border-b hover:bg-muted/50 transition-colors">
                      <td className="p-3 whitespace-nowrap">{new Date(t.date).toLocaleDateString('en-IN')}</td>
                      <td className="p-3 font-medium">{t.merchant}</td>
                      <td className={`p-3 font-semibold whitespace-nowrap ${t.type === 'debit' ? 'text-destructive' : 'text-green-500'}`}>
                        {t.type === 'debit' ? '-' : '+'}₹{t.amount.toLocaleString('en-IN')}
                      </td>
                      <td className="p-3">
                        <select
                          value={t.category}
                          onChange={e => handleCategoryUpdate(t._id, e.target.value)}
                          className="rounded border bg-transparent px-2 py-1 text-xs"
                        >
                          {categories.map((c: any) => <option key={c._id} value={c.name}>{c.name}</option>)}
                        </select>
                      </td>
                      <td className="p-3 text-muted-foreground text-xs">{t.accountId?.name}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="mt-4 flex items-center justify-between">
              <p className="text-sm text-muted-foreground">Page {page} of {totalPages}</p>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
