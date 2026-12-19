# Unit Economics — Toknomic

All figures are per-account, blended, and denominated in USD.

## 1. Pricing & Conversion Funnel Assumptions

1. **Free audit** — a visitor computes a `/r/[slug]` report at no cost.
2. **Email unlock** — capture email plus `monthlySpendBand` (`<$1K`, `$1K–$5K`, `$5K–$25K`, `$25K+`).
3. **Qualified lead** — estimated savings of `>$1,000/mo`.
4. **15-minute Meterline Architecture Review** — booked from the high-savings CTA.
5. **Paid Meterline customer** — blended **$1,200/mo ACV = $14,400 ARR**, delivered as a platform fee (≈ $400/mo) plus committed-use margin (≈ $800/mo) on an audited bill of roughly $10K/mo.

Funnel assumption: **100 audits → 35 email unlocks → 12 qualified `>$1K/mo` leads → 4 booked reviews → 1 closed customer** (about 1% audit-to-paid). The 35% unlock rate is deliberately conservative; the captured `monthlySpendBand` lets us split that pool later, and the 25% review-to-close rate assumes Meterline's existing billing relationship carries the deal rather than a fresh cold sale.

## 2. LTV & CAC Math

- Blended gross margin: **80%**.
- Monthly churn: **3%** → average lifetime ≈ **33 months**.
- **LTV = ARPU × Gross Margin × Lifetime = $1,200 × 0.80 × 33 ≈ $31,680.**
- Blended paid/content CAC: **$1,800–$2,400**.
- **LTV:CAC = $31,680 / $2,400 ≈ 13.2:1**, rising to **≈ 17.6:1** at a $1,800 CAC — comfortably above the 3:1 healthy threshold.

Early founder-led sales and the warm Meterline channel carry a much lower cash CAC (near zero in the embedded case), so blended CAC starts well under $1,800 and drifts upward only as paid channels scale. Paid acquisition is therefore a growth accelerator, not the base case. Even at a harsher 70% margin and 4% churn (25-month lifetime), LTV falls to **$21,000** and LTV:CAC to **8.8:1** (at $2,400 CAC), which remains healthy.

## 3. Payback Period

**Payback = CAC / (ARPU × Gross Margin) = $2,400 / ($1,200 × 0.80) = $2,400 / $960 ≈ 2.5 months.**

At the low end ($1,800 CAC) payback is **≈ 1.9 months**; even a pessimistic $3,000 CAC pays back in **≈ 3.1 months**. Every case sits well inside the 12-month target.

## 4. Path to $1M ARR

**$1,000,000 / $14,400 ≈ 70 active customers.**

Working backward through the funnel (1 paid customer per 100 audits):

- **70 customers → 7,000 completed audits**
- **2,450 email unlocks** (`70 × 35`)
- **840 qualified `>$1K/mo` leads** (`70 × 12`)
- **280 booked reviews** (`70 × 4`)

Spread across 24 months: **≈ 292 audits/month**, **≈ 35 qualified leads/month**, **≈ 12 booked reviews/month**, and **≈ 3 new customers/month**. At a 5% audit-completion rate, 292 monthly audits require roughly **5,840 landing visitors per month** at steady state. The 24-month split assumes a gradual ramp — heavier acquisition in months 7–18 — so early months stay founder-led while paid channels are validated. At 3% monthly churn, holding ~70 active customers requires **~2.1 replacement adds/month** at steady state (**~3–5 gross adds/month** during the ramp), making $1M ARR reachable on the current funnel without changing the model.
