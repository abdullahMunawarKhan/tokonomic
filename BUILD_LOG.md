# Engineering build log

## Day 1 — 2026-12-16 — Foundation and deterministic cost model

### Completed

- Scaffolded the app on Next.js 16, React 19, TypeScript, Tailwind CSS 4, and shadcn/ui tooling.
- Added the Prisma 8 PostgreSQL contract at `src/prisma/contract.prisma`, including the `AuditReport` persistence shape, then emitted generated contract artifacts through `npx prisma contract emit`.
- Configured the application runtime to use `DATABASE_URL` and Prisma configuration/contract operations to use `DIRECT_URL`. The contract targets PostgreSQL/Supabase; a live database migration or production write is not claimed here.
- Implemented the six-provider, 18-model catalog in `src/lib/models.ts`, Zod workload schemas in `src/lib/schemas.ts`, and sequential deterministic savings calculations in `src/lib/cost-engine.ts`.
- Added ten focused Vitest cases in `src/lib/__tests__/cost-engine.test.ts`, covering baseline arithmetic, quality filtering, caching, lever conservation, zero batch discount, already-optimal routing, multi-line totals, and parser validation. The ten tests were reported passing.
- Configured GitHub Actions CI at `.github/workflows/ci.yml` for dependency installation, Prisma contract emission, lint, typecheck, and Vitest. Updated ESLint ignore configuration for generated Prisma output.
- Added the root environment template with safe placeholders for database, parser, Redis, Resend, and public app URL configuration.

### Foundation status and implementation notes

- The home page, workload intake, optimization dashboard, and public report page are now present.
- The parser calls `gemini-2.5-flash`; its workload output is checked against Zod schemas and canonical model IDs.
- The Redis-backed limiter is 10 requests per IP per 10 minutes, with a $4.50/day estimated parser-spend cap; the local fallback is in-memory. These values differ from earlier blueprint proposals.
- The catalog and cost-engine assumptions are documented in `PRICING_SOURCES.md`, `MODEL_TIERS.md`, and `ARCHITECTURE.md`.

## Day 2 — Backend API routes and rate limiting — Implemented; deployment verification pending

- Added `POST /api/parse-workload` with request and generated-output Zod validation, Gemini parsing, timeout/error responses, and manual-entry fallback.
- Added `POST /api/reports` with request validation, deterministic cost calculation, `AuditReport` persistence, and optional Resend email.
- Added Upstash-backed per-IP rate limiting and estimated daily spend tracking, with an in-memory local fallback.
- Still to verify: live Gemini/Redis/database credentials, report writes and email delivery. The Redis budget check and increment are not atomic.

## Day 3 — Interactive UI and `/r/[slug]` report page — Implemented; live database verification pending

- Added the home-page layout and workload intake with natural-language/manual tabs, editable fields, inferred-field indicators, and schema-validated parser responses.
- Added a deterministic optimization dashboard with live lever breakdown and a save/share action that posts validated workloads to `/api/reports`.
- Added `/r/[slug]` report rendering and a lead-unlock form backed by `PATCH /api/reports/[slug]`; the page avoids rendering private lead fields.
- Aligned UI defaults and controls to canonical model IDs and the Zod task/quality enums.
- Verify database-backed save, report retrieval, and unlock against a configured non-production database.

## Day 4 — Vercel deployment and end-to-end QA — Planned

- Configure deployment environment variables without committing secrets.
- Verify pooled runtime and direct schema-operation database connections in the deployment environment.
- Run end-to-end checks for parse, edit, save, report rendering, and email paths.
- Check runtime logs, error responses, rate limiting, and report-link accessibility.

## Day 5 — GTM, unit economics, and final polish — Planned

- Verify catalog IDs and pricing assumptions against official provider sources and record review dates.
- Validate savings assumptions with representative workload traces and compare estimates with actual usage.
- Review the lead-capture and price-alert flows, privacy boundaries, and conversion copy.
- Close documentation gaps and confirm all CI checks and production-build checks before release.