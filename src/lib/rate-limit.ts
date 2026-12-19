import { checkRateLimit } from "@/lib/auth";

/**
 * Distributed rate-limiter backed by Upstash Redis REST API in production,
 * with automatic fallback to local in-memory rate-limiting in development
 * or when UPSTASH_REDIS_REST_URL is not configured.
 */
export async function checkDistributedRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): Promise<boolean> {
  const redisUrl = process.env.UPSTASH_REDIS_REST_URL?.trim().replace(/\/$/, "");
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();

  if (!redisUrl || !redisToken) {
    return checkRateLimit(key, maxRequests, windowMs);
  }

  const namespacedKey = `dl:rl:${key}`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 2500);

  try {
    // Pipeline: INCR key, then PEXPIRE key windowMs NX
    const res = await fetch(`${redisUrl}/pipeline`, {
      method: "POST",
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${redisToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify([
        ["INCR", namespacedKey],
        ["PEXPIRE", namespacedKey, String(windowMs), "NX"],
      ]),
    });

    if (!res.ok) {
      return checkRateLimit(key, maxRequests, windowMs);
    }

    const results = (await res.json()) as Array<{ result?: number }>;
    const count = Number(results?.[0]?.result ?? 0);
    if (!Number.isFinite(count) || count <= 0) {
      return checkRateLimit(key, maxRequests, windowMs);
    }

    return count <= maxRequests;
  } catch {
    // Fail-safe fallback to in-memory limiter if Redis is transiently unreachable
    return checkRateLimit(key, maxRequests, windowMs);
  } finally {
    clearTimeout(timeout);
  }
}
