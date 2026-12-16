export type ProviderId =
  | 'openai'
  | 'anthropic'
  | 'google'
  | 'mistral'
  | 'deepseek'
  | 'groq';

export type ModelTier = 'flagship' | 'mid' | 'small';

export type TaskType =
  | 'chat'
  | 'classification_extraction'
  | 'summarisation'
  | 'code_generation'
  | 'rag_qa'
  | 'agentic_multistep';

export type QualityRequirement =
  | 'must_stay_frontier'
  | 'good_enough'
  | 'cheapest_that_works';

export interface ModelSpec {
  id: string;
  name: string;
  provider: ProviderId;
  providerLabel: string;
  tier: ModelTier;
  inputPer1M: number;       // USD per 1M input tokens
  cachedInputPer1M: number; // USD per 1M cached read tokens
  outputPer1M: number;      // USD per 1M output tokens
  batchDiscount: number;    // 0.5 for 50% off, 0 if unsupported
  /** Minimum quality tier this model satisfies per task type (1 = frontier, 2 = mid, 3 = small) */
  taskCapability: Record<TaskType, 1 | 2 | 3>;
  tradeoffNote: string;
}

export const MODEL_CATALOG: ModelSpec[] = [
  // OpenAI
  {
    id: 'gpt-6.3-astra',
    name: 'GPT-6.3 Astra',
    provider: 'openai',
    providerLabel: 'OpenAI',
    tier: 'flagship',
    inputPer1M: 8.0,
    cachedInputPer1M: 0.4,
    outputPer1M: 40.0,
    batchDiscount: 0.5,
    taskCapability: {
      chat: 1,
      classification_extraction: 1,
      summarisation: 1,
      code_generation: 1,
      rag_qa: 1,
      agentic_multistep: 1,
    },
    tradeoffNote: 'Maximum reasoning reliability; highest token cost.',
  },
  {
    id: 'gpt-6.2-sol',
    name: 'GPT-6.2 Sol',
    provider: 'openai',
    providerLabel: 'OpenAI',
    tier: 'mid',
    inputPer1M: 2.0,
    cachedInputPer1M: 0.1,
    outputPer1M: 10.0,
    batchDiscount: 0.5,
    taskCapability: {
      chat: 2,
      classification_extraction: 2,
      summarisation: 2,
      code_generation: 2,
      rag_qa: 2,
      agentic_multistep: 2,
    },
    tradeoffNote: '75% cheaper than Astra while preserving strong structured output.',
  },
  {
    id: 'gpt-6-luna',
    name: 'GPT-6 Luna',
    provider: 'openai',
    providerLabel: 'OpenAI',
    tier: 'small',
    inputPer1M: 0.1,
    cachedInputPer1M: 0.01,
    outputPer1M: 0.5,
    batchDiscount: 0.5,
    taskCapability: {
      chat: 3,
      classification_extraction: 3,
      summarisation: 3,
      code_generation: 3,
      rag_qa: 3,
      agentic_multistep: 3,
    },
    tradeoffNote: 'Ultra-low latency & cost; avoid for deep multi-step tool chains.',
  },

  // Anthropic
  {
    id: 'claude-opus-5-5',
    name: 'Claude Opus 5.5',
    provider: 'anthropic',
    providerLabel: 'Anthropic',
    tier: 'flagship',
    inputPer1M: 4.0,
    cachedInputPer1M: 0.2,
    outputPer1M: 20.0,
    batchDiscount: 0.5,
    taskCapability: {
      chat: 1,
      classification_extraction: 1,
      summarisation: 1,
      code_generation: 1,
      rag_qa: 1,
      agentic_multistep: 1,
    },
    tradeoffNote: 'Top-ranked on SWE-bench & complex multi-step coding.',
  },
  {
    id: 'claude-sonnet-5-5',
    name: 'Claude Sonnet 5.5',
    provider: 'anthropic',
    providerLabel: 'Anthropic',
    tier: 'mid',
    inputPer1M: 2.0,
    cachedInputPer1M: 0.1,
    outputPer1M: 10.0,
    batchDiscount: 0.5,
    taskCapability: {
      chat: 2,
      classification_extraction: 2,
      summarisation: 2,
      code_generation: 1, // Frontier-grade coding at mid price
      rag_qa: 2,
      agentic_multistep: 2,
    },
    tradeoffNote: 'Near-Opus coding & agentic accuracy at half the cost.',
  },
  {
    id: 'claude-haiku-5-5',
    name: 'Claude Haiku 5.5',
    provider: 'anthropic',
    providerLabel: 'Anthropic',
    tier: 'small',
    inputPer1M: 0.1,
    cachedInputPer1M: 0.01,
    outputPer1M: 0.5,
    batchDiscount: 0.5,
    taskCapability: {
      chat: 3,
      classification_extraction: 3,
      summarisation: 3,
      code_generation: 3,
      rag_qa: 3,
      agentic_multistep: 3,
    },
    tradeoffNote: 'Fast, reliable JSON extraction & classification with 90% cache discount.',
  },

  // Google Gemini
  {
    id: 'gemini-4-argon',
    name: 'Gemini 4 Argon',
    provider: 'google',
    providerLabel: 'Google',
    tier: 'flagship',
    inputPer1M: 4.0,
    cachedInputPer1M: 0.2,
    outputPer1M: 20.0,
    batchDiscount: 0.5,
    taskCapability: {
      chat: 1,
      classification_extraction: 1,
      summarisation: 1,
      code_generation: 1,
      rag_qa: 1,
      agentic_multistep: 1,
    },
    tradeoffNote: 'Frontier multimodal & long-context reasoning.',
  },
  {
    id: 'gemini-3.8-flash',
    name: 'Gemini 3.8 Flash',
    provider: 'google',
    providerLabel: 'Google',
    tier: 'mid',
    inputPer1M: 0.75,
    cachedInputPer1M: 0.075,
    outputPer1M: 3.75,
    batchDiscount: 0.5,
    taskCapability: {
      chat: 2,
      classification_extraction: 2,
      summarisation: 2,
      code_generation: 2,
      rag_qa: 2,
      agentic_multistep: 2,
    },
    tradeoffNote: 'Strongest price-to-intelligence ratio for RAG and mid-tier chat.',
  },
  {
    id: 'gemini-3.1-flash-lite',
    name: 'Gemini 3.1 Flash-Lite',
    provider: 'google',
    providerLabel: 'Google',
    tier: 'small',
    inputPer1M: 0.25,
    cachedInputPer1M: 0.025,
    outputPer1M: 1.5,
    batchDiscount: 0.5,
    taskCapability: {
      chat: 3,
      classification_extraction: 3,
      summarisation: 3,
      code_generation: 3,
      rag_qa: 3,
      agentic_multistep: 3,
    },
    tradeoffNote: 'High-throughput summarization & tagging with native batch support.',
  },

  // Mistral
  {
    id: 'mistral-medium-3-5',
    name: 'Mistral Medium 3.5',
    provider: 'mistral',
    providerLabel: 'Mistral',
    tier: 'flagship',
    inputPer1M: 1.5,
    cachedInputPer1M: 0.15,
    outputPer1M: 7.5,
    batchDiscount: 0,
    taskCapability: {
      chat: 1,
      classification_extraction: 1,
      summarisation: 1,
      code_generation: 1,
      rag_qa: 1,
      agentic_multistep: 2,
    },
    tradeoffNote: 'Cost-effective European frontier model; lacks native batch discount.',
  },
  {
    id: 'mistral-large-2512',
    name: 'Mistral Large 3',
    provider: 'mistral',
    providerLabel: 'Mistral',
    tier: 'mid',
    inputPer1M: 0.5,
    cachedInputPer1M: 0.05,
    outputPer1M: 1.5,
    batchDiscount: 0,
    taskCapability: {
      chat: 2,
      classification_extraction: 2,
      summarisation: 2,
      code_generation: 2,
      rag_qa: 2,
      agentic_multistep: 3,
    },
    tradeoffNote: 'Very cheap output tokens ($1.50/1M) for long-form summarization.',
  },
  {
    id: 'mistral-small-2603',
    name: 'Mistral Small 4',
    provider: 'mistral',
    providerLabel: 'Mistral',
    tier: 'small',
    inputPer1M: 0.15,
    cachedInputPer1M: 0.015,
    outputPer1M: 0.6,
    batchDiscount: 0,
    taskCapability: {
      chat: 3,
      classification_extraction: 3,
      summarisation: 3,
      code_generation: 3,
      rag_qa: 3,
      agentic_multistep: 3,
    },
    tradeoffNote: 'Compact model for simple classification and routing.',
  },

  // DeepSeek
  {
    id: 'deepseek-v4-pro',
    name: 'DeepSeek V4 Pro',
    provider: 'deepseek',
    providerLabel: 'DeepSeek',
    tier: 'flagship',
    inputPer1M: 1.32,
    cachedInputPer1M: 0.044,
    outputPer1M: 3.96,
    batchDiscount: 0,
    taskCapability: {
      chat: 1,
      classification_extraction: 1,
      summarisation: 1,
      code_generation: 1,
      rag_qa: 1,
      agentic_multistep: 1,
    },
    tradeoffNote: 'Frontier reasoning & code at ~1/6th OpenAI flagship cost; 96% cache discount.',
  },
  {
    id: 'deepseek-flash',
    name: 'DeepSeek V4.1 Flash',
    provider: 'deepseek',
    providerLabel: 'DeepSeek',
    tier: 'mid',
    inputPer1M: 0.3,
    cachedInputPer1M: 0.006,
    outputPer1M: 1.2,
    batchDiscount: 0,
    taskCapability: {
      chat: 2,
      classification_extraction: 2,
      summarisation: 2,
      code_generation: 2,
      rag_qa: 2,
      agentic_multistep: 3,
    },
    tradeoffNote: 'Unbeatable cache read pricing ($0.006/1M) for repeated system prompts.',
  },
  {
    id: 'deepseek-flash-offpeak',
    name: 'DeepSeek V4.1 Flash (Off-Peak)',
    provider: 'deepseek',
    providerLabel: 'DeepSeek',
    tier: 'small',
    inputPer1M: 0.15,
    cachedInputPer1M: 0.003,
    outputPer1M: 0.6,
    batchDiscount: 0,
    taskCapability: {
      chat: 3,
      classification_extraction: 3,
      summarisation: 3,
      code_generation: 3,
      rag_qa: 3,
      agentic_multistep: 3,
    },
    tradeoffNote: '50% off-peak discount window; ideal for async UTC night jobs.',
  },

  // Groq (Open-Weight Hosted)
  {
    id: 'qwen/qwen3.8-27b',
    name: 'Qwen 3.8 27B (Groq)',
    provider: 'groq',
    providerLabel: 'Groq (Open-Weight)',
    tier: 'flagship',
    inputPer1M: 0.8,
    cachedInputPer1M: 0.4,
    outputPer1M: 4.0,
    batchDiscount: 0.5,
    taskCapability: {
      chat: 2,
      classification_extraction: 1,
      summarisation: 1,
      code_generation: 2,
      rag_qa: 2,
      agentic_multistep: 2,
    },
    tradeoffNote: 'Sub-second LPU inference; zero data retention option.',
  },
  {
    id: 'meta-llama/llama-4-maverick',
    name: 'Llama 4 Maverick (Groq)',
    provider: 'groq',
    providerLabel: 'Groq (Open-Weight)',
    tier: 'mid',
    inputPer1M: 0.2,
    cachedInputPer1M: 0.1,
    outputPer1M: 0.6,
    batchDiscount: 0.5,
    taskCapability: {
      chat: 2,
      classification_extraction: 2,
      summarisation: 2,
      code_generation: 2,
      rag_qa: 2,
      agentic_multistep: 3,
    },
    tradeoffNote: 'Open-weight MoE with 50% batch discount and ultra-fast tokens/sec.',
  },
  {
    id: 'meta-llama/llama-4-scout',
    name: 'Llama 4 Scout (Groq)',
    provider: 'groq',
    providerLabel: 'Groq (Open-Weight)',
    tier: 'small',
    inputPer1M: 0.11,
    cachedInputPer1M: 0.055,
    outputPer1M: 0.34,
    batchDiscount: 0.5,
    taskCapability: {
      chat: 3,
      classification_extraction: 3,
      summarisation: 3,
      code_generation: 3,
      rag_qa: 3,
      agentic_multistep: 3,
    },
    tradeoffNote: 'Cheapest open-weight hosted option for high-volume extraction.',
  },
];

export const MODEL_MAP = new Map<string, ModelSpec>(
  MODEL_CATALOG.map((m) => [m.id, m])
);

export function getRequiredCapabilityLevel(req: QualityRequirement): 1 | 2 | 3 {
  if (req === 'must_stay_frontier') return 1;
  if (req === 'good_enough') return 2;
  return 3;
}