import { Layers, Share2, SlidersHorizontal } from 'lucide-react';
import { AiOrchestrationOrbit } from '@/components/ui/ai-orchestration-orbit';

const STEPS = [
  {
    icon: SlidersHorizontal,
    title: 'Define Your Stack',
    body: 'Plain-English AI parsing or a structured pipeline builder, with localStorage persistence so your workloads survive a reload.',
  },
  {
    icon: Layers,
    title: '5-Lever Deterministic Engine',
    body: 'Caching, batching, routing and committed rates run sequentially on the remaining spend with strict quality-floor guardrails — no double-counting.',
  },
  {
    icon: Share2,
    title: 'Shareable /r/[slug] Audit',
    body: 'A public report link with automatic privacy stripping (no email or company) plus a downloadable migration playbook.',
  },
] as const;

interface HowItWorksSectionProps {
  id?: string;
}

export function HowItWorksSection({ id = 'how-it-works' }: HowItWorksSectionProps) {
  return (
    <section id={id} className="scroll-mt-20 bg-[#f8fafc] py-16 sm:py-20">
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-wide text-emerald-600">
            How It Works
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            From plain English to a verified migration plan
          </h2>
          <p className="mt-3 text-base text-slate-600">
            Three deterministic steps — no black boxes, no blended discount multipliers.
          </p>
        </div>

        <div className="relative mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
          {/* Horizontal glowing connector (desktop) */}
          <div
            aria-hidden
            className="pointer-events-none absolute left-0 right-0 top-9 hidden h-px bg-gradient-to-r from-transparent via-emerald-500/60 to-transparent md:block"
          />
          {/* Vertical glowing connector (mobile) */}
          <div
            aria-hidden
            className="pointer-events-none absolute bottom-6 left-[27px] top-6 w-px bg-gradient-to-b from-transparent via-emerald-500/50 to-transparent md:hidden"
          />

          {STEPS.map((step, index) => {
            const Icon = step.icon;
            return (
              <div
                key={step.title}
                className="relative rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <div className="flex items-center gap-3">
                  <span className="relative z-10 flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500 text-slate-950 shadow-[0_0_24px_-4px] shadow-emerald-500/60">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="font-mono text-sm font-semibold text-slate-400">
                    Step {index + 1}
                  </span>
                </div>
                <h3 className="mt-4 text-lg font-semibold text-slate-900">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{step.body}</p>
              </div>
            );
          })}
        </div>

        {/* Dark orbit showcase — how the 6 providers, 5 levers, and outputs connect */}
        <div className="relative mt-14 overflow-hidden rounded-3xl border border-emerald-500/20 bg-[#0d1514] px-6 py-12 sm:px-10 sm:py-14">
          <div
            aria-hidden
            className="pointer-events-none absolute -top-24 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full bg-emerald-500/20 blur-[110px]"
          />
          <div className="relative">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-sm font-semibold uppercase tracking-wide text-emerald-400">
                Orchestration
              </p>
              <h3 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                One engine, 6 providers, 5 levers
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-slate-300">
                Hover or focus any node to trace how Toknomic routes a workload from plain
                English to a shared, privacy-stripped audit.
              </p>
            </div>
            <div className="mt-10">
              <AiOrchestrationOrbit />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
