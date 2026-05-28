import { MerchantRule } from './MerchantRule';

const normalize = (merchant: string) => merchant.toLowerCase().trim().replace(/\s+/g, ' ');

export const rulesService = {
  /**
   * Save or update a merchant → category rule.
   * Called when user edits a transaction's category.
   */
  async saveRule(userId: string, merchant: string, category: string) {
    const merchantPattern = normalize(merchant);
    await MerchantRule.findOneAndUpdate(
      { userId, merchantPattern },
      { category, source: 'user' },
      { upsert: true }
    );
  },

  /**
   * Get all rules for a user (for settings display).
   */
  async getRules(userId: string) {
    return MerchantRule.find({ userId }).sort({ merchantPattern: 1 });
  },

  /**
   * Delete a rule.
   */
  async deleteRule(userId: string, ruleId: string) {
    await MerchantRule.findOneAndDelete({ _id: ruleId, userId });
  },

  /**
   * Load all rules for a user as a lookup map.
   * Used by the categorizer during post-processing.
   */
  async loadRulesMap(userId: string): Promise<Map<string, string>> {
    const rules = await MerchantRule.find({ userId });
    const map = new Map<string, string>();
    for (const rule of rules) {
      map.set(rule.merchantPattern, rule.category);
    }
    return map;
  },
};
