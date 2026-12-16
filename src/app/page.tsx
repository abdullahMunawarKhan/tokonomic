'use client';

import { useState } from 'react';
import { Calculator, CheckCircle2, Layers, ShieldCheck } from 'lucide-react';
import { type WorkloadLineInput } from '@/lib/schemas';
import { WorkloadIntake } from '@/components/WorkloadIntake';
import { OptimizationDashboard } from '@/components/OptimizationDashboard';
import { Badge } from '@/components/ui/badge';

const INITIAL_WORKLOADS: WorkloadLineInput[] = [
  {
    id: 'default-1',
    label: 'Customer Support Copilot',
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
  {
    id: 'default-2',
    label: 'Nightly Contract Clause Extractor',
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
];

export default function HomePage() {
  const [workloads, setWorkloads] =
    useState<WorkloadLineInput[]>(INITIAL_WORKLOADS);

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* HEADER */}
      <header className="border-b border-border bg-slate-950 text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500 font-mono text-sm font-bold text-slate-950">
              Tk
            </div>
            <div>
              <span className="text-base font-bold tracking-tight">Toknomic</span>
              <span className="ml-1.5 text-xs text-slate-400">by Meterline</span>
            </div>
          </div>
          <Badge
            variant="outline"
            className="border-emerald-500/40 bg-emerald-500/10 font-mono text-xs text-emerald-400"
          >
            6 Providers • Verified 2026 Rates
          </Badge>
        </div>

        {/* HERO */}
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12">
          <div className="max-w-3xl space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-800 bg-slate-900 px-3 py-1 text-xs text-slate-300">
              <Calculator className="h-3.5 w-3.5 text-emerald-400" />
              Deterministic 5-Lever LLM FinOps & Routing Audit
            </div>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Cut your production LLM bill by{' '}
              <span className="text-emerald-400">45–75%</span> without breaking quality.
            </h1>
            <p className="text-sm text-slate-300 sm:text-base">
              Describe your AI stack in plain English or configure pipelines directly.
              Toknomic computes non-overlapping savings across model right-sizing,
              prompt caching, batch APIs, complexity routing, and Meterline committed rates.
            </p>
          </div>
        </div>
      </header>

      {/* MAIN CALCULATOR WORKSPACE */}
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-5">
            <WorkloadIntake workloads={workloads} onChange={setWorkloads} />
          </div>
          <div className="lg:col-span-7">
            <OptimizationDashboard workloads={workloads} />
          </div>
        </div>

        {/* METHODOLOGY TRUST FOOTER */}
        <section className="mt-12 grid grid-cols-1 gap-4 rounded-xl border border-border bg-muted/30 p-6 sm:grid-cols-3">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Layers className="h-4 w-4 text-emerald-600" />
              Zero Double-Counting
            </div>
            <p className="text-xs text-muted-foreground">
              Prompt caching and batch discounts are applied sequentially to the
              downgraded target model—never inflated on legacy frontier prices.
            </p>
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              Quality-Tier Guardrails
            </div>
            <p className="text-xs text-muted-foreground">
              Agentic and complex reasoning tasks locked to frontier guardrails are
              never downgraded to lightweight classification models.
            </p>
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              Realistic 75% Cache Hit Rate
            </div>
            <p className="text-xs text-muted-foreground">
              Accounts for TTL expirations and cold starts rather than assuming
              unrealistic 100% theoretical cache hits.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}