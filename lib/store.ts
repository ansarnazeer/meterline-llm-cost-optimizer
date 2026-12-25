import { promises as fs } from "fs"; import path from "path";
// Lead store behind an interface. Production: Supabase (Postgres via PostgREST,
// service-role key server-only). Local dev without Supabase env: JSON file fallback,
// so the app still runs with zero config. API routes never change either way.
export interface Lead { email: string; company?: string; role?: string; spendBand?: string; monthlySaving?: number; createdAt: string; }
export interface LeadStore { save(lead: Lead): Promise<void>; }
export function leadToRow(lead: Lead) {
  return { email: lead.email, company: lead.company ?? null, role: lead.role ?? null,
    spend_band: lead.spendBand ?? null, monthly_saving: lead.monthlySaving ?? null, created_at: lead.createdAt };
}
export class SupabaseLeadStore implements LeadStore {
  constructor(private url: string, private serviceKey: string, private fetchFn: typeof fetch = fetch) {}
  async save(lead: Lead) {
    const r = await this.fetchFn(`${this.url.replace(/\/$/, "")}/rest/v1/leads`, {
      method: "POST",
      headers: { apikey: this.serviceKey, Authorization: `Bearer ${this.serviceKey}`,
        "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify(leadToRow(lead)),
    });
    if (!r.ok) throw new Error(`Supabase lead insert failed: ${r.status}`);
  }
}
class JsonLeadStore implements LeadStore {
  private file = path.join(process.cwd(), "data", "leads.json");
  async save(lead: Lead) {
    await fs.mkdir(path.dirname(this.file), { recursive: true });
    let all: Lead[] = []; try { all = JSON.parse(await fs.readFile(this.file, "utf8")); } catch {}
    all.push(lead); await fs.writeFile(this.file, JSON.stringify(all, null, 2));
  }
}
export function createLeadStore(env: NodeJS.ProcessEnv = process.env): LeadStore {
  if (env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY)
    return new SupabaseLeadStore(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);
  return new JsonLeadStore();
}
export const leadStore: LeadStore = createLeadStore();
