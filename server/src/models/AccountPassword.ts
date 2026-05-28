import mongoose, { Schema, Document } from 'mongoose';

export interface IAccountPassword extends Document {
  userId: mongoose.Types.ObjectId;
  accountId: mongoose.Types.ObjectId;
  password: string;
}

const accountPasswordSchema = new Schema<IAccountPassword>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  accountId: { type: Schema.Types.ObjectId, ref: 'Account', required: true },
  password: { type: String, required: true },
}, { timestamps: true });

accountPasswordSchema.index({ userId: 1, accountId: 1 }, { unique: true });

export const AccountPassword = mongoose.model<IAccountPassword>('AccountPassword', accountPasswordSchema);
