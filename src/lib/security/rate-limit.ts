// src/lib/security/rate-limit.ts
// In-memory sliding-window rate limiter for serverless route handlers.

export interface RateLimitOptions {
  windowMs: number;
  maxRequests: number;
}

const stores = new Map<string, Map<string, number[]>>();

export function checkRateLimit(
  namespace: string,
  key: string,
  options: RateLimitOptions = { windowMs: 60_000, maxRequests: 15 }
): { allowed: boolean; retryAfterSec: number; remaining: number } {
  let store = stores.get(namespace);
  if (!store) {
    store = new Map<string, number[]>();
    stores.set(namespace, store);
  }

  const now = Date.now();
  const windowStart = now - options.windowMs;
  const timestamps = (store.get(key) || []).filter((ts) => ts > windowStart);

  if (timestamps.length >= options.maxRequests) {
    const oldest = timestamps[0] || now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + options.windowMs - now) / 1000));
    store.set(key, timestamps);
    return { allowed: false, retryAfterSec, remaining: 0 };
  }

  timestamps.push(now);
  store.set(key, timestamps);

  // Prevent memory growth in long-running processes
  if (store.size > 2000) {
    for (const [k, vals] of store.entries()) {
      if (vals.every((v) => v <= windowStart)) {
        store.delete(k);
      }
    }
  }

  return {
    allowed: true,
    retryAfterSec: 0,
    remaining: options.maxRequests - timestamps.length,
  };
}

/**
 * Distributed sliding-window / fixed-window rate limiter.
 * Uses Upstash Redis REST API (`UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN`)
 * when configured so limits are shared across serverless instances; falls back to
 * in-memory `checkRateLimit` otherwise.
 */
export async function checkDistributedRateLimit(
  namespace: string,
  key: string,
  options: RateLimitOptions = { windowMs: 60_000, maxRequests: 15 }
): Promise<{ allowed: boolean; retryAfterSec: number; remaining: number }> {
  const redisUrl = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();

  if (redisUrl && redisToken) {
    try {
      const windowSec = Math.max(1, Math.ceil(options.windowMs / 1000));
      const bucket = Math.floor(Date.now() / options.windowMs);
      const redisKey = `rl:${namespace}:${key}:${bucket}`;

      const res = await fetch(`${redisUrl.replace(/\/+$/, "")}/pipeline`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${redisToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify([
          ["INCR", redisKey],
          ["EXPIRE", redisKey, windowSec, "NX"],
        ]),
        cache: "no-store",
      });

      if (res.ok) {
        const data = (await res.json()) as Array<{ result?: number }>;
        const count = Number(data?.[0]?.result ?? 0);
        if (Number.isFinite(count) && count > 0) {
          if (count > options.maxRequests) {
            return {
              allowed: false,
              retryAfterSec: windowSec,
              remaining: 0,
            };
          }
          return {
            allowed: true,
            retryAfterSec: 0,
            remaining: Math.max(0, options.maxRequests - count),
          };
        }
      }
    } catch {
      // Fall back to in-memory limiter on transient Redis network errors
    }
  }

  return checkRateLimit(namespace, key, options);
}

export function getClientIp(req: Request | { headers: { get: (name: string) => string | null } }): string {
  // Prefer platform-verified headers that cannot be spoofed by the client
  const vercelForwarded = req.headers.get("x-vercel-forwarded-for");
  if (vercelForwarded) {
    const first = vercelForwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const cfConnectingIp = req.headers.get("cf-connecting-ip")?.trim();
  if (cfConnectingIp) return cfConnectingIp;

  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return "anonymous";
}
