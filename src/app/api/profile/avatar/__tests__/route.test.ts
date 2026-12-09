import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mockGetUser = vi.fn();
const mockUpload = vi.fn();
const mockModerateAvatarImage = vi.fn();

vi.mock("@/lib/supabase/server", () => ({
  createServerAuthClient: vi.fn().mockResolvedValue({
    auth: {
      getUser: (...args: unknown[]) => mockGetUser(...args),
    },
  }),
  getServiceSupabase: vi.fn().mockReturnValue({
    storage: {
      getBucket: vi.fn().mockResolvedValue({ data: { id: "avatars" }, error: null }),
      createBucket: vi.fn().mockResolvedValue({ error: null }),
      from: vi.fn().mockReturnValue({
        upload: (...args: unknown[]) => mockUpload(...args),
        getPublicUrl: vi.fn().mockReturnValue({
          data: { publicUrl: "https://example.supabase.co/storage/v1/object/public/avatars/user-1.webp" },
        }),
      }),
    },
    from: vi.fn().mockReturnValue({
      update: vi.fn().mockReturnValue({
        eq: vi.fn().mockResolvedValue({ error: null }),
      }),
    }),
    auth: {
      admin: {
        updateUserById: vi.fn().mockResolvedValue({ error: null }),
      },
    },
  }),
}));

vi.mock("@/lib/safety/image-moderation", () => ({
  moderateAvatarImage: (...args: unknown[]) => mockModerateAvatarImage(...args),
}));

import { POST } from "../route";

const VALID_WEBP = new Uint8Array([
  0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50,
]);

function makeAvatarRequest(file: File): NextRequest {
  const formData = new FormData();
  formData.append("avatar", file);
  return {
    headers: new Headers(),
    formData: async () => formData,
  } as unknown as NextRequest;
}

describe("POST /api/profile/avatar", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetUser.mockResolvedValue({
      data: { user: { id: "user-1" } },
      error: null,
    });
    mockModerateAvatarImage.mockResolvedValue({ isSafe: true });
    mockUpload.mockResolvedValue({ error: null });
  });

  it("rejects image/svg+xml uploads before moderation or storage upload", async () => {
    const svgFile = new File(
      ['<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'],
      "avatar.svg",
      { type: "image/svg+xml" }
    );

    const res = await POST(makeAvatarRequest(svgFile));
    expect(res.status).toBe(400);
    expect(mockModerateAvatarImage).not.toHaveBeenCalled();
    expect(mockUpload).not.toHaveBeenCalled();
  });

  it("rejects HTML payloads masquerading as image/webp", async () => {
    const spoofedFile = new File(
      ["<html><body><script>alert(1)</script></body></html>"],
      "avatar.webp",
      { type: "image/webp" }
    );

    const res = await POST(makeAvatarRequest(spoofedFile));
    expect(res.status).toBe(400);
    expect(mockModerateAvatarImage).not.toHaveBeenCalled();
    expect(mockUpload).not.toHaveBeenCalled();
  });

  it("uploads valid WebP images with verified contentType", async () => {
    const validFile = new File([VALID_WEBP], "avatar.webp", { type: "image/webp" });

    const res = await POST(makeAvatarRequest(validFile));
    expect(res.status).toBe(200);
    expect(mockModerateAvatarImage).toHaveBeenCalledWith(expect.any(Buffer), "image/webp");
    expect(mockUpload).toHaveBeenCalledWith(
      "user-1.webp",
      expect.any(Buffer),
      expect.objectContaining({
        contentType: "image/webp",
        upsert: true,
      })
    );
  });
});
