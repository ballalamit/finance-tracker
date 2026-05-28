import { GoogleGenerativeAI } from '@google/generative-ai';
import Groq from 'groq-sdk';
import { config } from '../config';
import { logger } from '../utils/logger';

const genAI = new GoogleGenerativeAI(config.geminiApiKey);
const groq = config.groqApiKey ? new Groq({ apiKey: config.groqApiKey }) : null;

export interface ParsedTransaction {
  date: string;
  description: string;
  merchant: string;
  amount: number;
  type: 'debit' | 'credit';
  category: string;
  reference?: string;
}

const PARSE_PROMPT = `Extract ALL transactions from this bank/credit card/UPI statement text. Return ONLY a raw JSON array, no markdown, no explanation, no code blocks.

Each object in the array must have exactly these fields:
{"date":"YYYY-MM-DD","description":"full description","merchant":"clean name","amount":123.45,"type":"debit","category":"Food & Dining","reference":"ref123"}

Categories allowed: Food & Dining, Groceries, Shopping, Transport, Bills & Utilities, Entertainment, Health, Education, Transfer, Salary, EMI & Loans, Subscriptions, Fuel, Other

Rules:
- Normalize merchants: "ZPTO DLVRY" → "Zepto", "SWGY" → "Swiggy", "AMZN" → "Amazon"
- amount must be positive number
- type is "debit" or "credit"
- Skip balance entries, only include actual transactions
- Category "Transfer" for: self-transfers, moving money between own accounts, UPI to own name, NEFT/IMPS/RTGS to own accounts, wallet top-ups
- Category "Salary" for: salary credits, employer payments
- Return ONLY the JSON array, nothing else

Statement:
`;

const INSIGHTS_PROMPT = `Analyze these spending patterns and provide 3-5 brief actionable insights in JSON format:
[{"title": "...", "description": "...", "type": "warning|tip|info"}]

Spending data:
`;

async function tryGemini(prompt: string): Promise<string | null> {
  const models = ['gemini-2.5-flash-lite', 'gemini-3.5-flash'];
  for (const modelName of models) {
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const model = genAI.getGenerativeModel({ model: modelName });
        const result = await model.generateContent(prompt);
        return result.response.text();
      } catch (error: any) {
        const status = error?.status || error?.statusCode || error?.httpStatusCode;
        const message = error?.message || '';
        const isUnavailable = status === 503 || status === 429 || message.includes('503') || message.includes('429') || message.includes('overloaded') || message.includes('quota') || message.includes('RESOURCE_EXHAUSTED');
        const isNotFound = status === 404 || message.includes('404') || message.includes('not found');

        if (isNotFound) {
          logger.warn(`Gemini ${modelName} not found, skipping`);
          break;
        }
        if (isUnavailable) {
          logger.warn(`Gemini ${modelName} unavailable (attempt ${attempt}/2)`);
          await new Promise(r => setTimeout(r, attempt * 3000));
          continue;
        }
        // Unknown error - log and try next model
        logger.warn(`Gemini ${modelName} error: ${message}`);
        break;
      }
    }
  }
  return null;
}

async function tryGroq(prompt: string): Promise<string | null> {
  if (!groq) return null;
  // Groq free tier has low TPM limits, so truncate text more aggressively
  const truncatedPrompt = prompt.length > 15000 ? prompt.substring(0, 15000) : prompt;
  const models = ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant'];
  for (const model of models) {
    try {
      const response = await groq.chat.completions.create({
        model,
        messages: [{ role: 'user', content: truncatedPrompt }],
        temperature: 0.1,
        max_tokens: 4000,
      });
      return response.choices[0]?.message?.content || null;
    } catch (error: any) {
      const msg = error?.message || error?.error?.message || JSON.stringify(error);
      logger.warn(`Groq ${model} failed: ${msg}`);
      // If rate limit, wait and retry with smaller text
      if (msg.includes('rate_limit') || msg.includes('Request too large')) {
        const smallerPrompt = prompt.substring(0, 8000);
        try {
          const response = await groq.chat.completions.create({
            model,
            messages: [{ role: 'user', content: smallerPrompt }],
            temperature: 0.1,
            max_tokens: 4000,
          });
          return response.choices[0]?.message?.content || null;
        } catch {
          continue;
        }
      }
      continue;
    }
  }
  return null;
}

async function callAI(prompt: string): Promise<string> {
  // Try Gemini first, then Groq as fallback
  const geminiResult = await tryGemini(prompt);
  if (geminiResult) return geminiResult;

  logger.info('Gemini unavailable, falling back to Groq...');
  const groqResult = await tryGroq(prompt);
  if (groqResult) return groqResult;

  throw new Error('All AI providers are currently unavailable. Please try again in a few minutes.');
}

export const aiService = {
  async parseStatementText(text: string): Promise<ParsedTransaction[]> {
    // Split into chunks if text is too large (each chunk ~12K chars max for token safety)
    const CHUNK_SIZE = 12000;
    const chunks: string[] = [];

    if (text.length <= CHUNK_SIZE) {
      chunks.push(text);
    } else {
      // Split by lines to avoid cutting mid-transaction
      const lines = text.split('\n');
      let current = '';
      for (const line of lines) {
        if (current.length + line.length > CHUNK_SIZE && current.length > 0) {
          chunks.push(current);
          current = '';
        }
        current += line + '\n';
      }
      if (current.trim()) chunks.push(current);
    }

    logger.info(`AI parsing: ${text.length} chars in ${chunks.length} chunk(s)`);

    // Process each chunk
    const allTransactions: ParsedTransaction[] = [];
    for (let i = 0; i < chunks.length; i++) {
      const response = await callAI(PARSE_PROMPT + chunks[i]);
      const cleaned = response.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
      const jsonMatch = cleaned.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        try {
          const parsed = JSON.parse(jsonMatch[0]);
          allTransactions.push(...parsed);
        } catch {
          logger.warn(`Chunk ${i + 1}/${chunks.length}: Failed to parse JSON`);
        }
      } else {
        logger.warn(`Chunk ${i + 1}/${chunks.length}: No JSON array found`);
      }
    }

    return allTransactions;
  },

  async generateInsights(spendingData: any) {
    try {
      const response = await callAI(INSIGHTS_PROMPT + JSON.stringify(spendingData));
      const jsonMatch = response.match(/\[[\s\S]*\]/);
      return jsonMatch ? JSON.parse(jsonMatch[0]) : [];
    } catch {
      return [];
    }
  },

  async generateChatResponse(prompt: string): Promise<string> {
    return await callAI(prompt);
  },
};
