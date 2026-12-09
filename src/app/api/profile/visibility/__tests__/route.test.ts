import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mockGetUser = vi.fn();
const mockUpdateEq = vi.fn();
const mockUpdate = vi.fn((_payload?: unknown) => ({ eq: mockUpdateEq }));
const mockUpdateUserById = vi.fn();

vi.mock("next/cache", () => ({
  revalidateTag: vi.fn(),
  unstable_cache: <T extends (...args: unknown[]) => unknown>(fn: T) => fn,
}));

vi.mock("@/lib/supabase/server", () => ({
  createServerAuthClient: vi.fn().mockResolvedValue({
    auth: {
      getUser: (...args: unknown[]) => mockGetUser(...args),
    },
  }),
  getServiceSupabase: vi.fn().mockReturnValue({
    from: vi.fn().mockReturnValue({
      update: (payload: unknown) => mockUpdate(payload),
    }),
    auth: {
      admin: {
        updateUserById: (...args: unknown[]) => mockUpdateUserById(...args),
      },
    },
  }),
}));

import { POST } from "../route";

function makeReq(body: unknown): NextRequest {
  return {
    headers: new Headers(),
    json: async () => body,
  } as unknown as NextRequest;
}

describe("POST /api/profile/visibility (3-state visibility)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetUser.mockResolvedValue({
      data: { user: { id: "user-1", user_metadata: {} } },
      error: null,
    });
    mockUpdateEq.mockResolvedValue({ error: null });
    mockUpdateUserById.mockResolvedValue({ error: null });
  });

  it("sets public, unlisted, and private visibility modes", async () => {
    for (const [mode, expectedPublic] of [
      ["public", true],
      ["unlisted", false],
      ["private", false],
    ] as const) {
      const res = await POST(makeReq({ visibility: mode }));
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data).toEqual({
        success: true,
        isPublic: expectedPublic,
        visibility: mode,
      });
      expect(mockUpdate).toHaveBeenLastCalledWith(
        expect.objectContaining({
          is_public: expectedPublic,
          visibility: mode,
        })
      );
    }
  });

  it("maps legacy { isPublic: false } to unlisted so resume links keep working", async () => {
    const res = await POST(makeReq({ isPublic: false }));
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data).toEqual({
      success: true,
      isPublic: false,
      visibility: "unlisted",
    });
  });

  it("rejects invalid visibility values with 400", async () => {
    const res = await POST(makeReq({ visibility: "friends-only" }));
    expect(res.status).toBe(400);
    expect(mockUpdate).not.toHaveBeenCalled();
  });
});
