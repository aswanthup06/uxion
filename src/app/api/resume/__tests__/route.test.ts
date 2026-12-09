import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mockRequireAuth = vi.fn();

vi.mock("@/lib/resume/server-db", () => ({
  requireAuthenticatedResumeClient: (...args: unknown[]) => mockRequireAuth(...args),
}));

import { POST as parsePost } from "../parse/route";
import { POST as aiPost } from "../ai/route";
import { POST as pdfPost } from "../pdf/route";

function makeJsonReq(url: string, body: unknown): NextRequest {
  const text = typeof body === "string" ? body : JSON.stringify(body);
  return {
    headers: new Headers({ "content-type": "application/json" }),
    text: async () => text,
  } as unknown as NextRequest;
}

describe("Resume AI, Parse & PDF Route Authorization", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.GEMINI_API_KEY = "test-key";
  });

  it("returns 401 for unauthenticated requests to parse, ai, and pdf routes", async () => {
    const unauthorized = {
      ok: false,
      response: new Response(JSON.stringify({ error: "Please sign in" }), {
        status: 401,
        headers: { "content-type": "application/json" },
      }),
    };
    mockRequireAuth.mockResolvedValue(unauthorized);

    const parseRes = await parsePost(makeJsonReq("http://localhost/api/resume/parse", { text: "hello" }));
    expect(parseRes.status).toBe(401);

    const aiRes = await aiPost(
      makeJsonReq("http://localhost/api/resume/ai", { action: "improve-summary", data: {} })
    );
    expect(aiRes.status).toBe(401);

    const pdfRes = await pdfPost(makeJsonReq("http://localhost/api/resume/pdf", { data: {} }));
    expect(pdfRes.status).toBe(401);
  });

  it("returns 413 when authenticated PDF export payload exceeds 200 KB", async () => {
    mockRequireAuth.mockResolvedValue({
      ok: true,
      user: { id: "user-1" },
      supabase: {},
    });

    const oversized = "x".repeat(200_005);
    const pdfRes = await pdfPost(makeJsonReq("http://localhost/api/resume/pdf", oversized));
    expect(pdfRes.status).toBe(413);
  });
});
