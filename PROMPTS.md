# PROMPTS.md — Gemini Workload Parser: Prompt & Validation Contract

This document records the **exact** production prompt, configuration, output schema, and
validation contract used by Toknomic's plain-English workload parser
(`POST /api/parse-workload`). Every prompt string, config value, and Zod schema below is
quoted verbatim from the current repository.

Source of truth:

- [`src/app/api/parse-workload/route.ts`](src/app/api/parse-workload/route.ts) — prompt + Gemini call
- [`src/lib/schemas.ts`](src/lib/schemas.ts) — Zod request/response schemas
- [`src/lib/models.ts`](src/lib/models.ts) — canonical model catalog (the ID allow-list)
- [`src/lib/rate-limit.ts`](src/lib/rate-limit.ts) — daily spend cap / rate limiting
- [`src/components/WorkloadIntake.tsx`](src/components/WorkloadIntake.tsx) — client UX + fallback

---

## 1. Full Production System Prompt

The system prompt is a single inline template literal named `SYSTEM_PROMPT` in
`route.ts`. It is built **at module load** so the canonical model list is interpolated
directly into the instruction.

### Call configuration (verbatim)

| Setting | Value | Source |
| --- | --- | --- |
| Model | `gemini-2.5-flash` | `ai.models.generateContent({ model: 'gemini-2.5-flash', … })` |
| `temperature` | `0.1` | deterministic extraction |
| `maxOutputTokens` | `800` | hard output-token bound |
| `responseMimeType` | `'application/json'` | structured JSON mode |
| `systemInstruction` | `SYSTEM_PROMPT` | see below |
| Timeout | `15_000` ms (`PARSER_TIMEOUT_MS`) | `abortSignal` + `httpOptions.timeout` |
| User turn | `{ role: 'user', parts: [{ text: parsedReq.data.description }] }` | validated 1,500-char input |

```ts
const PARSER_TIMEOUT_MS = 15_000;

const response = await ai.models.generateContent({
  model: 'gemini-2.5-flash',
  contents: [
    {
      role: 'user',
      parts: [{ text: parsedReq.data.description }],
    },
  ],
  config: {
    systemInstruction: SYSTEM_PROMPT,
    responseMimeType: 'application/json',
    temperature: 0.1,
    maxOutputTokens: 800,
    abortSignal: controller.signal,
    httpOptions: { timeout: PARSER_TIMEOUT_MS },
  },
});
```

### System prompt (verbatim source, including interpolation)

```ts
const SYSTEM_PROMPT = `You are Toknomic's deterministic LLM workload parser.
Extract structured API workload lines from the user's plain-English description.

CRITICAL RULES:
1. Map every mentioned model ONLY to one of these exact canonical IDs:
${MODEL_CATALOG.map((m) => `   - "${m.id}" (${m.name} by ${m.provider})`).join('\n')}
2. If a user names an older/alias model (e.g. "GPT-4o", "Claude Sonnet", "Gemini Flash"), map it to the closest current equivalent in the list above and include "modelId" in "inferredFields".
3. Estimate reasonable defaults ONLY if omitted, and list every estimated field name in "inferredFields" (e.g. ["avgInputTokens", "avgOutputTokens", "repeatedPrefixPct", "batchablePct"]).
4. Classify "taskType" strictly as one of: "chat", "classification_extraction", "summarisation", "code_generation", "rag_qa", "agentic_multistep".
5. Classify "qualityRequirement" strictly as one of: "cheapest_that_works", "good_enough", "must_stay_frontier".
6. Output ONLY valid JSON matching:
{
  "workloads": [
    {
      "label": string,
      "modelId": string,
      "requestsPerMonth": number,
      "avgInputTokens": number,
      "avgOutputTokens": number,
      "taskType": string,
      "qualityRequirement": string,
      "repeatedPrefixPct": number,
      "batchablePct": number,
      "inferredFields": string[]
    }
  ],
  "confidenceNotes": string
}`;
```

### How the canonical ID list is injected

`${MODEL_CATALOG.map(...)}` is **not** a static list — it expands the live 18-model catalog
from `models.ts` into numbered bullet lines at runtime. The rendered block is:

