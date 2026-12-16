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
             ├─ Upstash Redis, when configured                    │
             │    ├─ Per-IP sliding window: 10 / 10 minutes       │
             │    └─ Estimated global parser cap: $4.50/day       │
             │       ($0.002/parse; non-atomic counter)           │
             ├─ Gemini API: gemini-2.5-flash                       │
             ├─ Zod input/output validation                       │
             └─ Parser errors switch to manual entry              │
             │                                                     │
             └───────────────┐                 ┌───────────────────┘
                             └───────┬─────────┘
                                    ▼
                    WorkloadIntake state → OptimizationDashboard
                                    │
                    Deterministic cost engine calculates live
                                    │
                    Save action → POST /api/reports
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
```

The home page now wires natural-language and manual intake to a live client-side cost dashboard. Saving posts validated workloads to `/api/reports`; success navigates to `/r/[slug]`. The share page retrieves only the fields it needs, validates stored workload JSON, and offers a lead-unlock form backed by `PATCH /api/reports/[slug]`. The email is used server-side only to decide whether to show the gated plan; it is not rendered. Current UI defaults and selector values use canonical task types, quality requirements, and catalog model IDs. Live database connectivity, persistence, and email delivery still require environment configuration and runtime verification.

When both Upstash REST variables are present, the parser limiter uses a Redis sliding window of 10 requests per IP per 10 minutes. It also estimates parser spend at $0.002 per request against a $4.50/day budget. The counter is incremented before the Gemini request and the read/check/increment sequence is not atomic; it is a protective estimate, not exact provider billing or a strict race-proof cap. If either Redis variable is absent, rate tracking falls back to process-local memory and is not shared across instances.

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