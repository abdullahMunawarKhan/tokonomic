'use client';

import { useCallback, useRef, useState, type PointerEvent } from 'react';

/** Providers surfaced in the hero's routing strip (short labels). */
const ROUTING_PROVIDERS = [
  'OpenAI',
  'Anthropic',
  'Gemini',
  'Mistral',
  'DeepSeek',
  'Groq',
] as const;

/** Providers listed in the "Supports" trust row (full names). */
const SUPPORTED_PROVIDERS = [
  'OpenAI',
  'Anthropic',
  'Google Gemini',
  'Mistral',
  'DeepSeek',
  'Groq',
] as const;

/** X-axis steps of the 5-lever waterfall shown in the chart. */
const CHART_STEPS = ['Base', 'Downgrade', 'Cache', 'Batch', 'Route', 'Meterline'] as const;

/** Hand-tuned chart geometry inside a 320×132 viewBox. */
const SPEND_POINTS = [
  { x: 14, y: 16 },
  { x: 72, y: 34 },
  { x: 131, y: 48 },
  { x: 189, y: 62 },
  { x: 248, y: 78 },
  { x: 306, y: 88 },
] as const;

/** Quality stays flat at 98–100% — proof that savings don't cost productivity. */
const QUALITY_POINTS = [
  { x: 14, y: 44 },
  { x: 72, y: 41 },
  { x: 131, y: 40 },
  { x: 189, y: 39 },
  { x: 248, y: 38 },
  { x: 306, y: 36 },
] as const;

const CHART_BASELINE = 108;
const SPEND_LINE = SPEND_POINTS.map((point) => `${point.x},${point.y}`).join(' ');
const QUALITY_LINE = QUALITY_POINTS.map((point) => `${point.x},${point.y}`).join(' ');
const SPEND_AREA = `M${SPEND_POINTS[0].x},${CHART_BASELINE} L${SPEND_LINE} L${
  SPEND_POINTS[SPEND_POINTS.length - 1].x
},${CHART_BASELINE} Z`;

let reducedMotionQuery: MediaQueryList | null = null;

/** Lazily memoized prefers-reduced-motion check (avoids SSR access to window). */
function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return true;
  reducedMotionQuery ??= window.matchMedia('(prefers-reduced-motion: reduce)');
  return reducedMotionQuery.matches;
}