```
1. Map every mentioned model ONLY to one of these exact canonical IDs:
   - "gpt-6.3-astra" (GPT-6.3 Astra by openai)
   - "gpt-6.2-sol" (GPT-6.2 Sol by openai)
   - "gpt-6-luna" (GPT-6 Luna by openai)
   - "claude-opus-5-5" (Claude Opus 5.5 by anthropic)
   - "claude-sonnet-5-5" (Claude Sonnet 5.5 by anthropic)
   - "claude-haiku-5-5" (Claude Haiku 5.5 by anthropic)
   - "gemini-4-argon" (Gemini 4 Argon by google)
   - "gemini-3.8-flash" (Gemini 3.8 Flash by google)
   - "gemini-3.1-flash-lite" (Gemini 3.1 Flash-Lite by google)
   - "mistral-medium-3-5" (Mistral Medium 3.5 by mistral)
   - "mistral-large-2512" (Mistral Large 3 by mistral)
   - "mistral-small-2603" (Mistral Small 4 by mistral)
   - "deepseek-v4-pro" (DeepSeek V4 Pro by deepseek)
   - "deepseek-flash" (DeepSeek V4.1 Flash by deepseek)
   - "deepseek-flash-offpeak" (DeepSeek V4.1 Flash (Off-Peak) by deepseek)
   - "qwen/qwen3.8-27b" (Qwen 3.8 27B (Groq) by groq)
   - "meta-llama/llama-4-maverick" (Llama 4 Maverick (Groq) by groq)
   - "meta-llama/llama-4-scout" (Llama 4 Scout (Groq) by groq)
```

Because the list is derived from `MODEL_CATALOG`, adding or removing a model in `models.ts`
automatically updates the prompt — the prompt and the price catalog can never drift apart.

### How the 1,500-character input limit is enforced

The limit is enforced **twice**, before Gemini is ever called:

1. **Server (authoritative):** `ParseWorkloadRequestSchema` (aliased to `PlainEnglishRequestSchema`)
   rejects any `description` outside 10–1500 characters with HTTP 400.
2. **Client (UX):** the `<textarea>` carries `maxLength={1500}` with a live `{description.length} / 1,500`
   counter, so the user is stopped before a round-trip.

```ts
export const PlainEnglishRequestSchema = z.object({
  description: z
    .string()
    .trim()
    .min(10, 'Please describe your workload in at least 10 characters.')
    .max(1500, 'Description must be 1,500 characters or fewer.'),
});

export const ParseWorkloadRequestSchema = PlainEnglishRequestSchema;
```

---

## 2. Output Schema & Validation Contract

### JSON shape requested from Gemini

The prompt (rule 6) asks for exactly this object — one entry per detected workload line plus
a free-text note:

```json
{
  "workloads": [
    {
      "label": string,
      "modelId": string,
      "requestsPerMonth": number,
      "avgInputTokens": number,
      "avgOutputTokens": number,
      "taskType": string,
      "qualityRequirement": string,
      "repeatedPrefixPct": number,
      "batchablePct": number,
      "inferredFields": string[]
    }
  ],
  "confidenceNotes": string
}
```

### Zod schema that validates it (verbatim)

Every returned field is validated by `LLMParseOutputSchema`, which reuses `WorkloadLineSchema`
with `id` omitted (the server mints IDs itself):

```ts
export const TaskTypeSchema = z.enum([
  'chat',
  'classification_extraction',
  'summarisation',
  'code_generation',
  'rag_qa',
  'agentic_multistep',
]);

export const QualityRequirementSchema = z.enum([
  'must_stay_frontier',
  'good_enough',
  'cheapest_that_works',
]);

export const WorkloadLineSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1).max(100),
  modelId: z.string().refine((id) => MODEL_MAP.has(id), {
    message: 'Unknown modelId in catalog',
  }),
  requestsPerMonth: z.number().int().min(1).max(10_000_000_000),
  avgInputTokens: z.number().int().min(1).max(2_000_000),
  avgOutputTokens: z.number().int().min(1).max(500_000),
  taskType: TaskTypeSchema,
  qualityRequirement: QualityRequirementSchema,
  repeatedPrefixPct: z.number().min(0).max(100),
  batchablePct: z.number().min(0).max(100),
  /** Tracks which fields were guessed by the LLM during plain-English intake */
  inferredFields: z.array(z.string()).default([]),
});

export const LLMParseOutputSchema = z.object({
  workloads: z
    .array(WorkloadLineSchema.omit({ id: true }))
    .min(1)
    .max(10),
  confidenceNotes: z.string().optional(),
});
```

Field-by-field contract:

