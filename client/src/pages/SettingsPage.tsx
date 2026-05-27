import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useGetCategoriesQuery, useCreateCategoryMutation, useDeleteCategoryMutation, useGetAccountsQuery, useCreateAccountMutation } from '@/services/api';
import { useToast } from '@/components/shared/Toast';
import { toggleTheme } from '@/features/settings/themeSlice';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Moon, Sun, Plus, Trash2 } from 'lucide-react';
import type { RootState } from '@/store';

export default function SettingsPage() {
  const dispatch = useDispatch();
  const { toast } = useToast();
  const { mode } = useSelector((state: RootState) => state.theme);
  const { user } = useSelector((state: RootState) => state.auth);
  const { data: categoriesData } = useGetCategoriesQuery(undefined);
  const { data: accountsData } = useGetAccountsQuery(undefined);
  const [createCategory] = useCreateCategoryMutation();
  const [deleteCategory] = useDeleteCategoryMutation();
  const [createAccount] = useCreateAccountMutation();

  const [newCat, setNewCat] = useState('');
  const [newAccName, setNewAccName] = useState('');
  const [newAccBank, setNewAccBank] = useState('');
  const [newAccType, setNewAccType] = useState<'savings' | 'credit_card' | 'upi'>('savings');
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  const categories = categoriesData?.data || [];
  const accounts = accountsData?.data || [];

  const handleAddCategory = () => {
    if (!newCat.trim()) { toast('Category name is required', 'error'); return; }
    createCategory({ name: newCat.trim() });
    setNewCat('');
    toast('Category added', 'success');
  };

  const handleDeleteCategory = (id: string) => {
    deleteCategory(id);
    setDeleteConfirm(null);
    toast('Category deleted', 'success');
  };

  const handleAddAccount = () => {
    if (!newAccName.trim()) { toast('Account name is required', 'error'); return; }
    if (!newAccBank.trim()) { toast('Bank name is required', 'error'); return; }
    createAccount({ name: newAccName.trim(), bank: newAccBank.trim(), type: newAccType });
    setNewAccName(''); setNewAccBank('');
    toast('Account added', 'success');
  };

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Profile */}
      <Card>
        <CardHeader><CardTitle>Profile</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          <p className="text-sm"><span className="text-muted-foreground">Name:</span> {user?.name}</p>
          <p className="text-sm"><span className="text-muted-foreground">Email:</span> {user?.email}</p>
        </CardContent>
      </Card>

      {/* Theme */}
      <Card>
        <CardHeader><CardTitle>Appearance</CardTitle></CardHeader>
        <CardContent>
          <Button variant="outline" onClick={() => dispatch(toggleTheme())} className="gap-2">
            {mode === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            Switch to {mode === 'dark' ? 'Light' : 'Dark'} Mode
          </Button>
        </CardContent>
      </Card>

      {/* Categories */}
      <Card>
        <CardHeader><CardTitle>Categories</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <div className="flex gap-2">
            <Input placeholder="New category name" value={newCat} onChange={e => setNewCat(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleAddCategory()} />
            <Button size="sm" onClick={handleAddCategory}><Plus className="h-4 w-4" /></Button>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {categories.map((c: any) => (
              <div key={c._id} className="flex items-center justify-between rounded-lg border p-2">
                <span className="text-sm">{c.icon} {c.name}</span>
                {!c.isDefault && (
                  deleteConfirm === c._id ? (
                    <div className="flex items-center gap-1">
                      <Button variant="destructive" size="sm" className="h-6 text-xs px-2" onClick={() => handleDeleteCategory(c._id)}>Delete</Button>
                      <Button variant="ghost" size="sm" className="h-6 text-xs px-2" onClick={() => setDeleteConfirm(null)}>Cancel</Button>
                    </div>
                  ) : (
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setDeleteConfirm(c._id)}>
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  )
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Accounts */}
      <Card>
        <CardHeader><CardTitle>Accounts</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <Input placeholder="Account name" value={newAccName} onChange={e => setNewAccName(e.target.value)} className="flex-1 min-w-[150px]" />
            <Input placeholder="Bank" value={newAccBank} onChange={e => setNewAccBank(e.target.value)} className="w-32" />
            <select value={newAccType} onChange={e => setNewAccType(e.target.value as any)} className="rounded-md border border-input bg-background px-3 py-2 text-sm">
              <option value="savings">Savings</option>
              <option value="credit_card">Credit Card</option>
              <option value="upi">UPI</option>
            </select>
            <Button size="sm" onClick={handleAddAccount}><Plus className="h-4 w-4" /></Button>
          </div>
          <div className="space-y-2">
            {accounts.map((a: any) => (
              <div key={a._id} className="flex items-center justify-between rounded-lg border p-3">
                <div>
                  <p className="text-sm font-medium">{a.name}</p>
                  <p className="text-xs text-muted-foreground">{a.bank} • {a.type.replace('_', ' ')}</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
