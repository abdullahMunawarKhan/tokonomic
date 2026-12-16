# Toknomic (by Meterline) — Master Product & Engineering Blueprint

> **Purpose of this Document:** A single-source-of-truth architectural, technical, and business specification for **Toknomic**—designed both to ace the Round 1 Meterline evaluation rubric and to serve as a flagship, production-grade portfolio project.

---

## 1. Product Vision & Strategic Positioning

### What is Toknomic?
**Toknomic** is a free, zero-login **LLM FinOps & Unit Economics Auditor** built as a viral lead-generation engine ("Trojan Horse") for **Meterline** (an API routing gateway and committed-use LLM capacity provider).

### The Core Problem
1. **Model Inertia:** Engineering teams pick a frontier model (e.g., GPT-6.3 Astra or Claude Opus 5.5) at launch for speed and never revisit it—even for simple classification, extraction, or summarization jobs.
2. **Untapped Pricing Levers:** Teams routinely leave 40%–75% of their API spend on the table by ignoring **prompt caching** (repeated system prompts/RAG context), **24-hour batch APIs** (async nightly pipelines), and **complexity-based routing**.
3. **Trust Deficit in Calculators:** Most vendor calculators feel like biased sales pitches that invent fake savings.

### How Toknomic Stands Out (Differentiation)
* **Brutally Honest Math:** Non-overlapping savings levers, realistic cache hit-rate caps, and explicit **Quality Risk Warnings** (e.g., warning engineers *not* to downgrade multi-step agentic tool-calling loops). If a workload is already well-optimized (<$50/mo potential savings), Toknomic says so honestly instead of fabricating numbers.
* **Actionable Implementation Configs:** Beyond showing dollar savings, Toknomic generates a copy-pasteable **YAML/JSON routing configuration** (compatible with Meterline Gateway / LiteLLM / OpenRouter) so engineers can ship the savings in 5 minutes.
* **Zero-Friction Viral Loop:** No account required to run an audit. Every report generates a public, PII-stripped URL (`/r/[slug]`) with a dynamically rendered Open Graph card displaying the exact annual savings figure for Slack, X/Twitter, and Hacker News sharing.

---

## 2. End-to-End Application Flow

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ 1. COLD ARRIVAL (Hacker News / X / Newsletter)                               │
│    • Zero login wall. Immediate access to Workload Builder.                  │
└───────────────────────────────────────┬──────────────────────────────────────┘
                                        │
                    ┌───────────────────┴───────────────────┐
                    ▼                                       ▼
┌───────────────────────────────────────┐ ┌────────────────────────────────────┐
│ 2A. PLAIN-ENGLISH AI INTAKE           │ │ 2B. MANUAL MULTI-LINE BUILDER      │
│ • User describes stack in plain text  │ │ • Add/edit multiple workload lines │
│ • Rate-limited + $4.50/day spend cap  │ │ • 6+ providers (Flagship/Mid/Small)│
│ • Gemini Structured Output + Zod v4   │ │ • Persists automatically in        │
│ • Review UI flags "Inferred" fields   │ │   browser localStorage             │
│ • Graceful fallback to 2B on failure  │ │                                    │
└───────────────────┬───────────────────┘ └─────────────────┬──────────────────┘
                    └───────────────────┬───────────────────┘
                                        ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│ 3. DETERMINISTIC COST ENGINE (100% Pure TypeScript — Zero AI)                │
│    Sequential, non-overlapping calculation per workload line:                │
│    [Baseline Spend] ──▶ 1. Model Downgrade ──▶ 2. Prompt Caching (new model) │
│                     ──▶ 3. Batch Pricing   ──▶ 4. Smart Routing              │
│                     ──▶ 5. Meterline Committed Capacity (-20%)               │
└───────────────────────────────────────┬──────────────────────────────────────┘
                                        │
                                        ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│ 4. RESULTS & ACTION DASHBOARD                                                │
│    • Headline Cards: Current Spend vs. Optimized Spend vs. Annual Savings    │
│    • Interactive Recharts Breakdown: Contribution of each optimization lever │
│    • Top 3 Model Alternatives per line (Cost, Benchmark Tier, Trade-off)     │
│    • One-Click Export: Copy-pasteable Routing Config (YAML/JSON)             │
└───────────────────────────────────────┬──────────────────────────────────────┘
                                        │
                    ┌───────────────────┴───────────────────┐
                    ▼                                       ▼
