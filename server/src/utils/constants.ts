// Categories excluded from spending calculations (not real expenses)
export const NON_EXPENSE_CATEGORIES = ['Transfer', 'Salary'];

// Filter to use in all spending aggregation queries
export const EXPENSE_FILTER = { category: { $nin: ['Transfer', 'Salary'] } };

export const DEFAULT_CATEGORIES = [
  { name: 'Food & Dining', icon: '🍕', color: '#ef4444' },
  { name: 'Groceries', icon: '🛒', color: '#f97316' },
  { name: 'Shopping', icon: '🛍️', color: '#eab308' },
  { name: 'Transport', icon: '🚗', color: '#22c55e' },
  { name: 'Bills & Utilities', icon: '💡', color: '#06b6d4' },
  { name: 'Entertainment', icon: '🎬', color: '#8b5cf6' },
  { name: 'Health', icon: '💊', color: '#ec4899' },
  { name: 'Education', icon: '📚', color: '#6366f1' },
  { name: 'Transfer', icon: '🔄', color: '#64748b' },
  { name: 'Salary', icon: '💰', color: '#10b981' },
  { name: 'EMI & Loans', icon: '🏦', color: '#f43f5e' },
  { name: 'Subscriptions', icon: '📱', color: '#a855f7' },
  { name: 'Fuel', icon: '⛽', color: '#d97706' },
  { name: 'Other', icon: '📦', color: '#94a3b8' },
];

export const DEFAULT_ACCOUNTS = [
  { name: 'ICICI Savings', type: 'savings' as const, bank: 'ICICI' },
  { name: 'SBI Savings', type: 'savings' as const, bank: 'SBI' },
  { name: 'HSBC Credit Card', type: 'credit_card' as const, bank: 'HSBC' },
  { name: 'Standard Chartered CC', type: 'credit_card' as const, bank: 'Standard Chartered' },
  { name: 'ICICI UPI Credit Card', type: 'credit_card' as const, bank: 'ICICI' },
  { name: 'PhonePe', type: 'upi' as const, bank: 'PhonePe' },
];
