import { useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { useUploadStatementMutation, useGetAccountsQuery, useGetUploadsQuery } from '@/services/api';
import { useToast } from '@/components/shared/Toast';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Upload, CheckCircle, XCircle, Loader2, FileText, ArrowRight, RotateCcw } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

type Step = 'select' | 'file' | 'processing' | 'done' | 'error';

export default function UploadPage() {
  const [step, setStep] = useState<Step>('select');
  const [selectedAccount, setSelectedAccount] = useState('');
  const [pdfPassword, setPdfPassword] = useState('');
  const [result, setResult] = useState<{ count: number; duplicates: number } | null>(null);
  const [error, setError] = useState('');

  const { data: accountsData } = useGetAccountsQuery(undefined);
  const { data: uploadsData } = useGetUploadsQuery(undefined);
  const [uploadStatement] = useUploadStatementMutation();
  const { toast } = useToast();

  const accounts = accountsData?.data || [];
  const uploads = uploadsData?.data || [];

  const { getRootProps, getInputProps, isDragActive, acceptedFiles } = useDropzone({
    accept: { 'application/pdf': ['.pdf'] },
    maxFiles: 1,
    maxSize: 10 * 1024 * 1024,
    onDropRejected: (rejections) => {
      const msg = rejections[0]?.errors[0]?.message || 'Invalid file';
      setError(msg);
      toast(msg, 'error');
    },
  });

  const handleUpload = async () => {
    if (!acceptedFiles[0] || !selectedAccount) return;
    setStep('processing');
    setError('');
    const formData = new FormData();
    formData.append('file', acceptedFiles[0]);
    formData.append('accountId', selectedAccount);
    if (pdfPassword) formData.append('password', pdfPassword);
    try {
      const res = await uploadStatement(formData).unwrap();
      setResult({ count: res.data.transactionsCount, duplicates: res.data.duplicatesSkipped });
      setStep('done');
      toast(`Imported ${res.data.transactionsCount} transactions`, 'success');
    } catch (err: any) {
      const msg = err?.data?.message || 'Upload failed. Please try again.';
      setError(msg);
      setStep('error');
      toast(msg, 'error');
    }
  };

  const reset = () => {
    setStep('select');
    setSelectedAccount('');
    setPdfPassword('');
    setResult(null);
    setError('');
  };

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      {/* Progress Steps */}
      <div className="flex items-center justify-center gap-2 text-sm">
        {['Account', 'Upload', 'Processing', 'Done'].map((label, i) => {
          const stepIndex = ['select', 'file', 'processing', 'done'].indexOf(step);
          const isActive = i <= stepIndex;
          return (
            <div key={label} className="flex items-center gap-2">
              <div className={`h-7 w-7 rounded-full flex items-center justify-center text-xs font-medium ${isActive ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
                {i + 1}
              </div>
              <span className={`hidden sm:inline ${isActive ? 'text-foreground' : 'text-muted-foreground'}`}>{label}</span>
              {i < 3 && <ArrowRight className="h-3 w-3 text-muted-foreground" />}
            </div>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        {/* Step 1: Select Account */}
        {step === 'select' && (
          <motion.div key="select" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
            <Card>
              <CardHeader><CardTitle>Select Account</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground">Which account is this statement from?</p>
                <div className="grid gap-2">
                  {accounts.map((a: any) => (
                    <button
                      key={a._id}
                      onClick={() => setSelectedAccount(a._id)}
                      className={`flex items-center gap-3 rounded-lg border p-4 text-left transition-colors ${selectedAccount === a._id ? 'border-primary bg-primary/5' : 'hover:bg-muted'}`}
                    >
                      <span className="text-lg">{a.type === 'savings' ? '🏦' : a.type === 'credit_card' ? '💳' : '📱'}</span>
                      <div>
                        <p className="font-medium text-sm">{a.name}</p>
                        <p className="text-xs text-muted-foreground">{a.bank} • {a.type.replace('_', ' ')}</p>
                      </div>
                    </button>
                  ))}
                </div>
                {accounts.length === 0 && <p className="text-sm text-muted-foreground">No accounts found. Add one in Settings.</p>}
                <Button onClick={() => setStep('file')} disabled={!selectedAccount} className="w-full">
                  Continue <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Step 2: Upload File */}
        {step === 'file' && (
          <motion.div key="file" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
            <Card>
              <CardHeader><CardTitle>Upload Statement</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <Input
                  type="text"
                  placeholder="PDF password (if protected)"
                  value={pdfPassword}
                  onChange={e => setPdfPassword(e.target.value)}
                />
                <div
                  {...getRootProps()}
                  className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-10 transition-colors ${
                    isDragActive ? 'border-primary bg-primary/5' : acceptedFiles[0] ? 'border-green-400 bg-green-50 dark:bg-green-950/20' : 'border-muted-foreground/25 hover:border-primary/50'
                  }`}
                >
                  <input {...getInputProps()} />
                  {acceptedFiles[0] ? (
                    <div className="flex items-center gap-3">
                      <FileText className="h-8 w-8 text-green-500" />
                      <div>
                        <p className="font-medium">{acceptedFiles[0].name}</p>
                        <p className="text-xs text-muted-foreground">{(acceptedFiles[0].size / 1024).toFixed(0)} KB</p>
                      </div>
                    </div>
                  ) : (
                    <>
                      <Upload className="mb-3 h-8 w-8 text-muted-foreground" />
                      <p className="font-medium">Drop PDF here or click to browse</p>
                      <p className="text-xs text-muted-foreground mt-1">Max 10MB</p>
                    </>
                  )}
                </div>
                <div className="flex gap-3">
                  <Button variant="outline" onClick={() => setStep('select')} className="flex-1">Back</Button>
                  <Button onClick={handleUpload} disabled={!acceptedFiles[0]} className="flex-1">
                    Upload & Parse <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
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
                <div>
                  <p className="font-semibold text-lg">Processing your statement</p>
                  <p className="text-sm text-muted-foreground mt-1">Extracting text → AI parsing → Saving transactions</p>
                </div>
                <p className="text-xs text-muted-foreground">This may take 15-30 seconds</p>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Step 4: Done */}
        {step === 'done' && result && (
          <motion.div key="done" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
            <Card>
              <CardContent className="p-12 text-center space-y-4">
                <CheckCircle className="h-12 w-12 text-green-500 mx-auto" />
                <div>
                  <p className="font-semibold text-lg">Upload Complete!</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    <strong>{result.count}</strong> transactions imported
                    {result.duplicates > 0 && <> • {result.duplicates} duplicates skipped</>}
                  </p>
                </div>
                <Button onClick={reset} className="gap-2">
                  <RotateCcw className="h-4 w-4" /> Upload Another
                </Button>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Error State */}
        {step === 'error' && (
          <motion.div key="error" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
            <Card>
              <CardContent className="p-12 text-center space-y-4">
                <XCircle className="h-12 w-12 text-destructive mx-auto" />
                <div>
                  <p className="font-semibold text-lg">Upload Failed</p>
                  <p className="text-sm text-muted-foreground mt-1">{error}</p>
                </div>
                <div className="flex gap-3 justify-center">
                  <Button variant="outline" onClick={reset}>Start Over</Button>
                  <Button onClick={() => { setStep('file'); setError(''); }}>Try Again</Button>
                </div>
              </CardContent>
            </Card>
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
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${u.status === 'completed' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : u.status === 'failed' ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' : 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400'}`}>
                      {u.status}
                    </span>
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
