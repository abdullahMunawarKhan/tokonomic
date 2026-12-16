import { describe, expect, it } from 'vitest';
import {
  CreateReportRequestSchema,
  LLMParseOutputSchema,
} from '../schemas';

const workloadFields = {
  label: 'Support assistant',
  modelId: 'gpt-6.3-astra',
  requestsPerMonth: 40_000,
  avgInputTokens: 1_800,
  avgOutputTokens: 350,
  taskType: 'chat',
  qualityRequirement: 'good_enough',
  repeatedPrefixPct: 65,
  batchablePct: 0,
};

describe('API request schemas', () => {
  it('accepts canonical AI workload output without an ID and defaults inferred fields', () => {
    const result = LLMParseOutputSchema.safeParse({
      workloads: [workloadFields],
      confidenceNotes: 'Token counts were estimated.',
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.workloads[0]?.inferredFields).toEqual([]);
    }
  });

  it('rejects AI output using unsupported task and quality aliases', () => {
    const result = LLMParseOutputSchema.safeParse({
      workloads: [
        {
          ...workloadFields,
          taskType: 'summarization_chat',
          qualityRequirement: 'balanced',
        },
      ],
    });

    expect(result.success).toBe(false);
  });

  it('treats a blank optional lead email as absent and defaults alert preferences', () => {
    const result = CreateReportRequestSchema.safeParse({
      workloads: [{ ...workloadFields, id: 'workload-1' }],
      workEmail: '',
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.workEmail).toBeUndefined();
      expect(result.data.priceDropAlertEnabled).toBe(false);
    }
  });
});
