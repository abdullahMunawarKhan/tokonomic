# Toknomic — Production LLM Cost Optimizer (by Meterline)

**Cut your production LLM bill by 45–75% without breaking quality.**

Toknomic is a deterministic LLM cost-optimization engine and shareable audit tool built for engineering leads and AI founders running production workloads. Describe your AI stack in plain English or configure pipelines directly; Toknomic runs a sequential 5-lever waterfall against verified 2026 provider rates and generates a privacy-safe `/r/[slug]` report you can share with your team.

**Live App:** https://tokonomic.vercel.app  
**Repository:** https://github.com/abdullahMunawarKhan/tokonomic

---

## Screenshots & Demo

![Toknomic landing page — 3D hero, 6-provider routing strip, and the Spend vs. Throughput chart](public/screenshots/hero-bg.png)

**Landing Page & 3D Hero** — pure-CSS 3D hero with the 6-provider routing strip and the live Spend vs. Throughput chart (`$40.8k → $11.4k`, `−72%`).

![Toknomic 5-lever cost engine orbit — 6 providers orbiting the deterministic engine](public/screenshots/5-layer.png)

**5-Lever Engine & Orchestration** — the 6 providers orbit the deterministic engine, with the five levers (Downgrade · Prompt Cache · Batch Routing · Model Route · Committed Use) applied sequentially on the remaining spend.

![Toknomic live interactive audit — structured builder with multiple workload lines and per-line sliders](public/screenshots/demo.png)

**Live Interactive Audit** — the `#live-audit` builder runs several workload lines side by side, with the plain-English parser, quick-fill presets, and per-line sliders for volume, tokens, repeated prefix, and async batch share.

**Demo Video (Loom / YouTube):** `https://drive.google.com/drive/folders/1MYzzW53qKoQyQrLqCLR6TF__A-Bfhvrd?usp=sharing`

---

## Key Features

- **18 Models Across 6 Providers:** Flagship, mid, and small tiers for OpenAI, Anthropic, Google, Mistral, DeepSeek, and Groq (`src/lib/models.ts`).
- **Plain-English Intake (Gemini 2.5 Flash):** Converts natural-language stack descriptions into strict Zod-validated workload JSON with a 1,500-character limit, 15s timeout, and manual fallback.
- **5-Lever Deterministic Waterfall Engine (`cost-engine.ts`):** Applies **downgrade → prompt cache → batch → route → committed use** sequentially on the *remaining* spend so zero savings are ever double-counted.
- **Quality-Floor Guardrail:** Respects `must_stay_frontier`, `good_enough`, and `cheapest_that_works`. If a current model is under-qualified, Toknomic upgrades to the cheapest qualifying model and explicitly flags the cost increase.
- **Threshold-Based CTAs:** Estimated savings `>$1,000/mo` route to a **15-min Meterline Architecture Review**; `<$50/mo` or already-optimal workloads route to **Price-Drop Alerts**.
- **Privacy-Safe Shareable Reports (`/r/[slug]`):** Generates unique public links with dynamic 1200×630 Open Graph images while stripping company name and email server-side.
- **Hardened Abuse & Spend Controls:** Upstash Redis per-IP rate limiting and an atomic `<$5.00/day` Gemini spend cap proven by unit tests (`rate-limit.test.ts`).

---

## Tech Stack

- **Frontend / Full-Stack:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4
- **Database & ORM:** Supabase PostgreSQL + Prisma 8
- **AI Parsing:** Gemini 2.5 Flash (structured JSON output)
- **Rate Limiting & Spend Cap:** Upstash Redis
- **Email Delivery:** Resend (graceful sandbox degradation on `*.vercel.app`)
- **Testing & CI:** Vitest (20/20 tests) + GitHub Actions (`.github/workflows/ci.yml`)
- **Deployment:** Vercel

---

## Quick Start

### 1. Clone & install
```bash
git clone https://github.com/abdullahMunawarKhan/tokonomic.git
cd tokonomic
npm ci
```

### 2. Configure environment variables
Copy `.env.example` to `.env` and fill in your values:

```bash
cp .env.example .env
```

| Variable | Description |
|---|---|
| `DATABASE_URL` | Pooled Supabase Postgres connection string (runtime) |
| `DIRECT_URL` | Direct Postgres connection string (migrations / Prisma) |
| `GEMINI_API_KEY` | Google AI Studio key for Gemini 2.5 Flash workload parsing |
| `UPSTASH_REDIS_REST_URL` | Upstash Redis REST endpoint for rate limiting & daily spend cap |
| `UPSTASH_REDIS_REST_TOKEN` | Upstash Redis REST token |
| `RESEND_API_KEY` | Resend API key for report-unlock emails (optional in local dev) |
| `NEXT_PUBLIC_METERLINE_BOOKING_URL` | Scheduling URL for the `>$1,000/mo` Architecture Review CTA |

### 3. Generate Prisma contract & run dev server
```bash
npx prisma contract emit
npm run dev
```
Open `http://localhost:3000`.

### 4. Run checks & tests
```bash
npm run lint
npm run typecheck
npm test
```

---

## 5 Key Engineering Trade-offs

1. **Deterministic math over LLM-estimated savings:** Gemini 2.5 Flash is restricted strictly to parsing plain English into structured JSON. Letting an LLM estimate dollar savings produces hallucinated, untrustworthy numbers; keeping the 5-lever waterfall in pure TypeScript guarantees reproducible, testable math.
2. **Hard-coded, manually verified pricing over silent scraping:** Every model and caching rate in `src/lib/models.ts` is pinned to verified 2026 numbers with source URLs and check dates in `PRICING_SOURCES.md`. It takes more manual maintenance, but prevents a broken scraper or sudden page layout change from silently corrupting audits.
3. **Graceful Resend degradation on `*.vercel.app`:** Because Vercel preview/free domains cannot be domain-verified in Resend, sandbox restrictions block emails to arbitrary non-owner addresses. Instead of failing the entire report unlock, the API logs a warning and still unlocks the `/r/[slug]` playbook.
4. **Atomic `<$5.00/day` Redis spend cap over unlimited parsing:** Plain-English intake is bounded by a 1,500-char limit, per-IP throttling, and a hard daily request budget (`MAX_DAILY_REQUESTS × WORST_CASE_COST_PER_REQ_USD < $5.00`). This protects API keys against runaway abuse during a Product Hunt spike at the cost of falling back to the manual builder if hit.
5. **Horizontal snap-scroll builder + pure-CSS 3D hero over heavy JS libraries:** Keeping animations and charts lightweight (pure CSS/SVG, no bloated client analytics SDKs) preserves responsiveness and mobile Lighthouse performance while avoiding layout overflow bugs (`min-w-0` / explicit overflow handling).

---

## Documentation Index

- **Engineering:** `ARCHITECTURE.md` · `PROMPTS.md` · `TESTS.md` · `BUILD_LOG.md` · `PRICING_SOURCES.md` · `MODEL_TIERS.md` · `RETRO.md`
- **Product & Business:** `GTM.md` · `UNIT_ECONOMICS.md` · `METRICS.md` · `LANDING_COPY.md` · `CUSTOMER_CONVERSATIONS.md`