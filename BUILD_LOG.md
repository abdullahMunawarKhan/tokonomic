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
**Hours worked:** 2
**Commits:** `6e6dea5` feat: redesign landing page with 3D hero, 5-lever showcase, and horizontal workload builder · `527149b` fix: prove </day Gemini spend cap and harden Resend sandbox fallback · `80a5374` docs: add PROMPTS.md and update Day 3 BUILD_LOG, ARCHITECTURE, and TESTS; all pushed to `main`.
**Shipped today:**
- **Deployment:** Shipped Toknomic to production on Vercel at `https://tokonomic.vercel.app`, connected to the `main` branch so every push auto-deploys; confirmed the production build succeeds.
- **Infrastructure & live integrations:** Provisioned Upstash Redis (`toknomic`, Mumbai `ap-south-1`, free tier) for serverless per-IP rate limiting and the atomic daily Gemini spend cap; added a live `GEMINI_API_KEY` so the plain-English parser runs end-to-end against the real 2.5 Flash endpoint; monitored Supabase Postgres health and resolved the minor issues found; configured the production environment variables in Vercel — `DATABASE_URL`, `DIRECT_URL`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `GEMINI_API_KEY`, `RESEND_API_KEY`, and `NEXT_PUBLIC_APP_URL`.
- **Email & fallback:** Switched transactional email to the Resend sandbox sender (`onboarding@resend.dev`) because `*.vercel.app` DNS cannot be domain-verified; hardened `POST /api/reports` so that when Resend rejects a delivery to a non-verified recipient it logs a warning and still returns success, keeping the report saved and the playbook unlocked in the database/UI instead of surfacing an HTTP 500.
- **Landing page UI/UX rebuild:** Replaced the generic home screen with a crisp, Product Hunt-ready landing page (`src/app/page.tsx` + `src/components/landing/`): sticky glassmorphic nav, a pure-CSS 3D hero (perspective/`preserve-3d`, **no WebGL** so the bundle stays small for the Lighthouse ≥85 target) hardened into an **LLM FinOps & AI Routing control center** — ambient dot-grid background, 6-provider routing strip, animated flagship→engine→optimized flow pulse, a pure-SVG dual-line "Spend vs. Throughput" chart (`$40.8k → $11.4k`, −72%) with a 3-stat KPI strip — plus `How It Works`, `5-Lever Engine`, and `Providers` sections. Reworked `#live-audit` into two stacked full-width bands (a horizontal snap-scrolling workload builder with auto-scroll + chevrons over color-coded cards, above the results dashboard), fixed the results-chart clipping, and gated the parse-error banner behind `hasAttemptedParse` so users never see a false error on first load. Fixed the root typography bug in `globals.css` (`--font-sans` was self-referential, so headings silently fell back to the browser serif) and wired Geist / JetBrains Mono for dollar amounts, percentages, and model IDs.
- **Hardening, docs & verification:** Fixed `.gitignore` to `*.pdf` so the assignment PDF is correctly ignored; documented the Gemini 2.5 Flash worst-case `<$5.00/day` spend-cap proof (worst-case token math comment + exported `MAX_DAILY_REQUESTS` / `WORST_CASE_COST_PER_REQ_USD` constants in `src/lib/rate-limit.ts`) and added a `rate-limit.test.ts` assertion proving `MAX_DAILY_REQUESTS × WORST_CASE_COST_PER_REQ_USD ≤ $5.00`; added `PROMPTS.md` (verbatim system prompt, call config, output schema + Zod contract, rationale, and failed iterations) and refreshed `ARCHITECTURE.md` and `TESTS.md`; `typecheck`, `lint`, and `test` (20/20) all pass.
**Learned:**
- The Resend SDK reports sandbox rejections in the response `error` field rather than throwing, so an unverified recipient would have been silently swallowed by the surrounding try/catch — inspecting the returned `error` is what makes the fallback observable while keeping the unlock atomic.
- Sizing the daily cap from a conservative per-request budget (`$0.005`) instead of the measured worst case (`$0.0025`) leaves headroom: the cap still holds even if real per-request cost doubles.
- The serif-heading glitch was a self-referential CSS variable (`--font-sans: var(--font-sans)` resolves to nothing and falls back to the browser serif), not a font-loading failure — reading the *resolved* variable, rather than re-checking the `next/font` setup, is what exposed it.
- A convincing 3D hero does not need Three.js: CSS `perspective` + `transform-style: preserve-3d` + a pointer-driven `rotateX/rotateY` delivers the depth effect with zero added dependencies.
**Stuck on:**
- `*.vercel.app` DNS cannot be verified with Resend, so sandbox email delivery is limited to the account owner until a custom domain is added; non-owner leads fall back to the in-app saved-audit link.
**Tomorrow:**
- Write `LANDING_COPY.md` and `METRICS.md`, run the mobile Lighthouse audit (Performance ≥85), and re-verify the live Supabase / Resend / Gemini / Open Graph paths end-to-end on the deployed URL.

