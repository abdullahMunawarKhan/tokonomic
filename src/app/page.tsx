'use client';

import dynamic from 'next/dynamic';
import { useState, useSyncExternalStore } from 'react';
import {
  WorkloadIntakeResponseSchema,
  type WorkloadLineInput,
} from '@/lib/schemas';
import { NavBar } from '@/components/landing/NavBar';
import { HeroSection } from '@/components/landing/HeroSection';

/**
 * Below-the-fold sections are code-split out of the route's initial client
 * bundle so their JavaScript (lucide icons, the cost engine, and Recharts) is
 * not parsed or executed during the first hydration pass.
 *
 * `ssr: true` keeps them server-rendered, so SEO, layout, and first paint are
 * unchanged — only the client JS moves to a lazily fetched chunk.
 */
const HowItWorksSection = dynamic(
  () =>
    import('@/components/landing/HowItWorksSection').then(
      (mod) => mod.HowItWorksSection
    ),
  { ssr: true }
);
const FiveLeversShowcase = dynamic(
  () =>
    import('@/components/landing/FiveLeversShowcase').then(
      (mod) => mod.FiveLeversShowcase
    ),
  { ssr: true }
);
const ProvidersSection = dynamic(
  () =>
    import('@/components/landing/ProvidersSection').then(
      (mod) => mod.ProvidersSection
    ),
  { ssr: true }
);
const WorkloadIntake = dynamic(
  () => import('@/components/WorkloadIntake').then((mod) => mod.WorkloadIntake),
  { ssr: true }
);
const OptimizationDashboard = dynamic(
  () =>
    import('@/components/OptimizationDashboard').then(
      (mod) => mod.OptimizationDashboard
    ),
  { ssr: true }
);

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

const WORKLOAD_STORAGE_KEY = 'tokonomic-workloads-v1';

function readStoredWorkloads(): {
  workloads: WorkloadLineInput[];
  message: string | null;
} {
  if (typeof window === 'undefined') {
    return { workloads: INITIAL_WORKLOADS, message: null };
  }

  try {
    const saved = window.localStorage.getItem(WORKLOAD_STORAGE_KEY);
    if (!saved) return { workloads: INITIAL_WORKLOADS, message: null };

    const parsed = WorkloadIntakeResponseSchema.safeParse(JSON.parse(saved));
    if (parsed.success) {
      return { workloads: parsed.data.lines, message: null };
    }

    return {
      workloads: INITIAL_WORKLOADS,
      message: 'Saved workload data was invalid. Starting with the sample workloads.',
    };
  } catch {
    return {
      workloads: INITIAL_WORKLOADS,
      message: 'Saved workloads could not be restored from this browser.',
    };
  }
}

const subscribeToHydration = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

export default function HomePage() {
  const [initialStorage] = useState(readStoredWorkloads);
  const [workloads, setWorkloads] = useState(initialStorage.workloads);
  const [storageMessage, setStorageMessage] = useState(
    initialStorage.message
  );
  const storageHydrated = useSyncExternalStore(
    subscribeToHydration,
    getClientSnapshot,
    getServerSnapshot
  );

  function updateWorkloads(nextWorkloads: WorkloadLineInput[]) {
    setWorkloads(nextWorkloads);
    try {
      window.localStorage.setItem(
        WORKLOAD_STORAGE_KEY,
        JSON.stringify({ lines: nextWorkloads })
      );
      setStorageMessage(null);
    } catch {
      setStorageMessage(
        'Browser storage is unavailable. Workload changes may not survive a reload.'
      );
    }
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] text-foreground">
      <NavBar />
      <HeroSection />
      <HowItWorksSection />
      <FiveLeversShowcase />
      <ProvidersSection />

      {/* LIVE INTERACTIVE AUDIT */}
      <section
        id="live-audit"
        className="scroll-mt-20 border-t border-slate-200 bg-[#f8fafc]"
      >
        <div className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 sm:py-16">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-wide text-emerald-600">
              Live Interactive Audit
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Run your own LLM cost audit
            </h2>
            <p className="mt-3 text-base text-slate-600">
              Describe your stack in plain English, load a quick-fill preset, or adjust
              sliders manually.
            </p>
          </div>

          {storageHydrated && storageMessage && (
            <p
              role="status"
              className="mt-6 rounded-md border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-800 dark:text-amber-300"
            >
              {storageMessage}
            </p>
          )}

          {storageHydrated ? (
            <div className="mt-8">
              {/* BAND 1 — full-width workload builder */}
              <div className="w-full min-w-0">
                <WorkloadIntake workloads={workloads} onChange={updateWorkloads} />
              </div>
              {/* BAND 2 — full-width results dashboard */}
              <div className="mt-8 w-full min-w-0">
                <OptimizationDashboard workloads={workloads} />
              </div>
            </div>
          ) : (
            <p role="status" className="py-12 text-center text-sm text-muted-foreground">
              Restoring saved workloads...
            </p>
          )}
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-slate-800 bg-[#050a14] py-10 text-white">
        <div className="mx-auto flex w-full max-w-7xl flex-col items-center gap-3 px-4 text-center sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500 font-mono text-sm font-bold text-slate-950">
              Tk
            </span>
            <span className="text-base font-bold tracking-tight">
              Toknomic
              <span className="ml-2 text-sm font-normal text-slate-400">by Meterline</span>
            </span>
          </div>
          <p className="text-sm text-slate-400">
            Deterministic 5-lever LLM FinOps &amp; routing audit · 6 providers · 18 models.
          </p>
        </div>
      </footer>
    </div>
  );
}
