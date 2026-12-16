# Tests and CI

## Running tests locally

Install dependencies with `npm ci`, then run:

```powershell
npm test
```

The `test` script in `package.json` invokes `vitest run`. The equivalent direct command is:

```powershell
npx vitest run
```

The suite includes ten tests in [`src/lib/__tests__/cost-engine.test.ts`](src/lib/__tests__/cost-engine.test.ts), three API-schema tests in [`src/lib/__tests__/api-schemas.test.ts`](src/lib/__tests__/api-schemas.test.ts), one model catalog coverage test in [`src/lib/__tests__/models.test.ts`](src/lib/__tests__/models.test.ts), and four rate-limit tests in [`src/lib/__tests__/rate-limit.test.ts`](src/lib/__tests__/rate-limit.test.ts), for 18 tests.

## Rate-limit tests

The rate-limit tests cover the in-memory local-development fallback: ten parser and lead requests per IP per ten minutes, the 900-request daily parser reservation budget (900 × $0.005 = $4.50 estimated, below the assignment's $5/day ceiling), and fail-closed behavior for production lead capture when shared Redis is not configured. The Redis-backed production limits use Upstash's atomic rate-limit scripts; these unit tests do not connect to a live Upstash instance.

## What the ten cost-engine tests verify

1. **Exact baseline spend** — calculates the monthly cost from 100,000 requests at 1,000 input and 500 output tokens on `gpt-6.3-astra`: $800 input plus $2,000 output, totaling $2,800.
2. **Capability-constrained recommendation** — for frontier-quality `agentic_multistep`, recommends `deepseek-v4-pro`, the cheapest candidate in the catalog marked frontier-capable for that task, and verifies positive downgrade savings.
3. **Caching after downgrade (anti-double-counting proof)** — compares a no-cache case with a 100%-repeated-prefix case. The recommendation is `meta-llama/llama-4-scout`; its input/cache prices of $0.11/$0.055 per million and 75% efficiency yield $41.25 caching savings over 1 billion input tokens. It also checks that caching does not alter the separately computed downgrade savings. This proves caching is calculated using the *new recommended model's* prices, not by counting the original-model savings again.
4. **Lever conservation** — checks that downgrade + caching + batch + routing + Meterline savings sum to monthly savings; optimized spend is nonnegative; and annual savings equal 12 times monthly savings.
5. **Unsupported batch discount** — uses a model with a zero configured batch discount and 100% batchable traffic. Batch savings remain $0 and a warning is included.
6. **Already-optimal model** — confirms `meta-llama/llama-4-scout` stays selected for the cheapest classification workload and downgrade savings are $0 rather than negative.
7. **Multiple workload aggregation** — verifies that two workload lines are both returned and current monthly spend equals the sum of their individual current costs.
8. **Valid intake payload** — accepts a valid workload with a canonical model ID and inferred-field tags.
9. **Hallucinated model rejection** — rejects an unknown model ID (`gpt-99-ultra-fake`) so the parser can take its invalid-output/manual-review path.
10. **Abuse and percentage guards** — rejects prefix/batch percentages outside 0–100 and rejects a 1,501-character plain-English prompt, exceeding the 1,500-character limit.

## Model catalog coverage test

- **Six providers, three tiers each** — confirms OpenAI, Anthropic, Google, Mistral, DeepSeek, and Groq each have flagship, mid, and small models.

## Continuous integration

[`.github/workflows/ci.yml`](.github/workflows/ci.yml) runs the `quality` job on pushes to `main` and pull requests targeting `main`. It uses `actions/checkout@v5`, Node.js 24 via `actions/setup-node@v5`, then runs these steps in order:

1. `npm ci`
2. `npx prisma contract emit`
3. `npm run lint`
4. `npm run typecheck` (`tsc --noEmit`)
5. `npm test` (`vitest run`)

CI does **not** currently run `npm run build`; a local production build is a separate check.