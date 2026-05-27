/**
 * Detects the source bank/app from PDF text content.
 * Returns a detected name or null if unknown.
 */
export function detectStatementSource(text: string): string | null {
  const lower = text.toLowerCase();

  const patterns: [string, string[]][] = [
    ['PhonePe', ['phonepe', 'phone pe', 'phonepe private']],
    ['Google Pay', ['google pay', 'gpay', 'tez']],
    ['Paytm', ['paytm', 'one97']],
    ['ICICI Bank', ['icici bank', 'icicibank']],
    ['SBI', ['state bank of india', 'sbi ', 'onlinesbi']],
    ['HDFC Bank', ['hdfc bank', 'hdfcbank']],
    ['Axis Bank', ['axis bank']],
    ['HSBC', ['hsbc']],
    ['Standard Chartered', ['standard chartered', 'sc bank']],
    ['Kotak', ['kotak mahindra']],
    ['IDFC First', ['idfc first']],
  ];

  for (const [name, keywords] of patterns) {
    if (keywords.some(k => lower.includes(k))) return name;
  }
  return null;
}
