
export type Tier = "flagship" | "mid" | "small";
export interface ModelPrice {
  id: string; name: string; provider: "OpenAI" | "Anthropic" | "Google";
  tier: Tier; qualityScore: number; // 0-100, our editorial tiering, see MODEL_TIERS.md
  inputPer1M: number; outputPer1M: number; cachedInputPer1M: number;
  batchDiscount: number; // fraction off, 0.5 = 50% cheaper via batch API
  contextTokens: number; notes: string;
}
// Prices in USD per 1M tokens, standard tier, checked 22 Dec 2026. See PRICING_SOURCES.md.
export const MODELS: ModelPrice[] = [
  { id:"gpt-5.5", name:"GPT-5.5", provider:"OpenAI", tier:"flagship", qualityScore:96, inputPer1M:5, outputPer1M:30, cachedInputPer1M:0.5, batchDiscount:0.5, contextTokens:1000000, notes:"Short-context rate" },
  { id:"gpt-5", name:"GPT-5", provider:"OpenAI", tier:"flagship", qualityScore:92, inputPer1M:1.25, outputPer1M:10, cachedInputPer1M:0.125, batchDiscount:0.5, contextTokens:400000, notes:"" },
  { id:"gpt-5-mini", name:"GPT-5 mini", provider:"OpenAI", tier:"mid", qualityScore:82, inputPer1M:0.25, outputPer1M:2, cachedInputPer1M:0.025, batchDiscount:0.5, contextTokens:400000, notes:"" },
  { id:"gpt-5-nano", name:"GPT-5 nano", provider:"OpenAI", tier:"small", qualityScore:68, inputPer1M:0.05, outputPer1M:0.4, cachedInputPer1M:0.005, batchDiscount:0.5, contextTokens:400000, notes:"Routing/classification" },
  { id:"claude-opus-5-5", name:"Claude Opus 5.5", provider:"Anthropic", tier:"flagship", qualityScore:97, inputPer1M:4, outputPer1M:20, cachedInputPer1M:0.2, batchDiscount:0.5, contextTokens:5000000, notes:"Cache read rate; cache writes cost extra" },
  { id:"claude-sonnet-5-5", name:"Claude Sonnet 5.5", provider:"Anthropic", tier:"mid", qualityScore:90, inputPer1M:2, outputPer1M:10, cachedInputPer1M:0.1, batchDiscount:0.5, contextTokens:1000000, notes:"Cache read rate" },
  { id:"claude-haiku-5-5", name:"Claude Haiku 5.5", provider:"Anthropic", tier:"small", qualityScore:76, inputPer1M:0.1, outputPer1M:0.5, cachedInputPer1M:0.01, batchDiscount:0.5, contextTokens:1000000, notes:"Rate for prompts up to 100K tokens; above that $0.50/$2.50" },
  { id:"gemini-3-1-pro", name:"Gemini 3.1 Pro", provider:"Google", tier:"flagship", qualityScore:94, inputPer1M:2, outputPer1M:12, cachedInputPer1M:0.2, batchDiscount:0.5, contextTokens:1048576, notes:"Prompts up to 200K tokens; output incl. thinking" },
  { id:"gemini-3-8-flash", name:"Gemini 3.8 Flash", provider:"Google", tier:"mid", qualityScore:84, inputPer1M:0.75, outputPer1M:3.75, cachedInputPer1M:0.075, batchDiscount:0.5, contextTokens:1048576, notes:"Promo rate through 31 Dec 2026, doubles 1 Jan 2027" },
  { id:"gemini-3-5-flash-lite", name:"Gemini 3.5 Flash-Lite", provider:"Google", tier:"small", qualityScore:70, inputPer1M:0.3, outputPer1M:2.5, cachedInputPer1M:0.03, batchDiscount:0.5, contextTokens:1048576, notes:"" },
];
export const modelById = (id: string) => MODELS.find(m => m.id === id);
