# Tests and CI

Every test in the suite is documented individually below: the file it lives in, its exact `it(...)` name, and what it covers. All of them run with the same command.

## Running tests

Install dependencies with `npm ci`, then run:

```powershell
npm test
```

The `test` script in `package.json` invokes `vitest run`. The equivalent direct command is:

```powershell
npx vitest run
```

Current inventory: **20 tests across 4 files** — 11 in [`src/lib/__tests__/cost-engine.test.ts`](src/lib/__tests__/cost-engine.test.ts), 3 in [`src/lib/__tests__/api-schemas.test.ts`](src/lib/__tests__/api-schemas.test.ts), 1 in [`src/lib/__tests__/models.test.ts`](src/lib/__tests__/models.test.ts), and 5 in [`src/lib/__tests__/rate-limit.test.ts`](src/lib/__tests__/rate-limit.test.ts).

## `src/lib/__tests__/cost-engine.test.ts` (11 tests)

Describe block **“Toknomic Deterministic Cost Engine”** — run with `npm test`:

| # | Test name (`it(...)`) | What it covers |
|---|---|---|
| 1 | `1. calculates exact baseline monthly spend from published per-1M token prices` | Baseline math: 100,000 requests at 1,000 input / 500 output tokens on `gpt-6.3-astra` = $800 input + $2,000 output = $2,800. |
| 2 | `2. recommends cheapest model meeting quality tier without violating frontier constraint` | Capability-constrained recommendation: frontier `agentic_multistep` selects `deepseek-v4-pro` (cheapest frontier-capable) with positive downgrade savings. |
| 3 | `3. prevents double-counting: caching is calculated on the NEW downgraded model, not the expensive old model` | Anti-double-counting proof: 100% repeated prefix on `meta-llama/llama-4-scout` ($0.11 / $0.055 per 1M, 75% efficiency) yields $41.25 caching savings over 1B input tokens and leaves downgrade savings unchanged. |
| 4 | `4. lever savings sum cleanly to total monthly savings without exceeding current spend` | Lever conservation: downgrade + caching + batch + routing + Meterline equal monthly savings, optimized spend ≥ 0, annual = 12 × monthly. |
| 5 | `5. applies 0 batch discount and surfaces warning when recommended model lacks Batch API` | Zero-discount model with 100% batchable traffic keeps batch savings at $0 and emits a warning. |
| 6 | `6. handles already-optimal model honestly without negative downgrade savings` | Already-optimal `meta-llama/llama-4-scout` stays selected with downgrade savings of exactly $0. |
| 7 | `7. aggregates multi-line workloads accurately` | Two-line aggregation: both lines returned and current spend equals the sum of the lines' current costs. |
| 11 | `11. upgrades to the cheapest qualifying model and flags the cost increase instead of silently keeping an under-qualified model` | Strict quality guarantee: a small model (`gpt-6-luna`) that misses a `must_stay_frontier` `agentic_multistep` bar is upgraded to `deepseek-v4-pro`, downgrade is $0, a “does not meet” warning and cost-increase reason are emitted, and no savings are claimed. |

Describe block **“Toknomic Zod Schema Validation (LLM Output & Abuse Guards)”** — same file, run with `npm test`:

| # | Test name (`it(...)`) | What it covers |
|---|---|---|
| 8 | `8. accepts valid structured LLM intake output with inferred field tags` | `WorkloadIntakeResponseSchema` accepts a valid workload with a canonical model ID and `inferredFields` tags. |
| 9 | `9. rejects hallucinated model IDs from LLM output so fallback triggers cleanly` | Rejects an unknown model ID (`gpt-99-ultra-fake`) so the parser takes its invalid-output / manual-entry path. |
| 10 | `10. rejects out-of-bounds percentages and oversized prompt-stuffing inputs` | Rejects prefix/batch percentages outside 0–100 and a 1,501-character plain-English prompt (over the 1,500-char cap). |

## `src/lib/__tests__/api-schemas.test.ts` (3 tests)

Describe block **“API request schemas”** — run with `npm test`:

| Test name (`it(...)`) | What it covers |
|---|---|
| `accepts canonical AI workload output without an ID and defaults inferred fields` | `LLMParseOutputSchema` accepts workloads without an `id` and defaults `inferredFields` to `[]`. |
| `rejects AI output using unsupported task and quality aliases` | Rejects non-canonical aliases (`summarization_chat`, `balanced`). |
| `treats a blank optional lead email as absent and defaults alert preferences` | `CreateReportRequestSchema` coerces `workEmail: ''` to `undefined` and defaults `priceDropAlertEnabled` to `false`. |

## `src/lib/__tests__/models.test.ts` (1 test)

Describe block **“model catalog coverage”** — run with `npm test`:

| Test name (`it(...)`) | What it covers |
|---|---|
| `includes flagship, mid, and small models for all six providers` | Confirms OpenAI, Anthropic, Google, Mistral, DeepSeek, and Groq each have flagship, mid, and small catalog entries. |

## `src/lib/__tests__/rate-limit.test.ts` (5 tests)

Describe block **“API rate limits”** — the in-memory local-development fallback, run with `npm test`:

| Test name (`it(...)`) | What it covers |
|---|---|
| `limits local parser requests to ten per IP in ten minutes` | `checkParseIpRateLimit` allows 10 requests per IP then returns `ip_rate_limit`. |
| `caps local parser reservations at the 4.50-dollar daily request budget` | `reserveParseDailyBudget` allows 900 reservations (900 × $0.005 = $4.50, below the $5/day ceiling) then returns `daily_budget_cap`. |
| `limits local report and lead requests to ten per IP in ten minutes` | `checkLeadRateLimit` allows 10 requests per IP then returns `ip_rate_limit`. |
| `fails closed for lead capture in production without shared Redis` | In `production` with Redis unset, `checkLeadRateLimit` returns `rate_limit_unavailable`. |
| `proves the daily cap keeps worst-case Gemini 2.5 Flash spend under five dollars` | Asserts `MAX_DAILY_REQUESTS × WORST_CASE_COST_PER_REQ_USD ≤ $5.00` (and strictly `< $5.00`), that the real worst-case rate `($0.0025)` is below the `$0.005` budget divisor, and that even `900 × $0.005 = $4.50` stays under the cap. |

The Redis-backed production limits use Upstash's atomic rate-limit scripts; these unit tests do not connect to a live Upstash instance.

## Continuous integration

[`.github/workflows/ci.yml`](.github/workflows/ci.yml) runs the `quality` job on pushes to `main` and pull requests targeting `main`. It uses `actions/checkout@v5`, Node.js 24 via `actions/setup-node@v5`, then runs these steps in order:

1. `npm ci`
2. `npx prisma contract emit`
3. `npm run lint`
4. `npm run typecheck` (`tsc --noEmit`)
5. `npm test` (`vitest run`)

CI does **not** currently run `npm run build`; a local production build is a separate check.
