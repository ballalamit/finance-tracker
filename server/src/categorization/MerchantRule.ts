import mongoose, { Schema, Document } from 'mongoose';

export interface IMerchantRule extends Document {
  userId: mongoose.Types.ObjectId;
  merchantPattern: string; // normalized merchant name
  category: string;
  source: 'user' | 'system'; // user = manual correction, system = future ML
}

const merchantRuleSchema = new Schema<IMerchantRule>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  merchantPattern: { type: String, required: true },
  category: { type: String, required: true },
  source: { type: String, enum: ['user', 'system'], default: 'user' },
}, { timestamps: true });

merchantRuleSchema.index({ userId: 1, merchantPattern: 1 }, { unique: true });

export const MerchantRule = mongoose.model<IMerchantRule>('MerchantRule', merchantRuleSchema);
