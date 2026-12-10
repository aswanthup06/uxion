import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  checkRateLimit,
  checkDistributedRateLimit,
  getClientIp,
} from "../rate-limit";

describe("rate-limit", () => {
  const originalUrl = process.env.UPSTASH_REDIS_REST_URL;
  const originalToken = process.env.UPSTASH_REDIS_REST_TOKEN;

  beforeEach(() => {
    delete process.env.UPSTASH_REDIS_REST_URL;
    delete process.env.UPSTASH_REDIS_REST_TOKEN;
  });

  afterEach(() => {
    vi.restoreAllMocks();
    if (originalUrl !== undefined) process.env.UPSTASH_REDIS_REST_URL = originalUrl;
    else delete process.env.UPSTASH_REDIS_REST_URL;
    if (originalToken !== undefined) process.env.UPSTASH_REDIS_REST_TOKEN = originalToken;
    else delete process.env.UPSTASH_REDIS_REST_TOKEN;
  });

  it("prefers x-vercel-forwarded-for over spoofable x-forwarded-for", () => {
    const req = new Request("https://example.com", {
      headers: {
        "x-forwarded-for": "1.2.3.4",
        "x-vercel-forwarded-for": "5.6.7.8",
      },
    });
    expect(getClientIp(req)).toBe("5.6.7.8");
  });

  it("enforces in-memory sliding window limits", () => {
    const key = `test-${Date.now()}-${Math.random()}`;
    expect(checkRateLimit("ns", key, { windowMs: 60_000, maxRequests: 2 }).allowed).toBe(true);
    expect(checkRateLimit("ns", key, { windowMs: 60_000, maxRequests: 2 }).allowed).toBe(true);
    const blocked = checkRateLimit("ns", key, { windowMs: 60_000, maxRequests: 2 });
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.retryAfterSec).toBeGreaterThanOrEqual(1);
  });

  it("uses Upstash REST pipeline in checkDistributedRateLimit when configured", async () => {
    process.env.UPSTASH_REDIS_REST_URL = "https://redis.example.com";
    process.env.UPSTASH_REDIS_REST_TOKEN = "secret-token";

    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(JSON.stringify([{ result: 1 }, { result: 1 }]), { status: 200 })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify([{ result: 6 }, { result: 0 }]), { status: 200 })
      );

    const first = await checkDistributedRateLimit("login", "1.1.1.1", {
      windowMs: 60_000,
      maxRequests: 5,
    });
    expect(first).toEqual({ allowed: true, retryAfterSec: 0, remaining: 4 });

    const blocked = await checkDistributedRateLimit("login", "1.1.1.1", {
      windowMs: 60_000,
      maxRequests: 5,
    });
    expect(blocked).toEqual({ allowed: false, retryAfterSec: 60, remaining: 0 });
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });
});
