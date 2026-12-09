import { NextRequest, NextResponse } from "next/server";
import { createServerAuthClient, getServiceSupabase } from "@/lib/supabase/server";
import { moderateAvatarImage } from "@/lib/safety/image-moderation";
import { serverErrorResponse } from "@/lib/api/error-response";
import {
  ALLOWED_IMAGE_MIME_TYPES,
  validateImageUpload,
} from "@/lib/validation/image";

export const dynamic = "force-dynamic";

const PROJECT_THUMBNAILS_BUCKET = "project-thumbnails";
const MAX_FILE_BYTES = 2 * 1024 * 1024; // 2MB

async function ensureProjectThumbnailsBucket(
  serviceSupabase: ReturnType<typeof getServiceSupabase>
) {
  try {
    const { data: bucket, error } = await serviceSupabase.storage.getBucket(
      PROJECT_THUMBNAILS_BUCKET
    );
    if (!bucket || error) {
      await serviceSupabase.storage.createBucket(PROJECT_THUMBNAILS_BUCKET, {
        public: true,
        fileSizeLimit: MAX_FILE_BYTES,
        allowedMimeTypes: [...ALLOWED_IMAGE_MIME_TYPES],
      });
    }
  } catch (err) {
    console.warn("Could not check/create project-thumbnails bucket:", err);
  }
}

/**
 * POST /api/profile/project-thumbnail
 * Uploads a 16:10 project cover image for the authenticated candidate.
 */
export async function POST(req: NextRequest) {
  try {
    let user: { id: string } | null = null;

    try {
      const authSupabase = await createServerAuthClient();
      const { data, error } = await authSupabase.auth.getUser();
      if (!error && data?.user) {
        user = data.user;
      }
    } catch {
      // Fallback to Bearer token below
    }

    if (!user) {
      const authHeader = req.headers.get("authorization");
      if (authHeader?.startsWith("Bearer ")) {
        const token = authHeader.substring(7);
        const serviceSupabase = getServiceSupabase();
        const { data, error } = await serviceSupabase.auth.getUser(token);
        if (!error && data?.user) {
          user = data.user;
        }
      }
    }

    if (!user) {
      return NextResponse.json(
        { error: "Unauthorized. Please sign in to upload a project thumbnail." },
        { status: 401 }
      );
    }

    const formData = await req.formData();
    const file = formData.get("thumbnail") as File | null;
    const rawProjectId = formData.get("projectId");

    if (!file) {
      return NextResponse.json(
        { error: "No thumbnail image provided." },
        { status: 400 }
      );
    }

    if (file.size === 0 || file.size > MAX_FILE_BYTES) {
      return NextResponse.json(
        {
          error:
            file.size === 0
              ? "Uploaded thumbnail image is empty."
              : "Thumbnail image exceeds the 2MB size limit.",
        },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    if (buffer.length > MAX_FILE_BYTES) {
      return NextResponse.json(
        { error: "Thumbnail image exceeds the 2MB size limit." },
        { status: 400 }
      );
    }

    const imageValidation = validateImageUpload(buffer, file.type);
    if (!imageValidation.valid || !imageValidation.mimeType) {
      return NextResponse.json(
        {
          error:
            imageValidation.error ||
            "Unsupported image format. Please use WebP, JPEG, PNG, or AVIF.",
        },
        { status: 400 }
      );
    }

    const mimeType = imageValidation.mimeType;

    const safeProjectId =
      typeof rawProjectId === "string" && /^[a-zA-Z0-9_-]{1,64}$/.test(rawProjectId)
        ? rawProjectId
        : `proj_${Date.now()}`;

    const serviceSupabase = getServiceSupabase();
    await ensureProjectThumbnailsBucket(serviceSupabase);

    const moderation = await moderateAvatarImage(buffer, mimeType);
    if (!moderation.isSafe) {
      return NextResponse.json(
        {
          error:
            moderation.reason ||
            "This image was flagged by our safety system. Please upload a professional project image.",
          flagged: true,
          category: moderation.category,
        },
        { status: 400 }
      );
    }

    const ext =
      mimeType === "image/png"
        ? "png"
        : mimeType === "image/jpeg"
          ? "jpg"
          : mimeType === "image/avif"
            ? "avif"
            : "webp";
    const filePath = `${user.id}/${safeProjectId}.${ext}`;

    const { error: uploadError } = await serviceSupabase.storage
      .from(PROJECT_THUMBNAILS_BUCKET)
      .upload(filePath, buffer, {
        contentType: mimeType,
        upsert: true,
        cacheControl: "3600",
      });

    if (uploadError) {
      return serverErrorResponse(
        "POST /api/profile/project-thumbnail (upload)",
        uploadError,
        "Unable to upload project thumbnail right now. Please try again."
      );
    }

    const { data: publicData } = serviceSupabase.storage
      .from(PROJECT_THUMBNAILS_BUCKET)
      .getPublicUrl(filePath);

    return NextResponse.json({
      success: true,
      url: `${publicData.publicUrl}?t=${Date.now()}`,
    });
  } catch (err: unknown) {
    return serverErrorResponse(
      "POST /api/profile/project-thumbnail",
      err,
      "Failed to process project thumbnail."
    );
  }
}
