# Retrospective

Five honest answers, each grounded in this repository's own artifacts (BUILD_LOG.md, git history, PROMPTS.md, TESTS.md, cost-engine.ts, rate-limit.ts), followed by self-ratings across the seven rubric dimensions.

## 1. What went well technically

The most defensible part of Toknomic is that cost modeling is deterministic and auditable, not a black box. `calculateWorkloadOptimization` in `cost-engine.ts` applies five levers in a fixed order — model downgrade, prompt caching, batch pricing, complexity routing, and Meterline's 20% committed-use discount — and each lever is computed on the cost left by the previous step. Caching is priced on the *recommended* model's input rate rather than the original expensive model, which is precisely what stops the double-counting engineering leads distrust; test 3 pins that behavior down, and test 4 proves the five lever totals sum cleanly to the reported savings.

The quality-floor guardrail is the second win. The engine never silently keeps a model that fails the user's bar: when the current model misses the required capability tier it upgrades to the cheapest model that actually qualifies, emits an explicit cost-increase warning plus a reason, and claims zero savings. Test 11 asserts this, including that downgrade savings collapse to exactly $0 and no phantom savings are reported.

The Gemini boundary is deliberately narrow. `gemini-2.5-flash` returns structured JSON at `temperature: 0.1` with an 800-token output cap and a 15-second abort signal, and a Zod schema — including a `z.string().refine((id) => MODEL_MAP.has(id))` guard — validates every returned model ID, so a hallucinated model fails loudly into the manual fallback instead of poisoning the math.

Finally, the $5/day ceiling is enforced atomically: `rate-limit.ts` pairs a 10-request/10-minute per-IP window with a global `fixedWindow` counter capped at `MAX_DAILY_REQUESTS = 900`, sized from a conservative $0.005/request budget ($4.50/day) that over-estimates the measured $0.0025 worst case, and `rate-limit.test.ts` asserts the product stays strictly below $5.00, failing closed to manual entry in production without Redis.

## 2. What broke or surprised me

Three things broke or surprised me, and each taught something concrete.

First, email delivery. Because `*.vercel.app` DNS cannot be domain-verified with Resend, I switched to the sandbox sender `onboarding@resend.dev`, which only delivers to the account owner — so non-owner leads fall back to the in-app saved-audit link. The real surprise was the failure mode: the Resend SDK reports sandbox rejections in the response `error` field rather than throwing, so an unverified recipient would have been silently swallowed by the surrounding try/catch. The fix was to inspect the returned error, log a warning, and still return success so the report stays saved and the playbook unlocks.

Second, database and hydration. I monitored the Supabase Postgres instance after deployment and resolved the minor issues it surfaced. On the client side, persisting workload state to `localStorage` and reading it during render caused a server/client hydration mismatch; gating the storage-dependent message behind a hydration check removed it while keeping persistence intact.

Third, layout. The five-lever results chart was clipped on its right edge; giving the chart container `min-w-0` plus overflow handling let the SVG shrink instead of overflow. A related embarrassment was headings silently falling back to the browser serif because `--font-sans` was self-referential (`--font-sans: var(--font-sans)` resolves to nothing); reading the *resolved* variable — not re-checking the `next/font` setup — is what exposed it.

## 3. What I would change or build next with 48 more hours

With 48 more hours I would attack the three things that are wired but unproven, then close the one missing deliverable.

First, register a custom domain and move off `*.vercel.app` so Resend can verify SPF/DKIM and deliver report emails to arbitrary recipients. Today sandbox delivery only reaches the account owner, and every non-owner lead silently falls back to the in-app link — a real conversion leak on the highest-intent step of the funnel.

Second, run the full live end-to-end smoke test on the deployed URL: report create → `/r/[slug]` share → Open Graph preview → unlock email, plus a live Supabase write→read round trip. Real credentials are configured in Vercel, but the complete journey has never been proven in one pass, and that gap is the last open Core-MVP check.

Third, the mobile Lighthouse audit — Performance ≥85, Accessibility ≥90, Best Practices ≥90 — since the app targets mobile founders, plus three product screenshots and a short demo walkthrough to embed in `README.md`.

