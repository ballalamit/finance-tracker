import crypto from 'crypto';
import { Transaction } from '../models';
import { ParsedTransaction } from '../ai/gemini.service';
import { logger } from './logger';

export interface ValidatedTransaction extends ParsedTransaction {
  hash: string;
  isValid: boolean;
  flag?: string;
  isDuplicate: boolean;
  possibleDuplicate?: string; // "Already recorded from PhonePe on 28 May"
}

const normalizeForHash = (str: string): string =>
  str.toLowerCase().trim().replace(/\s+/g, ' ').replace(/[^a-z0-9 ]/g, '');

const generateHash = (txn: ParsedTransaction, accountId: string): string => {
  const merchant = normalizeForHash(txn.merchant);
  const dateStr = txn.date.split('T')[0]; // normalize to YYYY-MM-DD only
  // Include reference if available (handles same merchant, same amount, same day)
  const refPart = txn.reference ? `-${txn.reference.trim()}` : '';
  return crypto.createHash('md5').update(`${dateStr}-${txn.amount}-${merchant}-${txn.type}${refPart}`).digest('hex');
};

export async function validateTransactions(
  parsed: ParsedTransaction[],
  accountId: string,
  userId: string
): Promise<ValidatedTransaction[]> {
  const today = new Date();
  today.setHours(23, 59, 59, 999);

  // Deduplicate within the file itself (same hash = same transaction)
  const seenHashes = new Set<string>();
  const results: ValidatedTransaction[] = [];

  for (const txn of parsed) {
    const hash = generateHash(txn, accountId);

    // Skip in-file duplicates
    if (seenHashes.has(hash)) continue;
    seenHashes.add(hash);

    let isValid = true;
    let flag: string | undefined;

    // Validation rules
    const txnDate = new Date(txn.date);

    if (!txn.date || isNaN(txnDate.getTime())) {
      isValid = false;
      flag = 'Invalid date';
    } else if (txnDate > today) {
      isValid = false;
      flag = 'Future date';
    }

    if (!txn.amount || txn.amount <= 0) {
      isValid = false;
      flag = 'Invalid amount';
    }

    if (!txn.merchant || txn.merchant.trim().length < 2) {
      isValid = false;
      flag = 'Missing merchant name';
    }

    if (txn.amount > 100000) {
      flag = 'Large amount — please verify';
    }

    if (!txn.type || !['debit', 'credit'].includes(txn.type)) {
      isValid = false;
      flag = 'Invalid transaction type';
    }

    // Check DB for existing duplicates
    // Match by date + amount + type. Count-based: if DB already has N entries with same
    // date+amount+type, and this file also has N, only the extras are new.
    const dupDate = new Date(txn.date);
    const dayStart = new Date(dupDate.getFullYear(), dupDate.getMonth(), dupDate.getDate());
    const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);

    const dbCount = await Transaction.countDocuments({
      userId,
      date: { $gte: dayStart, $lt: dayEnd },
      amount: txn.amount,
      type: txn.type,
    });

    // Count how many times this same date+amount+type appears in current file (before this one)
    const fileCount = results.filter(r =>
      r.amount === txn.amount &&
      r.type === txn.type &&
      r.date.split('T')[0] === txn.date.split('T')[0]
    ).length;

    // If DB already has enough to cover, this is a duplicate
    const isDuplicate = dbCount > fileCount;

    // Cross-account duplicate detection (same date + amount in different account)
    let possibleDuplicate: string | undefined;
    if (!isDuplicate && isValid) {
      const crossMatch = await Transaction.findOne({
        userId,
        accountId: { $ne: accountId },
        date: { $gte: dayStart, $lt: dayEnd },
        amount: txn.amount,
        type: txn.type,
      }).populate('accountId', 'name');

      if (crossMatch) {
        const accName = (crossMatch.accountId as any)?.name || 'another account';
        possibleDuplicate = `Possible duplicate — ₹${txn.amount} already recorded from ${accName} on ${dayStart.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`;
      }
    }

    results.push({ ...txn, hash, isValid, flag, isDuplicate, possibleDuplicate });
  }

  const validCount = results.filter(t => t.isValid && !t.isDuplicate).length;
  const invalidCount = results.filter(t => !t.isValid).length;
  const dupCount = results.filter(t => t.isDuplicate).length;

  logger.info(`Validation: ${results.length} parsed → ${validCount} valid, ${invalidCount} invalid, ${dupCount} duplicates`);

  return results;
}
