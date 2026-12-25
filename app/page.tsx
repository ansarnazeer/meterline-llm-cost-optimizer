
"use client";
import { useEffect, useState } from "react";
import { MODELS } from "@/lib/pricing";
import { fmtUsd, type Analysis, type AuditInput } from "@/lib/engine";

const defaults: AuditInput = { description: "Support chatbot answering product questions from our help-centre docs", currentModelId: "gpt-5.5", requestsPerMonth: 200000, inputTokensPerRequest: 3000, outputTokensPerRequest: 500, latency: "seconds", quality: "balanced", budgetMonthlyUsd: 2000 };
export default function Home() {
  const [form, setForm] = useState<AuditInput>(defaults);
  const [result, setResult] = useState<Analysis | null>(null);
  const [error, setError] = useState(""); const [loading, setLoading] = useState(false);
  const [lead, setLead] = useState({ email: "", company: "", role: "", spendBand: "" });
  const [leadMsg, setLeadMsg] = useState("");
  useEffect(() => { // shared report link: /?r=<encoded input> — no email/company in it
    const r = new URLSearchParams(location.search).get("r");
    if (r) { try { const inp = JSON.parse(atob(r.replace(/-/g, "+").replace(/_/g, "/"))); setForm(inp); void run(inp); } catch {} }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  async function run(inp: AuditInput) {
    setLoading(true); setError("");
    try {
      const res = await fetch("/api/analyze", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(inp) });
      const data = await res.json(); if (!res.ok) throw new Error(data.error || "Analysis failed");
      setResult(data);
    } catch (e) { setError(e instanceof Error ? e.message : "Something went wrong"); }
    setLoading(false);
  }
  const shareUrl = () => `${location.origin}/report?d=${btoa(JSON.stringify(form)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")}`;
  const maxLever = Math.max(1, ...(result?.levers.map(l => l.monthlySaving) ?? [1]));
  const set = (k: keyof AuditInput, v: string | number) => setForm(f => ({ ...f, [k]: v }));
  return <main>
    <span className="badge">Meterline</span>
    <h1>What does your LLM workload really cost?</h1>
    <p className="lede">Describe your workload. Meterline prices it against current OpenAI, Anthropic and Google list prices, then shows the cheapest setup that still meets your quality bar — honestly, even when the saving is small.</p>
    <div className="grid">
      <form className="card" onSubmit={e => { e.preventDefault(); void run(form); }} aria-label="LLM cost audit">
        <label htmlFor="desc">Describe your prompt / workflow</label>
        <textarea id="desc" rows={3} maxLength={2000} value={form.description} onChange={e => set("description", e.target.value)} required />
        <label htmlFor="model">Current model</label>
        <select id="model" value={form.currentModelId} onChange={e => set("currentModelId", e.target.value)}>
          {MODELS.map(m => <option key={m.id} value={m.id}>{m.name} ({m.provider}) — ${m.inputPer1M}/${m.outputPer1M} per 1M</option>)}
        </select>
        <label htmlFor="req">Requests per month</label>
        <input id="req" type="number" min={1} max={100000000} value={form.requestsPerMonth} onChange={e => set("requestsPerMonth", Number(e.target.value))} required />
        <label htmlFor="intok">Avg input tokens / request</label>
        <input id="intok" type="number" min={1} max={1000000} value={form.inputTokensPerRequest} onChange={e => set("inputTokensPerRequest", Number(e.target.value))} required />
        <label htmlFor="outtok">Avg output tokens / request</label>
        <input id="outtok" type="number" min={1} max={200000} value={form.outputTokensPerRequest} onChange={e => set("outputTokensPerRequest", Number(e.target.value))} required />
        <label htmlFor="lat">Latency sensitivity</label>
        <select id="lat" value={form.latency} onChange={e => set("latency", e.target.value)}>
          <option value="realtime">Real-time (user waiting)</option><option value="seconds">Seconds are OK</option><option value="batch-ok">Batch OK (minutes/hours)</option>
        </select>
        <label htmlFor="q">Quality requirement</label>
        <select id="q" value={form.quality} onChange={e => set("quality", e.target.value)}>
          <option value="highest">Highest — flagship quality only</option><option value="balanced">Balanced</option><option value="cost-first">Cost-first</option>
        </select>
        <label htmlFor="budget">Monthly budget (USD, optional)</label>
        <input id="budget" type="number" min={0} value={form.budgetMonthlyUsd ?? ""} onChange={e => set("budgetMonthlyUsd", Number(e.target.value))} />
        <button disabled={loading}>{loading ? "Analysing…" : "Run my audit"}</button>
        {error && <p role="alert">{error}</p>}
      </form>
      <section className="card" aria-live="polite" aria-label="Results">
        {!result && <p className="muted">Your results will appear here: current spend, optimised spend, annual saving, and exactly which levers create it.</p>}
        {result && <>
          <p className="muted">Workload: {result.workloadType} · classified by {result.classificationSource === "llm" ? "LLM" : "deterministic heuristic"}</p>
          <p>Current spend<br /><span className="big">{fmtUsd(result.current.monthlyCost)}/mo</span> <span className="muted">on {result.current.model.name}</span></p>
          <p>Optimised spend<br /><span className="big save">{fmtUsd(result.recommended.monthlyCost)}/mo</span> <span className="muted">with {result.recommended.model.name}{(result.levers.find(l => l.id === "routing")?.monthlySaving ?? 0) > 0 ? " + routed small-model traffic (see routing lever)" : ""}</span></p>
          <p><strong>Save {fmtUsd(result.monthlySaving)}/month ({result.savingPct.toFixed(0)}%) · {fmtUsd(result.annualSaving)}/year</strong></p>
          {result.verdict === "big" && <p><strong>That is over $1,000/month.</strong> Meterline can implement this routing/caching setup for you and keep it optimised as prices change.</p>}
          {result.verdict === "already-efficient" && <p>Honestly: your setup is already efficient — savings are under $50/month. Leave your email below and we will tell you when prices drop for your stack instead of inventing savings.</p>}
          <h2>Savings by lever</h2>
          {result.levers.map(l => <div className="bar-row" key={l.id}><span>{l.label}</span><div className="bar" role="img" aria-label={`${l.label} saves ${fmtUsd(l.monthlySaving)} per month`}><div style={{ width: `${l.monthlySaving > 0 ? Math.max(2, l.monthlySaving / maxLever * 100) : 0}%` }} /></div><span>{fmtUsd(l.monthlySaving)}/mo</span></div>)}
          {result.levers.map(l => <p className="muted" key={l.id + "r"}>{l.label}: {l.reason}</p>)}
          <h2>Top 3 model options</h2>
          <table><thead><tr><th>Model</th><th>Optimised $/mo</th><th>Trade-off</th></tr></thead>
          <tbody>{result.topOptions.map(o => <tr key={o.model.id}><td>{o.model.name}</td><td>{fmtUsd(o.monthlyCost)}</td><td>{o.tradeoff}</td></tr>)}</tbody></table>
          <h2>Assumptions</h2>{result.assumptions.map(a => <p className="muted" key={a}>• {a}</p>)}
          <button type="button" onClick={() => { void navigator.clipboard?.writeText(shareUrl()); setLeadMsg("Share link copied — it contains only models, volumes and savings, no email or company."); }}>Copy shareable report link</button>
        </>}
      </section>
    </div>
    <section className="card" style={{ marginTop: 16 }}>
      <h2>Get this report by email</h2>
      <form onSubmit={async e => { e.preventDefault();
        const res = await fetch("/api/leads", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...lead, monthlySaving: result?.monthlySaving }) });
        const d = await res.json(); setLeadMsg(res.ok ? d.message : (d.error || "Failed")); }} aria-label="Email my report">
        <label htmlFor="email">Work email</label>
        <input id="email" type="email" required value={lead.email} onChange={e => setLead({ ...lead, email: e.target.value })} />
        <label htmlFor="company">Company (optional)</label>
        <input id="company" value={lead.company} onChange={e => setLead({ ...lead, company: e.target.value })} />
        <label htmlFor="role">Role (optional)</label>
        <input id="role" value={lead.role} onChange={e => setLead({ ...lead, role: e.target.value })} />
        <label htmlFor="band">Monthly LLM spend band</label>
        <select id="band" value={lead.spendBand} onChange={e => setLead({ ...lead, spendBand: e.target.value })}>
          <option value="">Select…</option><option>Under $100</option><option>$100–$1,000</option><option>$1,000–$10,000</option><option>Over $10,000</option>
        </select>
        <button>Send my report</button>{leadMsg && <p role="status">{leadMsg}</p>}
      </form>
    </section>
  </main>;
}
