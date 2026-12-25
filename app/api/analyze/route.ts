
import { NextResponse } from "next/server";
import { analyze, classifyHeuristic, type AuditInput } from "@/lib/engine";
import { modelById } from "@/lib/pricing";
import { rateLimit, clientIp } from "@/lib/ratelimit";

// Optional LLM classification with hard daily spend cap. Default: heuristic fallback,
// so the product works with no key and a visitor can never run up a bill.
let llmSpentToday = 0; let llmDay = "";
async function classifyWithLlm(description: string): Promise<string | null> {
  const key = process.env.OPENAI_API_KEY; if (!key) return null;
  const cap = Math.min(5, Number(process.env.LLM_DAILY_CAP_USD || 1));
  const today = new Date().toISOString().slice(0, 10);
  if (llmDay !== today) { llmDay = today; llmSpentToday = 0; }
  const estCost = 0.001; // ~2k in / 50 out tokens on a nano model, conservative
  if (llmSpentToday + estCost > cap) return null;
  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST", signal: AbortSignal.timeout(6000),
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({ model: "gpt-5-nano", temperature: 0, max_tokens: 60,
        response_format: { type: "json_object" },
        messages: [{ role: "system", content: "Classify the LLM workload. Reply JSON only: {\"workloadType\": string, \"cacheableShare\": number 0..1}" },
                   { role: "user", content: description.slice(0, 2000) }] }),
    });
    if (!res.ok) return null;
    llmSpentToday += estCost;
    const data = await res.json();
    const parsed = JSON.parse(data.choices?.[0]?.message?.content ?? "{}");
    return typeof parsed.workloadType === "string" ? parsed.workloadType.slice(0, 80) : null;
  } catch { return null; }
}
export async function POST(req: Request) {
  if (!rateLimit(`analyze:${clientIp(req)}`, 30)) return NextResponse.json({ error: "Too many audits — wait a minute." }, { status: 429 });
  const b = await req.json().catch(() => null) as AuditInput | null;
  if (!b || typeof b.description !== "string" || b.description.length > 2000 || !modelById(b.currentModelId))
    return NextResponse.json({ error: "Invalid audit input." }, { status: 400 });
  const nums = [b.requestsPerMonth, b.inputTokensPerRequest, b.outputTokensPerRequest];
  if (nums.some(n => !Number.isFinite(n) || n <= 0) || b.requestsPerMonth > 1e8 || b.inputTokensPerRequest > 1e6 || b.outputTokensPerRequest > 2e5)
    return NextResponse.json({ error: "Volume/token values out of range." }, { status: 400 });
  if (!["realtime", "seconds", "batch-ok"].includes(b.latency) || !["highest", "balanced", "cost-first"].includes(b.quality))
    return NextResponse.json({ error: "Invalid latency/quality." }, { status: 400 });
  const llmType = await classifyWithLlm(b.description);
  return NextResponse.json(analyze(b, llmType ? "llm" : "heuristic", llmType ?? classifyHeuristic(b.description)));
}
