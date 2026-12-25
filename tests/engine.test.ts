
import { describe, it, expect } from "vitest";
import { analyze, monthlyCost, classifyHeuristic } from "@/lib/engine";
import { modelById } from "@/lib/pricing";
const base = { description: "Support chatbot", currentModelId: "gpt-5.5", requestsPerMonth: 200000, inputTokensPerRequest: 3000, outputTokensPerRequest: 500, latency: "seconds" as const, quality: "balanced" as const };
describe("cost maths", () => {
  it("computes monthly cost deterministically", () => {
    const m = modelById("gpt-5")!; // 1M req * (1000 in @1.25 + 1000 out @10)/1M = $11,250
    expect(monthlyCost(m, 1_000_000, 1000, 1000)).toBeCloseTo(11250);
  });
  it("caching and batching only reduce cost", () => {
    const m = modelById("gpt-5")!;
    expect(monthlyCost(m, 100000, 3000, 500, 0.5)).toBeLessThan(monthlyCost(m, 100000, 3000, 500));
    expect(monthlyCost(m, 100000, 3000, 500, 0.5, 0.8)).toBeLessThan(monthlyCost(m, 100000, 3000, 500, 0.5));
  });
});
describe("analyze", () => {
  it("finds big savings downgrading flagship for balanced quality", () => {
    const r = analyze(base); expect(r.monthlySaving).toBeGreaterThan(1000); expect(r.verdict).toBe("big");
    expect(r.recommended.model.qualityScore).toBeGreaterThanOrEqual(80);
  });
  it("is honest when already efficient", () => {
    const r = analyze({ ...base, currentModelId: "gpt-5-nano", requestsPerMonth: 1000, quality: "cost-first", latency: "realtime" });
    expect(r.monthlySaving).toBeLessThan(50); expect(r.verdict).toBe("already-efficient");
  });
  it("levers sum to total saving (no double counting)", () => {
    const r = analyze({ ...base, latency: "batch-ok" });
    const sum = r.levers.reduce((s, l) => s + l.monthlySaving, 0);
    expect(sum).toBeCloseTo(r.monthlySaving, 2);
  });
  it("highest quality keeps flagship tier", () => {
    const r = analyze({ ...base, quality: "highest" }); expect(r.recommended.model.qualityScore).toBeGreaterThanOrEqual(92);
  });
  it("classifies workloads heuristically", () => {
    expect(classifyHeuristic("classify support tickets by intent")).toContain("classification");
    expect(classifyHeuristic("summarize invoices from PDFs")).toContain("document");
  });
});
describe("routing lever", () => {
  const routing = (r: ReturnType<typeof analyze>) => r.levers.find(l => l.id === "routing")!;
  it("applies for a classification-type workload", () => {
    const r = analyze({ ...base, description: "Classify support tickets by intent and tag them" });
    expect(r.workloadType).toContain("classification");
    expect(routing(r).monthlySaving).toBeGreaterThan(0);
    expect(routing(r).label).toContain("Route 60%");
    // Sequential: routing included, levers still sum to total (no double counting).
    expect(r.levers.reduce((s, l) => s + l.monthlySaving, 0)).toBeCloseTo(r.monthlySaving, 2);
  });
  it("is zero with a reason for a complex realtime workload", () => {
    const r = analyze({ ...base, description: "Complex multi-step code review agent for developers", latency: "realtime", quality: "highest" });
    expect(routing(r).monthlySaving).toBe(0);
    expect(routing(r).reason).toContain("Not applied");
    // Highest quality also blocks routing even for classification work.
    const r2 = analyze({ ...base, description: "Classify tickets by intent", quality: "highest" });
    expect(routing(r2).monthlySaving).toBe(0);
    expect(routing(r2).reason).toContain("highest quality");
  });
  it("total savings never exceed current spend", () => {
    const inputs = [
      base,
      { ...base, description: "Classify tickets by intent", latency: "batch-ok" as const },
      { ...base, description: "Classify tickets by intent", quality: "cost-first" as const, routableShare: 1 },
      { ...base, currentModelId: "gpt-5-nano", quality: "cost-first" as const, latency: "realtime" as const },
      { ...base, description: "Tag and label documents", requestsPerMonth: 5_000_000, latency: "batch-ok" as const },
    ];
    for (const inp of inputs) {
      const r = analyze(inp);
      expect(r.monthlySaving).toBeLessThanOrEqual(r.current.monthlyCost);
      expect(r.savingPct).toBeLessThanOrEqual(100);
      expect(r.recommended.monthlyCost).toBeGreaterThanOrEqual(0);
      expect(r.levers.reduce((s, l) => s + l.monthlySaving, 0)).toBeCloseTo(r.monthlySaving, 2);
    }
  });
});
