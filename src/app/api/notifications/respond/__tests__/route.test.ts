import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

vi.mock("@/lib/supabase/server", () => ({
  getServiceSupabase: vi.fn(),
}));

vi.mock("@/lib/supabase/candidate-requests", () => ({
  getAuthenticatedApiUser: vi.fn(),
  getNameInitials: vi.fn().mockReturnValue("CA"),
  isMissingDbObjectError: vi.fn().mockReturnValue(false),
}));

vi.mock("@/lib/supabase/public-candidates", () => ({
  mergeProfileRowWithMeta: vi.fn().mockReturnValue({
    full_name: "Candidate Name",
    username: "cand",
    headline: "Designer",
    location: "India",
    email: "cand@example.com",
    expected_salary: "10 LPA",
    notice_period: "30 days",
    resume_url: "https://example.com/resume.pdf",
  }),
}));

import { getServiceSupabase } from "@/lib/supabase/server";
import { getAuthenticatedApiUser } from "@/lib/supabase/candidate-requests";
import { POST } from "../route";

describe("POST /api/notifications/respond", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (getAuthenticatedApiUser as ReturnType<typeof vi.fn>).mockResolvedValue({
      id: "cand-1",
      email: "cand@example.com",
      user_metadata: {},
    });
  });

  it("returns 500 when candidate_access_requests.update fails on decline", async () => {
    const mockFrom = vi.fn((table: string) => {
      if (table === "candidate_access_requests") {
        return {
          select: vi.fn().mockReturnThis(),
          eq: vi.fn().mockReturnThis(),
          maybeSingle: vi.fn().mockResolvedValue({
            data: {
              id: "req-1",
              candidate_id: "cand-1",
              requester_id: "rec-1",
              request_type: "contact_request",
            },
            error: null,
          }),
          update: vi.fn().mockReturnValue({
            eq: vi.fn().mockResolvedValue({
              error: { message: "db write failed" },
            }),
          }),
        };
      }
      return {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
      };
    });

    (getServiceSupabase as ReturnType<typeof vi.fn>).mockReturnValue({ from: mockFrom });

    const req = new NextRequest("http://localhost:3000/api/notifications/respond", {
      method: "POST",
      body: JSON.stringify({ requestId: "req-1", action: "decline" }),
      headers: { "Content-Type": "application/json" },
    });

    const res = await POST(req);
    expect(res.status).toBe(500);
  });

  it("returns 500 when candidate_access_requests.update fails on approve", async () => {
    const mockFrom = vi.fn((table: string) => {
      if (table === "candidate_access_requests") {
        return {
          select: vi.fn().mockReturnThis(),
          eq: vi.fn().mockReturnThis(),
          maybeSingle: vi.fn().mockResolvedValue({
            data: {
              id: "req-1",
              candidate_id: "cand-1",
              requester_id: "rec-1",
              request_type: "basic_request",
            },
            error: null,
          }),
          update: vi.fn().mockReturnValue({
            eq: vi.fn().mockResolvedValue({
              error: { message: "db write failed" },
            }),
          }),
        };
      }
      return {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
      };
    });

    (getServiceSupabase as ReturnType<typeof vi.fn>).mockReturnValue({ from: mockFrom });

    const req = new NextRequest("http://localhost:3000/api/notifications/respond", {
      method: "POST",
      body: JSON.stringify({ requestId: "req-1", action: "approve" }),
      headers: { "Content-Type": "application/json" },
    });

    const res = await POST(req);
    expect(res.status).toBe(500);
  });

  it("returns 422 with missingPhone when approving contact_request without a phone number", async () => {
    const mockFrom = vi.fn((table: string) => {
      if (table === "candidate_access_requests") {
        return {
          select: vi.fn().mockReturnThis(),
          eq: vi.fn().mockReturnThis(),
          maybeSingle: vi.fn().mockResolvedValue({
            data: {
              id: "req-1",
              candidate_id: "cand-1",
              requester_id: "rec-1",
              request_type: "contact_request",
            },
            error: null,
          }),
        };
      }
      return {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
      };
    });

    (getServiceSupabase as ReturnType<typeof vi.fn>).mockReturnValue({ from: mockFrom });

    const req = new NextRequest("http://localhost:3000/api/notifications/respond", {
      method: "POST",
      body: JSON.stringify({ requestId: "req-1", action: "approve" }),
      headers: { "Content-Type": "application/json" },
    });

    const res = await POST(req);
    const body = await res.json();
    expect(res.status).toBe(422);
    expect(body.code).toBe("MISSING_HIRING_DETAILS");
    expect(body.missingPhone).toBe(true);
  });

  it("saves inline phone on contact_request approval and includes it in notification", async () => {
    const upsertMock = vi.fn().mockResolvedValue({ error: null });
    const insertNotifMock = vi.fn().mockResolvedValue({ error: null });
    const updateUserByIdMock = vi.fn().mockResolvedValue({ error: null });

    const mockFrom = vi.fn((table: string) => {
      if (table === "candidate_access_requests") {
        return {
          select: vi.fn().mockReturnThis(),
          eq: vi.fn().mockReturnThis(),
          maybeSingle: vi.fn().mockResolvedValue({
            data: {
              id: "req-1",
              candidate_id: "cand-1",
              requester_id: "rec-1",
              request_type: "contact_request",
            },
            error: null,
          }),
          update: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                eq: vi.fn().mockResolvedValue({ error: null }),
              }),
              then: (resolve: (val: { error: null }) => void) =>
                resolve({ error: null }),
            }),
          }),
        };
      }
      if (table === "profiles") {
        return {
          select: vi.fn().mockReturnThis(),
          eq: vi.fn().mockReturnThis(),
          maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
          upsert: upsertMock,
        };
      }
      if (table === "notifications") {
        return {
          update: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                in: vi.fn().mockResolvedValue({ error: null }),
              }),
            }),
          }),
          insert: insertNotifMock,
        };
      }
      return {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
      };
    });

    (getServiceSupabase as ReturnType<typeof vi.fn>).mockReturnValue({
      from: mockFrom,
      auth: { admin: { updateUserById: updateUserByIdMock } },
    });

    const req = new NextRequest("http://localhost:3000/api/notifications/respond", {
      method: "POST",
      body: JSON.stringify({
        requestId: "req-1",
        action: "approve",
        phone: "+91 98765 43210",
      }),
      headers: { "Content-Type": "application/json" },
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    expect(upsertMock).toHaveBeenCalledWith(
      expect.objectContaining({ phone: "+91 98765 43210" }),
      { onConflict: "id" }
    );
    expect(insertNotifMock).toHaveBeenCalledWith(
      expect.objectContaining({
        metadata: expect.objectContaining({
          sharedDetails: expect.objectContaining({
            phone: "+91 98765 43210",
          }),
        }),
      })
    );
  });

  it("returns 422 with missingResume when approving contact_request without a resume", async () => {
    const { mergeProfileRowWithMeta } = await import("@/lib/supabase/public-candidates");
    (mergeProfileRowWithMeta as ReturnType<typeof vi.fn>).mockReturnValueOnce({
      full_name: "Candidate Name",
      username: "cand",
      headline: "Designer",
      location: "India",
      email: "cand@example.com",
      expected_salary: "10 LPA",
      notice_period: "30 days",
      phone: "+91 98765 43210",
      resume_url: null,
    });

    const mockFrom = vi.fn((table: string) => {
      if (table === "candidate_access_requests") {
        return {
          select: vi.fn().mockReturnThis(),
          eq: vi.fn().mockReturnThis(),
          maybeSingle: vi.fn().mockResolvedValue({
            data: {
              id: "req-1",
              candidate_id: "cand-1",
              requester_id: "rec-1",
              request_type: "contact_request",
            },
            error: null,
          }),
        };
      }
      return {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
      };
    });

    (getServiceSupabase as ReturnType<typeof vi.fn>).mockReturnValue({ from: mockFrom });

    const req = new NextRequest("http://localhost:3000/api/notifications/respond", {
      method: "POST",
      body: JSON.stringify({ requestId: "req-1", action: "approve" }),
      headers: { "Content-Type": "application/json" },
    });

    const res = await POST(req);
    const body = await res.json();
    expect(res.status).toBe(422);
    expect(body.code).toBe("MISSING_HIRING_DETAILS");
    expect(body.missingResume).toBe(true);
  });
});
