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

The engine only changes the current model if the cheapest eligible candidate has a strictly lower base token cost. This avoids claiming negative downgrade savings: if switching costs as much or more, the current model is retained and downgrade savings are zero. **Implementation caveat:** that cost-only guard can retain a current model that does not meet the selected capability ceiling when every eligible candidate costs more. The engine does not currently force an upgrade or emit a capability-violation warning for that case; validate such inputs before treating `must_stay_frontier` as a hard guarantee.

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

## Deterministic cost-engine sequence

[`calculateWorkloadOptimization`](src/lib/cost-engine.ts) processes each workload line in order:

1. **Model downgrade**: compute baseline monthly input/output token spend for the current model; filter candidates by task capability and quality requirement; select the cheapest eligible model only when its base cost is strictly lower.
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