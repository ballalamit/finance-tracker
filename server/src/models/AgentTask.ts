import mongoose, { Schema, Document } from 'mongoose';

export interface IAgentTask extends Document {
  agent: string;
  task: string;
  status: 'queued' | 'running' | 'completed' | 'failed';
  output: string;
  startedAt?: Date;
  completedAt?: Date;
  tokenUsage?: number;
  createdAt: Date;
}

const AgentTaskSchema = new Schema<IAgentTask>({
  agent: { type: String, required: true },
  task: { type: String, required: true },
  status: { type: String, enum: ['queued', 'running', 'completed', 'failed'], default: 'queued' },
  output: { type: String, default: '' },
  startedAt: Date,
  completedAt: Date,
  tokenUsage: Number,
}, { timestamps: true });

export const AgentTask = mongoose.model<IAgentTask>('AgentTask', AgentTaskSchema);
