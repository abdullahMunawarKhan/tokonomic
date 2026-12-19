# Go-To-Market Plan — Toknomic

## 1. Ideal Customer Profile (ICP)

Early-to-growth-stage B2B SaaS and AI-native engineering teams of roughly **10–100 engineers** spending **$3,000–$50,000+ per month** on LLM APIs across OpenAI, Anthropic, and Google Gemini, with **no dedicated FinOps engineer**. The bill is large enough to move gross margin, the team is small enough that nobody owns the problem, and the stack spans multiple providers — so the savings are real but non-obvious. They ship constantly, already use prompt caching or batching in at least one place, and can act on a recommendation within the same week. Common disqualifiers: consumer apps with trivial API spend, teams locked into flat-rate enterprise contracts, and pure research groups with no production traffic.

## 2. Trigger Event

The audit is adopted in a moment of pain, not by browsing:

- A sudden monthly API bill spike after launching a feature, hitting product-market fit, or switching to a heavier flagship model (for example GPT-6.3 Astra or Claude Opus 5.5).
- Board or CFO pressure to improve gross margins ahead of a fundraise, where "our AI costs are variable and unclear" is not an acceptable answer.

Both moments create urgency to quantify the bill and defend it with evidence — exactly what a shareable `/r/[slug]` audit produces. The best accounts act within days of seeing the number, so the audit must be instant, free, and credible.

## 3. Acquisition Channels

1. **Founder/CTO viral loop via shareable audits.** Every audit generates a public `/r/[slug]` report that strips email and company name by default, making it safe to paste into public Slack channels, investor updates, or engineering post-mortems. Each shared report becomes self-qualifying distribution.
2. **Technical communities and content.** Show HN, r/LocalLLaMA, r/SaaS, and LinkedIn teardowns comparing real 5-lever waterfalls across the six supported providers — downgrade, cache, batch, route, and Meterline committed use. Concrete before/after numbers beat generic FinOps opinion.
3. **Direct outbound to engineering leads.** Target companies whose public pricing pages and job posts mention OpenAI or Anthropic, then send a pre-computed audit of their likely stack. High-effort, highly personalized, and high-intent.

## 4. 30-Day Launch Plan

| Week | Focus |
|---|---|
| 1 | Seed 25 audits by hand from warm/outbound leads; publish one Show HN / Reddit teardown built on a real 5-lever waterfall (targeting ~35 organic audits). |
| 2 | Product Hunt launch; follow up every unlock with a 15-minute Architecture Review offer. |
| 3 | Publish an anonymized benchmark report aggregating early audit savings by provider. |
| 4 | Double down on whichever channel produced the most booked reviews; retire the rest. |

## 5. Meterline-Only Channel

One unfair advantage: **Meterline already holds committed-use capacity and volume-discount relationships, plus an active base of AI-billing customers.** Toknomic is embedded as a free pre-sales audit inside that relationship — a customer with a rising LLM bill receives a Toknomic report as part of their existing Meterline conversation, and the highest-savings accounts route straight to a 15-minute Architecture Review. There is no cold outreach and effectively **zero cold CAC**.

## 6. Week-1 Metrics

- **60 completed audits** (25 founder-seeded + ~35 organic from the Show HN / Reddit teardown).
- **20 saved `/r/[slug]` shares**.
- **10 unlocked leads**, of which **4 carry a `>$1K/mo` spend band**.
- **2 booked 15-minute Architecture Reviews** from `>$1,000/mo`-savings leads.

These imply a **3.3% audit-to-review rate** — deliberately modest for a founder-led Week 1 with no paid spend. If Week 1 delivers fewer than 2 booked reviews, Week 2 shifts weight from broad community posts to 1:1 outbound with pre-computed audits.