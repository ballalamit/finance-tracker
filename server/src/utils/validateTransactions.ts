import crypto from 'crypto';
import { Transaction } from '../models';
import { ParsedTransaction } from '../ai/gemini.service';
import { logger } from './logger';

export interface ValidatedTransaction extends ParsedTransaction {
  hash: string;
  isValid: boolean;
  flag?: string; // reason for flagging
  isDuplicate: boolean;
}

const generateHash = (txn: ParsedTransaction, accountId: string): string =>
  crypto.createHash('md5').update(`${txn.date}-${txn.amount}-${txn.merchant}-${txn.type}`).digest('hex');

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

    // Check DB for existing duplicates (same user, same date+amount+merchant+type)
    const existsInDB = await Transaction.exists({
      userId,
      date: new Date(txn.date),
      amount: txn.amount,
      merchant: txn.merchant,
      type: txn.type,
    });
    const isDuplicate = !!existsInDB;

    results.push({ ...txn, hash, isValid, flag, isDuplicate });
  }

  const validCount = results.filter(t => t.isValid && !t.isDuplicate).length;
  const invalidCount = results.filter(t => !t.isValid).length;
  const dupCount = results.filter(t => t.isDuplicate).length;

  logger.info(`Validation: ${results.length} parsed → ${validCount} valid, ${invalidCount} invalid, ${dupCount} duplicates`);

  return results;
}
