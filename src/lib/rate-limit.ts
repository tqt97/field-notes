type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();
const MAX_BUCKETS = 10_000;

export function consumeRateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const current = buckets.get(key);
  if (!current || current.resetAt <= now) {
    if (buckets.size >= MAX_BUCKETS) buckets.delete(buckets.keys().next().value as string);
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfter: 0 };
  }
  current.count += 1;
  return {
    allowed: current.count <= limit,
    retryAfter: Math.max(1, Math.ceil((current.resetAt - now) / 1000)),
  };
}

export function resetRateLimit(key: string) {
  buckets.delete(key);
}

export async function consumeDistributedRateLimit(key: string, limit: number, windowMs: number) {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return consumeRateLimit(key, limit, windowMs);
  try {
    const response = await fetch(`${url.replace(/\/$/, "")}/pipeline`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify([
        ["INCR", key],
        ["EXPIRE", key, Math.ceil(windowMs / 1000)],
      ]),
    });
    if (!response.ok) throw new Error(`Upstash rate limit failed (${response.status})`);
    const result = (await response.json()) as Array<{ result?: number }>;
    const count = Number(result[0]?.result ?? limit + 1);
    return { allowed: count <= limit, retryAfter: Math.ceil(windowMs / 1000) };
  } catch (error) {
    console.error("distributed_rate_limit_failed", error);
    return consumeRateLimit(key, limit, windowMs);
  }
}

export async function resetDistributedRateLimit(key: string) {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return resetRateLimit(key);
  try {
    await fetch(`${url.replace(/\/$/, "")}/del/${encodeURIComponent(key)}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch (error) {
    console.error("distributed_rate_limit_reset_failed", error);
    resetRateLimit(key);
  }
}
