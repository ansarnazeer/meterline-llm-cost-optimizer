
const hits = new Map<string, { count: number; resetAt: number }>();
export function rateLimit(key: string, limit: number, windowMs = 60_000): boolean {
  const now = Date.now(); const e = hits.get(key);
  if (!e || e.resetAt < now) { hits.set(key, { count: 1, resetAt: now + windowMs }); return true; }
  e.count += 1; return e.count <= limit;
}
export const clientIp = (req: Request) => req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
