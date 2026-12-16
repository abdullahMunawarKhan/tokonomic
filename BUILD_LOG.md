# Engineering Build Log

## Day 1
2026-12-16
**Hours worked:** 7
**Shipped today:**
- Scaffolded **Toknomic** on Next.js 16, React 19, TypeScript, Tailwind CSS 4, and shadcn/ui, with GitHub Actions CI (`.github/workflows/ci.yml`) running lint, typecheck, Prisma contract emission, and Vitest on every push to `main`.
- Defined the Prisma 8 PostgreSQL schema (`src/prisma/contract.prisma`) for `AuditReport` persistence using `DATABASE_URL` (pooled runtime) and `DIRECT_URL` (contract operations).
- Implemented the 6-provider, 18-model catalog (`src/lib/models.ts`), Zod schemas (`src/lib/schemas.ts`), and sequential 5-lever deterministic cost engine (`src/lib/cost-engine.ts`) covering model downgrade, 75% prompt caching, batch pricing, complexity routing, and Meterline's 20% committed-use discount without double-counting.
- Built `POST /api/parse-workload` (Gemini 2.5 Flash structured JSON output, 1,500-char cap, 800-token output cap, 15-second timeout + abort signal, Upstash Redis per-IP rate limiting, and atomic $4.50/day global request reservation budget failing closed in production) plus `POST /api/reports` and `PATCH /api/reports/[slug]`.
- Built the interactive workload intake (`WorkloadIntake.tsx` with plain-English AI parsing, inferred-field markers, manual fallback, and `localStorage` persistence), 5-lever optimization dashboard (`OptimizationDashboard.tsx` with top-3 model comparisons, 5-lever savings chart, `>$1,000/mo` Meterline review CTA, and `<$50/mo` price-alert signup), and public shareable report page (`/r/[slug]` with PII stripped and dynamic 1200×630 Open Graph / Twitter cards).
- Wrote 18 passing Vitest unit tests (`cost-engine.test.ts`, `api-schemas.test.ts`, `models.test.ts`) and documented initial architecture, pricing sources, model tiers, and test manifests.
**Learned:**
- Next.js 16 Cache Components prerendering requires wrapping dynamic route parameters (`/r/[slug]`) in `<Suspense>` boundaries so build-time static analysis succeeds cleanly.
- Modeling lever savings sequentially—computing caching and batch discounts on the post-downgrade model rather than the baseline model—prevents phantom savings inflation that engineering leads immediately distrust.
**Stuck on:**
- Needed to keep the daily LLM spend cap strictly below the $5/day assignment ceiling even under concurrent traffic; resolved by pairing a 10-request/10-minute per-IP sliding window with an atomic Redis daily counter capped at 900 requests ($0.005 conservative estimate = $4.50/day) that fails closed to manual entry if Redis is unreachable in production.
**Tomorrow:**
- Close remaining MVP edge cases (monthly spend-band selector on lead capture, strict quality-floor guarantee when no cheaper model qualifies, and call-booking handoff on high-savings audits), add checked-on dates to `PRICING_SOURCES.md` and benchmark links to `MODEL_TIERS.md`, and push Day 2 commits.

## Day 2
2026-12-17
**Hours worked:** 0
**Shipped today:**
- Planned: MVP edge-case hardening (spend-band field, strict quality-floor safeguard, call-booking handoff) and updating `PRICING_SOURCES.md`, `MODEL_TIERS.md`, `ARCHITECTURE.md`, and `TESTS.md`.
**Learned:**
- Pending Day 2 session.
**Stuck on:**
- None yet.
**Tomorrow:**
- Conduct 3 real 10–15 minute customer interviews with engineers/founders managing LLM API bills and draft `CUSTOMER_CONVERSATIONS.md`, `GTM.md`, and `UNIT_ECONOMICS.md`.

## Day 3
2026-12-18
**Hours worked:** 0
**Shipped today:**
- Planned: Customer discovery interviews (`CUSTOMER_CONVERSATIONS.md`), go-to-market plan (`GTM.md`), and unit economics model (`UNIT_ECONOMICS.md`).
**Learned:**
- Pending Day 3 session.
**Stuck on:**
- None yet.
**Tomorrow:**
- Write `LANDING_COPY.md`, `METRICS.md`, and `PROMPTS.md`, polish landing page visuals, and deploy live to Vercel.

## Day 4
2026-12-19
**Hours worked:** 0
**Shipped today:**
- Planned: Conversion copy (`LANDING_COPY.md`), product metrics (`METRICS.md`), prompt documentation (`PROMPTS.md`), landing page polish, and Vercel production deployment.
**Learned:**
- Pending Day 4 session.
**Stuck on:**
- None yet.
**Tomorrow:**
- Verify live Supabase Postgres writes, Resend email delivery, Gemini intake, and dynamic OG image previews on the deployed URL, and run mobile Lighthouse audits.

## Day 5
2026-12-20
**Hours worked:** 0
**Shipped today:**
- Planned: End-to-end production QA on Vercel, mobile Lighthouse audit (Performance ≥85, Accessibility ≥90, Best Practices ≥90), 3+ product screenshots, and demo walkthrough video.
**Learned:**
- Pending Day 5 session.
**Stuck on:**
- None yet.
**Tomorrow:**
- Complete `RETRO.md` (all 5 questions, 150–400 words each), finalize `README.md`, run final automated compliance checks, and submit before 11:59 PM IST.

## Day 6
2026-12-21
**Hours worked:** 0
**Shipped today:**
- Planned: Final retrospective (`RETRO.md`), complete `README.md` with screenshots, demo link, live URL, and 5 trade-offs, final submission audit, and Google Form submission.
**Learned:**
- Pending Day 6 session.
**Stuck on:**
- None yet.
**Tomorrow:**
- Round 1 submitted; prepare for Round 2 technical challenge.