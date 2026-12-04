// Minimal Upstash Redis client over its REST API (no npm package needed).
// Works with either the UPSTASH_REDIS_REST_* or the KV_REST_API_* variable names
// that Vercel's Upstash integration may create.
function conf() {
  const url = (process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || "").replace(/\/$/, "");
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || "";
  return { url, token };
}

export function redisConfigured(): boolean {
  const { url, token } = conf();
  return Boolean(url && token);
}

export async function redis<T = unknown>(...command: (string | number)[]): Promise<T> {
  const { url, token } = conf();
  if (!url || !token) throw new Error("REDIS_NOT_CONFIGURED");
  const res = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(command),
    cache: "no-store"
  });
  const data = (await res.json().catch(() => null)) as { result?: T; error?: string } | null;
  if (!res.ok || !data || data.error) throw new Error(data?.error || `Redis request failed (${res.status})`);
  return data.result as T;
}

/** Fixed-window rate limit. Returns true when the caller has exceeded `max` hits in `windowSec`. */
export async function rateLimited(key: string, max: number, windowSec: number): Promise<boolean> {
  const n = await redis<number>("INCR", key);
  if (n === 1) await redis("EXPIRE", key, windowSec);
  return n > max;
}
