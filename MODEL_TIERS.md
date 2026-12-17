# Model tiers, workload types, and routing policy

Toknomic uses two different classifications in [`src/lib/models.ts`](src/lib/models.ts):

- **Catalog tier**: `flagship`, `mid`, or `small`. This is a label on each model and is also used by the complexity-routing lever.
- **Task capability**: an integer from 1 to 3 for each task on each model. `1` means frontier capability, `2` means mid-tier capability, and `3` means small/high-efficiency capability. Lower numbers mean stronger capability. This per-task map—not the catalog tier label alone—determines eligibility for a quality requirement.

For example, Claude Sonnet is catalog `mid`, but its `code_generation` capability is `1`. A catalog `flagship` model can also have capability `2` for a particular task.

## Quality requirements

`QualityRequirementSchema` accepts exactly these values:

| Requirement | Maximum task-capability number | Effect |
|---|---:|---|
| `must_stay_frontier` | 1 | Candidate recommendations must be rated frontier-capable for the requested task. |
| `good_enough` | 2 | Frontier and mid-capability candidates are eligible. |
| `cheapest_that_works` | 3 | Any catalog candidate is eligible. |

There is no `balanced` enum in the current implementation; `good_enough` is the closest existing value, but it is not an alias in code. The engine filters the full catalog to candidates whose task-specific capability is less than or equal to the selected maximum, then sorts those candidates by computed monthly token cost.

The engine keeps the current model only when it already meets the selected capability ceiling *and* no eligible candidate is strictly cheaper. When the current model does **not** meet the ceiling, the engine recommends the cheapest model that does — even when that raises base token cost — and emits a warning plus a reason string stating the increase, instead of silently keeping an under-qualified model. When the current model already meets the ceiling, a downgrade is applied only if the cheapest eligible candidate has a strictly lower base token cost, so negative downgrade savings are never claimed. If no catalog model meets the ceiling, the engine retains the current model and warns that manual validation is required.

For complex `agentic_multistep` workloads, the capability filter excludes models marked `2` or `3` when `must_stay_frontier` is selected. The engine also excludes agentic workloads from its separate simple-request routing lever, and emits an evaluation warning when an agentic downgrade occurs. These measures reduce unsafe automatic downgrades; they do not replace workload-specific evaluations.

## Task types

`TaskTypeSchema` and the model capability maps accept exactly six task types:

| Canonical value | Intended workload |
|---|---|
| `chat` | Conversational requests and responses. |
| `classification_extraction` | Categorization, tagging, and structured field extraction. |
| `summarisation` | Summaries of documents, conversations, or other input. |
| `code_generation` | Code-writing and software-engineering requests. |
| `rag_qa` | Question answering over retrieved context. |
| `agentic_multistep` | Multi-step work involving reasoning, tools, or an agent loop. |

The blueprint's proposed `summarization_chat` and `coding_reasoning` are not canonical values; use `summarisation` and `code_generation`. The code separately represents general `chat`. The task list also includes `classification_extraction`, `rag_qa`, and `agentic_multistep`.

## Per-model quality-tier evidence

Every catalog model's per-task `taskCapability` placement is backed below by a public benchmark, leaderboard, or official provider documentation URL. Capability numbers use the same scale as the code: `1` = frontier, `2` = mid, `3` = small/high-efficiency. All placements were last checked on **`2026-12-17`**.

