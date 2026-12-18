'use client';

import { useMemo, useState } from 'react';
import { calculateWorkloadOptimization } from '@/lib/cost-engine';
import type { WorkloadLineInput } from '@/lib/schemas';

const LEVERS = [
  { key: 'downgrade', label: 'Model Downgrade' },
  { key: 'caching', label: 'Prompt Caching' },
  { key: 'batch', label: 'Batch API Pricing' },
  { key: 'routing', label: 'Complexity Routing' },
  { key: 'meterlineDiscount', label: 'Meterline Committed Rate' },
] as const;

const EXAMPLES: Array<{ name: string; line: WorkloadLineInput }> = [
  {
    name: 'B2B Support Copilot',
    line: {
      id: 'example-support',
      label: 'B2B Support Copilot',
      modelId: 'gpt-6.3-astra',
      requestsPerMonth: 1_200_000,
      avgInputTokens: 2_500,
      avgOutputTokens: 350,
      taskType: 'chat',
      qualityRequirement: 'good_enough',
      repeatedPrefixPct: 80,
      batchablePct: 20,
      inferredFields: [],
    },
  },
  {
    name: 'Legal Doc Classifier',
    line: {
      id: 'example-legal',
      label: 'Legal Doc Classifier',
      modelId: 'claude-opus-5-5',
      requestsPerMonth: 400_000,
      avgInputTokens: 4_000,
      avgOutputTokens: 300,
      taskType: 'classification_extraction',
      qualityRequirement: 'cheapest_that_works',
      repeatedPrefixPct: 50,
      batchablePct: 100,
      inferredFields: [],
    },
  },
  {
    name: 'Coding Assistant',
    line: {
      id: 'example-coding',
      label: 'Coding Assistant',
      modelId: 'claude-sonnet-5-5',
      requestsPerMonth: 850_000,
      avgInputTokens: 3_200,
      avgOutputTokens: 900,
      taskType: 'code_generation',
      qualityRequirement: 'must_stay_frontier',
      repeatedPrefixPct: 60,
      batchablePct: 0,
      inferredFields: [],
    },
  },
];

function formatUsd(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount);
}

interface FiveLeversShowcaseProps {
  id?: string;
}

export function FiveLeversShowcase({ id = 'five-levers' }: FiveLeversShowcaseProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const active = EXAMPLES[activeIndex];

  const summary = useMemo(
    () => calculateWorkloadOptimization([active.line]),
    [active.line]
  );

  const { currentMonthlySpend, optimizedMonthlySpend, savingsPercent } = summary;
  const denominator = Math.max(currentMonthlySpend, 1);

  // Walk the levers sequentially so the non-overlapping math is obvious.
  const waterfall = LEVERS.reduce<
    Array<{
      key: (typeof LEVERS)[number]['key'];
      label: string;
      saved: number;
      before: number;
      after: number;
    }>
  >((rows, lever) => {
    const saved = summary.leverTotals[lever.key];
    const before = rows.length === 0 ? currentMonthlySpend : rows[rows.length - 1].after;
    rows.push({ ...lever, saved, before, after: Math.max(0, before - saved) });
    return rows;
  }, []);

  return (
    <section id={id} className="scroll-mt-20 border-t border-slate-200 bg-white py-16 sm:py-20">
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-wide text-emerald-600">
            The 5-Lever Engine
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Every lever stacks on the remaining spend
          </h2>
          <p className="mt-3 text-base text-slate-600">
            Pick a realistic workload to see how each deterministic lever reduces the balance
            that the next one operates on.
          </p>
        </div>

        {/* Workload toggle pills */}
        <div className="mt-8 flex flex-wrap gap-2" role="tablist" aria-label="Example workloads">
          {EXAMPLES.map((example, index) => {
            const isActive = index === activeIndex;
            return (
              <button
                key={example.name}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveIndex(index)}
                className={
                  isActive
                    ? 'h-10 rounded-full bg-slate-900 px-4 text-sm font-semibold text-white'
                    : 'h-10 rounded-full border border-slate-300 bg-white px-4 text-sm font-medium text-slate-600 transition-colors hover:border-slate-400 hover:text-slate-900'
                }
              >
                {example.name}
              </button>
            );
          })}
        </div>

        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Summary */}
          <div className="lg:col-span-4">
            <div className="rounded-2xl border border-slate-200 bg-[#f8fafc] p-6">
              <p className="text-sm font-medium text-slate-500">Current monthly spend</p>
              <p className="mt-1 font-mono text-3xl font-semibold text-slate-900">
                {formatUsd(currentMonthlySpend)}
              </p>

              <div className="mt-5 flex items-center justify-between border-t border-slate-200 pt-5">
                <span className="text-sm text-slate-500">Optimized monthly spend</span>
                <span className="font-mono text-xl font-semibold text-slate-900">
                  {formatUsd(optimizedMonthlySpend)}
                </span>
              </div>

              <div className="mt-4 inline-flex items-center rounded-full bg-emerald-500 px-3 py-1 font-mono text-sm font-bold text-slate-950">
                −{savingsPercent.toFixed(1)}% Savings
              </div>
              <p className="mt-4 text-xs leading-relaxed text-slate-500">
                Prompt caching uses a realistic 75% efficiency rather than a theoretical 100%
                hit rate.
              </p>
            </div>
          </div>

          {/* Waterfall */}
          <div className="lg:col-span-8">
            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="mb-5 flex items-center justify-between text-sm font-medium text-slate-500">
                <span>Lever</span>
                <span>Remaining spend</span>
              </div>
              <ol className="space-y-5">
                {waterfall.map((lever, index) => {
                  const widthPct = Math.min(100, (lever.saved / denominator) * 100);
                  return (
                    <li key={lever.key}>
                      <div className="flex items-center justify-between gap-4">
                        <span className="text-sm font-medium text-slate-800">
                          <span className="mr-2 font-mono text-xs text-slate-400">
                            {index + 1}
                          </span>
                          {lever.label}
                        </span>
                        <span className="font-mono text-sm font-semibold text-emerald-600">
                          −{formatUsd(lever.saved)}
                        </span>
                      </div>
                      <div className="mt-2 flex items-center gap-3">
                        <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                          <span
                            className="block h-full rounded-full bg-emerald-500 transition-[width] duration-700 ease-out"
                            style={{
                              width: `${widthPct}%`,
                              transitionDelay: `${index * 70}ms`,
                            }}
                          />
                        </span>
                        <span className="w-24 shrink-0 text-right font-mono text-xs text-slate-500">
                          {formatUsd(lever.after)}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ol>
              <div className="mt-6 flex items-center justify-between border-t border-slate-200 pt-5">
                <span className="text-sm font-semibold text-slate-800">Final optimized spend</span>
                <span className="font-mono text-lg font-semibold text-slate-900">
                  {formatUsd(optimizedMonthlySpend)} / mo
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
