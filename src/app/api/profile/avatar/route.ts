import { NextRequest, NextResponse } from "next/server";
import { createServerAuthClient, getServiceSupabase } from "@/lib/supabase/server";
import { moderateAvatarImage } from "@/lib/safety/image-moderation";
import { serverErrorResponse } from "@/lib/api/error-response";
import {
  ALLOWED_IMAGE_MIME_TYPES,
  validateImageUpload,
} from "@/lib/validation/image";

export const dynamic = "force-dynamic";

const AVATARS_BUCKET = "avatars";

/**
 * Ensures the avatars bucket exists and is public.
 */
async function ensureAvatarsBucket(serviceSupabase: any) {
  try {
    const { data: bucket, error } = await serviceSupabase.storage.getBucket(AVATARS_BUCKET);
    if (!bucket || error) {
      await serviceSupabase.storage.createBucket(AVATARS_BUCKET, {
        public: true,
        fileSizeLimit: 2097152, // 2MB limit
        allowedMimeTypes: [...ALLOWED_IMAGE_MIME_TYPES],
      });
    }
  } catch (err) {
    console.warn("Could not check/create avatars bucket:", err);
  }
}

/**
 * POST /api/profile/avatar
 * Uploads an avatar image for the authenticated candidate and persists it.
 */
export async function POST(req: NextRequest) {
  try {
    // 1. Authenticate user
    let user: any = null;

    // A. Check session cookie
    try {
      const authSupabase = await createServerAuthClient();
      const { data, error } = await authSupabase.auth.getUser();
      if (!error && data?.user) {
        user = data.user;
      }
    } catch {
      // ignore and try auth header
    }

    // B. Check Authorization header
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
        { error: "Unauthorized. Please sign in to update your profile photo." },
        { status: 401 }
      );
    }

    // 2. Parse uploaded file from formData
    const formData = await req.formData();
    const file = formData.get("avatar") as File | null;

    if (!file) {
      return NextResponse.json(
        { error: "No avatar image provided." },
        { status: 400 }
      );
    }

    // Max post-compression size check (1.5MB)
    if (file.size === 0 || file.size > 1572864) {
      return NextResponse.json(
        {
          error:
            file.size === 0
              ? "Uploaded image file is empty."
              : "Avatar image exceeds the size limit.",
        },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    if (buffer.length > 1572864) {
      return NextResponse.json(
        { error: "Avatar image exceeds the size limit." },
        { status: 400 }
      );
    }

    const imageValidation = validateImageUpload(buffer, file.type);
    if (!imageValidation.valid || !imageValidation.mimeType) {
      return NextResponse.json(
        {
          error:
            imageValidation.error ||
            "Unsupported image format. Please upload a WebP, JPEG, PNG, or AVIF image.",
        },
        { status: 400 }
      );
    }

    const serviceSupabase = getServiceSupabase();
    await ensureAvatarsBucket(serviceSupabase);

    // 3. Upload to Supabase Storage: avatars/${userId}.webp
    const fileName = `${user.id}.webp`;
    const mimeType = imageValidation.mimeType;

    // 3. Automated AI Safety & Moderation Check
    const moderation = await moderateAvatarImage(buffer, mimeType);
    if (!moderation.isSafe) {
      return NextResponse.json(
        {
          error:
            moderation.reason ||
            "This image was flagged by our safety system. Please upload a professional profile photo.",
          flagged: true,
          category: moderation.category,
        },
        { status: 400 }
      );
    }

    const { error: uploadError } = await serviceSupabase.storage
      .from(AVATARS_BUCKET)
      .upload(fileName, buffer, {
        contentType: mimeType,
        upsert: true,
        cacheControl: "3600",
      });

    if (uploadError) {
      return serverErrorResponse(
        "POST /api/profile/avatar (upload)",
        uploadError,
        "Unable to upload your profile photo right now. Please try again."
      );
    }

    // 4. Retrieve public URL with cache-buster
    const { data: publicData } = serviceSupabase.storage
      .from(AVATARS_BUCKET)
      .getPublicUrl(fileName);

    const publicUrl = `${publicData.publicUrl}?t=${Date.now()}`;

    // 5. Update profiles table
    const { error: profileError } = await serviceSupabase
      .from("profiles")
      .update({
        avatar_url: publicUrl,
        updated_at: new Date().toISOString(),
      })
      .eq("id", user.id);

    if (profileError) {
      console.warn("Could not update avatar_url in profiles table:", profileError);
    }

    // 6. Sync to user.user_metadata so Auth session stays up to date
    try {
      await serviceSupabase.auth.admin.updateUserById(user.id, {
        user_metadata: {
          avatar_url: publicUrl,
          picture: publicUrl,
        },
      });
    } catch (authMetaErr) {
      console.warn("Could not sync avatar_url to auth metadata:", authMetaErr);
    }

    return NextResponse.json({
      success: true,
      avatarUrl: publicUrl,
    });
  } catch (err: unknown) {
    return serverErrorResponse(
      "POST /api/profile/avatar",
      err,
      "Unable to upload your profile photo right now. Please try again."
    );
  }
}
