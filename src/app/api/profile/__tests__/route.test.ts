import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mockGetUser = vi.fn();
const mockUpsert = vi.fn();
const mockUpdateUserById = vi.fn();
const mockRevalidateTag = vi.fn();
const mockRevalidatePath = vi.fn();

vi.mock("next/cache", () => ({
  revalidateTag: (...args: unknown[]) => mockRevalidateTag(...args),
  revalidatePath: (...args: unknown[]) => mockRevalidatePath(...args),
}));

vi.mock("@/lib/supabase/server", () => ({
  createServerAuthClient: vi.fn().mockResolvedValue({
    auth: {
      getUser: (...args: unknown[]) => mockGetUser(...args),
    },
  }),
  getServiceSupabase: vi.fn().mockReturnValue({
    from: vi.fn().mockReturnValue({
      upsert: (...args: unknown[]) => mockUpsert(...args),
    }),
    auth: {
      admin: {
        updateUserById: (...args: unknown[]) => mockUpdateUserById(...args),
      },
    },
  }),
}));

import { PUT } from "../route";

function makeReq(body: unknown): NextRequest {
  return {
    headers: new Headers(),
    text: async () => JSON.stringify(body),
  } as unknown as NextRequest;
}

describe("PUT /api/profile", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetUser.mockResolvedValue({
      data: { user: { id: "user-1", email: "user@example.com", user_metadata: {} } },
      error: null,
    });
    mockUpsert.mockResolvedValue({ error: null });
    mockUpdateUserById.mockResolvedValue({ error: null });
  });

  it("persists manual experience_years override to profiles and metadata and revalidates directory", async () => {
    const res = await PUT(makeReq({ experience_years: 3 }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ success: true });

    expect(mockUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        id: "user-1",
        experience_years: 3,
      }),
      { onConflict: "id" }
    );
    expect(mockUpdateUserById).toHaveBeenCalledWith("user-1", {
      user_metadata: expect.objectContaining({
        experience_years: 3,
      }),
    });
    expect(mockRevalidateTag).toHaveBeenCalledWith("public-directory-talents", {
      expire: 0,
    });
    expect(mockRevalidatePath).toHaveBeenCalledWith("/candidates");
  });

  it("strips missing optional columns and still syncs experience_years to auth metadata", async () => {
    mockUpsert
      .mockResolvedValueOnce({
        error: { message: "column experience_years of relation profiles does not exist" },
      })
      .mockResolvedValueOnce({ error: null });

    const res = await PUT(makeReq({ full_name: "Aarav Sharma", experience_years: 3 }));
    expect(res.status).toBe(200);
    expect(mockUpsert).toHaveBeenCalledTimes(2);
    expect(mockUpdateUserById).toHaveBeenCalledWith("user-1", {
      user_metadata: expect.objectContaining({
        experience_years: 3,
      }),
    });
  });
});
