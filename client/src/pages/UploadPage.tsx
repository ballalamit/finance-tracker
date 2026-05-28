import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDropzone } from 'react-dropzone';
import { useParseStatementMutation, useConfirmUploadMutation, useGetAccountsQuery, useGetUploadsQuery, useGetCategoriesQuery, useGetVaultQuery, useSaveVaultPasswordMutation } from '@/services/api';
import { useToast } from '@/components/shared/Toast';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, type SelectOption } from '@/components/ui/select';
import { Upload, CheckCircle, XCircle, Loader2, FileText, ArrowRight, RotateCcw, AlertTriangle, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { formatCurrency } from '@/utils/format';

interface PreviewTransaction {
  date: string;
  merchant: string;
  amount: number;
  type: 'debit' | 'credit';
  category: string;
  description: string;
  hash: string;
  isValid: boolean;
  isDuplicate: boolean;
  flag?: string;
  possibleDuplicate?: string;
  reference?: string;
  selected?: boolean;
}

type Step = 'account' | 'file' | 'processing' | 'preview' | 'saving' | 'done' | 'error';

export default function UploadPage() {
  const [step, setStep] = useState<Step>('account');
  const navigate = useNavigate();
  const [selectedAccount, setSelectedAccount] = useState('');
  const [pdfPassword, setPdfPassword] = useState('');
  const [preview, setPreview] = useState<PreviewTransaction[]>([]);
  const [filename, setFilename] = useState('');
  const [savedCount, setSavedCount] = useState(0);
  const [error, setError] = useState('');
  const [warning, setWarning] = useState('');
  const [useManualPassword, setUseManualPassword] = useState(false);

  const { data: accountsData } = useGetAccountsQuery(undefined);
  const { data: uploadsData } = useGetUploadsQuery(undefined);
  const { data: categoriesData } = useGetCategoriesQuery(undefined);
  const { data: vaultData } = useGetVaultQuery(undefined);
  const [parseStatement] = useParseStatementMutation();
  const [confirmUpload] = useConfirmUploadMutation();
  const [saveVaultPassword] = useSaveVaultPasswordMutation();
  const { toast } = useToast();

  const accounts = accountsData?.data || [];
  const uploads = uploadsData?.data || [];
  const categories = categoriesData?.data || [];
  const vault = vaultData?.data || [];
  const accountOptions: SelectOption[] = accounts.map((a: any) => ({ value: a._id, label: `${a.name} (${a.bank})` }));
  const categoryOptions: SelectOption[] = categories.map((c: any) => ({ value: c.name, label: c.name }));

  const { getRootProps, getInputProps, isDragActive, acceptedFiles } = useDropzone({
    accept: { 'application/pdf': ['.pdf'] },
    maxFiles: 1,
    maxSize: 10 * 1024 * 1024,
  });

  const handleParse = async () => {
    if (!acceptedFiles[0] || !selectedAccount) return;
    setStep('processing');
    setError('');
    const formData = new FormData();
    formData.append('file', acceptedFiles[0]);
    formData.append('accountId', selectedAccount);
    if (pdfPassword) formData.append('password', pdfPassword);

    try {
      const res = await parseStatement(formData).unwrap();
      const txns = res.data.transactions.map((t: PreviewTransaction) => ({ ...t, selected: t.isValid && !t.isDuplicate }));
      setPreview(txns);
      setFilename(res.data.filename);
      setWarning(res.data.warning || '');
      setStep('preview');
    } catch (err: any) {
      setError(err?.data?.message || 'Failed to parse PDF');
      setStep('error');
    }
  };

  const handleConfirm = async () => {
    const selected = preview.filter(t => t.selected);
    if (selected.length === 0) { toast('No transactions selected', 'error'); return; }
    setStep('saving');

    try {
      const res = await confirmUpload({ transactions: selected, filename, accountId: selectedAccount }).unwrap();
      setSavedCount(res.data.transactionsCount);
      setStep('done');
      toast(`Saved ${res.data.transactionsCount} transactions`, 'success');
    } catch (err: any) {
      setError(err?.data?.message || 'Failed to save');
      setStep('error');
    }
  };

  const toggleTransaction = (hash: string) => {
    setPreview(prev => prev.map(t => t.hash === hash ? { ...t, selected: !t.selected } : t));
  };

  const toggleAll = (selected: boolean) => {
    setPreview(prev => prev.map(t => (t.isValid && !t.isDuplicate) ? { ...t, selected } : t));
  };

  const removeTransaction = (hash: string) => {
    setPreview(prev => prev.filter(t => t.hash !== hash));
  };

  const updateCategory = (hash: string, category: string) => {
    setPreview(prev => prev.map(t => t.hash === hash ? { ...t, category } : t));
  };

  const reset = () => {
    setStep('account'); setSelectedAccount(''); setPdfPassword(''); setPreview([]); setError(''); setUseManualPassword(false);
  };

  const selectedCount = preview.filter(t => t.selected).length;
  const validCount = preview.filter(t => t.isValid && !t.isDuplicate).length;
  const invalidCount = preview.filter(t => !t.isValid).length;
  const dupCount = preview.filter(t => t.isDuplicate).length;

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      {/* Progress */}
      <div className="flex items-center justify-center gap-1 text-xs">
        {['Account', 'Upload', 'Processing', 'Preview', 'Done'].map((label, i) => {
          const steps: Step[] = ['account', 'file', 'processing', 'preview', 'done'];
          const currentIdx = steps.indexOf(step === 'saving' ? 'preview' : step === 'error' ? 'file' : step);
          const active = i <= currentIdx;
          return (
            <div key={label} className="flex items-center gap-1">
              <div className={`h-6 w-6 rounded-full flex items-center justify-center text-[10px] font-medium ${active ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>{i + 1}</div>
              <span className={`hidden sm:inline ${active ? 'text-foreground' : 'text-muted-foreground'}`}>{label}</span>
              {i < 4 && <ArrowRight className="h-3 w-3 text-muted-foreground" />}
            </div>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        {/* Step 1: Account */}
        {step === 'account' && (
          <motion.div key="account" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
            <Card>
              <CardHeader><CardTitle>Select Account</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <Select options={accountOptions} placeholder="Choose account" value={selectedAccount} onChange={setSelectedAccount} />
                <Button onClick={() => setStep('file')} disabled={!selectedAccount} className="w-full">Continue <ArrowRight className="ml-2 h-4 w-4" /></Button>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Step 2: File */}
        {step === 'file' && (
          <motion.div key="file" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
            <Card>
              <CardHeader><CardTitle>Upload Statement</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                {/* Password: select from saved or enter manually */}
                <div className="space-y-2">
                  <label className="text-xs font-medium text-muted-foreground">PDF Password (if protected)</label>
                  {vault.length > 0 && !useManualPassword ? (
                    <div className="space-y-2">
                      <select
                        value={pdfPassword}
                        onChange={e => setPdfPassword(e.target.value)}
                        className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm"
                      >
                        <option value="">No password needed</option>
                        {vault.map((v: any) => (
                          <option key={v._id} value={v.password}>
                            🔒 {v.accountId?.name} ({v.accountId?.bank})
                          </option>
                        ))}
                      </select>
                      <button type="button" onClick={() => setUseManualPassword(true)} className="text-xs text-primary hover:underline">
                        Enter password manually
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <Input type="text" placeholder="Enter PDF password" value={pdfPassword} onChange={e => setPdfPassword(e.target.value)} />
                      {vault.length > 0 && (
                        <button type="button" onClick={() => { setUseManualPassword(false); setPdfPassword(''); }} className="text-xs text-primary hover:underline">
                          Use saved password
                        </button>
                      )}
                    </div>
                  )}
                </div>
                <div {...getRootProps()} className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-10 transition-colors ${isDragActive ? 'border-primary bg-primary/5' : acceptedFiles[0] ? 'border-green-400 bg-green-50 dark:bg-green-950/20' : 'border-muted-foreground/25 hover:border-primary/50'}`}>
                  <input {...getInputProps()} />
                  {acceptedFiles[0] ? (
                    <div className="flex items-center gap-3">
                      <FileText className="h-8 w-8 text-green-500" />
                      <div><p className="font-medium">{acceptedFiles[0].name}</p><p className="text-xs text-muted-foreground">{(acceptedFiles[0].size / 1024).toFixed(0)} KB</p></div>
                    </div>
                  ) : (
                    <><Upload className="mb-3 h-8 w-8 text-muted-foreground" /><p className="font-medium">Drop PDF here or click to browse</p><p className="text-xs text-muted-foreground mt-1">Max 10MB</p></>
                  )}
                </div>
                <div className="flex gap-3">
                  <Button variant="outline" onClick={() => setStep('account')} className="flex-1">Back</Button>
                  <Button onClick={handleParse} disabled={!acceptedFiles[0]} className="flex-1">Parse & Preview <ArrowRight className="ml-2 h-4 w-4" /></Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Step 3: Processing */}
        {step === 'processing' && (
          <motion.div key="processing" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
            <Card>
              <CardContent className="p-12 text-center space-y-4">
                <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto" />
                <p className="font-semibold text-lg">Parsing your statement</p>
                <p className="text-sm text-muted-foreground">Extracting text → AI parsing → Validating...</p>
                <p className="text-xs text-muted-foreground">This may take 15-30 seconds</p>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Step 4: Preview */}
        {step === 'preview' && (
          <motion.div key="preview" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Review Transactions</CardTitle>
                  <p className="text-xs text-muted-foreground">{selectedCount} of {validCount} selected</p>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Summary badges */}
                <div className="flex flex-wrap gap-2 text-xs">
                  <span className="rounded-full bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 px-2.5 py-1">{validCount} valid</span>
                  {dupCount > 0 && <span className="rounded-full bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400 px-2.5 py-1">{dupCount} duplicates (skipped)</span>}
                  {invalidCount > 0 && <span className="rounded-full bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 px-2.5 py-1">{invalidCount} invalid</span>}
                </div>

                {/* Account mismatch warning */}
                {warning && (
                  <div className="flex flex-col gap-2 rounded-lg bg-orange-50 dark:bg-orange-950/30 border border-orange-200 dark:border-orange-800/50 p-3">
                    <div className="flex items-start gap-2">
                      <AlertTriangle className="h-4 w-4 text-orange-500 shrink-0 mt-0.5" />
                      <p className="text-xs text-orange-700 dark:text-orange-300">{warning}</p>
                    </div>
                    <Select options={accountOptions} value={selectedAccount} onChange={v => setSelectedAccount(v)} className="text-xs" />
                  </div>
                )}

                {/* Save password prompt */}
                {pdfPassword && !vault.some((v: any) => v.accountId?._id === selectedAccount) && (
                  <div className="flex items-center justify-between rounded-lg bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800/50 p-3">
                    <p className="text-xs text-blue-700 dark:text-blue-300">Save this password for future uploads?</p>
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-xs h-7"
                      onClick={() => { saveVaultPassword({ accountId: selectedAccount, password: pdfPassword }); toast('Password saved', 'success'); }}
                    >
                      Save
                    </Button>
                  </div>
                )}

                {/* Select all / none */}
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => toggleAll(true)}>Select All</Button>
                  <Button variant="outline" size="sm" onClick={() => toggleAll(false)}>Deselect All</Button>
                </div>

                {/* Transaction list */}
                <div className="max-h-[400px] overflow-y-auto space-y-1.5 pr-1">
                  {preview.map(txn => (
                    <div key={txn.hash} className={`flex items-center gap-3 rounded-lg border p-2.5 text-sm transition-colors ${txn.isDuplicate ? 'opacity-40' : !txn.isValid ? 'border-destructive/30 bg-destructive/5' : txn.selected ? 'border-primary/30 bg-primary/5' : ''}`}>
                      {txn.isValid && !txn.isDuplicate && (
                        <input type="checkbox" checked={txn.selected} onChange={() => toggleTransaction(txn.hash)} className="shrink-0 rounded" />
                      )}
                      {txn.isDuplicate && <span className="text-[10px] text-yellow-600 shrink-0">DUP</span>}
                      {!txn.isValid && <XCircle className="h-3.5 w-3.5 text-destructive shrink-0" />}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-medium truncate">{txn.merchant}</p>
                          <span className={`font-semibold shrink-0 ${txn.type === 'debit' ? 'text-destructive' : 'text-green-500'}`}>
                            {txn.type === 'debit' ? '−' : '+'}{formatCurrency(txn.amount)}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <span>{new Date(txn.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                          <span>•</span>
                          <Select options={categoryOptions} value={txn.category} onChange={val => updateCategory(txn.hash, val)} className="h-5 text-[11px] w-auto max-w-[120px] border-0 bg-transparent p-0 shadow-none" />
                          {txn.flag && <span className="text-orange-500 flex items-center gap-0.5"><AlertTriangle className="h-3 w-3" />{txn.flag}</span>}
                          {txn.possibleDuplicate && <span className="text-yellow-600 flex items-center gap-0.5"><AlertTriangle className="h-3 w-3" />{txn.possibleDuplicate}</span>}
                        </div>
                      </div>
                      {txn.isValid && !txn.isDuplicate && (
                        <button onClick={() => removeTransaction(txn.hash)} className="shrink-0 p-1 rounded hover:bg-destructive/10 text-muted-foreground hover:text-destructive">
                          <Trash2 className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                {/* Actions */}
                <div className="flex gap-3 pt-2">
                  <Button variant="outline" onClick={reset} className="flex-1">Cancel</Button>
                  <Button onClick={handleConfirm} disabled={selectedCount === 0} className="flex-1">
                    Save {selectedCount} Transactions <CheckCircle className="ml-2 h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Saving */}
        {step === 'saving' && (
          <motion.div key="saving" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <Card><CardContent className="p-12 text-center"><Loader2 className="h-10 w-10 animate-spin text-primary mx-auto" /><p className="mt-4 font-medium">Saving transactions...</p></CardContent></Card>
          </motion.div>
        )}

        {/* Done */}
        {step === 'done' && (
          <motion.div key="done" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
            <Card><CardContent className="p-12 text-center space-y-4">
              <CheckCircle className="h-12 w-12 text-green-500 mx-auto" />
              <p className="font-semibold text-lg">Upload Complete!</p>
              <p className="text-sm text-muted-foreground"><strong>{savedCount}</strong> transactions saved</p>
              <div className="flex gap-3 justify-center">
                <Button variant="outline" onClick={reset} className="gap-2"><RotateCcw className="h-4 w-4" /> Upload Another</Button>
                <Button onClick={() => navigate('/transactions')} className="gap-2">View Transactions <ArrowRight className="h-4 w-4" /></Button>
              </div>
            </CardContent></Card>
          </motion.div>
        )}

        {/* Error */}
        {step === 'error' && (
          <motion.div key="error" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
            <Card><CardContent className="p-8 text-center space-y-4">
              <XCircle className="h-12 w-12 text-destructive mx-auto" />
              <p className="font-semibold text-lg">Something went wrong</p>
              <p className="text-sm text-muted-foreground whitespace-pre-line text-left max-w-md mx-auto">{error}</p>

              {/* Password retry if password error */}
              {error.toLowerCase().includes('password') && (
                <div className="max-w-xs mx-auto space-y-3 pt-2">
                  <Input
                    type="text"
                    placeholder="Enter PDF password"
                    value={pdfPassword}
                    onChange={e => setPdfPassword(e.target.value)}
                  />
                  <Button onClick={handleParse} disabled={!pdfPassword} className="w-full">
                    Retry with Password <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </div>
              )}

              <div className="flex gap-3 justify-center pt-2">
                <Button variant="outline" onClick={reset}>Start Over</Button>
                {!error.toLowerCase().includes('password') && (
                  <Button onClick={() => setStep('file')}>Try Again</Button>
                )}
              </div>
            </CardContent></Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Upload History */}
      {uploads.length > 0 && (
        <Card>
          <CardHeader><CardTitle>Upload History</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-2">
              {uploads.map((u: any) => (
                <div key={u._id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg border p-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <FileText className="h-4 w-4 text-muted-foreground shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{u.filename}</p>
                      <p className="text-xs text-muted-foreground">{u.accountId?.name} • {new Date(u.createdAt).toLocaleDateString('en-IN')}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 ml-7 sm:ml-0">
                    <span className="text-xs text-muted-foreground">{u.transactionsCount} txns</span>
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${u.status === 'completed' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : u.status === 'failed' ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' : 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400'}`}>{u.status}</span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
