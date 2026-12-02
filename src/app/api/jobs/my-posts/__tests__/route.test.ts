import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { GET, DELETE } from "../route";
import * as supabaseServer from "@/lib/supabase/server";

vi.mock("@/lib/supabase/server", () => ({
  createServerAuthClient: vi.fn(),
  getServiceSupabase: vi.fn(),
  isSupabaseConfigured: vi.fn().mockReturnValue(true),
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
  revalidateTag: vi.fn(),
  unstable_cache: vi.fn((fn: unknown) => fn),
}));

describe("API /api/jobs/my-posts", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(supabaseServer.isSupabaseConfigured).mockReturnValue(true);
  });

  it("GET returns 401 when unauthenticated", async () => {
    vi.mocked(supabaseServer.createServerAuthClient).mockResolvedValue({
      auth: { getUser: vi.fn().mockResolvedValue({ data: { user: null }, error: null }) },
    } as never);

    const res = await GET();
    expect(res.status).toBe(401);
  });

  it("GET returns only jobs belonging to the authenticated user", async () => {
    vi.mocked(supabaseServer.createServerAuthClient).mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: { user: { id: "user-1" } },
          error: null,
        }),
      },
    } as never);

    const eqMock = vi.fn().mockReturnValue({
      order: vi.fn().mockResolvedValue({
        data: [
          {
            id: "JOB1081",
            title: "UI/UX Designer",
            company: "Acme",
            location: "Bengaluru",
            experience: "1-3 years",
            posted_date: "2026-11-30T10:00:00Z",
            salary: "Not Disclosed",
            mail: "hr@acme.com",
            company_link: "",
            apply: "",
            description: "Design product UI",
            views: 12,
            status: "draft",
            requires_review: true,
            user_id: "user-1",
          },
        ],
        error: null,
      }),
    });

    vi.mocked(supabaseServer.getServiceSupabase).mockReturnValue({
      from: vi.fn().mockReturnValue({
        select: vi.fn().mockReturnValue({ eq: eqMock }),
      }),
    } as never);

    const res = await GET();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.jobs).toHaveLength(1);
    expect(body.jobs[0].id).toBe("JOB1081");
    expect(eqMock).toHaveBeenCalledWith("user_id", "user-1");
  });

  it("DELETE returns 401 when unauthenticated", async () => {
    vi.mocked(supabaseServer.createServerAuthClient).mockResolvedValue({
      auth: { getUser: vi.fn().mockResolvedValue({ data: { user: null }, error: null }) },
    } as never);

    const req = new NextRequest("http://localhost:3000/api/jobs/my-posts", {
      method: "DELETE",
      body: JSON.stringify({ id: "JOB1081" }),
    });
    const res = await DELETE(req);
    expect(res.status).toBe(401);
  });

  it("DELETE returns 404 when job is not owned by the user", async () => {
    vi.mocked(supabaseServer.createServerAuthClient).mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: { user: { id: "user-1" } },
          error: null,
        }),
      },
    } as never);

    vi.mocked(supabaseServer.getServiceSupabase).mockReturnValue({
      from: vi.fn().mockReturnValue({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
            }),
          }),
        }),
      }),
    } as never);

    const req = new NextRequest("http://localhost:3000/api/jobs/my-posts", {
      method: "DELETE",
      body: JSON.stringify({ id: "JOB9999" }),
    });
    const res = await DELETE(req);
    expect(res.status).toBe(404);
  });

  it("DELETE removes owned job and returns 200", async () => {
    vi.mocked(supabaseServer.createServerAuthClient).mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: { user: { id: "user-1" } },
          error: null,
        }),
      },
    } as never);

    const deleteEqUser = vi.fn().mockResolvedValue({ error: null });
    const deleteEqId = vi.fn().mockReturnValue({ eq: deleteEqUser });

    vi.mocked(supabaseServer.getServiceSupabase).mockReturnValue({
      from: vi.fn().mockReturnValue({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              maybeSingle: vi.fn().mockResolvedValue({ data: { id: "JOB1081" }, error: null }),
            }),
          }),
        }),
        delete: vi.fn().mockReturnValue({
          eq: deleteEqId,
        }),
      }),
    } as never);

    const req = new NextRequest("http://localhost:3000/api/jobs/my-posts", {
      method: "DELETE",
      body: JSON.stringify({ id: "JOB1081" }),
    });
    const res = await DELETE(req);
    expect(res.status).toBe(200);
    expect(deleteEqId).toHaveBeenCalledWith("id", "JOB1081");
    expect(deleteEqUser).toHaveBeenCalledWith("user_id", "user-1");
  });
});
