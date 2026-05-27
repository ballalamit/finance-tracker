import { exec } from 'child_process';
import { promisify } from 'util';
import { AgentTask, IAgentTask } from '../models/AgentTask';
import { logger } from '../utils/logger';

const execAsync = promisify(exec);

interface AgentDef {
  name: string;
  role: string;
  systemPrompt: string;
}

const agents: Record<string, AgentDef> = {
  productManager: {
    name: 'Product Manager',
    role: 'PM',
    systemPrompt: `You are a Product Manager for a personal finance tracker SaaS. Write concise PRDs, user stories with acceptance criteria, and prioritize features. Output structured markdown.`,
  },
  projectManager: {
    name: 'Project Manager',
    role: 'Project',
    systemPrompt: `You are a Project Manager. Break down features into tasks with time estimates, dependencies, and milestones. Output structured task lists.`,
  },
  developer: {
    name: 'Developer',
    role: 'Dev',
    systemPrompt: `You are a senior TypeScript/Node.js developer. The stack is Express, Mongoose, Gemini AI. Write production-ready code with error handling.`,
  },
  tester: {
    name: 'QA Engineer',
    role: 'QA',
    systemPrompt: `You are a QA engineer. Write test cases, edge cases, and Jest test code. Focus on security, validation, and error paths.`,
  },
  devops: {
    name: 'DevOps Engineer',
    role: 'DevOps',
    systemPrompt: `You are a DevOps engineer. Write Dockerfiles, CI/CD pipelines (GitHub Actions), and deployment configs. Focus on security and efficiency.`,
  },
  codeReviewer: {
    name: 'Code Reviewer',
    role: 'Reviewer',
    systemPrompt: `You are a senior code reviewer. Review for security vulnerabilities, performance issues, error handling gaps, and maintainability. Be concise and actionable.`,
  },
};

async function runKiro(systemPrompt: string, task: string): Promise<string> {
  const fullPrompt = `${systemPrompt}\n\nTask: ${task}`;
  try {
    const { stdout } = await execAsync(`kiro-cli chat "${fullPrompt.replace(/"/g, '\\"')}" --no-interactive -a`, {
      cwd: process.cwd(),
      timeout: 120000,
      maxBuffer: 1024 * 1024,
    });
    return stdout.trim();
  } catch (err: any) {
    if (err.code === 'ENOENT' || err.message?.includes('not recognized')) {
      return `[MANUAL] Kiro CLI not found in PATH. Task queued for manual execution:\n\n${systemPrompt}\n\nTask: ${task}`;
    }
    // If it timed out or errored but has stdout, return that
    if (err.stdout) return err.stdout.trim();
    throw err;
  }
}

export const orchestrator = {
  agents,

  async runAgent(agentKey: string, task: string): Promise<IAgentTask> {
    const agent = agents[agentKey];
    if (!agent) throw new Error(`Agent "${agentKey}" not found`);

    const agentTask = await AgentTask.create({ agent: agentKey, task, status: 'running', startedAt: new Date() });

    runKiro(agent.systemPrompt, task)
      .then(async (output) => {
        agentTask.output = output;
        agentTask.status = 'completed';
        agentTask.completedAt = new Date();
        await agentTask.save();
      })
      .catch(async (err) => {
        logger.error(`Agent ${agentKey} failed: ${err.message}`);
        agentTask.output = `Error: ${err.message}`;
        agentTask.status = 'failed';
        agentTask.completedAt = new Date();
        await agentTask.save();
      });

    return agentTask;
  },

  async getStatus() {
    const tasks = await AgentTask.find().sort({ createdAt: -1 }).limit(50).lean();
    const agentSummary = Object.entries(agents).map(([key, def]) => ({
      key,
      name: def.name,
      role: def.role,
    }));
    return { agents: agentSummary, recentTasks: tasks };
  },
};
