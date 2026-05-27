import crypto from 'crypto';
import { aiService, ParsedTransaction } from '../ai/gemini.service';
import { Transaction, Upload } from '../models';
import { logger } from '../utils/logger';
import { cleanStatementText } from '../utils/textCleaner';
import { appCache } from '../utils/cache';

const generateHash = (txn: ParsedTransaction, accountId: string) =>
  crypto.createHash('md5').update(`${txn.date}-${txn.amount}-${txn.merchant}-${accountId}`).digest('hex');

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
  async processUpload(buffer: Buffer, filename: string, userId: string, accountId: string, password?: string) {
    const upload = await Upload.create({ userId, accountId, filename, status: 'processing' });

    try {
      const text = await extractTextFromPDF(buffer, password);

      if (!text || text.trim().length < 50) {
        throw new Error('PDF contains insufficient text. It may be image-based.');
      }

      // Clean text to reduce tokens sent to AI
      const cleanedText = cleanStatementText(text);
      if (cleanedText.length < 30) {
        throw new Error('Could not extract transaction data from PDF. Try a different statement format.');
      }

      logger.info(`PDF text: ${text.length} chars → cleaned: ${cleanedText.length} chars (${Math.round((1 - cleanedText.length / text.length) * 100)}% reduction)`);

      // AI extraction
      const parsed = await aiService.parseStatementText(cleanedText);

      // Deduplicate and save
      let savedCount = 0;
      for (const txn of parsed) {
        const hash = generateHash(txn, accountId);
        const exists = await Transaction.findOne({ hash });
        if (exists) continue;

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
          hash,
          tags: [],
          isRecurring: false,
        });
        savedCount++;
      }

      await Upload.findByIdAndUpdate(upload._id, { status: 'completed', transactionsCount: savedCount });
      appCache.invalidate(`dashboard:${userId}`);
      return { uploadId: upload._id, transactionsCount: savedCount, duplicatesSkipped: parsed.length - savedCount };
    } catch (error: any) {
      await Upload.findByIdAndUpdate(upload._id, { status: 'failed', error: error.message });
      logger.error('Upload processing failed:', error);
      throw error;
    }
  },

  async getUploads(userId: string) {
    return Upload.find({ userId }).populate('accountId', 'name bank').sort({ createdAt: -1 });
  },
};
