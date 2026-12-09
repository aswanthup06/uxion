import { afterEach, describe, expect, it, vi } from "vitest";
import { moderateAvatarImage } from "../image-moderation";

describe("moderateAvatarImage fail-closed production behavior", () => {
  const originalKey = process.env.GEMINI_API_KEY;
  const originalEnv = process.env.NODE_ENV;

  afterEach(() => {
    process.env.GEMINI_API_KEY = originalKey;
    vi.stubEnv("NODE_ENV", originalEnv || "test");
  });

  it("fails closed in production when GEMINI_API_KEY is missing", async () => {
    delete process.env.GEMINI_API_KEY;
    vi.stubEnv("NODE_ENV", "production");

    const res = await moderateAvatarImage(Buffer.from([1, 2, 3]), "image/webp");
    expect(res.isSafe).toBe(false);
    expect(res.reason).toBeTruthy();
  });

  it("allows in non-production when GEMINI_API_KEY is missing", async () => {
    delete process.env.GEMINI_API_KEY;
    vi.stubEnv("NODE_ENV", "test");

    const res = await moderateAvatarImage(Buffer.from([1, 2, 3]), "image/webp");
    expect(res.isSafe).toBe(true);
  });
});
