import mongoose, { Schema, Document } from 'mongoose';

export interface IAccount extends Document {
  userId: mongoose.Types.ObjectId;
  name: string;
  type: 'savings' | 'credit_card' | 'upi';
  bank: string;
  lastFour?: string;
  isActive: boolean;
}

const accountSchema = new Schema<IAccount>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  name: { type: String, required: true },
  type: { type: String, enum: ['savings', 'credit_card', 'upi'], required: true },
  bank: { type: String, required: true },
  lastFour: { type: String },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

export const Account = mongoose.model<IAccount>('Account', accountSchema);