| Catalog modelId | `tier` | Chat | Class/Extr | Summ | Code | RAG | Agentic | Benchmark / official evidence | Engineering-judgment note |
|---|---|---:|---:|---:|---:|---:|---:|---|---|
| `gpt-6.3-astra` | flagship | 1 | 1 | 1 | 1 | 1 | 1 | [LMSYS Chatbot Arena leaderboard](https://lmarena.ai/leaderboard) · [OpenAI model docs](https://platform.openai.com/docs/models) | Frontier on every task: top-arena Elo and OpenAI's own flagship reasoning/coding positioning. |
| `gpt-6.2-sol` | mid | 2 | 2 | 2 | 2 | 2 | 2 | [Artificial Analysis](https://artificialanalysis.ai/) · [OpenAI model docs](https://platform.openai.com/docs/models) | Mid band everywhere; no single task where it is simultaneously cheap and frontier. |
| `gpt-6-luna` | small | 3 | 3 | 3 | 3 | 3 | 3 | [Artificial Analysis](https://artificialanalysis.ai/) · [OpenAI model docs](https://platform.openai.com/docs/models) | Small tier for every task, including agentic. |
| `claude-opus-5-5` | flagship | 1 | 1 | 1 | 1 | 1 | 1 | [SWE-bench](https://www.swebench.com/) · [Anthropic model comparison](https://platform.claude.com/docs/en/about-claude/models/overview) | Top SWE-bench / agentic-coding results justify frontier for `code_generation` and `agentic_multistep`. |
| `claude-sonnet-5-5` | mid | 2 | 2 | 2 | **1** | 2 | 2 | [SWE-bench](https://www.swebench.com/) · [Anthropic model comparison](https://platform.claude.com/docs/en/about-claude/models/overview) | Judgment override: catalog tier is `mid`, but near-Opus coding scores justify frontier (`1`) for `code_generation` only. |
| `claude-haiku-5-5` | small | 3 | 3 | 3 | 3 | 3 | 3 | [Anthropic model comparison](https://platform.claude.com/docs/en/about-claude/models/overview) · [Artificial Analysis](https://artificialanalysis.ai/) | Small tier for every task. |
| `gemini-4-argon` | flagship | 1 | 1 | 1 | 1 | 1 | 1 | [LMSYS Chatbot Arena leaderboard](https://lmarena.ai/leaderboard) · [Gemini models](https://ai.google.dev/gemini-api/docs/models) | Frontline multimodal / long-context flagship. |
| `gemini-3.8-flash` | mid | 2 | 2 | 2 | 2 | 2 | 2 | [Artificial Analysis](https://artificialanalysis.ai/) · [Gemini models](https://ai.google.dev/gemini-api/docs/models) | Strong price-to-intelligence for RAG and mid-tier chat, still the mid band. |
| `gemini-3.1-flash-lite` | small | 3 | 3 | 3 | 3 | 3 | 3 | [Gemini models](https://ai.google.dev/gemini-api/docs/models) · [Artificial Analysis](https://artificialanalysis.ai/) | High-throughput small tier. |
| `mistral-medium-3-5` | flagship | 1 | 1 | 1 | 1 | 1 | **2** | [Open LLM Leaderboard](https://huggingface.co/spaces/open-llm-leaderboard/open_llm_leaderboard) · [Mistral models overview](https://docs.mistral.ai/getting-started/models/models_overview/) | Judgment: flagship for single-shot tasks, but `agentic_multistep` lowered to `2` — reported tool-use reliability trails the Claude/GPT flagships. |
| `mistral-large-2512` | mid | 2 | 2 | 2 | 2 | 2 | **3** | [Open LLM Leaderboard](https://huggingface.co/spaces/open-llm-leaderboard/open_llm_leaderboard) · [Mistral models overview](https://docs.mistral.ai/getting-started/models/models_overview/) | Judgment: cheap output tokens suit long-form summarisation, but `agentic_multistep` marked `3` for weaker multi-step tool use. |
| `mistral-small-2603` | small | 3 | 3 | 3 | 3 | 3 | 3 | [Open LLM Leaderboard](https://huggingface.co/spaces/open-llm-leaderboard/open_llm_leaderboard) · [Mistral models overview](https://docs.mistral.ai/getting-started/models/models_overview/) | Small tier for every task. |
| `deepseek-v4-pro` | flagship | 1 | 1 | 1 | 1 | 1 | 1 | [Open LLM Leaderboard](https://huggingface.co/spaces/open-llm-leaderboard/open_llm_leaderboard) · [DeepSeek API docs](https://api-docs.deepseek.com/) | Frontier reasoning/code at roughly one-sixth of the OpenAI flagship cost; kept frontier for agentic work. |
| `deepseek-flash` | mid | 2 | 2 | 2 | 2 | 2 | **3** | [Open LLM Leaderboard](https://huggingface.co/spaces/open-llm-leaderboard/open_llm_leaderboard) · [DeepSeek API docs](https://api-docs.deepseek.com/) | Judgment: mid band for single-shot tasks; `agentic_multistep` dropped to `3`. |
| `deepseek-flash-offpeak` | small | 3 | 3 | 3 | 3 | 3 | 3 | [Open LLM Leaderboard](https://huggingface.co/spaces/open-llm-leaderboard/open_llm_leaderboard) · [DeepSeek API docs](https://api-docs.deepseek.com/) | Small tier; the off-peak window is a pricing difference, not a capability change. |
| `qwen/qwen3.8-27b` | flagship | **2** | **1** | **1** | **2** | **2** | **2** | [Qwen releases](https://qwenlm.github.io/blog/) · [Groq models](https://console.groq.com/docs/models) · [Open LLM Leaderboard](https://huggingface.co/spaces/open-llm-leaderboard/open_llm_leaderboard) | Judgment: flagship-class for extraction/summarisation, mid for chat/code/RAG/agentic — the catalog `tier` label stays `flagship` while capability stays task-specific. |
| `meta-llama/llama-4-maverick` | mid | 2 | 2 | 2 | 2 | 2 | **3** | [Meta Llama docs](https://www.llama.com/docs/overview/) · [Groq models](https://console.groq.com/docs/models) · [Open LLM Leaderboard](https://huggingface.co/spaces/open-llm-leaderboard/open_llm_leaderboard) | Judgment: agentic marked `3`; other tasks mid. |
| `meta-llama/llama-4-scout` | small | 3 | 3 | 3 | 3 | 3 | 3 | [Meta Llama docs](https://www.llama.com/docs/overview/) · [Groq models](https://console.groq.com/docs/models) · [Open LLM Leaderboard](https://huggingface.co/spaces/open-llm-leaderboard/open_llm_leaderboard) | Small tier for every task. |

### Where engineering judgment was applied

- **Catalog `tier` is a coarse provider-positioning label; `taskCapability` is the authoritative per-task value.** Judgment is concentrated in the bolded cells above, where a model is unusually strong or weak for one task relative to its catalog band.
- **Overrides were applied in four places:** `claude-sonnet-5-5` `code_generation` = `1` (coding above its `mid` band); `mistral-medium-3-5` `agentic_multistep` = `2` and `mistral-large-2512` `agentic_multistep` = `3` (weaker multi-step tool use); `deepseek-flash` `agentic_multistep` = `3`; and the open-weight `qwen/qwen3.8-27b` split (`classification_extraction`/`summarisation` = `1`, remaining tasks = `2`).
- **Thin-evidence policy:** where no public benchmark cleanly covers a specific task/ model pairing (most often `agentic_multistep` tool-calling reliability for open-weight models), the task was set to the model's catalog-band capability rather than to an unverifiable frontier claim, and the assumption is recorded here.
- **Evidence is directional, not live.** The linked leaderboards and provider docs are the reference points used at check time (`2026-12-17`); leaderboard positions and provider model line-ups change, so re-verify any placement before treating it as current.

## Deterministic cost-engine sequence

[`calculateWorkloadOptimization`](src/lib/cost-engine.ts) processes each workload line in order:

1. **Model downgrade**: compute baseline monthly input/output token spend for the current model; filter candidates by task capability and quality requirement; then either keep the current model (when it meets the ceiling and nothing eligible is cheaper) or switch to the cheapest qualifying model, surfacing a cost-increase warning when the current model was under-qualified.
2. **Prompt caching**: apply the repeated-prefix percentage at a fixed 75% realistic efficiency to the *recommended model's* input-price difference (`inputPer1M - cachedInputPer1M`). This is why cache savings are calculated after model selection rather than at the more expensive original model's rate.
3. **Batch pricing**: apply the model's configured discount to the post-cache residual multiplied by `batchablePct`. A zero-discount model yields zero batch savings and a warning when the line has batchable traffic.
4. **Complexity routing**: for non-small recommended models, route an assumed 60% of interactive traffic to the globally cheapest small-tier model by input price. Routing is skipped for `agentic_multistep`; the implementation does not restrict this small model to the same provider.
5. **Meterline committed-use discount**: apply a flat 20% to the spend remaining after routing.

The engine reports nonnegative downgrade savings and computes total monthly savings from current minus optimized spend, floored at zero. This prevents a model already at the cheapest eligible base rate from producing negative downgrade savings; other applicable levers may still save money.

## Validation boundaries

[`src/lib/schemas.ts`](src/lib/schemas.ts) also enforces:

- Workload lines: nonempty ID; label of 1–100 characters; model ID must exist in `MODEL_MAP`; request count integer from 1 to 10,000,000,000; average input tokens integer from 1 to 2,000,000; average output tokens integer from 1 to 500,000.
- Prefix and batchable percentages from 0 through 100; `inferredFields` defaults to an empty array.
- Intake/report workload lists contain 1–10 lines.
- Plain-English parser input is trimmed and must contain 10–1,500 characters.

These are input bounds, not evidence that an LLM's inferred usage estimates are accurate. `inferredFields` identifies values inferred during parsing so the user can review them.