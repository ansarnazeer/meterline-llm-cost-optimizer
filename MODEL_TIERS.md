# Model tiers
Editorial quality scores (0–100) used only to set a floor the recommendation must meet. These are judgment calls from provider positioning (flagship/mid/small), **not benchmark results**. Users must validate on their own eval set before switching — the UI says so.
- Flagship (≥92): Claude Opus 5.5 (97), GPT-5.5 (96), Gemini 3.1 Pro (94), GPT-5 (92)
- Mid (80–91): Claude Sonnet 5.5 (90), Gemini 3.8 Flash (84), GPT-5 mini (82)
- Small (<80): Claude Haiku 5.5 (76), Gemini 3.5 Flash-Lite (70), GPT-5 nano (68)
Quality floors: highest ≥92, balanced ≥80, cost-first ≥65. Routing idea: send classification/extraction to small tier, generation to mid, hard reasoning to flagship — the single-workload MVP recommends one model; multi-line routing is the natural v2.
