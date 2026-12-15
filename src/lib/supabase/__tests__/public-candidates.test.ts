import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("react", async () => {
  const actual = await vi.importActual<typeof import("react")>("react");
  return {
    ...actual,
    cache: <T extends (...args: never[]) => unknown>(fn: T) => fn,
  };
});

vi.mock("@/lib/supabase/server", () => ({
  getServiceSupabase: vi.fn(),
}));

import { getServiceSupabase } from "@/lib/supabase/server";
import {
  getPublicCandidateById,
  getPublicCandidateByUsername,
  getPublicCandidateLookupById,
  getPublicCandidateLookupByUsername,
} from "../public-candidates";

const PRIVATE_PROFILE_ROW = {
  id: "cand-private-1",
  username: "gikhin",
  full_name: "Gikhin Gopinath",
  email: "mggikhin@gmail.com",
  visibility: "private",
  is_public: false,
  headline: "Product Designer",
  location: "Bengaluru",
  summary: "",
  skills: ["Figma"],
  experiences: [],
  educations: [],
  projects: [],
  categories: [],
  target_roles: [],
  target_locations: [],
  work_modes: [],
  custom_links: [],
};

function createSupabaseMock(approvedRows: Array<{ id: string }>) {
  return {
    from: vi.fn((table: string) => {
      if (table === "profiles") {
        return {
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              maybeSingle: vi.fn().mockResolvedValue({
                data: PRIVATE_PROFILE_ROW,
                error: null,
              }),
            }),
            ilike: vi.fn().mockReturnValue({
              maybeSingle: vi.fn().mockResolvedValue({
                data: PRIVATE_PROFILE_ROW,
                error: null,
              }),
            }),
          }),
        };
      }

      if (table === "candidate_access_requests") {
        return {
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                eq: vi.fn().mockReturnValue({
                  limit: vi.fn().mockResolvedValue({
                    data: approvedRows,
                    error: null,
                  }),
                }),
              }),
            }),
          }),
        };
      }

      throw new Error(`Unexpected table: ${table}`);
    }),
  };
}

describe("public-candidates private visibility with approved access", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns null for anonymous visitors viewing a private profile", async () => {
    (getServiceSupabase as ReturnType<typeof vi.fn>).mockReturnValue(
      createSupabaseMock([])
    );

    const res = await getPublicCandidateById("cand-private-1", null);
    expect(res).toBeNull();
  });

  it("returns null for a signed-in viewer without an approved request", async () => {
    (getServiceSupabase as ReturnType<typeof vi.fn>).mockReturnValue(
      createSupabaseMock([])
    );

    const res = await getPublicCandidateById("cand-private-1", "recruiter-1");
    expect(res).toBeNull();
  });

  it("returns the candidate view for a signed-in viewer with an approved request", async () => {
    (getServiceSupabase as ReturnType<typeof vi.fn>).mockReturnValue(
      createSupabaseMock([{ id: "req-1" }])
    );

    const res = await getPublicCandidateById("cand-private-1", "recruiter-1");
    expect(res).not.toBeNull();
    expect(res?.id).toBe("cand-private-1");
    expect(res?.fullName).toBe("Gikhin Gopinath");
    expect(res?.visibility).toBe("private");
    expect(res?.isListedOnTalents).toBe(false);
  });

  it("allows an approved viewer to access a private profile by username too", async () => {
    (getServiceSupabase as ReturnType<typeof vi.fn>).mockReturnValue(
      createSupabaseMock([{ id: "req-1" }])
    );

    const res = await getPublicCandidateByUsername("gikhin", "recruiter-1");
    expect(res).not.toBeNull();
    expect(res?.id).toBe("cand-private-1");
  });

  it("returns the candidate view for the profile owner", async () => {
    (getServiceSupabase as ReturnType<typeof vi.fn>).mockReturnValue(
      createSupabaseMock([])
    );

    const res = await getPublicCandidateById("cand-private-1", "cand-private-1");
    expect(res).not.toBeNull();
    expect(res?.isOwner).toBe(true);
    expect(res?.isOwnerPreview).toBe(true);
  });

  it("exposes isImmediateJoiner=true for Immediate notice period without leaking raw noticePeriod", async () => {
    const mock = createSupabaseMock([]);
    mock.from = vi.fn(() => ({
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          maybeSingle: vi.fn().mockResolvedValue({
            data: {
              ...PRIVATE_PROFILE_ROW,
              visibility: "public",
              is_public: true,
              notice_period: "Immediate",
            },
            error: null,
          }),
        }),
      }),
    }));
    (getServiceSupabase as ReturnType<typeof vi.fn>).mockReturnValue(mock);

    const res = await getPublicCandidateById("cand-private-1", null);
    expect(res).not.toBeNull();
    expect(res?.isImmediateJoiner).toBe(true);
    expect("noticePeriod" in (res ?? {})).toBe(false);
  });

  it("exposes isImmediateJoiner=false for employed notice periods like 60 days", async () => {
    const mock = createSupabaseMock([]);
    mock.from = vi.fn(() => ({
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          maybeSingle: vi.fn().mockResolvedValue({
            data: {
              ...PRIVATE_PROFILE_ROW,
              visibility: "public",
              is_public: true,
              notice_period: "60 days",
            },
            error: null,
          }),
        }),
      }),
    }));
    (getServiceSupabase as ReturnType<typeof vi.fn>).mockReturnValue(mock);

    const res = await getPublicCandidateById("cand-private-1", null);
    expect(res).not.toBeNull();
    expect(res?.isImmediateJoiner).toBe(false);
    expect("noticePeriod" in (res ?? {})).toBe(false);
  });

  it("respects show_immediate_badge=false even when notice_period is Immediate", async () => {
    const mock = createSupabaseMock([]);
    mock.from = vi.fn(() => ({
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          maybeSingle: vi.fn().mockResolvedValue({
            data: {
              ...PRIVATE_PROFILE_ROW,
              visibility: "public",
              is_public: true,
              notice_period: "Immediate",
              show_immediate_badge: false,
            },
            error: null,
          }),
        }),
      }),
    }));
    (getServiceSupabase as ReturnType<typeof vi.fn>).mockReturnValue(mock);

    const res = await getPublicCandidateById("cand-private-1", null);
    expect(res).not.toBeNull();
    expect(res?.isImmediateJoiner).toBe(false);
  });

  it("returns status='private' for lookup on a private profile without approved access", async () => {
    (getServiceSupabase as ReturnType<typeof vi.fn>).mockReturnValue(
      createSupabaseMock([])
    );

    const byId = await getPublicCandidateLookupById("cand-private-1", null);
    expect(byId).toEqual({ status: "private" });

    const byUsername = await getPublicCandidateLookupByUsername("gikhin", "recruiter-1");
    expect(byUsername).toEqual({ status: "private" });
  });

  it("returns status='not_found' for lookup when profile does not exist", async () => {
    const mock = createSupabaseMock([]);
    mock.from = vi.fn(() => ({
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
        }),
      }),
    }));
    (getServiceSupabase as ReturnType<typeof vi.fn>).mockReturnValue({
      ...mock,
      auth: {
        admin: {
          getUserById: vi.fn().mockResolvedValue({ data: { user: null } }),
        },
      },
    });

    const res = await getPublicCandidateLookupById("missing-id", null);
    expect(res).toEqual({ status: "not_found" });
  });
});
