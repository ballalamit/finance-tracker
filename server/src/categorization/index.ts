/**
 * Categorization Module
 * 
 * Handles all transaction category logic:
 * - User-defined merchant → category rules
 * - Post-processing of AI-assigned categories
 * 
 * Future extensions (modify files in this folder):
 * - ML-based categorization model
 * - Community-shared rules
 * - Auto-learning from user patterns
 */
export { applyCategoryRules } from './categorizer';
export { rulesService } from './rules.service';
export { MerchantRule } from './MerchantRule';
