# Model catalog and pricing references

This document transcribes the application catalog in [`src/lib/models.ts`](src/lib/models.ts). Prices are USD per 1 million tokens. The `Quality tier` column is the catalog's `tier` field (`flagship`, `mid`, or `small`); per-task capability is a separate value explained in [`MODEL_TIERS.md`](MODEL_TIERS.md).

## OpenAI

| Canonical modelId | Display name | Quality tier | Input / 1M | Cached input / 1M | Output / 1M | Batch discount |
|---|---|---:|---:|---:|---:|---:|
| `gpt-6.3-astra` | GPT-6.3 Astra | flagship | $8.00 | $0.40 | $40.00 | 50% |
| `gpt-6.2-sol` | GPT-6.2 Sol | mid | $2.00 | $0.10 | $10.00 | 50% |
| `gpt-6-luna` | GPT-6 Luna | small | $0.10 | $0.01 | $0.50 | 50% |

Official reference: [OpenAI API pricing](https://developers.openai.com/api/docs/pricing).

## Anthropic

| Canonical modelId | Display name | Quality tier | Input / 1M | Cached input / 1M | Output / 1M | Batch discount |
|---|---|---:|---:|---:|---:|---:|
| `claude-opus-5-5` | Claude Opus 5.5 | flagship | $4.00 | $0.20 | $20.00 | 50% |
| `claude-sonnet-5-5` | Claude Sonnet 5.5 | mid | $2.00 | $0.10 | $10.00 | 50% |
| `claude-haiku-5-5` | Claude Haiku 5.5 | small | $0.10 | $0.01 | $0.50 | 50% |

Official reference: [Anthropic API pricing documentation](https://platform.claude.com/docs/en/about-claude/pricing).

## Google

| Canonical modelId | Display name | Quality tier | Input / 1M | Cached input / 1M | Output / 1M | Batch discount |
|---|---|---:|---:|---:|---:|---:|
| `gemini-4-argon` | Gemini 4 Argon | flagship | $4.00 | $0.20 | $20.00 | 50% |
| `gemini-3.8-flash` | Gemini 3.8 Flash | mid | $0.75 | $0.075 | $3.75 | 50% |
| `gemini-3.1-flash-lite` | Gemini 3.1 Flash-Lite | small | $0.25 | $0.025 | $1.50 | 50% |

Official reference: [Gemini API pricing](https://ai.google.dev/gemini-api/docs/pricing).

## Mistral

| Canonical modelId | Display name | Quality tier | Input / 1M | Cached input / 1M | Output / 1M | Batch discount |
|---|---|---:|---:|---:|---:|---:|
| `mistral-medium-3-5` | Mistral Medium 3.5 | flagship | $1.50 | $0.15 | $7.50 | 0% |
| `mistral-large-2512` | Mistral Large 3 | mid | $0.50 | $0.05 | $1.50 | 0% |
| `mistral-small-2603` | Mistral Small 4 | small | $0.15 | $0.015 | $0.60 | 0% |

Official reference: [Mistral API pricing](https://docs.mistral.ai/inference/pricing/).

## DeepSeek

| Canonical modelId | Display name | Quality tier | Input / 1M | Cached input / 1M | Output / 1M | Batch discount |
|---|---|---:|---:|---:|---:|---:|
| `deepseek-v4-pro` | DeepSeek V4 Pro | flagship | $1.32 | $0.044 | $3.96 | 0% |
| `deepseek-flash` | DeepSeek V4.1 Flash | mid | $0.30 | $0.006 | $1.20 | 0% |
| `deepseek-flash-offpeak` | DeepSeek V4.1 Flash (Off-Peak) | small | $0.15 | $0.003 | $0.60 | 0% |

Official reference: [DeepSeek model pricing](https://api-docs.deepseek.com/quick_start/pricing).

## Groq

| Canonical modelId | Display name | Quality tier | Input / 1M | Cached input / 1M | Output / 1M | Batch discount |
|---|---|---:|---:|---:|---:|---:|
| `qwen/qwen3.8-27b` | Qwen 3.8 27B (Groq) | flagship | $0.80 | $0.40 | $4.00 | 50% |
| `meta-llama/llama-4-maverick` | Llama 4 Maverick (Groq) | mid | $0.20 | $0.10 | $0.60 | 50% |
| `meta-llama/llama-4-scout` | Llama 4 Scout (Groq) | small | $0.11 | $0.055 | $0.34 | 50% |

Official reference: [Groq developer documentation](https://console.groq.com/docs/models). Groq's current public model/pricing documentation may move; verify availability and pricing in the Groq Console before relying on these entries.

## Verification notes

- The rows above match the literal `id`, `name`, `tier`, `inputPer1M`, `cachedInputPer1M`, `outputPer1M`, and `batchDiscount` values in `MODEL_CATALOG`. They are the application's assumptions, not a live price feed.
- Official links are provided as verification starting points; they do not prove that every catalog `modelId` is currently an API endpoint or that each code price matches the provider's current rate, account tier, region, context length, or cache/batch terms.
- Some catalog names are application-specific or time-sensitive. For example, `deepseek-flash-offpeak` is a distinct application catalog entry for off-peak rates; DeepSeek's provider documentation describes off-peak pricing separately from the API model name. Confirm endpoint IDs and billing semantics with each provider before production use.
- Prices and discounts can change. Recheck the provider page and update `src/lib/models.ts` and this document together; do not treat this Markdown table as authoritative independently of the code.