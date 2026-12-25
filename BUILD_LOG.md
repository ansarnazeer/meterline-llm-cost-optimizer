# Build log
## Day 1 — 22 Dec 2026
- Read brief; chose Next.js + TypeScript (server routes keep LLM key off client, dynamic OG, static home).
- Verified current OpenAI/Anthropic/Google pricing from dated sources (PRICING_SOURCES.md); excluded models where sources disagreed.
- Built deterministic engine (model/caching/batching levers, sequential, no double-counting) + 7 unit tests.
- Intake → results UI with savings-by-lever chart, top-3 comparison, honest <$50 verdict, >$1000 Meterline CTA.
- Shareable report URL + dynamic OG image + Twitter card; lead capture behind LeadStore interface with rate limits; optional LLM classification with hard daily cap and heuristic fallback.
- Smoke-tested home/analyze/leads/report/OG locally; fixed OG flex bug found in smoke test.
- Wrote all required docs honestly (customer conversations = plan, not invented).
## Day 2 — 23 Dec 2026
- Added explicit **routing** savings lever to `lib/engine.ts` (brief lists downgrade/caching/batching/routing; routing was previously only implicit in model choice). It runs last in the sequential chain (model → caching → batching → routing), priced on the post-cache/post-batch cost of both arms, so savings never double-count and levers still sum to the total.
- Routing design (honest, conservative): applies only when the workload classification is classification/routing-type; assumes 60% of requests are simple enough for the cheapest small-tier model (new optional `routableShare` input, capped at 80% so an escalation path remains), rest stay on the recommended model. Lever reason states the small model's quality score is below the main quality bar and to validate share/accuracy on a labelled sample. Zero with a clear "Not applied" reason otherwise: non-classification workload, highest-quality requirement, 0% routable share, or recommended model already at/below small-tier cost. Routing assumption/blocker also listed in the report assumptions.
- UI: levers already render generically on home + report pages, so no new component needed; small honesty fixes only — $0 levers now draw a 0-width bar (was a fake 2% minimum), and optimised-spend line says "+ routed small-model traffic" when routing saves money (blended cost).
- Tests: +3 unit tests (routing applies for classification workload; routing is $0/not-applied for complex realtime + highest-quality, incl. classification at highest quality; total savings never exceed current spend across 5 scenarios incl. lever-sum check). Results: `npm test` 10/10 passed (was 7/7), `npm run typecheck` clean, `npm run build` succeeded (Next.js 15.5.31, all 7 pages/routes generated).
- Not done today: no deploy, no submission, no push (repo creation is still ANSAR's step); no customer conversations yet (0/5, none invented).
## Day 3 — 24 Dec 2026
- Closed the biggest brief gap: lead capture now has a real production backend path. Added `SupabaseLeadStore` (Postgres via PostgREST, service-role key server-only) behind the existing `LeadStore` interface, selected by env vars, with the local JSON store kept only as a zero-config dev fallback (it would not persist on Vercel). Added `supabase/schema.sql` (leads table, RLS on, no public policies), env vars in `.env.example`, and updated README/ARCHITECTURE honestly: code ready, not yet configured or deployed.
- Tests: +3 unit tests (row mapping, PostgREST request + failure, env-based store selection).
- Not done today: repo still does not exist (checked GitHub 24 Dec morning, 404), so no push/deploy/submission yet; customer conversations still 0/5, none invented.
## Day 4 — 25 Dec 2026
- Consistency pass before submission: README test count corrected to 13 (was still 7 from Day 1), stale "Day 1" limits heading removed, remaining-steps list brought up to date. Re-ran tests: 13/13 passed.
- Drafted the exact Internshala submission text for ANSAR's approval, so submission is paste-ready once the repo and live URL exist.
- Not done today: repo still does not exist (checked 25 Dec morning), so no push/deploy/submission yet; customer conversations still 0/5 recorded, none invented.

## Remaining before submission (27 Dec)
- [ ] ANSAR creates public GitHub repo `meterline-llm-cost-optimizer` and includes it in Muse repository selection → push Day 1 + Day 2 + Day 3 + Day 4 commits (commits must spread across days; the sooner the repo exists, the more spread is possible before 27 Dec).
- [ ] Deploy to Vercel (ANSAR approves/imports) → live URL + Lighthouse mobile check.
- [ ] 5 real customer conversations (currently 0/5) → update CUSTOMER_CONVERSATIONS.md.
- [ ] Decide LLM key (optional; heuristic works without) and Resend/Supabase for leads.
- [ ] Polish results page (screenshot/share quality), bonus features only after MVP verified live.
