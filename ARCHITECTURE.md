# System architecture

## Current implementation and remaining deployment checks

```text
                         ┌─────────────────────────────┐
                         │ User / workload description │
                         └──────────────┬──────────────┘
                                        │
             ┌──────────────────────────┴──────────────────────────┐
             │                                                     │
  Natural-language parser path                         Manual-form path
  POST /api/parse-workload                              Structured builder UI
             │                                          (in WorkloadIntake)
             ├─ Upstash Redis                                      │
             │    ├─ Per-IP sliding window: 10 / 10 minutes        │
             │    └─ Atomic global reservation: 900 / 24 hours    │
             │       ($0.005 estimated per request; $4.50/day)    │
             ├─ Gemini 2.5 Flash: 15s timeout, 800-token output   │
             ├─ Zod input/output validation                       │
             └─ Parser errors switch to manual entry              │
             │                                                     │
             └───────────────┐                 ┌───────────────────┘
                             └───────┬─────────┘
                                    ▼
                    WorkloadIntake state ↔ localStorage (Zod validated)
                                    │
                                    ▼
                         OptimizationDashboard
                                    │
                    Deterministic cost engine calculates live
                                    │
                    Save action → POST /api/reports
                                    ├─ Upstash: 10 requests / IP / 10 min
                                    │
                                    │
                        Zod validate + calculate again
                                    │
                                    ▼
             ┌──────────────────────────────────────────────┐
             │ Prisma 8 contract: AuditReport               │
             │ Supabase PostgreSQL via DATABASE_URL         │
             └──────────────────────┬───────────────────────┘
                                    │
                    ┌───────────────┴────────────────┐
                    │                                │
           JSON response with slug          Optional Resend email
           UI redirects to report page         (when work email/key set)
                    │                                │
                    └───────────────┬────────────────┘
                                    ▼
             /r/[slug] page queries the report and validates
             saved workload JSON; PATCH unlocks the lead plan
             (Upstash: 10 requests per IP per 10 minutes)
```

The home page now wires natural-language and manual intake to a live client-side cost dashboard. Workload lines are restored from and saved to browser `localStorage` after validation with `WorkloadIntakeResponseSchema`; if storage is unavailable, the page reports that changes may not survive reload. Each line shows up to three eligible model options with estimated price, quality label, and trade-off. The dashboard renders all five sequential savings levers in a bar chart with exact USD totals. Saving posts validated workloads to `/api/reports`; success navigates to `/r/[slug]`. The share page retrieves only the fields it needs, validates stored workload JSON, and offers a lead-unlock form backed by `PATCH /api/reports/[slug]`. Both report creation and lead unlock are limited to 10 requests per IP per 10 minutes. Email and company name are not rendered in the public report or included in its share metadata/image. The email is used server-side only to decide whether to show the gated plan. Public report metadata and its dynamic Open Graph/Twitter image contain savings figures only. Current UI defaults and selector values use canonical task types, quality requirements, and catalog model IDs. Live database connectivity, persistence, and email delivery still require environment configuration and runtime verification.

The dashboard offers a Meterline review form when estimated monthly savings exceed $1,000, unless all lines already use their recommended models. For savings below $50 or already-optimal workloads, it instead offers a work-email form that saves `priceDropAlertEnabled` with the audit. That field currently records a preference only: automated provider-price monitoring and alert delivery are not implemented.

The catalog currently has flagship, mid, and small models for each of its six provider IDs. `src/lib/__tests__/models.test.ts` protects this coverage requirement.

When both Upstash REST variables are present, the parser uses a Redis sliding window of 10 requests per IP per 10 minutes and atomically reserves from a global fixed window of 900 requests per 24 hours. Each reservation budgets up to $0.005, for a $4.50/day estimated request budget, below the assignment's $5/day ceiling. Gemini output is capped at 800 tokens and the HTTP request is limited to 15 seconds. The counter is reserved before the provider call and is not refunded after failures, keeping the estimate conservative. Provider billing can vary, so this is an application-level estimated cap rather than a guarantee against price changes or provider-side billing differences. In local development, limits fall back to process memory. Production fails closed if shared Redis credentials or limiter service are unavailable, while the manual workload-entry path remains available.

## Five sequential, non-overlapping cost levers

The engine computes monthly input and output token spend from request counts and the selected catalog prices, then applies these levers in this exact order:

1. **Model downgrade** — choose the cheapest model eligible for the task's capability requirement, but switch only when its baseline token cost is strictly lower than the current model's cost.
2. **Prompt caching** — model-specific cached-input price reduction applied to the newly recommended model's input cost. The engine assumes 75% efficiency on the repeated-prefix percentage. Its source comment says 85%, but the executable constant is 0.75; calculations and tests use 75%.
3. **Batch pricing** — apply the recommended model's configured discount to the post-cache spend attributed to batchable traffic. Catalog entries with zero batch discount produce no batch savings.
4. **Complexity routing** — route an assumed 60% of interactive traffic to the globally cheapest small-tier model (lowest input price), if the recommended tier is not `small`. The lever is skipped for `agentic_multistep`. This is the current implementation; it is not provider-local routing.
5. **Meterline 20% committed-use discount** — apply 20% to the residual after routing.

Each lever consumes the prior lever's residual, so the breakdown is sequential rather than adding independent discounts to the original spend. Inputs such as cacheable/batchable percentages and expected committed-use pricing remain estimates and should be validated against real traffic and commercial terms.

## Prisma 8 and database URLs