Finally, the honest product next step is `CUSTOMER_CONVERSATIONS.md`: three real 10–15-minute interviews with engineers or founders who manage LLM API bills, with genuine quotes and the resulting product changes. That is the one entrepreneurial file still empty, and no amount of instrumentation substitutes for talking to a buyer.

## 4. Biggest AI/coding-agent lesson

Working with a coding agent split cleanly into two modes: it was excellent at breadth and scaffolding, and unreliable at the exact places where a wrong number is invisible.

The agent accelerated the parts I would have slowed down on: scaffolding the Next.js 16 app-router structure, the Prisma 8 contract, Zod schema boilerplate, the shadcn/Radix components, the landing-page sections, and the first drafts of the documentation. Rote wiring at that volume was genuinely faster with the agent.

Manual verification was required wherever correctness depends on reasoning rather than syntax. The five-lever math had to be reasoned through by hand — confirming that caching is priced on the *post-downgrade* model, and that lever savings sum to the reported total without exceeding current spend. The quality-floor branch needed a deliberate human decision too: the agent's first instinct left an implicit `?? currentModel` fallback that would silently recommend an under-qualified model with fabricated savings, so I removed it and made the "no qualifying model" case an explicit, warning-bearing branch. The Gemini prompt and its Zod boundary — temperature, token caps, timeout, and the canonical-model-ID guard — also needed review, because a hallucinated model ID that slipped through would corrupt every downstream number.

The lesson: trust the agent for structure and speed, but treat math, prompts, and architecture as review-gated. Silent failures — a phantom savings figure, a swallowed email error, a self-referential CSS variable — are exactly where the agent looked confident and was wrong.

## 5. Entrepreneurial and scoping takeaway

Toknomic forced a scoping tension I had not fully confronted: the free self-serve audit is the product, but the business is the handoff. Resolving that shaped nearly every entrepreneurial decision.

The Meterline thresholds are the clearest example. A `>$1,000/mo` savings estimate routes the user to a 15-minute Architecture Review, while a `<$50/mo` or already-optimal result routes to a price-drop alert instead. Drawing those lines honestly matters: pushing a review on someone saving $12/month would burn trust, and inventing savings to cross the threshold would poison the whole funnel. The rule I settled on is that the engine never fabricates savings — an under-qualified model is upgraded and reported as a cost increase rather than dressed up as a discount.

Privacy-safe sharing was the second scoping decision. Every report has a public `/r/[slug]` URL, but company name and email are stripped from the page and metadata, with email selected server-side only to gate the paid plan. That makes the "share your audit" viral loop safe to encourage, because a founder can post a link without leaking their spend or their address.

The third lesson was about time. Shipping the four entrepreneurial docs on schedule meant grounding every claim in the real repository — 6 providers, 18 models, five levers, a proven <$5/day cap — and labelling illustrative snapshots as mocked, rather than dressing up invented metrics. Honest, verifiable positioning beats a louder pitch.

## Self-ratings across the seven rubric dimensions

- **Entrepreneurial — 18 / 25:** Four of the five required docs (`GTM.md`, `UNIT_ECONOMICS.md`, `METRICS.md`, `LANDING_COPY.md`) are complete and inside their word ranges, but `CUSTOMER_CONVERSATIONS.md` is still empty, so there is no real customer evidence yet.
- **Engineering — 11 / 15:** Seven of nine required engineering files are complete with 20 passing tests and green CI, but `README.md` and `RETRO.md` were open until this pass and the full live end-to-end run is still unproven.
- **Thinking — 12 / 15:** The deterministic anti-double-counting design, the strict quality-floor branch, and a falsifiable pivot threshold show strong reasoning, though several trade-offs are documented rather than measured.
- **Programming — 12 / 15:** The typed Zod boundary, the atomic Redis spend cap, and 20 tests across four files are solid; the one gap is an unverified production round trip.
- **AI Judgment — 8 / 10:** The Gemini boundary is deliberately narrow and fails safely to manual entry, but it would score higher once the live end-to-end path is confirmed.
- **Cost Engine — 9 / 10:** Sequential levers with zero phantom savings and a proven `< $5/day` cap are exactly the point of the product; only real audit traffic is missing to validate the savings model.
- **Discipline — 6 / 10:** I committed on each working day, but reached only four distinct commit dates against the five required, and `README.md` and `RETRO.md` are still pending.
