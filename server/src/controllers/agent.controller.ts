import { Request, Response } from 'express';
import { orchestrator } from '../services/orchestrator.service';
import { AgentTask } from '../models/AgentTask';
import { asyncHandler } from '../utils/asyncHandler';

export const agentController = {
  runAgent: asyncHandler(async (req: Request, res: Response) => {
    const { agent, task } = req.body;
    if (!agent || !task) return res.status(400).json({ error: 'agent and task are required' });
    const result = await orchestrator.runAgent(agent, task);
    res.status(202).json(result);
  }),

  getStatus: asyncHandler(async (_req: Request, res: Response) => {
    const status = await orchestrator.getStatus();
    res.json(status);
  }),

  getTask: asyncHandler(async (req: Request, res: Response) => {
    const task = await AgentTask.findById(req.params.id).lean();
    if (!task) return res.status(404).json({ error: 'Task not found' });
    res.json(task);
  }),
};
