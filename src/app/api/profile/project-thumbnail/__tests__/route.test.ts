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
      getBucket: vi.fn().mockResolvedValue({ data: { id: "project-thumbnails" }, error: null }),
      createBucket: vi.fn().mockResolvedValue({ error: null }),
      from: vi.fn().mockReturnValue({
        upload: (...args: unknown[]) => mockUpload(...args),
        getPublicUrl: vi.fn().mockReturnValue({
          data: {
            publicUrl:
              "https://example.supabase.co/storage/v1/object/public/project-thumbnails/user-1/proj_1.webp",
          },
        }),
      }),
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

function makeThumbnailRequest(file: File): NextRequest {
  const formData = new FormData();
  formData.append("thumbnail", file);
  formData.append("projectId", "proj_1");
  return {
    headers: new Headers(),
    formData: async () => formData,
  } as unknown as NextRequest;
}

describe("POST /api/profile/project-thumbnail", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetUser.mockResolvedValue({
      data: { user: { id: "user-1" } },
      error: null,
    });
    mockModerateAvatarImage.mockResolvedValue({ isSafe: true });
    mockUpload.mockResolvedValue({ error: null });
  });

  it("rejects HTML payloads spoofed as image/webp before moderation or upload", async () => {
    const spoofed = new File(["<html><script>alert(1)</script></html>"], "thumb.webp", {
      type: "image/webp",
    });

    const res = await POST(makeThumbnailRequest(spoofed));
    expect(res.status).toBe(400);
    expect(mockModerateAvatarImage).not.toHaveBeenCalled();
    expect(mockUpload).not.toHaveBeenCalled();
  });

  it("uploads valid WebP thumbnails with verified contentType", async () => {
    const valid = new File([VALID_WEBP], "thumb.webp", { type: "image/webp" });

    const res = await POST(makeThumbnailRequest(valid));
    expect(res.status).toBe(200);
    expect(mockModerateAvatarImage).toHaveBeenCalledWith(expect.any(Buffer), "image/webp");
    expect(mockUpload).toHaveBeenCalledWith(
      "user-1/proj_1.webp",
      expect.any(Buffer),
      expect.objectContaining({ contentType: "image/webp", upsert: true })
    );
  });
});
