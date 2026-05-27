import mongoose, { Schema, Document } from 'mongoose';

export interface ICategory extends Document {
  userId: mongoose.Types.ObjectId;
  name: string;
  icon: string;
  color: string;
  isDefault: boolean;
}

const categorySchema = new Schema<ICategory>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  name: { type: String, required: true },
  icon: { type: String, default: '📦' },
  color: { type: String, default: '#6366f1' },
  isDefault: { type: Boolean, default: false },
}, { timestamps: true });

export const Category = mongoose.model<ICategory>('Category', categorySchema);
