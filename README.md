# Meterline — LLM Cost Optimizer
Credex Web Development Intern Assignment, Round 1. Built by Mohammed Ansar.
Describe your LLM workload → get current monthly spend, an optimised setup, annual savings, and exactly which levers (model switch, prompt caching, batching) create them. Honest when savings are small.
## Run locally
```bash
npm install
npm run dev        # http://localhost:3000
npm test           # 13 unit tests (cost maths, levers incl. routing, honesty case, lead store)
npm run typecheck
npm run build
```
No API key needed: classification falls back to a deterministic heuristic. Optional env vars in `.env.example` (LLM classification with hard daily cap, Resend email).
## How it works
Intake form → `POST /api/analyze` (rate-limited, input-capped) → deterministic engine in `lib/engine.ts` over the sourced pricing table in `lib/pricing.ts` → results with savings-by-lever chart, top-3 model comparison, assumptions → shareable `/report?d=...` URL (models/volumes/savings only, no email/company) with dynamic OG image → lead capture `POST /api/leads` stored behind a `LeadStore` interface.
## Docs
ARCHITECTURE.md · PRICING_SOURCES.md · MODEL_TIERS.md · PROMPTS.md · GTM.md · UNIT_ECONOMICS.md · CUSTOMER_CONVERSATIONS.md · LANDING_COPY.md · METRICS.md · BUILD_LOG.md
## Honest limits
Lead storage is Supabase Postgres in production (`SUPABASE_URL` + service-role key, schema in `supabase/schema.sql`, RLS on with no public policies); without those env vars it falls back to a local JSON file for dev only; email sends only if Resend is configured, otherwise the share link is the report; quality scores are editorial tiers, not benchmarks; prices are a dated snapshot — re-check before switching.