| Field | Rule enforced |
| --- | --- |
| `modelId` | Must exist in `MODEL_MAP` (`z.string().refine(MODEL_MAP.has)`) — **non-canonical IDs are rejected** |
| `taskType` | `z.enum` of the 6 task types |
| `qualityRequirement` | `z.enum` of the 3 guardrails |
| `requestsPerMonth` | integer, `1 … 10,000,000,000` |
| `avgInputTokens` | integer, `1 … 2,000,000` |
| `avgOutputTokens` | integer, `1 … 500,000` |
| `repeatedPrefixPct` | number, `0 … 100` |
| `batchablePct` | number, `0 … 100` |
| `inferredFields` | string array, defaults to `[]` |
| `workloads` | array length `1 … 10` |
| `confidenceNotes` | optional string (route emits `?? null`) |

### What happens on validation failure

1. **Request validation (HTTP 400).** Bad/oversized input never reaches Gemini; the first Zod
   issue message is returned with `fallbackToManual: true`.
2. **Gemini output validation (HTTP 422).** If `JSON.parse` throws or `LLMParseOutputSchema.safeParse`
   fails, the route returns a safe, generic message and never leaks raw model output:
   `'AI parser returned an unrecognized model or format. Please review or enter manually.'`
3. **Timeout / provider error (504 / 500).** Aborted or timed-out calls return
   `'AI parser timed out after 15 seconds. Please use the manual form.'`; other failures return
   `'Unable to parse description automatically. Please use the manual form.'`
4. **Client fallback UX.** On any non-OK response the client parses `{ error }` with its own
   `ParseWorkloadErrorSchema`, stores the message, and switches the tab to the **Structured Builder**
   (`setActiveTab('manual')`). On success the payload is re-validated client-side with
   `ParseWorkloadSuccessSchema` before `onChange(...)` is applied, so the calculator only ever
   receives schema-valid workloads. Every AI-estimated field is marked **"Estimated"** in the
   builder and the `confidenceNotes` banner tells users to review inferred values before
   trusting the audit.

---

## 3. Prompt & Architecture Rationale

**Deterministic separation of concerns.** Gemini is used *only* as an extractor of structured
workload parameters. It never computes prices, discounts, or savings — the prompt requests no
dollar figures, and every cost decision lives in `src/lib/cost-engine.ts`, which applies the
5-lever model deterministically from the price catalog. This keeps the money math reproducible,
testable, and independent of LLM variance.

**Bounded tokens → provable spend cap.** The input is capped at 1,500 chars and output at
`maxOutputTokens: 800`, which bounds the worst-case cost of one call. `rate-limit.ts` documents
the arithmetic: `1,450` input tokens + `800` output tokens ≈ `$0.002435`/request, rounded to a
`$0.0025` ceiling. The daily hard bound is `MAX_DAILY_REQUESTS = floor(4.5 / 0.005) = 900`
requests/day, enforced atomically via Upstash Redis (`fixedWindow(900, '24 h')`, prefix
`tokonomic:parse:daily`) with an in-memory fallback. Worst case is `900 × $0.0025 = $2.25/day`
(real) / `$4.50/day` (budgeted) — both strictly under the `$5.00/day` cap.

**Humans stay in the loop.** Gemini's output is never trusted blindly. Estimated fields are
flagged, the user can inspect and edit every value in the Structured Builder, and the dashboard
audit only runs against validated, user-confirmed workloads.

---

## 4. Failed Iterations & Guardrail Improvements

1. **Hallucinated / non-canonical model IDs.** Early prompts let the model echo whatever the
   user typed (e.g. "gpt-4o"), which broke price lookups downstream. Fix: the canonical ID
   allow-list is interpolated into the prompt, alias mapping is an explicit rule, and the
   server rejects anything not in the catalog via `modelId: z.string().refine((id) => MODEL_MAP.has(id))`.
   The prompt and the validator now enforce the same set.

2. **Runaway output cost & hung requests.** An unbounded generation could burn tokens or hang
   the route. Fix: `maxOutputTokens: 800` hard-bounds output cost, `temperature: 0.1` keeps
   output stable, and a 15-second `AbortController` + `httpOptions.timeout` guarantees the
   request fails fast (HTTP 504) instead of stalling the user.

3. **False "parse error" banner on first load.** The error alert originally rendered whenever
   `parseError` existed, so users could see a red banner before ever submitting. Fix: the banner
   is gated behind `hasAttemptedParse`, which is only set inside `handleAiParse()`. Errors now
   appear only after a genuine, user-initiated parse attempt.
