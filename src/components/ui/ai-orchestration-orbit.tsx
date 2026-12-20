'use client';

import { useState, type CSSProperties } from 'react';
import {
  Atom,
  BarChart3,
  Boxes,
  Database,
  Gauge,
  Gem,
  Handshake,
  MessageSquareText,
  Route,
  Share2,
  ShieldCheck,
  Sparkles,
  TrendingDown,
  Waves,
  Wind,
  Zap,
} from 'lucide-react';

/** Every lucide icon shares one component type, so alias the first import. */
type OrbitIcon = typeof Atom;

interface AiOrchestrationOrbitProps {
  /** Accent used for the active node, its connector, and the satellites. */
  accent?: string;
  className?: string;
}

interface OrbitNode {
  id: string;
  title: string;
  blurb: string;
  icon: OrbitIcon;
  /** Degrees, 0 = east, -90 = top. */
  angle: number;
  ring: 'inner' | 'outer';
}

/** Radii are percentages of the square container (50 = the edge). */
const INNER_RADIUS = 27;
const OUTER_RADIUS = 43;

/** Inner ring — the 6 LLM providers in `src/lib/models.ts`. */
const INNER_NODES: OrbitNode[] = [
  { id: 'openai', title: 'OpenAI', blurb: 'GPT family across flagship, mid, and small tiers.', icon: Atom, angle: -90, ring: 'inner' },
  { id: 'anthropic', title: 'Anthropic (Claude)', blurb: 'Claude tiers held to your quality floor.', icon: Sparkles, angle: -30, ring: 'inner' },
  { id: 'google', title: 'Google (Gemini)', blurb: 'Gemini tiers with caching and batch rates.', icon: Gem, angle: 30, ring: 'inner' },
  { id: 'mistral', title: 'Mistral', blurb: 'Efficient open-weight European models.', icon: Wind, angle: 90, ring: 'inner' },
  { id: 'deepseek', title: 'DeepSeek', blurb: 'Low-cost frontier-capable reasoning.', icon: Waves, angle: 150, ring: 'inner' },
  { id: 'groq', title: 'Groq', blurb: 'Ultra-low-latency inference tier.', icon: Zap, angle: 210, ring: 'inner' },
];

/** Outer ring — Toknomic's 5 levers plus the supporting pipeline stages. */
const OUTER_NODES: OrbitNode[] = [
  { id: 'parser', title: 'Plain-English Parser', blurb: 'Your stack description becomes structured workload JSON.', icon: MessageSquareText, angle: -90, ring: 'outer' },
  { id: 'zod', title: 'Zod Validation', blurb: 'Every parsed field is schema-checked before it reaches the engine.', icon: ShieldCheck, angle: -54, ring: 'outer' },
  { id: 'rates', title: '2026 Rates', blurb: 'Verified per-1M-token and prompt-caching rates.', icon: BarChart3, angle: -18, ring: 'outer' },
  { id: 'downgrade', title: 'Downgrade', blurb: 'Move to the cheapest model that clears your quality floor.', icon: TrendingDown, angle: 18, ring: 'outer' },
  { id: 'cache', title: 'Prompt Cache', blurb: "Caching priced on the recommended model's input rate.", icon: Database, angle: 54, ring: 'outer' },
  { id: 'batch', title: 'Batch Routing', blurb: 'Batch-API discounts on eligible non-interactive traffic.', icon: Boxes, angle: 90, ring: 'outer' },
  { id: 'route', title: 'Model Route', blurb: 'Route simple requests to a smaller peer model.', icon: Route, angle: 126, ring: 'outer' },
  { id: 'committed', title: 'Committed Use', blurb: 'Meterline 20% committed-use capacity discount.', icon: Handshake, angle: 162, ring: 'outer' },
  { id: 'floor', title: 'Quality Floor', blurb: 'Never silently recommends a weaker model than your guardrail allows.', icon: Gauge, angle: 198, ring: 'outer' },
  { id: 'report', title: 'Public /r/[slug] Report', blurb: 'Shareable audit with email and company stripped.', icon: Share2, angle: 234, ring: 'outer' },
];

const ALL_NODES = [...INNER_NODES, ...OUTER_NODES];

const CORE_TITLE = 'Toknomic 5-Lever Cost Engine';
const CORE_BLURB =
  'Downgrade · Prompt Cache · Batch Routing · Model Route · Committed Use — applied sequentially on the remaining spend.';

function polar(angle: number, radius: number): { x: number; y: number } {
  const rad = (angle * Math.PI) / 180;
  return { x: 50 + radius * Math.cos(rad), y: 50 + radius * Math.sin(rad) };
}

/** Central entangled-knot mark standing in for the deterministic engine. */
function KnotMark() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden className="h-3/5 w-3/5" fill="none">
      <ellipse cx="24" cy="24" rx="20" ry="8" stroke="var(--aio-knot)" strokeWidth="1.6" opacity="0.9" />
      <ellipse cx="24" cy="24" rx="20" ry="8" stroke="var(--aio-knot)" strokeWidth="1.6" opacity="0.9" transform="rotate(60 24 24)" />
      <ellipse cx="24" cy="24" rx="20" ry="8" stroke="var(--aio-knot)" strokeWidth="1.6" opacity="0.9" transform="rotate(120 24 24)" />
      <circle cx="24" cy="24" r="3.2" fill="var(--aio-knot)" />
    </svg>
  );
}

