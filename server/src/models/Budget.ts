import mongoose, { Schema, Document } from 'mongoose';

export interface IBudget extends Document {
  userId: mongoose.Types.ObjectId;
  category: string;
  limit: number;
  month: string; // YYYY-MM
}

const budgetSchema = new Schema<IBudget>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  category: { type: String, required: true },
  limit: { type: Number, required: true },
  month: { type: String, required: true },
}, { timestamps: true });

budgetSchema.index({ userId: 1, month: 1 });

export const Budget = mongoose.model<IBudget>('Budget', budgetSchema);