- [`src/prisma/contract.prisma`](src/prisma/contract.prisma) defines the `AuditReport` contract: generated CUID2 ID, unique slug, timestamps, optional lead-capture fields, financial summary and lever fields, plus JSON workload lines and recommendations.
- The runtime DB module [`src/prisma/db.ts`](src/prisma/db.ts) creates its Prisma 8 Postgres runtime with `DATABASE_URL`. Use the pooled Supabase runtime URL for application requests.
- [`prisma.config.ts`](prisma.config.ts) loads environment variables and supplies `DIRECT_URL` to the Prisma CLI/config. Configure it for the direct or session-mode database connection required by the provider for schema operations.
- Although `@prisma/adapter-pg` appears in `package.json`, the current runtime module does not import it. The active runtime path is `@prisma/orm-postgres/runtime`; do not describe the adapter as the current connection implementation.

`AuditReport` has indexes on `slug` and `email`. Its `slug` uniqueness constraint is the database-level guard against duplicate public identifiers. The report route currently writes the generated report through `prisma.orm.public.AuditReport.create`; actual connectivity depends on configured database URLs and has not been validated by these architecture notes.

## Why we chose this stack

Every choice below is tied to the product's two hard constraints: the deterministic, auditable cost math must never depend on a model's mood, and the parser must stay inside the assignment's **$5/day** ceiling.

| Layer | Choice | Why |
|---|---|---|
| Framework | **Next.js 16 App Router** (React 19) | One deployable serves the marketing page, the client intake/dashboard, the JSON route handlers (`/api/parse-workload`, `/api/reports`, `/api/reports/[slug]`), and the dynamic `/r/[slug]` share page with per-report metadata and Open Graph image. Server Components keep Prisma/DB access and the share page server-side so no database credentials reach the browser, and route handlers let each API colocate its Zod schema with its logic. |
| Language | **TypeScript** | The cost engine and Zod schemas are the product's promise, so their types must not drift. `z.infer` types are shared between the builder UI, the parser contract, and the API, and `tsc --noEmit` runs in CI. |
| Database | **Prisma 8 + Supabase Postgres** | [`contract.prisma`](src/prisma/contract.prisma) yields a typed client and a single `AuditReport` row per report with a unique `slug`, JSON columns for workload lines/recommendations, and cheap indexes. Reports are small, relational, and need unique-index guarantees, so Postgres fits better than a document store. Supabase supplies managed Postgres with both a pooled runtime URL and a direct/session URL for CLI contract operations. |
| Rate limiting / budget | **Upstash Redis** | Serverless Redis over HTTP works from serverless/edge runtimes without a long-lived connection. It backs the parser's per-IP sliding window, the atomic global daily reservation (900 × $0.005 ≈ $4.50/day, below the $5 ceiling), and the 10-per-IP-per-10-minute lead limits. Production fails closed if the credentials are absent, while manual entry stays available. |
| Parsing model | **Gemini 2.5 Flash** | Used *only* for the optional plain-English → structured workload parse. Flash-class latency and price fit the ≤ $0.005/request budget with a 15 s timeout and 800-token cap. Output is Zod-validated and hallucinations fall back to manual entry, so the model is never on the critical path for the cost numbers. |
| Email | **Resend** | Transactional email for the report link with a verified sender. Simple HTTP API, gated on `RESEND_API_KEY`, and send failures are logged rather than fatal so email never blocks report creation. |

Supporting choices: **Tailwind + shadcn/Radix** for the compact dashboard and accessible form controls, **Recharts** for the levers bar chart, and **Vitest** for the deterministic engine and schema tests.

## Scaling to 10,000 reports/day

At ~10,000 reports/day the write path (`POST /api/reports`) and the read path (`/r/[slug]` plus its metadata/OG image) dominate load. Four concrete changes, in priority order:

1. **Cache/CDN + ISR for `/r/[slug]`.** The share page is currently dynamic and issues a Prisma read per request (and `generateMetadata` issues another). Wrap the public report read in a cache keyed by `slug` (`unstable_cache`/`cacheLife`) and serve the page with a long `revalidate` window or a CDN `stale-while-revalidate` policy: a report is immutable once created, and only the lead-unlock fields ever change. Bust the entry only on the unlock `PATCH`. Fold `generateMetadata` and `opengraph-image` onto the same cached read so metadata and image generation stop costing an extra query per request.
2. **Async queue for Resend and price alerts.** Move the outbound Resend send (and all future price-drop-alert delivery) off the request path into a queue/worker — Upstash QStash or a Postgres job table consumed with `SELECT ... FOR UPDATE SKIP LOCKED`. `POST /api/reports` writes the row, enqueues a job, and returns the `slug` immediately; the worker retries with backoff. Email latency or an outage then stops affecting request latency and success rate.
3. **DB indexing and read replicas.** Keep the unique index on `slug` (the read key) and the index on `email`; add indexes as new access patterns appear (e.g. `priceDropAlertEnabled`, `createdAt` for alert scans). Route the read-heavy report/metadata queries to a Supabase read replica while writes stay on the primary, and keep app traffic on the pooled connection URL with a bounded pool.
4. **Precomputed pricing snapshots.** Today the engine recomputes against the in-code `MODEL_CATALOG` on every render, so a future price edit would silently change old reports' figures. Persist an immutable pricing snapshot per report — the catalog version identifier plus the already-stored recommendation/summary JSON — so reads render stored numbers without re-running the engine and every audit stays reproducible.

Each route handler is already stateless and horizontally scalable, and per-IP limits are shared through Upstash rather than process memory, so the remaining work is caching, queueing, and read/write splitting rather than re-architecting.