export function HeroSection() {
  const cardRef = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  const handlePointerMove = useCallback((event: PointerEvent<HTMLDivElement>) => {
    const node = cardRef.current;
    // Only tilt for mouse pointers and never when the visitor asked for
    // reduced motion — touch devices are left untouched.
    if (!node || event.pointerType !== 'mouse' || prefersReducedMotion()) return;
    const rect = node.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width - 0.5;
    const py = (event.clientY - rect.top) / rect.height - 0.5;
    setTilt({ x: py * -9, y: px * 13 });
  }, []);

  const resetTilt = useCallback(() => setTilt({ x: 0, y: 0 }), []);

  return (
    <section
      id="top"
      className="relative overflow-hidden bg-[#050a14] text-white scroll-mt-20"
    >
      {/* Ambient architectural dot grid, radially masked to fade at the edges */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'radial-gradient(rgba(148, 163, 184, 0.18) 1px, transparent 1px)',
          backgroundSize: '26px 26px',
          maskImage:
            'radial-gradient(ellipse 60% 55% at 50% 30%, #000 35%, transparent 100%)',
          WebkitMaskImage:
            'radial-gradient(ellipse 60% 55% at 50% 30%, #000 35%, transparent 100%)',
        }}
      />

      {/* Ambient emerald glow */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 right-[-10%] h-[520px] w-[520px] rounded-full bg-emerald-500/20 blur-[120px]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute bottom-[-30%] left-[-10%] h-[420px] w-[420px] rounded-full bg-emerald-500/10 blur-[120px]"
      />

      <div className="relative mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:gap-10 lg:py-20">
        {/* LEFT COLUMN */}
        <div className="space-y-5">
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1.5 text-sm font-medium text-emerald-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            Deterministic 5-Lever LLM FinOps Engine · 6 Providers
          </span>

          <h1 className="text-4xl font-bold leading-[1.1] tracking-tight sm:text-5xl lg:text-6xl">
            Cut your production LLM bill by{' '}
            <span className="text-emerald-400">45–75%</span> without breaking quality.
          </h1>

          <p className="max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
            Describe your AI stack in plain English or configure pipelines directly.
            Toknomic computes non-overlapping savings against verified 2026 rates.
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <a
              href="#live-audit"
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-lg bg-emerald-500 px-5 text-sm font-semibold text-slate-950 transition-colors hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60"
            >
              Run Free Live Audit
              <span aria-hidden>→</span>
            </a>
            <a
              href="#how-it-works"
              className="inline-flex h-11 items-center justify-center rounded-lg border border-white/20 bg-white/5 px-5 text-sm font-semibold text-white transition-colors hover:bg-white/10"
            >
              See How It Works
            </a>
          </div>

          {/* Supports row — subtle monochrome provider trust strip */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Supports
            </span>
            <ul className="flex flex-wrap items-center gap-x-3.5 gap-y-2">
              {SUPPORTED_PROVIDERS.map((provider) => (
                <li
                  key={provider}
                  className="flex items-center gap-1.5 text-sm text-slate-400"
                >
                  <span aria-hidden className="h-1 w-1 rounded-full bg-slate-500" />
                  {provider}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* RIGHT COLUMN — lightweight CSS 3D FinOps control panel */}
        <div className="[perspective:1000px]">
          <div
            ref={cardRef}
            onPointerMove={handlePointerMove}
            onPointerLeave={resetTilt}
            style={{
              transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
              transformStyle: 'preserve-3d',
            }}
            className="mx-auto w-full max-w-md rounded-2xl border border-white/10 bg-white/[0.06] p-6 shadow-2xl ring-1 ring-inset ring-white/10 backdrop-blur-xl transition-transform duration-200 ease-out will-change-transform"
          >
            {/* Header */}
            <div
              style={{ transform: 'translateZ(40px)' }}
              className="flex items-center justify-between"
            >
              <p className="font-mono text-xs uppercase tracking-wider text-slate-400">
                Spend vs. Throughput
              </p>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-300">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400 motion-reduce:animate-none" />
                Live
              </span>
            </div>

            {/* Top provider routing strip */}
            <div
              style={{ transform: 'translateZ(34px)' }}
              className="mt-4 flex flex-wrap items-center gap-1.5"
            >
              {ROUTING_PROVIDERS.map((provider) => (
                <span
                  key={provider}
                  className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.05] px-2 py-0.5 text-[10px] font-medium text-slate-300"
                >
                  <span aria-hidden className="h-1 w-1 rounded-full bg-emerald-400" />
                  {provider}
                </span>
              ))}
            </div>

            {/* Flow pulse: flagship inputs → 5-Lever Engine → optimized tiers */}
            <div
              style={{ transform: 'translateZ(30px)' }}
              className="mt-3 flex items-center gap-2 text-[10px]"
            >
              <span className="rounded-md border border-amber-400/25 bg-amber-400/10 px-2 py-1 font-mono text-amber-200">
                GPT · Opus
              </span>
              <span
                aria-hidden
                className="h-px flex-1 animate-pulse bg-gradient-to-r from-amber-400/70 via-emerald-400/70 to-emerald-400/40 motion-reduce:animate-none"
              />
              <span className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-1 font-mono text-emerald-300">
                5-Lever
              </span>
              <span
                aria-hidden
                className="h-px flex-1 animate-pulse bg-gradient-to-r from-emerald-400/70 to-emerald-400/10 motion-reduce:animate-none"
              />
              <span className="rounded-md border border-white/10 bg-white/[0.05] px-2 py-1 font-mono text-slate-300">
                Optimized
              </span>
            </div>

            {/* Dual-line cost-cutting / productivity chart */}
            <div style={{ transform: 'translateZ(24px)' }} className="mt-4">
              <svg
                viewBox="0 0 320 132"
                className="w-full"
                role="img"
                aria-label="Monthly LLM spend falling from $40,800 to $11,420 (−72%) across five levers while quality stays at 99.1%."
              >
                <defs>
                  <linearGradient id="heroSpendFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10b981" stopOpacity="0.38" />
                    <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
                  </linearGradient>
                </defs>

                {/* Guide lines */}
                {[26, 55, 84].map((y) => (
                  <line
                    key={y}
                    x1="8"
                    x2="312"
                    y1={y}
                    y2={y}
                    stroke="rgba(148,163,184,0.14)"
                    strokeWidth="1"
                  />
                ))}
                <line
                  x1="8"
                  x2="312"
                  y1={CHART_BASELINE}
                  y2={CHART_BASELINE}
                  stroke="rgba(148,163,184,0.22)"
                  strokeWidth="1"
                />

                {/* Emerald spend area + line (drops steeply) */}
                <path d={SPEND_AREA} fill="url(#heroSpendFill)" />
                <polyline
                  points={SPEND_LINE}
                  fill="none"
                  stroke="#10b981"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {/* Amber quality line (flat / slightly rising) */}
                <polyline
                  points={QUALITY_LINE}
                  fill="none"
                  stroke="#f59e0b"
                  strokeWidth="2"
                  strokeDasharray="5 4"
                  strokeOpacity="0.85"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {/* Step markers */}
                {SPEND_POINTS.map((point) => (
                  <circle
                    key={`spend-${point.x}`}
                    cx={point.x}
                    cy={point.y}
                    r="2.75"
                    fill="#050a14"
                    stroke="#10b981"
                    strokeWidth="2"
                  />
                ))}
                {QUALITY_POINTS.map((point) => (
                  <circle
                    key={`quality-${point.x}`}
                    cx={point.x}
                    cy={point.y}
                    r="2"
                    fill="#050a14"
                    stroke="#f59e0b"
                    strokeWidth="1.5"
                    strokeOpacity="0.85"
                  />
                ))}

                {/* Monospace dollar callouts */}
                <text x="16" y="11" fontSize="9" fill="#94a3b8" fontFamily="var(--font-mono)">
                  $40.8k
                </text>
                <text
                  x="304"
                  y="103"
                  fontSize="9"
                  fill="#34d399"
                  textAnchor="end"
                  fontFamily="var(--font-mono)"
                >
                  $11.4k
                </text>
              </svg>

              {/* X-axis lever steps */}
              <div className="mt-1 flex items-center justify-between px-1">
                {CHART_STEPS.map((step) => (
                  <span key={step} className="font-mono text-[9px] text-slate-500">
                    {step}
                  </span>
                ))}
              </div>
            </div>

            {/* Bottom KPI strip */}
            <div
              style={{ transform: 'translateZ(18px)' }}
              className="mt-5 grid grid-cols-3 gap-3 border-t border-white/10 pt-4"
            >
              <div>
                <p className="text-[10px] uppercase tracking-wider text-slate-500">Spend</p>
                <p className="mt-0.5 font-mono text-sm text-white">
                  $40.8k <span className="text-slate-500">→</span> $11.4k
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-slate-500">Quality</p>
                <p className="mt-0.5 font-mono text-sm text-white">99.1% kept</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-slate-500">Savings</p>
                <p
                  className="mt-0.5 font-mono text-sm font-bold text-emerald-300"
                  style={{ textShadow: '0 0 12px rgba(16, 185, 129, 0.65)' }}
                >
                  −72% / mo
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
