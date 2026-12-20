# Customer Conversations — Toknomic

> **Transparency note:** Due to the 6-day build timeline, **1 of the 3 target customer discovery interviews** was completed prior to submission. This entry is transparently labeled as an **internal / dogfooding interview** based on real production experience running **CertifyGen** (600+ users). Additional external founder interviews are planned as the immediate post-submission priority (matching the *"I talked to 1 or 2"* honesty option on the submission form).

---

### Interview 1 — Abdullah Munawar Khan (Founder, CertifyGen) *[Internal / Dogfooding]*

- **Date:** 2026-12-20
- **Duration:** ~15 minutes (structured self-audit against live CertifyGen stack)
- **Context:** Solo founder running **CertifyGen** (600+ users), using the **Gemini API** for AI-based event creation alongside **Resend** (email delivery), **Supabase** (database), **Cloudinary / external buckets** (certificate storage), and **Google Maps API** (location).
- **Current spend & pain point:** Currently operates mostly under free tiers, which impose strict rate and usage limits as the user base crosses 600+ users. External LLM and third-party API costs directly block lowering CertifyGen's own subscription pricing to a more affordable, easy-to-buy tier.
- **Direct quotes:**
  > *"I want to reduce my own subscription prices to very moderate and easy to purchase, but I can't due to these third-party external usage costs."*
  >
  > *"For automatic event creation, quality should be good as it is made to reduce manual effort at minimal cost — if they have to pay high, then they can hire a freelancer for the same work to do manually in less than our service."*
  >
  > *"There should be a proper breakdown on the report, and interdependence should also be explained — if using 4–5 LLMs or APIs, then all should be considered."*
- **Prior calculator experience:** First time using an LLM cost optimizer/calculator.
- **Product changes driven in Toknomic:**
  1. **Quality-floor guardrail (`src/lib/cost-engine.ts`):** Reinforced the rule that Toknomic never sacrifices task accuracy (like event-creation quality) just to chase cheaper tokens—if a model falls below the capability floor, it upgrades to the cheapest qualifying model with an explicit warning.
  2. **Multi-workload modeling (`WorkloadIntake.tsx`):** Validated supporting multiple independent workload lines in one audit so founders using 4–5 pipelines can evaluate the full bill together rather than one prompt at a time.
  3. **Post-MVP roadmap insight:** Surfaced a clear next feature opportunity—expanding Toknomic beyond LLM token spend to include adjacent SaaS APIs (email, storage, maps) in one holistic cost-breakdown view.

---

### Post-Submission Discovery Plan

- **Target:** 2 external startup founders or engineering leads spending ≥ $500/month on LLM APIs.
- **Questions to validate next:** Whether the `/r/[slug]` public report is trusted enough to forward to a CFO/co-founder without editing, and which adjacent non-LLM API costs (Resend, Supabase, Cloudinary, Maps) create the biggest billing surprises.