import OpenAI from "openai";

// Create OpenAI client only if API key is available
export const openai = process.env.OPENAI_API_KEY ? new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  organization: process.env.OPENAI_ORG_ID,
}) : null;

export const AI_MODELS = {
  GPT_4_TURBO: "gpt-4-turbo-preview",
  GPT_4: "gpt-4",
  GPT_3_5_TURBO: "gpt-3.5-turbo",
} as const;

export const AI_CONFIG = {
  DEFAULT_TEMPERATURE: 0.3,
  DEFAULT_MAX_TOKENS: 1000,
  RATE_LIMIT_RPM: 60,
  RATE_LIMIT_TPM: 90000,
} as const;

// Helper function to check if AI is available
export const isAIAvailable = () => !!openai;
