import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

vi.mock("@/lib/security/rate-limit", () => ({
  checkDistributedRateLimit: vi.fn().mockResolvedValue({ allowed: true }),
  getClientIp: vi.fn().mockReturnValue("127.0.0.1"),
}));

import { POST } from "../route";

describe("POST /api/post-job", () => {
  const origReceiver = process.env.RECEIVER_MAIL;

  beforeEach(() => {
    delete process.env.RECEIVER_MAIL;
  });

  afterEach(() => {
    if (origReceiver !== undefined) process.env.RECEIVER_MAIL = origReceiver;
    else delete process.env.RECEIVER_MAIL;
  });

  it("returns 503 when email configuration is missing", async () => {
    const req = new Request("http://localhost:3000/api/post-job", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: "Frontend Engineer",
        company: "Zenoway",
        location: "Remote",
        description: "Build great UI",
        contactEmail: "hr@zenoway.online",
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(503);
  });
});