┌───────────────────────────────────────┐ ┌────────────────────────────────────┐
│ 5. CONDITIONAL LEAD CAPTURE & EMAIL   │ │ 6. VIRAL SHARE LOOP (`/r/[slug]`)  │
│ • Savings > $1,000/mo: Prominent      │ │ • Public URL strips email/company  │
│   Meterline Sales Call CTA            │ │ • Dynamic 1200x630 OG Image via    │
│ • Savings < $50/mo: Honest verdict +  │ │   `next/og` showing "$X/yr saved"  │
│   "Price-Drop Alert" email signup     │ │                                    │
│ • Saves to Supabase + sends Resend    │ │                                    │
└───────────────────────────────────────┘ └────────────────────────────────────┘
```

---

## 3. Complete Tech Stack & Library Breakdown

| Layer | Technology / Library | Version / Spec | Purpose & Architectural Justification |
| :--- | :--- | :--- | :--- |
| **Core Framework** | **Next.js (App Router)** + **React** | Next.js 16 / React 19 | Hybrid Server/Client rendering. Server Components keep initial JS minimal for **Lighthouse Mobile Performance $\ge 85$**, while Route Handlers isolate secret API keys from the browser. |
| **Language** | **TypeScript** | Strict Mode | End-to-end type safety across pricing tables, deterministic cost math, Zod schemas, and Prisma database models. |
| **Styling & UI** | **Tailwind CSS** + **shadcn/ui (Radix UI)** | Nova Preset | Utility-first styling with accessible Radix primitives (keyboard navigation, ARIA roles) ensuring **Lighthouse Accessibility $\ge 90$** without third-party dashboard templates. |
| **Icons & Charts** | **Lucide React** + **Recharts** | Latest | Crisp developer-tool iconography (`lucide-react`) and responsive, interactive lever-contribution bar/waterfall charts (`recharts`), lazy-loaded post-calculation. |
| **Schema Validation** | **Zod** | v4 | Single source of truth for runtime validation: converts schemas to JSON Schema (`z.toJSONSchema()`) for Gemini Structured Outputs, validates API payloads, and guards against malformed AI responses. |
| **AI Intake Engine** | **Google Gen AI SDK (`@google/genai`)** | `gemini-3.8-flash` | Powers *only* the plain-English-to-JSON intake parser. Enforces strict JSON schema output at generation time with ultra-low latency and ~$0.0002/request cost. |
| **Database & ORM** | **Supabase Postgres** + **Prisma ORM** | Prisma 7 + `@prisma/adapter-pg` | Managed PostgreSQL storing saved audit reports and leads. Uses dual URLs (`DATABASE_URL` via PgBouncer pooler for serverless runtime; `DIRECT_URL` for CLI schema migrations). |
| **Abuse & Cost Guard** | **Upstash Redis** + **`@upstash/ratelimit`** | Serverless Redis | Distributed state across serverless cold starts: enforces per-IP sliding-window rate limits and an atomic global **$4.50/day hard spend cap** on the Gemini API key. |
| **Transactional Email**| **Resend** | Latest | Sends clean HTML report links and price-drop alert confirmations upon lead capture. |
| **Social Previews** | **Next.js `ImageResponse` (`next/og`)** | Built-in | Dynamically generates 1200×630 PNG Open Graph & Twitter/X cards per report slug displaying the user's headline savings figure. |
| **Testing & CI** | **Vitest** + **GitHub Actions** | `.github/workflows/ci.yml` | Runs automated unit tests (8+ tests on cost engine math & Zod schema fallbacks), ESLint, and `tsc --noEmit` on every push to `main`. |

---

## 4. Solution Architecture & Security Design

### 4.1 System Component Architecture
1. **Client Layer (`src/app/page.tsx` & `src/components/`):**
   * Manages multi-line workload state with automatic `localStorage` persistence so users never lose work on refresh.
   * Calls `/api/parse-workload` only when the user explicitly clicks *"Parse with AI"*.
   * Executes the deterministic cost engine (`src/lib/cost-engine.ts`) directly in TypeScript for instant, zero-latency recalculations whenever sliders or fields are tweaked.
2. **Serverless API Layer (`src/app/api/`):**
   * `POST /api/parse-workload`: Checks Upstash IP rate limit $\rightarrow$ checks global daily USD spend counter $\rightarrow$ wraps input in `<user_workload>` XML tags $\rightarrow$ calls Gemini with `responseSchema` $\rightarrow$ validates via Zod $\rightarrow$ increments spend counter $\rightarrow$ returns structured lines + `inferredFields` array.
   * `POST /api/reports`: Validates report + lead payload via Zod $\rightarrow$ generates unique 8-character `slug` $\rightarrow$ persists to Supabase via Prisma $\rightarrow$ triggers Resend email if an email address was provided.
   * `GET /r/[slug]/opengraph-image`: Fetches public financial summary fields by `slug` and renders a dynamic PNG card.
3. **Database Layer (`prisma/schema.prisma`):**
   * `AuditReport` table stores financial summaries, lever breakdowns, workload JSON, and optional lead metadata (`email`, `companyName`, `role`, `monthlySpendBand`).
   * **Privacy by Design:** Public report queries use an explicit Prisma `select` block that omits `email`, `companyName`, and `role` at the database query level.

### 4.2 Defense-in-Depth Cost & Abuse Controls
* **Hard $5/Day LLM Spend Ceiling:** Upstash Redis tracks `llm:daily_spend:YYYY-MM-DD` with a 24-hour TTL. Before every Gemini call, the server checks if spend $\ge \$4.50$. Each call uses `maxOutputTokens: 800` and `maxInputLength: 1500` chars, bounding worst-case per-call cost to $< \$0.001$. If the cap is reached, the API returns `HTTP 429` and the UI seamlessly guides the user to the manual form.
* **Per-IP Rate Limiting:** Sliding window of **5 AI parses per hour per IP** and **10 report saves per hour per IP**.
* **Prompt Injection Mitigation:** User plain-English descriptions are isolated inside XML delimiters (`<user_workload>...</user_workload>`) with strict system instructions to treat content solely as untrusted data.

---

## 5. Deterministic Cost Engine Mechanics

To prevent double-counting savings across overlapping optimizations, Toknomic applies five levers in a strict, mathematically sound sequence for each workload line:

1. **Step 0 — Baseline Monthly Cost ($C_0$):**
   $$C_0 = \frac{R}{10^6} \times \left( T_{\text{in}} \cdot P_{\text{in}} + T_{\text{out}} \cdot P_{\text{out}} \right)$$
   *(where $R$ = monthly requests, $T_{\text{in}}, T_{\text{out}}$ = average tokens, $P_{\text{in}}, P_{\text{out}}$ = published per-1M prices).*
2. **Step 1 — Model Downgrade ($\Delta_{\text{downgrade}}$):**
   * Filters the 6-provider catalog (OpenAI, Anthropic, Google, Mistral, DeepSeek, Groq Open-Weight) for models that satisfy the line's `taskType` and `qualityRequirement` (`must_stay_frontier`, `good_enough`, or `cheapest_that_works`).
   * Selects the lowest-cost qualifying model. Caching and batch math are subsequently computed **using the recommended model's prices**, never the old model's prices.
3. **Step 2 — Prompt Caching ($\Delta_{\text{cache}}$):**
   * Applied *only* to the repeated prefix share ($s_{\text{prefix}}$) of input tokens on the selected model, assuming a realistic **75% effective cache hit rate** (accounting for TTL expirations and cold starts) using the provider's verified cache-read rate.
4. **Step 3 — Batch API Pricing ($\Delta_{\text{batch}}$):**
   * Applied *only* to the async share ($s_{\text{batch}}$) of requests on providers supporting 24-hour batch APIs (e.g., 50% discount on OpenAI, Anthropic, Google, Groq), applied to the post-cache token cost so cached tokens aren't discounted twice.
5. **Step 4 — Smart Complexity Routing ($\Delta_{\text{routing}}$):**
   * Active when a line stays on a Flagship or Mid-tier model (e.g., `must_stay_frontier` on Chat or RAG) and wasn't already downgraded to a Small model.
   * Assumes **60% of routine requests** can be routed to the provider's Small tier model while **40% of complex requests** remain on the primary model.
6. **Step 5 — Meterline Committed-Use Discount ($\Delta_{\text{meterline}}$):**
   * Applies Meterline's flat **20% committed-capacity discount** on top of the remaining optimized subtotal.

---

## 6. Non-Technical & Entrepreneurial Strategy (25% Rubric Weight)

### 6.1 Go-To-Market (`GTM.md`)
* **Target Persona:** Staff/Senior AI Engineers, Founding Engineers, and CTOs at Seed-to-Series B SaaS startups spending **$2,000–$25,000/month** on LLM APIs.
* **Trigger Moment:** The monthly OpenAI/Anthropic invoice spikes 3x after a feature launch, or gross margins compress before a board meeting, prompting searches like *"reduce OpenAI API bill"* or *"LLM prompt caching calculator."*
* **Zero-Budget 30-Day Acquisition (First 100 Users):**
  1. **Show HN & r/LocalLLaMA / r/LangChain:** Launch post sharing real benchmarked cost leaks discovered across common RAG/agentic patterns (linking directly to an interactive pre-loaded sample report).
  2. **Engineering Newsletters & Discord Communities:** Share interactive audit links inside Latent Space, MLOps Community, and framework Discords (Vercel AI SDK, LangChain, LlamaIndex).
  3. **Meterline Unfair Advantage:** Meterline's existing blog/newsletter and gateway docs embed Toknomic as the *"30-Second Savings Estimator"* before onboarding onto Meterline's routing gateway.

### 6.2 Unit Economics (`UNIT_ECONOMICS.md`)
* **Customer Lifetime Value (LTV):** Assuming an average converted Meterline customer spends **$4,000/month** through the gateway at a **25% gross margin** ($1,000/mo gross profit) and retains for **14 months**, **LTV = $14,000**.
* **Customer Acquisition Cost (CAC):** Organic PLG/content distribution keeps blended CAC near **$350/customer** (engineering + content maintenance amortized across leads), yielding an **LTV:CAC of 40:1**.
* **Path to $1M ARR in 18 Months:**
  * Target **$83,333 MRR** ($1M ARR) $\approx$ **21 active customers** at $4,000/mo average contract value (or ~85 customers at $1,000/mo).
  * Funnel Math: **12,000 unique audit runs** over 18 months $\rightarrow$ **15% email capture** (1,800 saved reports) $\rightarrow$ **12% qualify as >$1,000/mo savings** (216 sales-qualified leads) $\rightarrow$ **15% book a call & convert** (**~32 paying customers** $\rightarrow$ **$1.53M annualized run-rate**).

### 6.3 North Star & Product Metrics (`METRICS.md`)
* **North Star Metric:** **Qualified High-Savings Reports Generated (Reports with $\ge \$1,000$/mo verified savings)** — aligns directly with Meterline's ideal customer profile rather than vanity traffic.
* **3 Input Drivers:**
  1. **Audit Completion Rate:** % of landing page visitors who complete at least 1 workload calculation.
  2. **Multi-Line Depth:** Average workload lines per report (signals serious production users vs. casual tire-kickers).
  3. **Report Share & Email Capture Rate:** % of completed audits that either save via email or generate a public share link.

---

## 7. Repository Deliverables Checklist (Automated Filter Guard)

All 14 root Markdown files + CI workflow required for Round 1 passage:
* **Engineering:** `README.md`, `ARCHITECTURE.md`, `BUILD_LOG.md`, `DEVLOG.md`, `RETRO.md`, `TESTS.md`, `.github/workflows/ci.yml`
* **Data & AI:** `PRICING_SOURCES.md`, `MODEL_TIERS.md`, `PROMPTS.md`
* **Entrepreneurial:** `GTM.md`, `UNIT_ECONOMICS.md`, `CUSTOMER_CONVERSATIONS.md` (3 real developer/founder interviews), `LANDING_COPY.md`, `METRICS.md`