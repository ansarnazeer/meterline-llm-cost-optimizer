
import { ImageResponse } from "next/og";
import { analyze, fmtUsd, type AuditInput } from "@/lib/engine";
export const runtime = "edge";
export async function GET(req: Request) {
  const d = new URL(req.url).searchParams.get("d") ?? "";
  let saving = "your LLM bill";
  try { const inp = JSON.parse(atob(d.replace(/-/g, "+").replace(/_/g, "/"))) as AuditInput; saving = `${fmtUsd(analyze(inp).monthlySaving)}/month`; } catch {}
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 64, background: "#0b1020", color: "#eef1ff", fontFamily: "sans-serif" }}>
      <div style={{ display: "flex", fontSize: 36, color: "#5eead4" }}>Meterline</div>
      <div style={{ display: "flex", fontSize: 72, fontWeight: 800 }}>{`Save ${saving}`}</div>
      <div style={{ display: "flex", fontSize: 32, color: "#a7b0d8" }}>LLM Cost Optimizer — current vs optimised spend</div>
    </div>, { width: 1200, height: 630 });
}
