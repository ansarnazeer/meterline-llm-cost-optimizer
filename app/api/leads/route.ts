
import { NextResponse } from "next/server";
import { leadStore } from "@/lib/store";
import { rateLimit, clientIp } from "@/lib/ratelimit";
export async function POST(req: Request) {
  if (!rateLimit(`leads:${clientIp(req)}`, 5)) return NextResponse.json({ error: "Too many submissions — wait a minute." }, { status: 429 });
  const b = await req.json().catch(() => null);
  const email = typeof b?.email === "string" ? b.email.trim() : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200)
    return NextResponse.json({ error: "Enter a valid email." }, { status: 400 });
  const clean = (v: unknown) => typeof v === "string" ? v.slice(0, 120) : undefined;
  await leadStore.save({ email, company: clean(b.company), role: clean(b.role), spendBand: clean(b.spendBand),
    monthlySaving: Number.isFinite(b.monthlySaving) ? b.monthlySaving : undefined, createdAt: new Date().toISOString() });
  // Transactional email via Resend when configured; otherwise documented fallback:
  // lead is stored and the share link on screen is the report. See ARCHITECTURE.md.
  let emailed = false;
  if (process.env.RESEND_API_KEY && process.env.LEAD_FROM_EMAIL) {
    try {
      const r = await fetch("https://api.resend.com/emails", { method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.RESEND_API_KEY}` },
        body: JSON.stringify({ from: process.env.LEAD_FROM_EMAIL, to: email, subject: "Your Meterline LLM cost report",
          text: `Thanks for running a Meterline audit.${Number.isFinite(b.monthlySaving) ? ` Estimated saving: $${Math.round(b.monthlySaving)}/month.` : ""} Reply to this email if you want help implementing the optimised setup.` }) });
      emailed = r.ok;
    } catch {}
  }
  return NextResponse.json({ ok: true, message: emailed ? "Report sent — check your inbox." : "Saved. Email sending is not configured in this demo, so use the shareable report link above." });
}
