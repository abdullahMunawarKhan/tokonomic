import { describe, expect, it } from 'vitest';
import { calculateWorkloadOptimization } from '../cost-engine';
import {
    PlainEnglishRequestSchema,
    WorkloadIntakeResponseSchema,
    WorkloadLineSchema,
} from '../schemas';

describe('Toknomic Deterministic Cost Engine', () => {
    it('1. calculates exact baseline monthly spend from published per-1M token prices', () => {
        // GPT-6.3 Astra: $8/1M input, $40/1M output
        // 100k requests * (1000 input + 500 output) = 100M input ($800) + 50M output ($2000) = $2,800
        const result = calculateWorkloadOptimization([
            {
                id: 'line-1',
                label: 'Support Bot',
                modelId: 'gpt-6.3-astra',
                requestsPerMonth: 100_000,
                avgInputTokens: 1_000,
                avgOutputTokens: 500,
                taskType: 'chat',
                qualityRequirement: 'must_stay_frontier',
                repeatedPrefixPct: 0,
                batchablePct: 0,
                inferredFields: [],
            },
        ]);

        expect(result.currentMonthlySpend).toBeCloseTo(2800, 2);
    });

    it('2. recommends cheapest model meeting quality tier without violating frontier constraint', () => {
        const result = calculateWorkloadOptimization([
            {
                id: 'line-1',
                label: 'Complex Agent',
                modelId: 'gpt-6.3-astra',
                requestsPerMonth: 50_000,
                avgInputTokens: 2_000,
                avgOutputTokens: 500,
                taskType: 'agentic_multistep',
                qualityRequirement: 'must_stay_frontier',
                repeatedPrefixPct: 0,
                batchablePct: 0,
                inferredFields: [],
            },
        ]);

        // DeepSeek V4 Pro ($1.32/$3.96) is the cheapest frontier-capable agentic model
        expect(result.lines[0].recommendedModel.id).toBe('deepseek-v4-pro');
        expect(result.leverTotals.downgrade).toBeGreaterThan(0);
    });

    it('3. prevents double-counting: caching is calculated on the NEW downgraded model, not the expensive old model', () => {
        const noCache = calculateWorkloadOptimization([
            {
                id: 'line-1',
                label: 'Ticket Tagger',
                modelId: 'gpt-6.3-astra',
                requestsPerMonth: 1_000_000,
                avgInputTokens: 1_000,
                avgOutputTokens: 100,
                taskType: 'classification_extraction',
                qualityRequirement: 'cheapest_that_works',
                repeatedPrefixPct: 0,
                batchablePct: 0,
                inferredFields: [],
            },
        ]);

        const withCache = calculateWorkloadOptimization([
            {
                id: 'line-1',
                label: 'Ticket Tagger',
                modelId: 'gpt-6.3-astra',
                requestsPerMonth: 1_000_000,
                avgInputTokens: 1_000,
                avgOutputTokens: 100,
                taskType: 'classification_extraction',
                qualityRequirement: 'cheapest_that_works',
                repeatedPrefixPct: 100,
                batchablePct: 0,
                inferredFields: [],
            },
        ]);

        // Cheapest model is Llama 4 Scout ($0.11/1M input, $0.055/1M cached).
        // 1B input tokens = $110. With 75% cache efficiency: 0.75 * ($110 - $55) = $41.25.
        expect(withCache.lines[0].recommendedModel.id).toBe('meta-llama/llama-4-scout');
        expect(withCache.leverTotals.caching).toBeCloseTo(41.25, 2);
        expect(withCache.leverTotals.downgrade).toBeCloseTo(
            noCache.leverTotals.downgrade,
            2
        );
    });

    it('4. lever savings sum cleanly to total monthly savings without exceeding current spend', () => {
        const result = calculateWorkloadOptimization([
            {
                id: 'line-1',
                label: 'Mixed RAG Pipeline',
                modelId: 'claude-opus-5-5',
                requestsPerMonth: 200_000,
                avgInputTokens: 3_000,
                avgOutputTokens: 400,
                taskType: 'rag_qa',
                qualityRequirement: 'good_enough',
                repeatedPrefixPct: 70,
                batchablePct: 40,
                inferredFields: [],
            },
        ]);

        const { downgrade, caching, batch, routing, meterlineDiscount } =
            result.leverTotals;
        const sumOfLevers =
            downgrade + caching + batch + routing + meterlineDiscount;

        expect(sumOfLevers).toBeCloseTo(result.monthlySavings, 4);
        expect(result.optimizedMonthlySpend).toBeGreaterThanOrEqual(0);
        expect(result.annualSavings).toBeCloseTo(result.monthlySavings * 12, 4);
    });
    it('5. applies 0 batch discount and surfaces warning when recommended model lacks Batch API', () => {
        const result = calculateWorkloadOptimization([
            {
                id: 'line-1',
                label: 'Frontier DeepSeek RAG',
                modelId: 'deepseek-v4-pro',
                requestsPerMonth: 100_000,
                avgInputTokens: 1_000,
                avgOutputTokens: 500,
                taskType: 'rag_qa',
                qualityRequirement: 'must_stay_frontier',
                repeatedPrefixPct: 0,
                batchablePct: 100,
                inferredFields: [],
            },
        ]);

        expect(result.lines[0].recommendedModel.id).toBe('deepseek-v4-pro');
        expect(result.leverTotals.batch).toBe(0);
        expect(result.lines[0].warnings.length).toBeGreaterThan(0);
    });

    it('6. handles already-optimal model honestly without negative downgrade savings', () => {
        const result = calculateWorkloadOptimization([
            {
                id: 'line-1',
                label: 'Already Lean Classifier',
                modelId: 'meta-llama/llama-4-scout',
                requestsPerMonth: 10_000,
                avgInputTokens: 200,
                avgOutputTokens: 50,
                taskType: 'classification_extraction',
                qualityRequirement: 'cheapest_that_works',
                repeatedPrefixPct: 0,
                batchablePct: 0,
                inferredFields: [],
            },
        ]);

        expect(result.leverTotals.downgrade).toBe(0);
        expect(result.lines[0].recommendedModel.id).toBe('meta-llama/llama-4-scout');
    });

    it('7. aggregates multi-line workloads accurately', () => {
        const result = calculateWorkloadOptimization([
            {
                id: 'l1',
                label: 'Chat',
                modelId: 'gpt-6.3-astra',
                requestsPerMonth: 40_000,
                avgInputTokens: 2_000,
                avgOutputTokens: 400,
                taskType: 'chat',
                qualityRequirement: 'good_enough',
                repeatedPrefixPct: 60,
                batchablePct: 0,
                inferredFields: [],
            },
            {
                id: 'l2',
                label: 'Nightly Tagger',
                modelId: 'claude-sonnet-5-5',
                requestsPerMonth: 200_000,
                avgInputTokens: 500,
                avgOutputTokens: 50,
                taskType: 'classification_extraction',
                qualityRequirement: 'cheapest_that_works',
                repeatedPrefixPct: 20,
                batchablePct: 100,
                inferredFields: [],
            },
        ]);

        expect(result.lines).toHaveLength(2);
        expect(result.currentMonthlySpend).toBeCloseTo(
            result.lines[0].currentMonthlyCost + result.lines[1].currentMonthlyCost,
            4
        );
    });

    it('11. upgrades to the cheapest qualifying model and flags the cost increase instead of silently keeping an under-qualified model', () => {
        const result = calculateWorkloadOptimization([
            {
                id: 'line-1',
                label: 'Agentic Pipeline on a Small Model',
                modelId: 'gpt-6-luna',
                requestsPerMonth: 100_000,
                avgInputTokens: 1_000,
                avgOutputTokens: 500,
                taskType: 'agentic_multistep',
                qualityRequirement: 'must_stay_frontier',
                repeatedPrefixPct: 0,
                batchablePct: 0,
                inferredFields: [],
            },
        ]);

        const line = result.lines[0];
        // GPT-6 Luna is a small model and cannot satisfy must_stay_frontier agentic work,
        // so the engine must recommend the cheapest frontier-capable model even though it costs more.
        expect(line.currentModel.id).toBe('gpt-6-luna');
        expect(line.recommendedModel.id).toBe('deepseek-v4-pro');
        expect(line.leverBreakdown.downgrade).toBe(0);
        expect(line.warnings.join(' ')).toMatch(/does not meet/);
        expect(line.reason).toMatch(/does not meet|raises base token cost/);
        // The upgrade costs more than the current spend, so no positive savings are claimed.
        expect(line.optimizedMonthlyCost).toBeGreaterThan(line.currentMonthlyCost);
        expect(result.monthlySavings).toBe(0);
    });
});

