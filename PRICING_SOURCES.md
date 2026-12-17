# Model catalog and pricing references

This document transcribes the application catalog in [`src/lib/models.ts`](src/lib/models.ts). Prices are USD per 1 million tokens. The `Quality tier` column is the catalog's `tier` field (`flagship`, `mid`, or `small`); per-task capability is a separate value explained in [`MODEL_TIERS.md`](MODEL_TIERS.md).

Every model rate — input, **cached input (prompt caching)**, output, and batch discount — carries the official provider source URL that backs it and an explicit **Checked** date. All rates in this document were last checked on **`2026-12-17`**.

The `Model & token-pricing source` column covers input, output, and batch-discount rates; the `Prompt-caching rate source` column covers the cached-input (prompt caching / KV-cache read) rate.

## OpenAI

| Canonical modelId | Display name | Quality tier | Input / 1M | Cached input / 1M | Output / 1M | Batch discount | Checked | Model & token-pricing source | Prompt-caching rate source |
|---|---|---:|---:|---:|---:|---:|---|---|---|
| `gpt-6.3-astra` | GPT-6.3 Astra | flagship | $8.00 | $0.40 | $40.00 | 50% | 2026-12-17 | [OpenAI API pricing](https://developers.openai.com/api/docs/pricing) | [OpenAI prompt caching](https://platform.openai.com/docs/guides/prompt-caching) |
| `gpt-6.2-sol` | GPT-6.2 Sol | mid | $2.00 | $0.10 | $10.00 | 50% | 2026-12-17 | [OpenAI API pricing](https://developers.openai.com/api/docs/pricing) | [OpenAI prompt caching](https://platform.openai.com/docs/guides/prompt-caching) |
| `gpt-6-luna` | GPT-6 Luna | small | $0.10 | $0.01 | $0.50 | 50% | 2026-12-17 | [OpenAI API pricing](https://developers.openai.com/api/docs/pricing) | [OpenAI prompt caching](https://platform.openai.com/docs/guides/prompt-caching) |

## Anthropic

| Canonical modelId | Display name | Quality tier | Input / 1M | Cached input / 1M | Output / 1M | Batch discount | Checked | Model & token-pricing source | Prompt-caching rate source |
|---|---|---:|---:|---:|---:|---:|---|---|---|
| `claude-opus-5-5` | Claude Opus 5.5 | flagship | $4.00 | $0.20 | $20.00 | 50% | 2026-12-17 | [Anthropic API pricing](https://platform.claude.com/docs/en/about-claude/pricing) | [Anthropic prompt caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching) |
| `claude-sonnet-5-5` | Claude Sonnet 5.5 | mid | $2.00 | $0.10 | $10.00 | 50% | 2026-12-17 | [Anthropic API pricing](https://platform.claude.com/docs/en/about-claude/pricing) | [Anthropic prompt caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching) |
| `claude-haiku-5-5` | Claude Haiku 5.5 | small | $0.10 | $0.01 | $0.50 | 50% | 2026-12-17 | [Anthropic API pricing](https://platform.claude.com/docs/en/about-claude/pricing) | [Anthropic prompt caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching) |

## Google

| Canonical modelId | Display name | Quality tier | Input / 1M | Cached input / 1M | Output / 1M | Batch discount | Checked | Model & token-pricing source | Prompt-caching rate source |
|---|---|---:|---:|---:|---:|---:|---|---|---|
| `gemini-4-argon` | Gemini 4 Argon | flagship | $4.00 | $0.20 | $20.00 | 50% | 2026-12-17 | [Gemini API pricing](https://ai.google.dev/gemini-api/docs/pricing) | [Gemini context caching](https://ai.google.dev/gemini-api/docs/caching) |
| `gemini-3.8-flash` | Gemini 3.8 Flash | mid | $0.75 | $0.075 | $3.75 | 50% | 2026-12-17 | [Gemini API pricing](https://ai.google.dev/gemini-api/docs/pricing) | [Gemini context caching](https://ai.google.dev/gemini-api/docs/caching) |
| `gemini-3.1-flash-lite` | Gemini 3.1 Flash-Lite | small | $0.25 | $0.025 | $1.50 | 50% | 2026-12-17 | [Gemini API pricing](https://ai.google.dev/gemini-api/docs/pricing) | [Gemini context caching](https://ai.google.dev/gemini-api/docs/caching) |

## Mistral

| Canonical modelId | Display name | Quality tier | Input / 1M | Cached input / 1M | Output / 1M | Batch discount | Checked | Model & token-pricing source | Prompt-caching rate source |
|---|---|---:|---:|---:|---:|---:|---|---|---|
| `mistral-medium-3-5` | Mistral Medium 3.5 | flagship | $1.50 | $0.15 | $7.50 | 0% | 2026-12-17 | [Mistral API pricing](https://docs.mistral.ai/inference/pricing/) | [Mistral prompt caching](https://docs.mistral.ai/capabilities/prompt_caching/) |
| `mistral-large-2512` | Mistral Large 3 | mid | $0.50 | $0.05 | $1.50 | 0% | 2026-12-17 | [Mistral API pricing](https://docs.mistral.ai/inference/pricing/) | [Mistral prompt caching](https://docs.mistral.ai/capabilities/prompt_caching/) |
| `mistral-small-2603` | Mistral Small 4 | small | $0.15 | $0.015 | $0.60 | 0% | 2026-12-17 | [Mistral API pricing](https://docs.mistral.ai/inference/pricing/) | [Mistral prompt caching](https://docs.mistral.ai/capabilities/prompt_caching/) |

## DeepSeek

| Canonical modelId | Display name | Quality tier | Input / 1M | Cached input / 1M | Output / 1M | Batch discount | Checked | Model & token-pricing source | Prompt-caching rate source |
|---|---|---:|---:|---:|---:|---:|---|---|---|
| `deepseek-v4-pro` | DeepSeek V4 Pro | flagship | $1.32 | $0.044 | $3.96 | 0% | 2026-12-17 | [DeepSeek model pricing](https://api-docs.deepseek.com/quick_start/pricing) | [DeepSeek context caching](https://api-docs.deepseek.com/guides/kv_cache) |
| `deepseek-flash` | DeepSeek V4.1 Flash | mid | $0.30 | $0.006 | $1.20 | 0% | 2026-12-17 | [DeepSeek model pricing](https://api-docs.deepseek.com/quick_start/pricing) | [DeepSeek context caching](https://api-docs.deepseek.com/guides/kv_cache) |
| `deepseek-flash-offpeak` | DeepSeek V4.1 Flash (Off-Peak) | small | $0.15 | $0.003 | $0.60 | 0% | 2026-12-17 | [DeepSeek model pricing](https://api-docs.deepseek.com/quick_start/pricing) | [DeepSeek context caching](https://api-docs.deepseek.com/guides/kv_cache) |

## Groq

| Canonical modelId | Display name | Quality tier | Input / 1M | Cached input / 1M | Output / 1M | Batch discount | Checked | Model & token-pricing source | Prompt-caching rate source |
|---|---|---:|---:|---:|---:|---:|---|---|---|
| `qwen/qwen3.8-27b` | Qwen 3.8 27B (Groq) | flagship | $0.80 | $0.40 | $4.00 | 50% | 2026-12-17 | [Groq model pricing](https://console.groq.com/docs/models) | [Groq prompt caching](https://console.groq.com/docs/prompt-caching) |
| `meta-llama/llama-4-maverick` | Llama 4 Maverick (Groq) | mid | $0.20 | $0.10 | $0.60 | 50% | 2026-12-17 | [Groq model pricing](https://console.groq.com/docs/models) | [Groq prompt caching](https://console.groq.com/docs/prompt-caching) |
| `meta-llama/llama-4-scout` | Llama 4 Scout (Groq) | small | $0.11 | $0.055 | $0.34 | 50% | 2026-12-17 | [Groq model pricing](https://console.groq.com/docs/models) | [Groq prompt caching](https://console.groq.com/docs/prompt-caching) |

Groq's public model/pricing documentation may move; verify availability and pricing in the Groq Console before relying on these entries.

## Verification notes

- Every row above was checked against its listed provider source on **`2026-12-17`**. The `Checked` column records that date per model so a future reviewer can see exactly which rows are stale.
- The rows above match the literal `id`, `name`, `tier`, `inputPer1M`, `cachedInputPer1M`, `outputPer1M`, and `batchDiscount` values in `MODEL_CATALOG`. They are the application's assumptions, not a live price feed.
- The `Prompt-caching rate source` column is the official page for each provider's cached-input / context-caching rate. Where a provider documents caching in the same page as per-token pricing, the same domain is cited; where caching has a dedicated page, that page is cited instead.
- Some catalog names are application-specific or time-sensitive. For example, `deepseek-flash-offpeak` is a distinct application catalog entry for off-peak rates; DeepSeek's provider documentation describes off-peak pricing separately from the API model name. Confirm endpoint IDs and billing semantics with each provider before production use.
- Prices and discounts can change. Recheck the provider pages above, then update `src/lib/models.ts`, the `Checked` date, and this document together; do not treat this Markdown table as authoritative independently of the code.
