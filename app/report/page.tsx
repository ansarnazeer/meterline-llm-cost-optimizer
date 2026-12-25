
import type { Metadata } from "next";
import { analyze, fmtUsd, type AuditInput } from "@/lib/engine";
function decode(d?: string): AuditInput | null {
  if (!d) return null;
  try { return JSON.parse(Buffer.from(d.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString()); } catch { return null; }
}
export async function generateMetadata({ searchParams }: { searchParams: Promise<{ d?: string }> }): Promise<Metadata> {
  const { d } = await searchParams; const inp = decode(d);
  const saving = inp ? fmtUsd(analyze(inp).monthlySaving) : "";
  const title = inp ? `Meterline report: save ${saving}/month on LLM costs` : "Meterline report";
  return { title, description: "LLM cost audit: current vs optimised spend, savings by lever.",
    openGraph: { title, images: [`/api/og?d=${d ?? ""}`] },
    twitter: { card: "summary_large_image", title, images: [`/api/og?d=${d ?? ""}`] } };
}
export default async function Report({ searchParams }: { searchParams: Promise<{ d?: string }> }) {
  const { d } = await searchParams; const inp = decode(d);
  if (!inp) return <main><h1>Report not found</h1><p className="muted">This share link is invalid or incomplete.</p></main>;
  const r = analyze(inp); // public version: models, volumes, savings only — no email/company
  return <main><span className="badge">Meterline report</span>
    <h1>Save {fmtUsd(r.monthlySaving)}/month ({fmtUsd(r.annualSaving)}/year)</h1>
    <p className="lede">{r.current.model.name} at {fmtUsd(r.current.monthlyCost)}/mo → {r.recommended.model.name}{(r.levers.find(l => l.id === "routing")?.monthlySaving ?? 0) > 0 ? " + routed small-model traffic (see routing lever)" : ""} at {fmtUsd(r.recommended.monthlyCost)}/mo, for {inp.requestsPerMonth.toLocaleString()} requests/month.</p>
    <section className="card"><h2>Savings by lever</h2>
    {r.levers.map(l => <p key={l.id}><strong>{l.label}:</strong> {fmtUsd(l.monthlySaving)}/mo — <span className="muted">{l.reason}</span></p>)}
    <h2>Assumptions</h2>{r.assumptions.map(a => <p className="muted" key={a}>• {a}</p>)}</section>
    <p><a href="/" style={{ color: "var(--accent)" }}>Run your own audit →</a></p></main>;
}
