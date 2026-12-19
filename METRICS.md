# Metrics — Toknomic

## 1. North Star Metric + Rationale

**Monthly Qualified Audits with `>$1,000/mo` Estimated Savings.**

This counts audits where Toknomic has identified material, actionable savings for a real account — the exact point where user value (a credible number they can act on) and Meterline revenue (a high-intent lead worth a review) coincide. Pageviews, audit starts, and raw audit counts are vanity: they rise with traffic but do not predict revenue. Qualified audits only increase when the deterministic engine finds real money, so the metric cannot be gamed by marketing spend alone. We deliberately reject "audits run" as the North Star because a free audit with no savings is a support cost, not a lead.

## 2. Three Input Metrics

1. **Audit completion rate** — landing visitors → at least one saved `/r/[slug]` report.
2. **Lead unlock & spend-band capture rate** — `/r/[slug]` views → email plus `monthlySpendBand` submitted through `PATCH /api/reports/[slug]`.
3. **High-intent booking rate** — `>$1,000/mo`-savings leads → clicked or booked 15-minute Architecture Review.

All three are leading indicators of the North Star and move within days, not quarters.

## 3. First Instrumentation Plan

Ship lightweight events before dashboards, using Vercel Analytics (or PostHog), with a Postgres events table for durable joins:

- `audit_computed` on the dashboard render (workloads → result).
- `report_saved` when `/api/reports` returns a slug.
- `report_viewed` on `/r/[slug]` load.
- `lead_unlocked` on `PATCH /api/reports/[slug]`, tagged with `monthlySpendBand`.
- `cta_clicked` with a `variant` property: `meterline_review` (`>$1K/mo`) versus `price_alert` (`<$50/mo`).

Instrumentation stays deliberately lightweight — no heavy client SDK — to protect the Lighthouse ≥85 budget, and every event hangs off an existing route so no new page weight is added.

*Guardrails:* Mobile Lighthouse remains ≥85, and automated Gemini parser spend stays strictly `<$5.00/day` via Upstash Redis.

## 4. Pivot Threshold

A falsifiable failure condition: **after 200 completed audits, if fewer than 5% of `>$1,000/mo`-savings leads book a review — or fewer than 15% of `/r/[slug]` visitors unlock the report** — the self-serve calculator is not converting intent into Meterline revenue. At that point, pivot from a self-serve tool to done-for-you ingestion: a proxy or SDK that prices production traffic directly and delivers the audit as a managed service.