describe('Toknomic Zod Schema Validation (LLM Output & Abuse Guards)', () => {
    it('8. accepts valid structured LLM intake output with inferred field tags', () => {
        const parsed = WorkloadIntakeResponseSchema.safeParse({
            lines: [
                {
                    id: 'w1',
                    label: 'Support Assistant',
                    modelId: 'gpt-6.3-astra',
                    requestsPerMonth: 40000,
                    avgInputTokens: 1800,
                    avgOutputTokens: 350,
                    taskType: 'chat',
                    qualityRequirement: 'good_enough',
                    repeatedPrefixPct: 65,
                    batchablePct: 0,
                    inferredFields: ['avgInputTokens', 'avgOutputTokens'],
                },
            ],
        });

        expect(parsed.success).toBe(true);
    });

    it('9. rejects hallucinated model IDs from LLM output so fallback triggers cleanly', () => {
        const parsed = WorkloadIntakeResponseSchema.safeParse({
            lines: [
                {
                    id: 'w1',
                    label: 'Hallucinated Model',
                    modelId: 'gpt-99-ultra-fake',
                    requestsPerMonth: 10000,
                    avgInputTokens: 500,
                    avgOutputTokens: 200,
                    taskType: 'chat',
                    qualityRequirement: 'good_enough',
                    repeatedPrefixPct: 0,
                    batchablePct: 0,
                    inferredFields: [],
                },
            ],
        });

        expect(parsed.success).toBe(false);
    });

    it('10. rejects out-of-bounds percentages and oversized prompt-stuffing inputs', () => {
        const badPercent = WorkloadLineSchema.safeParse({
            id: 'w1',
            label: 'Bad Percent',
            modelId: 'gpt-6-luna',
            requestsPerMonth: 1000,
            avgInputTokens: 100,
            avgOutputTokens: 50,
            taskType: 'chat',
            qualityRequirement: 'good_enough',
            repeatedPrefixPct: 150, // > 100%
            batchablePct: -10,
            inferredFields: [],
        });
        expect(badPercent.success).toBe(false);

        const longInput = PlainEnglishRequestSchema.safeParse({
            description: 'a'.repeat(1501), // Exceeds 1,500-char abuse cap
        });
        expect(longInput.success).toBe(false);
    });
});