/**
 * Obsidian-emerald orbit showcase: 6 providers on the inner ring, the 5 levers
 * and pipeline stages on the outer ring, and the 5-lever engine at the core.
 * All motion is pure CSS `rotate` (see `.aio-spin*` in globals.css) and is
 * disabled under `prefers-reduced-motion`.
 */
export function AiOrchestrationOrbit({
  accent = '#10b981',
  className,
}: AiOrchestrationOrbitProps) {
  const [activeId, setActiveId] = useState<string>('core');

  const activeNode = ALL_NODES.find((node) => node.id === activeId);
  const activeTitle = activeNode?.title ?? CORE_TITLE;
  const activeBlurb = activeNode?.blurb ?? CORE_BLURB;

  const themeVars = {
    '--aio-paper': '#0d1514',
    '--aio-ink': '#f0fdf4',
    '--aio-thread': 'rgba(52, 211, 153, 0.22)',
    '--aio-knot': '#10b981',
    '--aio-accent': accent,
  } as CSSProperties;

  const ringInset = (radius: number) => `${50 - radius}%`;

  return (
    <div className={className} style={themeVars}>
      <div className="relative mx-auto aspect-square w-full max-w-[560px]">
        {/* Static guide rings */}
        <span
          aria-hidden
          className="absolute rounded-full border"
          style={{ inset: ringInset(OUTER_RADIUS), borderColor: 'var(--aio-thread)' }}
        />
        <span
          aria-hidden
          className="absolute rounded-full border"
          style={{ inset: ringInset(INNER_RADIUS), borderColor: 'var(--aio-thread)' }}
        />
        <span
          aria-hidden
          className="absolute rounded-full border border-dashed"
          style={{ inset: '33%', borderColor: 'var(--aio-thread)' }}
        />

        {/* Rotating satellites (pure CSS) */}
        <div aria-hidden className="aio-spin absolute inset-0">
          <span
            className="absolute left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full"
            style={{
              top: ringInset(OUTER_RADIUS),
              background: accent,
              boxShadow: `0 0 10px ${accent}`,
            }}
          />
        </div>
        <div aria-hidden className="aio-spin-slow absolute inset-0">
          <span
            className="absolute left-1/2 h-1 w-1 -translate-x-1/2 rounded-full"
            style={{ top: ringInset(INNER_RADIUS), background: accent }}
          />
        </div>

        {/* Radial connectors */}
        <svg aria-hidden className="absolute inset-0 h-full w-full" viewBox="0 0 100 100">
          {ALL_NODES.map((node) => {
            const radius = node.ring === 'inner' ? INNER_RADIUS : OUTER_RADIUS;
            const { x, y } = polar(node.angle, radius);
            const isActive = node.id === activeId;
            return (
              <line
                key={node.id}
                x1="50"
                y1="50"
                x2={x}
                y2={y}
                stroke={isActive ? accent : 'var(--aio-thread)'}
                strokeWidth={isActive ? 1.6 : 1}
                strokeDasharray={isActive ? undefined : '3 3'}
                vectorEffect="non-scaling-stroke"
              />
            );
          })}
        </svg>

        {/* Core — Toknomic's deterministic 5-lever engine */}
        <button
          type="button"
          aria-label={CORE_TITLE}
          onMouseEnter={() => setActiveId('core')}
          onFocus={() => setActiveId('core')}
          onClick={() => setActiveId('core')}
          className="absolute left-1/2 top-1/2 flex h-[22%] w-[22%] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border transition"
          style={{
            background: 'var(--aio-paper)',
            borderColor: activeId === 'core' ? accent : 'var(--aio-knot)',
            boxShadow: activeId === 'core' ? `0 0 0 4px ${accent}22` : undefined,
          }}
        >
          <KnotMark />
        </button>

        {/* Orbit nodes */}
        {ALL_NODES.map((node) => {
          const radius = node.ring === 'inner' ? INNER_RADIUS : OUTER_RADIUS;
          const { x, y } = polar(node.angle, radius);
          const Icon = node.icon;
          const isActive = node.id === activeId;
          const size = node.ring === 'inner' ? 'h-[11%] w-[11%]' : 'h-[9%] w-[9%]';
          return (
            <button
              key={node.id}
              type="button"
              aria-label={`${node.title} — ${node.blurb}`}
              onMouseEnter={() => setActiveId(node.id)}
              onFocus={() => setActiveId(node.id)}
              onClick={() => setActiveId(node.id)}
              onMouseLeave={() => setActiveId('core')}
              onBlur={() => setActiveId('core')}
              className={`absolute flex ${size} -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border transition`}
              style={{
                left: `${x}%`,
                top: `${y}%`,
                background: 'var(--aio-paper)',
                borderColor: isActive ? accent : 'var(--aio-thread)',
                color: isActive ? accent : 'var(--aio-ink)',
                boxShadow: isActive ? `0 0 0 4px ${accent}22` : undefined,
              }}
            >
              <Icon className="h-1/2 w-1/2" strokeWidth={1.75} />
            </button>
          );
        })}
      </div>

      {/* Active-node caption — reserved height so swapping nodes never shifts the layout */}
      <div className="mt-6 min-h-[4.5rem] text-center" aria-live="polite">
        <p className="font-mono text-sm font-semibold tracking-wide" style={{ color: accent }}>
          {activeTitle}
        </p>
        <p
          className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed"
          style={{ color: 'rgba(240, 253, 244, 0.7)' }}
        >
          {activeBlurb}
        </p>
      </div>
    </div>
  );
}