## Day 4
2026-12-19
**Hours worked:** 4
**Commits:** `48da660` docs: add entrepreneurial pack (GTM, UNIT_ECONOMICS, METRICS, LANDING_COPY) and update BUILD_LOG; pushed to `main`.
**Shipped today:**
- **Market research & positioning:** Researched the LLM cost-management / FinOps landscape and buyer profiles, then grounded every claim in the real product — the free self-serve audit, the 5-lever deterministic engine (downgrade → cache → batch → route → Meterline committed use), the 6-provider / 18-model catalog, privacy-stripped `/r/[slug]` reports, and the `>$1,000/mo` review vs. `<$50/mo` price-alert split — and used that research to write the four required entrepreneurial docs.
- **`GTM.md`:** Wrote all six required sections — ICP (10–100 engineers spending `$3,000–$50,000+/month` on OpenAI/Anthropic/Gemini with no FinOps engineer, plus explicit disqualifiers); trigger events (a bill spike after launch/PMF/flagship-model switch, or CFO/board margin pressure before a fundraise); three acquisition channels (the shareable `/r/[slug]` viral loop, Show HN / r/LocalLLaMA / r/SaaS / LinkedIn 5-lever teardowns, and outbound to leads whose pricing pages and job posts mention OpenAI/Anthropic); a week-by-week 30-day launch plan (seed 25 audits + Show HN → Product Hunt → anonymized benchmark report → double down); the Meterline-only channel (existing committed-use capacity and volume-discount relationships plus an active AI-billing base embed the audit as a free pre-sales step → zero cold CAC); and Week-1 metrics (60 audits, 20 saved shares, 10 unlocks / 4 with a `>$1K/mo` band, 2 booked reviews).
- **`UNIT_ECONOMICS.md`:** Documented an internally consistent funnel (100 audits → 35 email unlocks → 12 qualified `>$1K/mo` leads → 4 booked reviews → 1 paid customer) at a blended **$1,200/mo ACV = $14,400 ARR** (≈ $400/mo platform fee + ≈ $800/mo committed-use margin on a ~$10K/mo bill); LTV math (`$1,200 × 0.80 × 33 ≈ $31,680`), `$1,800–$2,400` blended CAC, **LTV:CAC ≈ 13.2:1–17.6:1** (plus an 8.8:1 downside at 70% margin / 4% churn); payback `≈ 2.5 months` (1.9–3.1 range); and the path to $1M ARR (**≈ 70 customers → 7,000 audits → 2,450 unlocks → 840 qualified leads → 280 reviews**, i.e. ~292 audits/mo and ~3 new customers/mo).
- **`METRICS.md`:** Defined the North Star — **Monthly Qualified Audits with `>$1,000/mo` Estimated Savings** — with a rationale that ties user value to Meterline revenue and rejects vanity metrics (including "audits run"); three input metrics (audit completion rate, lead unlock & `monthlySpendBand` capture rate, high-intent booking rate); a lightweight first instrumentation plan hanging off existing routes (`audit_computed`, `report_saved` via `/api/reports`, `report_viewed` on `/r/[slug]`, `lead_unlocked` via `PATCH /api/reports/[slug]`, and `cta_clicked` with a `meterline_review` vs. `price_alert` variant) with no SDK that would threaten the Lighthouse ≥85 budget; and a falsifiable pivot threshold (after 200 audits, `<5%` of `>$1K/mo` leads booking a review or `<15%` of report visitors unlocking → pivot from self-serve calculator to proxy/SDK done-for-you ingestion).
- **`LANDING_COPY.md`:** Locked the conversion copy against the live Day 3 landing page — headline and subheadline mirrored verbatim from `HeroSection.tsx`, primary CTA **Run Free Live Audit →** with secondary **See How It Works**, and threshold-based post-audit CTAs (`>$1,000/mo` → **Book 15-min Architecture Review**; `<$50/mo` → **Price-Drop Alert Signup**) — plus three explicitly labeled **`[Mocked / Illustrative Example]`** audit snapshots (support copilot `$40,800/mo → $11,420/mo (−72%)`, legal classifier ≈ −61%, coding assistant ≈ −48%) and five buyer FAQs (downgrade quality, double-counting, `/r/[slug]` privacy, price provenance, and post-audit implementation help).
- **Readiness re-audit:** Updated `submission_progress_tracker.md` from **50% → 59%** overall, moving the Entrepreneurial pillar from **0% → 80%** (4 of 5 docs done) and recomputing the weighted score, so the remaining gap is concentrated in `README.md`, `RETRO.md`, and the live end-to-end verification.
- **`RETRO.md`:** Wrote the five-question retrospective strictly from repository evidence — the deterministic lever order, the `REALISTIC_CACHE_EFFICIENCY` / routing / committed-use constants in `cost-engine.ts`, the strict quality-floor upgrade branch, the narrow Gemini/Zod boundary (`temperature: 0.1`, 800-token cap, 15s abort, canonical-model-ID guard), the atomic `MAX_DAILY_REQUESTS = 900` cap sized from a conservative `$0.005`/request budget in `rate-limit.ts`, and the Resend-sandbox, Supabase/hydration, and `min-w-0` facts from the Day 3 log — with each of the five answers held to the 150–400 word range and honest self-ratings across the seven rubric dimensions (Entrepreneurial 18/25, Engineering 11/15, Thinking 12/15, Programming 12/15, AI Judgment 8/10, Cost Engine 9/10, Discipline 6/10).
- **`README.md` finalized:** Replaced the stock `create-next-app` template with the real submission README — product summary and tagline, live app + repository links, screenshots/demo section, key features, tech stack, quick start with the environment-variable table, the five key engineering trade-offs, and the documentation index.
- **`AiOrchestrationOrbit` showcase:** Integrated a new client component (`src/components/ui/ai-orchestration-orbit.tsx`) into the `How It Works` section below the hero — a 6-provider inner orbit (OpenAI, Anthropic, Google, Mistral, DeepSeek, Groq) rotating around the Toknomic 5-lever core, and a 10-node outer orbit of the five levers plus the parser/Zod/rates/quality-floor/`/r/[slug]` pipeline — rethemed to the obsidian-emerald palette, with dependency-free pure-CSS rotation (`@keyframes aio-spin` / `.aio-spin-slow` in `globals.css`, disabled under `prefers-reduced-motion`), hover/focus/click label states, and `aria-label`s for both the core and every node. `#live-audit`, `WorkloadIntake.tsx`, the cost engine, the API routes, and the tests are untouched.
**Learned:**
- Unit economics only survives review when the funnel, the ACV split, and the ARR target are derived from the *same* assumptions — computing LTV:CAC and the path to $1M ARR from one shared funnel (rather than two independently rounded stories) is what keeps the numbers defensible.
- The anti-double-counting design (sequential levers priced on the post-downgrade model) is the single most credible differentiator, so it earns the most prominent slot in both the landing copy and the GTM teardown angle rather than being buried in the FAQ.
- Illustrative audit snapshots must be labeled as mocked up front; an unlabeled `−72%` number invites reviewers to assume a fabricated customer claim, which would undermine the whole submission.
- A convincing animated orbit does not need a 3D or animation library: two pure-CSS `rotate` keyframes (one reversed, slow) plus a `prefers-reduced-motion` escape hatch communicate the routing story while keeping the bundle — and the Lighthouse ≥85 budget — intact.
**Stuck on:**
- Nothing blocking. The four docs are complete and committed, but the unit-economics and metrics targets are still assumptions — they can only be validated once real audit traffic exists. Today's `RETRO.md`, the finalized `README.md`, the orbit component, `globals.css`, and `HowItWorksSection.tsx` are still uncommitted in the worktree.
**Tomorrow:**
- Run end-to-end production QA on the deployed URL (live Supabase Postgres writes, Resend email delivery, Gemini intake, and dynamic OG image previews) plus a mobile Lighthouse audit (Performance ≥85), commit the Day 4 documentation and orbit work, and draft `CUSTOMER_CONVERSATIONS.md`.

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