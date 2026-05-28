import { ParsedTransaction } from '../ai/gemini.service';
import { rulesService } from './rules.service';

const normalize = (merchant: string) => merchant.toLowerCase().trim().replace(/\s+/g, ' ');

/**
 * Post-processes AI-assigned categories using user's merchant rules.
 * This is the single point where categorization logic lives.
 * 
 * Future: Replace or augment with ML model by modifying this file only.
 */
export async function applyCategoryRules(
  transactions: ParsedTransaction[],
  userId: string
): Promise<ParsedTransaction[]> {
  const rulesMap = await rulesService.loadRulesMap(userId);

  if (rulesMap.size === 0) return transactions;

  return transactions.map(txn => {
    const normalizedMerchant = normalize(txn.merchant);

    // Exact match
    if (rulesMap.has(normalizedMerchant)) {
      return { ...txn, category: rulesMap.get(normalizedMerchant)! };
    }

    // Partial match (e.g., rule "angel one" matches "Angel One Ltd")
    for (const [pattern, category] of rulesMap) {
      if (normalizedMerchant.includes(pattern) || pattern.includes(normalizedMerchant)) {
        return { ...txn, category };
      }
    }

    return txn;
  });
}
