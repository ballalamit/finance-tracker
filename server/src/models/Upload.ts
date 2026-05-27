import mongoose, { Schema, Document } from 'mongoose';

export interface IUpload extends Document {
  userId: mongoose.Types.ObjectId;
  accountId: mongoose.Types.ObjectId;
  filename: string;
  status: 'processing' | 'completed' | 'failed';
  transactionsCount: number;
  error?: string;
}

const uploadSchema = new Schema<IUpload>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  accountId: { type: Schema.Types.ObjectId, ref: 'Account', required: true },
  filename: { type: String, required: true },
  status: { type: String, enum: ['processing', 'completed', 'failed'], default: 'processing' },
  transactionsCount: { type: Number, default: 0 },
  error: { type: String },
}, { timestamps: true });

export const Upload = mongoose.model<IUpload>('Upload', uploadSchema);
