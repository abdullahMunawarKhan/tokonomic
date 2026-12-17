import { z } from 'zod';
import { MODEL_MAP } from './models';

export const TaskTypeSchema = z.enum([
  'chat',
  'classification_extraction',
  'summarisation',
  'code_generation',
  'rag_qa',
  'agentic_multistep',
]);

export const QualityRequirementSchema = z.enum([
  'must_stay_frontier',
  'good_enough',
  'cheapest_that_works',
]);

export const WorkloadLineSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1).max(100),
  modelId: z.string().refine((id) => MODEL_MAP.has(id), {
    message: 'Unknown modelId in catalog',
  }),
  requestsPerMonth: z.number().int().min(1).max(10_000_000_000),
  avgInputTokens: z.number().int().min(1).max(2_000_000),
  avgOutputTokens: z.number().int().min(1).max(500_000),
  taskType: TaskTypeSchema,
  qualityRequirement: QualityRequirementSchema,
  repeatedPrefixPct: z.number().min(0).max(100),
  batchablePct: z.number().min(0).max(100),
  /** Tracks which fields were guessed by the LLM during plain-English intake */
  inferredFields: z.array(z.string()).default([]),
});

export const WorkloadIntakeResponseSchema = z.object({
  lines: z.array(WorkloadLineSchema).min(1).max(10),
});

export const PlainEnglishRequestSchema = z.object({
  description: z
    .string()
    .trim()
    .min(10, 'Please describe your workload in at least 10 characters.')
    .max(1500, 'Description must be 1,500 characters or fewer.'),
});

export const ParseWorkloadRequestSchema = PlainEnglishRequestSchema;

export const LLMParseOutputSchema = z.object({
  workloads: z
    .array(WorkloadLineSchema.omit({ id: true }))
    .min(1)
    .max(10),
  confidenceNotes: z.string().optional(),
});

export const CreateReportRequestSchema = z.object({
  workloads: z.array(WorkloadLineSchema).min(1).max(10),
  companyName: z.string().max(100).optional(),
  workEmail: z.preprocess(
    (value) => (value === '' ? undefined : value),
    z.email().optional()
  ),
  roleTitle: z.string().max(80).optional(),
  monthlySpendBand: z.string().max(50).optional(),
  priceDropAlertEnabled: z.boolean().default(false),
});

/** Canonical monthly LLM spend bands captured during lead-unlock (MVP #5). */
export const MONTHLY_SPEND_BANDS = [
  '<$1k/mo',
  '$1k–$5k/mo',
  '$5k–$25k/mo',
  '$25k+/mo',
] as const;

export const MonthlySpendBandSchema = z.enum(MONTHLY_SPEND_BANDS);

export const LeadCaptureSchema = z.object({
  email: z.email('Please enter a valid work email.'),
  companyName: z.string().max(100).optional(),
  role: z.string().max(80).optional(),
  monthlySpendBand: z.string().max(50).optional(),
  priceDropAlertEnabled: z.boolean().default(false),
  lines: z.array(WorkloadLineSchema).min(1).max(10),
});

/** Payload accepted by PATCH /api/reports/[slug] to unlock a saved report. */
export const ReportUnlockRequestSchema = z.object({
  workEmail: z.string().trim().email('Valid work email is required'),
  companyName: z.string().trim().max(100).optional(),
  roleTitle: z.string().trim().max(80).optional(),
  spendBand: MonthlySpendBandSchema.optional(),
});

export type WorkloadLineInput = z.infer<typeof WorkloadLineSchema>;