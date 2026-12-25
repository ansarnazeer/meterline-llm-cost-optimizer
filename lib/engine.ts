
import { MODELS, modelById, type ModelPrice } from "./pricing";

export interface AuditInput {
  description: string;
  currentModelId: string;
  requestsPerMonth: number;
  inputTokensPerRequest: number;
  outputTokensPerRequest: number;
  latency: "realtime" | "seconds" | "batch-ok";
  quality: "highest" | "balanced" | "cost-first";
  budgetMonthlyUsd?: number;
  cacheableShare?: number; // 0..1 of input tokens that repeat (system prompt, docs)
  routableShare?: number; // 0..1 of requests simple enough for a small-tier model (classification-type workloads only)
}
export interface Lever { id: string; label: string; monthlySaving: number; reason: string; }
export interface Analysis {
  workloadType: string; classificationSource: "llm" | "heuristic";
  current: { model: ModelPrice; monthlyCost: number };
  recommended: { model: ModelPrice; monthlyCost: number };
  monthlySaving: number; annualSaving: number; savingPct: number;
  levers: Lever[]; topOptions: { model: ModelPrice; monthlyCost: number; tradeoff: string }[];
  verdict: "big" | "moderate" | "already-efficient";
  assumptions: string[];
}
export const monthlyCost = (m: ModelPrice, req: number, inTok: number, outTok: number, cachedShare = 0, batchShare = 0) => {
  const input = req * inTok / 1e6, output = req * outTok / 1e6;
  const base = input * ((1 - cachedShare) * m.inputPer1M + cachedShare * m.cachedInputPer1M) + output * m.outputPer1M;
  return base * (1 - batchShare * m.batchDiscount);
};
const QUALITY_FLOOR = { highest: 92, balanced: 80, "cost-first": 65 } as const;
export function classifyHeuristic(description: string): string {
  const d = description.toLowerCase();
  if (/(classif|categor|tag|label|route|intent)/.test(d)) return "classification/routing";
  if (/(support|chatbot|chat|assistant|helpdesk)/.test(d)) return "customer support chat";
  if (/(summar|extract|parse|document|invoice|pdf)/.test(d)) return "document processing";
  if (/(code|review|bug|developer)/.test(d)) return "coding assistance";
  if (/(write|content|blog|marketing|copy)/.test(d)) return "content generation";
  if (/(search|rag|retriev|knowledge)/.test(d)) return "retrieval / RAG";
  return "general LLM workload";
}
export function analyze(input: AuditInput, classificationSource: "llm" | "heuristic" = "heuristic", workloadType = classifyHeuristic(input.description)): Analysis {
  const current = modelById(input.currentModelId) ?? MODELS[0];
  const { requestsPerMonth: req, inputTokensPerRequest: inTok, outputTokensPerRequest: outTok } = input;
  const currentCost = monthlyCost(current, req, inTok, outTok);
  const floor = QUALITY_FLOOR[input.quality];
  const eligible = MODELS.filter(m => m.qualityScore >= floor);
  const ranked = [...eligible].sort((a, b) => monthlyCost(a, req, inTok, outTok) - monthlyCost(b, req, inTok, outTok));
  const recommended = ranked[0] ?? current;
  const cacheable = Math.min(0.9, Math.max(0, input.cacheableShare ?? (inTok > 2000 ? 0.5 : 0.25)));
  const batchShare = input.latency === "batch-ok" ? 0.8 : input.latency === "seconds" ? 0.2 : 0;
  // Sequential levers so savings never double-count.
  const afterModel = monthlyCost(recommended, req, inTok, outTok);
  const afterCache = monthlyCost(recommended, req, inTok, outTok, cacheable);
  const afterBatch = monthlyCost(recommended, req, inTok, outTok, cacheable, batchShare);
  // Routing (last lever): only for classification-type workloads, where a share of
  // simple requests can go to a small-tier model while the rest stay on the
  // recommended model. Priced after caching/batching on both arms, so the saving
  // is the post-cache/post-batch price gap on the routed share only.
  const isClassification = /(classif|categor|tagging|labell?ing|intent|routing)/i.test(workloadType);
  const routableShare = Math.min(0.8, Math.max(0, input.routableShare ?? 0.6));
  const smallModel = MODELS.filter(m => m.tier === "small")
    .sort((a, b) => monthlyCost(a, req, inTok, outTok, cacheable, batchShare) - monthlyCost(b, req, inTok, outTok, cacheable, batchShare))[0];
  const smallCost = smallModel ? monthlyCost(smallModel, req, inTok, outTok, cacheable, batchShare) : afterBatch;
  const routingBlocker = !isClassification
    ? `Not applied: workload is classified as "${workloadType}", not classification/routing, so no simple-request share is assumed.`
    : input.quality === "highest"
      ? "Not applied: you asked for highest quality, so no traffic is routed below your quality bar."
      : routableShare <= 0
        ? "Not applied: routable share is 0%."
        : !smallModel || smallModel.id === recommended.id || smallCost >= afterBatch
          ? "Not applied: the recommended model is already at (or below) small-tier cost for this workload."
          : null;
  const afterRouting = routingBlocker ? afterBatch : (1 - routableShare) * afterBatch + routableShare * smallCost;
  const levers: Lever[] = [
    { id: "model", label: recommended.id === current.id ? "Keep current model" : `Switch ${current.name} → ${recommended.name}`, monthlySaving: Math.max(0, currentCost - afterModel), reason: recommended.id === current.id ? "Your model is already the cheapest that meets your quality bar." : `${recommended.name} meets your quality bar at a lower per-token price.` },
    { id: "caching", label: "Prompt caching", monthlySaving: Math.max(0, afterModel - afterCache), reason: `Assumes ${Math.round(cacheable * 100)}% of input tokens repeat (system prompt / documents) and hit the cached-input rate.` },
    { id: "batching", label: "Batch API for non-urgent traffic", monthlySaving: Math.max(0, afterCache - afterBatch), reason: batchShare ? `Assumes ${Math.round(batchShare * 100)}% of requests can wait for batch processing at ~50% off.` : "Not applied: you need real-time answers." },
    routingBlocker
      ? { id: "routing", label: "Routing simple requests to a small model", monthlySaving: 0, reason: routingBlocker }
      : { id: "routing", label: `Route ${Math.round(routableShare * 100)}% of simple requests to ${smallModel.name}`, monthlySaving: Math.max(0, afterBatch - afterRouting), reason: `Assumes ${Math.round(routableShare * 100)}% of requests are simple classification-type work ${smallModel.name} (small tier, quality score ${smallModel.qualityScore}/100, below your main quality bar) can handle; the rest stay on ${recommended.name}. Calculated after caching/batching so savings are not double-counted — validate the routed share and accuracy on your own labelled sample before enabling.` },
  ].filter(l => l.monthlySaving > 0.005 || l.id === "model" || l.id === "routing");
  const optimized = afterRouting;
  const monthlySaving = Math.max(0, currentCost - optimized);
  return {
    workloadType, classificationSource,
    current: { model: current, monthlyCost: currentCost },
    recommended: { model: recommended, monthlyCost: optimized },
    monthlySaving, annualSaving: monthlySaving * 12,
    savingPct: currentCost ? monthlySaving / currentCost * 100 : 0,
    levers,
    topOptions: ranked.slice(0, 3).map(m => ({ model: m, monthlyCost: monthlyCost(m, req, inTok, outTok, cacheable, batchShare), tradeoff: `${m.tier} tier, quality score ${m.qualityScore}/100${m.notes ? "; " + m.notes : ""}` })),
    verdict: monthlySaving > 1000 ? "big" : monthlySaving < 50 ? "already-efficient" : "moderate",
    assumptions: [
      "Standard-tier list prices per 1M tokens, checked 22 Dec 2026 (PRICING_SOURCES.md).",
      `Cacheable input share assumed ${Math.round(cacheable * 100)}%; batchable share ${Math.round(batchShare * 100)}% from your latency answer.`,
      routingBlocker ? `Routing: ${routingBlocker}` : `Routing share assumed ${Math.round(routableShare * 100)}% of requests (classification-type workloads only, capped at 80% so an escalation path to ${recommended.name} remains).`,
      "Quality scores are editorial tiers (MODEL_TIERS.md), not benchmark guarantees — validate on your own eval set before switching.",
      "Excludes cache-write/storage fees, tool calls, taxes and negotiated discounts.",
    ],
  };
}
export const fmtUsd = (n: number) => n >= 100 ? `$${Math.round(n).toLocaleString("en-US")}` : `$${n.toFixed(2)}`;
