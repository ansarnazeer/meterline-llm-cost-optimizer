# Pricing sources
All prices USD per 1M tokens, standard tier, **checked 22 Dec 2026**. Re-check before acting; providers change prices often.
| Model | Input | Cached input | Output | Notes |
|---|---|---|---|---|
| GPT-5.5 | 5.00 | 0.50 | 30.00 | short-context |
| GPT-5 | 1.25 | 0.125 | 10.00 | |
| GPT-5 mini | 0.25 | 0.025 | 2.00 | |
| GPT-5 nano | 0.05 | 0.005 | 0.40 | |
| Claude Opus 5.5 | 4.00 | 0.20 (cache read) | 20.00 | cache writes extra |
| Claude Sonnet 5.5 | 2.00 | 0.10 (cache read) | 10.00 | |
| Claude Haiku 5.5 | 0.10 | 0.01 (cache read) | 0.50 | prompts ≤100K; above: 0.50/2.50 |
| Gemini 3.1 Pro | 2.00 | 0.20 | 12.00 | prompts ≤200K; output incl. thinking |
| Gemini 3.8 Flash | 0.75 | 0.075 | 3.75 | promo thru 31 Dec 2026, doubles 1 Jan 2027 |
| Gemini 3.5 Flash-Lite | 0.30 | 0.03 | 2.50 | |
Batch API ≈50% off standard rates on all three providers (assumption applied only to the latency-eligible share).
**Sources consulted 22 Dec 2026:** OpenAI pricing (developers.openai.com/api/docs/pricing) via dated reads at apievangelist.com/2026/11/06/openai-api-pricing-what-every-model-costs-per-million-tokens and requesty.ai/blog/openai-api-pricing; Anthropic list prices PDF (assets.claude.com, effective 9 Nov 2026) cross-checked with aicostdesk.com/cost/anthropic-api-cost (verified 21 Dec 2026); Google Gemini pricing via 5abeer.ai/en/guides/gemini-api-pricing (Google page as of 6 Dec 2026) and aipricerank.com/pricing/google-api. Where secondary reads disagreed, the model was excluded rather than guessed.
**Excluded:** cache-write/storage fees, tool-call fees, priority/flex tiers, taxes, negotiated discounts. Long-context surcharges noted per model but not modelled.
