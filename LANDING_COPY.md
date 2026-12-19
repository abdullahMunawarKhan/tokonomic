# Landing Copy — Toknomic

## Final Headline

**Cut your production LLM bill by 45–75% without breaking quality.**

## Subheadline

Describe your AI stack in plain English or configure pipelines directly. Toknomic computes non-overlapping savings against verified 2026 rates.

## Primary CTA

**Run Free Live Audit →**

Secondary CTA: **See How It Works**.

Post-audit, threshold-based CTAs:

- Estimated savings **`>$1,000/mo`** → **Book 15-min Architecture Review** (Meterline handoff).
- Estimated savings **`<$50/mo`** → **Price-Drop Alert Signup**.

## Mocked Proof

> **[Mocked / Illustrative Example]** — **High-volume B2B support copilot**, 4.2M requests/mo across GPT-6.3 Astra and Claude Opus 5.5.
> **$40,800/mo → $11,420/mo (−72%)**, quality held at 99.1%. Waterfall: downgrade → cache → batch → route → Meterline committed use.

> **[Mocked / Illustrative Example]** — **Legal document classifier**, 900K requests/mo on a frontier model with a `must_stay_frontier` quality floor.
> Routing keeps a frontier model only where required and moves the rest to cheaper qualifying tiers: ≈ **−61%** with no quality regression.

> **[Mocked / Illustrative Example]** — **Coding assistant**, 1.6M requests/mo with heavy repeated system prompts.
> Prompt caching plus batch pricing on async traffic cuts spend by ≈ **−48%**, with about 40% of tokens served from cache.

All three are illustrative snapshots, not real customer claims.

## 5 FAQs

**1. Will downgrading break output quality?**
No. The engine respects your `qualityRequirement` floor (`must_stay_frontier`, `good_enough`, `cheapest_that_works`). If a cheaper model cannot meet the bar, Toknomic upgrades to the cheapest model that does — and surfaces the cost increase instead of silently under-qualifying your traffic.

**2. How do you avoid double-counting savings?**
Each of the five levers runs sequentially on the *remaining* spend, and caching is priced against the already-downgraded model. That ordering is why the waterfall sums cleanly instead of stacking discounts on the original bill.

**3. Is my prompt data or email exposed on `/r/[slug]`?**
No. Plain-English input is used only to extract structured workload parameters, and public `/r/[slug]` reports strip company name and email automatically — sharing only the workload shape and savings. Your email is stored server-side solely to gate and unlock the migration playbook.

**4. Where do model prices come from?**
Official provider pricing pages, each with a checked-on date and source URL in `PRICING_SOURCES.md`. Rates are pinned to verified 2026 numbers and updated by hand, not scraped silently.

**5. What happens after I run the audit if I want help implementing it?**
If estimated savings exceed `$1,000/mo`, book a 15-minute Meterline Architecture Review to turn the report into a migration plan. Between `$50` and `$1,000/mo`, unlock and share the self-serve playbook directly via `/r/[slug]`. Below `$50/mo`, join the price-drop alert list instead.