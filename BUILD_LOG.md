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
**Hours worked:** 7
**Commits:** `a6b7938` feat: add spend-band selector, strict quality floor, and Meterline booking handoff (7 files, +227/−51) · `6e7b532` docs: add pricing dates, tier benchmarks, stack rationale, scaling plan, and Day 2 log (5 files, +161/−68); both pushed to `main`.
**Shipped today:**
- Closed MVP #5 (monthly LLM spend band): added `MONTHLY_SPEND_BANDS` and `ReportUnlockRequestSchema` to `src/lib/schemas.ts`, wired an optional spend-range `Select` into `ReportUnlockForm.tsx`, and persisted the selection through `PATCH /api/reports/[slug]` by reusing the existing `monthlySpendBand` column — no contract change or migration needed, and an empty selector never overwrites a stored band.
- Closed MVP #3 (strict quality guarantee) in `src/lib/cost-engine.ts`: the engine now keeps the current model only when it meets the quality-requirement ceiling *and* no eligible model is strictly cheaper; when the current model is under-qualified it recommends the cheapest model that actually meets the ceiling and emits an explicit cost-increase warning + reason instead of silently keeping the weaker model; when *no* catalog model qualifies it keeps the current model and warns for manual validation. Added `cost-engine.test.ts` Test 11 (11 tests total) proving the under-qualified model is upgraded and no false savings are claimed.
- Closed MVP #4 (Meterline call-booking handoff) in `OptimizationDashboard.tsx`: the `>$1,000/mo` review CTA now has a confirmation state showing a "Book 15-min Architecture Review" scheduling link (configurable via `NEXT_PUBLIC_METERLINE_BOOKING_URL`, with a placeholder note when unset) plus a link to the saved audit; the new env var is documented in `.env.example`.
- Brought the four engineering docs to 100% rubric compliance: `PRICING_SOURCES.md` now carries an explicit `Checked 2026-12-17` date plus official source URLs for **every** model rate and prompt-caching rate; `MODEL_TIERS.md` gained a per-model quality-tier evidence table (benchmark/leaderboard/provider URLs per task type) with a note on where engineering judgment was applied; `ARCHITECTURE.md` gained **Why we chose this stack** and **Scaling to 10,000 reports/day**; `TESTS.md` now documents all 19 tests individually.
- Verified the Day 2 build: `npm run typecheck`, `npm run lint`, `npm test` (19/19 passing), and `npm run build` all exit with zero errors.
**Learned:**
- A strict quality guarantee requires *removing* the implicit `?? currentModel` fallback: the "no qualifying model" case has to be an explicit branch, otherwise an under-qualified model gets silently recommended with fabricated savings.
- The spend band already had a `monthlySpendBand` column in the contract, so the edge case closed with a Zod schema + conditional write instead of a schema change — checking what the data model already supports avoided an unnecessary re-emit/migration.
**Stuck on:**
- Nothing blocking. Runtime still depends on environment configuration: live Supabase persistence, Resend email, and Gemini intake remain unverified end-to-end until the deployed environment has real credentials.
**Tomorrow:**
- Conduct 3 real 10–15 minute customer interviews with engineers/founders managing LLM API bills and draft `CUSTOMER_CONVERSATIONS.md`, `GTM.md`, and `UNIT_ECONOMICS.md`.

## Day 3
2026-12-18
**Hours worked:** _<fill in exact hours before committing>_
**Shipped today:**
- **Deployment:** Shipped Toknomic to production on Vercel at `https://tokonomic.vercel.app`, connected to the `main` branch so every push auto-deploys.
- **Infrastructure & env setup:** Provisioned Upstash Redis (`toknomic`, Mumbai `ap-south-1`, free tier) for serverless per-IP rate limiting and the atomic daily Gemini spend cap; configured the production environment variables in Vercel — `DATABASE_URL`, `DIRECT_URL`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `GEMINI_API_KEY`, `RESEND_API_KEY`, and `NEXT_PUBLIC_APP_URL`.
- **Email & fallback:** Switched transactional email to the Resend sandbox sender (`onboarding@resend.dev`) because `*.vercel.app` DNS cannot be domain-verified; hardened `POST /api/reports` so that when Resend rejects a delivery to a non-verified recipient it logs a warning and still returns success, keeping the report saved and the playbook unlocked in the database/UI instead of surfacing an HTTP 500.
- **Hardening & verification:** Fixed `.gitignore` to `*.pdf` so the assignment PDF is correctly ignored; documented the Gemini 2.5 Flash worst-case `<$5.00/day` spend-cap proof (worst-case token math comment + exported `MAX_DAILY_REQUESTS` / `WORST_CASE_COST_PER_REQ_USD` constants in `src/lib/rate-limit.ts`) and added a `rate-limit.test.ts` assertion proving `MAX_DAILY_REQUESTS × WORST_CASE_COST_PER_REQ_USD ≤ $5.00`; `typecheck`, `lint`, and `test` all pass.
**Learned:**
- The Resend SDK reports sandbox rejections in the response `error` field rather than throwing, so an unverified recipient would have been silently swallowed by the surrounding try/catch — inspecting the returned `error` is what makes the fallback observable while keeping the unlock atomic.
- Sizing the daily cap from a conservative per-request budget (`$0.005`) instead of the measured worst case (`$0.0025`) leaves headroom: the cap still holds even if real per-request cost doubles.
**Stuck on:**
- `*.vercel.app` DNS cannot be verified with Resend, so sandbox email delivery is limited to the account owner until a custom domain is added; non-owner leads fall back to the in-app saved-audit link.
**Tomorrow:**
- Write `LANDING_COPY.md`, `METRICS.md`, and `PROMPTS.md`, polish the landing page visuals, and re-verify the live deployment paths end-to-end.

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