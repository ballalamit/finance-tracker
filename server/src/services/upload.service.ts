import crypto from 'crypto';
import { aiService } from '../ai/gemini.service';
import { Transaction, Upload } from '../models';
import { logger } from '../utils/logger';
import { cleanStatementText } from '../utils/textCleaner';
import { validateTransactions, ValidatedTransaction } from '../utils/validateTransactions';
import { detectStatementSource } from '../utils/detectSource';
import { applyCategoryRules } from '../categorization';
import { AccountPassword } from '../models/AccountPassword';
import { appCache } from '../utils/cache';

async function extractTextFromPDF(buffer: Buffer, password?: string): Promise<string> {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const pdfjsLib = require('pdfjs-dist/legacy/build/pdf.js');

  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(buffer),
    password: password || undefined,
  });

  let doc;
  try {
    doc = await loadingTask.promise;
  } catch (err: any) {
    if (err.name === 'PasswordException') {
      throw new Error('PDF is password-protected. Please provide the correct password.');
    }
    throw err;
  }

  let text = '';
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    text += content.items.map((item: any) => item.str).join(' ') + '\n';
  }
  return text;
}

export const uploadService = {
  /**
   * Step 1: Parse PDF and return preview (NOT saved to DB)
   */
  async parseForPreview(buffer: Buffer, filename: string, userId: string, accountId: string, password?: string) {
    // Auto-apply saved password if none provided
    let effectivePassword = password;
    let usedSavedPassword = false;
    if (!effectivePassword) {
      const saved = await AccountPassword.findOne({ userId, accountId });
      if (saved) {
        effectivePassword = saved.password;
        usedSavedPassword = true;
      }
    }

    // Cache AI parsing by file hash (expensive), but always re-validate (cheap)
    const fileHash = crypto.createHash('md5').update(buffer).digest('hex');
    const cacheKey = `aiparse:${fileHash}`;
    let parsed = appCache.get(cacheKey);

    if (!parsed) {
      const text = await extractTextFromPDF(buffer, effectivePassword);

      if (!text || text.trim().length < 50) {
        throw new Error('This PDF appears to be scanned/image-based. We need a digital statement for accurate parsing.\n\nHow to get a digital statement:\n• ICICI: iMobile app → Accounts → Statement → Download\n• SBI: YONO app → Accounts → e-Statement\n• HDFC: NetBanking → Accounts → Statement → Download\n• PhonePe: History → Download Statement\n• Others: Net banking → Account Statement → Download as PDF\n\nDigital PDFs have selectable text, scanned ones are just images.');
      }

      const cleanedText = cleanStatementText(text);
      if (cleanedText.length < 30) {
        throw new Error('Could not find transaction data in this PDF. Please ensure this is a bank/credit card/UPI statement.');
      }

      // Detect source bank/app from PDF content
      const detectedSource = detectStatementSource(text);

      logger.info(`PDF: ${text.length} chars → cleaned: ${cleanedText.length} chars (${Math.round((1 - cleanedText.length / text.length) * 100)}% reduction)${detectedSource ? ` | Detected: ${detectedSource}` : ''}`);

      parsed = await aiService.parseStatementText(cleanedText);

      if (parsed.length === 0) {
        throw new Error('AI could not extract any transactions from this statement. Please try a different format or contact support.');
      }

      // Cache AI result + detected source
      appCache.set(cacheKey, { transactions: parsed, detectedSource }, 600);
      parsed = { transactions: parsed, detectedSource };
    } else {
      logger.info('Using cached AI parse result (skipping AI call)');
    }

    // Apply user's category rules (overrides AI categories)
    const categorized = await applyCategoryRules(parsed.transactions, userId);

    // Always validate fresh against DB
    const validated = await validateTransactions(categorized, accountId, userId);

    // Check for account mismatch
    const account = await import('../models').then(m => m.Account.findById(accountId));
    let warning: string | undefined;
    if (parsed.detectedSource && account) {
      const accountName = `${account.name} ${account.bank}`.toLowerCase();
      const detected = parsed.detectedSource.toLowerCase();
      if (!accountName.includes(detected) && !detected.includes(account.bank.toLowerCase())) {
        warning = `This looks like a ${parsed.detectedSource} statement, but you selected "${account.name}". Please verify the correct account.`;
      }
    }

    return { transactions: validated, filename, accountId, fileHash, warning, usedSavedPassword };
  },

  /**
   * Step 2: Save confirmed transactions to DB
   */
  async confirmAndSave(transactions: ValidatedTransaction[], filename: string, userId: string, accountId: string) {
    const upload = await Upload.create({ userId, accountId, filename, status: 'processing' });

    try {
      let savedCount = 0;
      for (const txn of transactions) {
        if (!txn.isValid || txn.isDuplicate) continue;

        try {
          await Transaction.create({
            userId,
            accountId,
            date: new Date(txn.date),
            description: txn.description,
            merchant: txn.merchant,
            amount: txn.amount,
            type: txn.type,
            category: txn.category,
            reference: txn.reference,
            source: filename,
            hash: txn.hash,
            tags: [],
            isRecurring: false,
          });
          savedCount++;
        } catch (err: any) {
          // Skip duplicates silently (E11000)
          if (err.code === 11000) continue;
          throw err;
        }
      }

      await Upload.findByIdAndUpdate(upload._id, { status: 'completed', transactionsCount: savedCount });
      appCache.invalidate(`dashboard:${userId}`);
      appCache.invalidate(`analytics:${userId}`);

      return { uploadId: upload._id, transactionsCount: savedCount };
    } catch (error: any) {
      await Upload.findByIdAndUpdate(upload._id, { status: 'failed', error: error.message });
      throw error;
    }
  },

  async getUploads(userId: string) {
    return Upload.find({ userId }).populate('accountId', 'name bank').sort({ createdAt: -1 });
  },
};
