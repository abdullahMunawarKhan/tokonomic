# Engineering decision records

These records distinguish current implementation from intended product behavior. They describe the code as it exists in `src/lib`, `src/app/api`, and the Prisma contract; they do not assert that every blueprint feature is shipped.

## ADR 1 — Deterministic TypeScript savings, not LLM-estimated ROI

**Status:** Implemented.

**Decision:** Use `calculateWorkloadOptimization` as the sole arithmetic path for baseline spend, lever-level savings, optimized spend, and annualized savings. Use the Gemini parser only to turn natural-language workload descriptions into candidate structured inputs; validate those inputs with Zod before they enter the report/cost path.

**Reasoning:** A language model can help interpret workload descriptions, but model-generated savings totals are difficult to reproduce and may hallucinate prices or arithmetic. A deterministic calculation lets the same model catalog and workload values produce reproducible totals, exposes a five-lever breakdown, and supports exact unit tests.

**Consequences:** Catalog prices, request volume, average token counts, inferred fields, and percentage estimates still affect the result. Deterministic arithmetic does not make uncertain inputs accurate. Parser output must remain reviewable, and provider price assumptions need maintenance.

## ADR 2 — Sequential savings levers and a 75% cache efficiency assumption

**Status:** Implemented.

**Decision:** Apply five cost levers sequentially: model downgrade, prompt caching, batch pricing, complexity routing, then the Meterline 20% committed-use discount. Calculate caching against the recommended model after downgrade, not the original model. Apply caching to the repeated-prefix fraction at a 75% efficiency assumption.

**Reasoning:** Sequential residuals avoid presenting independent discounts as if each applied to the original invoice. Computing cache savings after model selection prevents charging the old model's more expensive input-price delta after the recommendation has already changed. The 75% cap is a conservative estimate that accounts for repeated prefixes that do not become effective cache hits.

**Consequences and caveats:** Batch savings apply to post-cache spend and batchable traffic. Routing applies after batch savings and uses an assumed 60% offload share and the globally cheapest small-tier model, not a provider-local peer. The Meterline rate applies to the final residual. These assumptions are estimates, not measured billing data. The cost-engine comment still says “85%” while the executable constant and tests use 75%; the constant is authoritative for current calculations.

## ADR 3 — Canonical model IDs and Zod validation, with manual fallback

**Status:** Implemented in API and UI; live provider/database behavior still needs environment-backed verification.

**Decision:** Validate every workload `modelId` against `MODEL_MAP`; validate task and quality values against closed Zod enums; bound workload counts, token values, percentages, and plain-English prompt length. Reject unrecognized parser output and return a response indicating manual input should be used.

**Reasoning:** LLMs can invent model names or return malformed and excessively large output. Canonical IDs keep cost calculation within the known price catalog. Bounded input reduces accidental or abusive payload sizes. Manual fallback prevents parsing failure from blocking a future user workflow.

**Consequences:** Accepted model IDs are application catalog IDs; they are not by themselves proof that a provider currently accepts the same string as an API endpoint. Current `PlainEnglishRequestSchema` accepts 10–1,500 trimmed characters, and output is constrained to one through ten workload lines. The parser API communicates manual fallback; the current UI validates parser responses, supports manual edits, and uses canonical task, quality, and model identifiers.

## ADR 4 — Upstash sliding-window limits and an estimated daily parser budget

**Status:** Implemented with a local fallback and known concurrency limitations.

**Decision:** When both Upstash REST credentials are set, limit parsing to 10 requests per IP per 10-minute sliding window and track an estimated daily spend cap of $4.50, using $0.002 as estimated cost per parse. When the credentials are absent, use in-memory tracking for local development.

**Reasoning:** A public LLM-backed parsing endpoint can incur provider costs and be abused. Rate limiting and a daily estimated budget reduce exposure without requiring the parser provider to be called before request admission.

**Consequences and caveats:** The parser route runs the limiter before validating the request body and increments estimated spend before the Gemini call. The Redis read/check/increment sequence is not atomic, so concurrent requests can exceed the nominal daily threshold; the estimate may also differ from actual provider billing. The local memory fallback is process-local and unsuitable as a shared production limit. These settings are 10/10 minutes, not the blueprint's earlier 5/hour proposal.

## ADR 5 — Prisma 8 contract, runtime URL, and direct CLI URL

**Status:** Contract and runtime wiring implemented; production database application not verified.

**Decision:** Keep the `AuditReport` data shape in the Prisma 8 contract at `src/prisma/contract.prisma`. The runtime DB module uses `@prisma/orm-postgres/runtime` with `DATABASE_URL`; `prisma.config.ts` uses `DIRECT_URL` for CLI/config operations.

**Reasoning:** Separating the application's pooled runtime URL from the database URL used for schema/contract operations supports deployment environments where application connections should use a pool while schema operations use a direct or session-mode connection. A contract provides the generated ORM shape used by the report route.

**Consequences and caveats:** `@prisma/adapter-pg` and the classic `@prisma/client` package are present in `package.json`, but the active runtime module does not import `@prisma/adapter-pg`; the current path is Prisma 8's Postgres runtime. Keep documentation aligned with the actual import path. Emitting the contract is covered by CI, but that is not proof of a live Supabase migration or database write; deploy and verify the schema separately.