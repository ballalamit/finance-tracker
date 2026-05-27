import mongoose, { Schema, Document } from 'mongoose';

export interface ITransaction extends Document {
  userId: mongoose.Types.ObjectId;
  accountId: mongoose.Types.ObjectId;
  date: Date;
  description: string;
  merchant: string;
  amount: number;
  type: 'debit' | 'credit';
  category: string;
  reference?: string;
  tags: string[];
  source: string;
  hash: string;
  isRecurring: boolean;
}

const transactionSchema = new Schema<ITransaction>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  accountId: { type: Schema.Types.ObjectId, ref: 'Account', required: true, index: true },
  date: { type: Date, required: true, index: true },
  description: { type: String, required: true },
  merchant: { type: String, required: true },
  amount: { type: Number, required: true },
  type: { type: String, enum: ['debit', 'credit'], required: true },
  category: { type: String, required: true, default: 'Other', index: true },
  reference: { type: String },
  tags: [{ type: String }],
  source: { type: String, required: true },
  hash: { type: String, required: true },
  isRecurring: { type: Boolean, default: false },
}, { timestamps: true });

transactionSchema.index({ userId: 1, hash: 1 }, { unique: true });

transactionSchema.index({ userId: 1, date: -1 });
transactionSchema.index({ userId: 1, category: 1 });

export const Transaction = mongoose.model<ITransaction>('Transaction', transactionSchema);
