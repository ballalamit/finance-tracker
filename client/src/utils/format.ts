/**
 * Currency and number formatting utilities
 */

export const formatCurrency = (amount: number | null | undefined): string =>
  `₹${(amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;

export const formatDate = (date: string | Date): string =>
  new Date(date).toLocaleDateString('en-IN');

export interface TransactionSummary {
  totalDebit: number;
  totalCredit: number;
  net: number;
  count: number;
}

export const calculateSummary = (transactions: { amount: number; type: 'debit' | 'credit' }[]): TransactionSummary => {
  const totalDebit = transactions.filter(t => t.type === 'debit').reduce((sum, t) => sum + t.amount, 0);
  const totalCredit = transactions.filter(t => t.type === 'credit').reduce((sum, t) => sum + t.amount, 0);
  return { totalDebit, totalCredit, net: totalCredit - totalDebit, count: transactions.length };
};
