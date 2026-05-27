import crypto from 'crypto';
import { aiService } from '../ai/gemini.service';
import { Transaction, Upload } from '../models';
import { logger } from '../utils/logger';
import { cleanStatementText } from '../utils/textCleaner';
import { validateTransactions, ValidatedTransaction } from '../utils/validateTransactions';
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
    // Check if same file was already parsed (cache by file hash)
    const fileHash = crypto.createHash('md5').update(buffer).digest('hex');
    const cacheKey = `parse:${fileHash}:${accountId}`;
    const cached = appCache.get(cacheKey);
    if (cached) {
      logger.info('Using cached parse result');
      return cached;
    }

    const text = await extractTextFromPDF(buffer, password);

    if (!text || text.trim().length < 50) {
      throw new Error('PDF contains insufficient text. It may be a scanned/image-based PDF. Please use a digital statement from your bank\'s website or app.');
    }

    const cleanedText = cleanStatementText(text);
    if (cleanedText.length < 30) {
      throw new Error('Could not find transaction data in this PDF. Please ensure this is a bank/credit card/UPI statement.');
    }

    logger.info(`PDF: ${text.length} chars → cleaned: ${cleanedText.length} chars (${Math.round((1 - cleanedText.length / text.length) * 100)}% reduction)`);

    // AI extraction
    const parsed = await aiService.parseStatementText(cleanedText);

    if (parsed.length === 0) {
      throw new Error('AI could not extract any transactions from this statement. Please try a different format or contact support.');
    }

    // Validate
    const validated = await validateTransactions(parsed, accountId, userId);

    const result = { transactions: validated, filename, accountId, fileHash };

    // Cache for 10 minutes (in case user goes back and re-submits)
    appCache.set(cacheKey, result, 600);

    return result;
  },

  /**
   * Step 2: Save confirmed transactions to DB
   */
  async confirmAndSave(transactions: ValidatedTransaction[], filename: string, userId: string, accountId: string) {
    const upload = await Upload.create({ userId, accountId, filename, status: 'processing' });

    try {
      let savedCount = 0;
      for (const txn of transactions) {
        // Only save valid, non-duplicate, selected transactions
        if (!txn.isValid || txn.isDuplicate) continue;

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
