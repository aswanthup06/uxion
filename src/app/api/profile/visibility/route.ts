import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { createServerAuthClient, getServiceSupabase } from "@/lib/supabase/server";
import { serverErrorResponse } from "@/lib/api/error-response";
import type { ProfileVisibilityMode } from "@/lib/validation/visibility";

export const dynamic = "force-dynamic";

const VALID_VISIBILITY_MODES = new Set<ProfileVisibilityMode>([
  "public",
  "unlisted",
  "private",
]);

/**
 * POST /api/profile/visibility
 * Allows a candidate to set 3-state visibility:
 * - "public": Listed in Talents directory & accessible via link
 * - "unlisted": Hidden from Talents directory; accessible via direct resume/profile link
 * - "private": Locked; only visible to the profile owner
 */
export async function POST(req: NextRequest) {
  try {
    let user: {
      id: string;
      email?: string;
      user_metadata?: Record<string, unknown>;
    } | null = null;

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
        { error: "Unauthorized. Please sign in to update profile visibility." },
        { status: 401 }
      );
    }

    const body = await req.json().catch(() => null);
    let targetVisibility: ProfileVisibilityMode | null = null;

    if (body && typeof body.visibility === "string" && VALID_VISIBILITY_MODES.has(body.visibility as ProfileVisibilityMode)) {
      targetVisibility = body.visibility as ProfileVisibilityMode;
    } else if (body && typeof body.isPublic === "boolean") {
      targetVisibility = body.isPublic ? "public" : "unlisted";
    }

    if (!targetVisibility) {
      return NextResponse.json(
        {
          error:
            "Invalid request payload. Expected { visibility: 'public' | 'unlisted' | 'private' }.",
        },
        { status: 400 }
      );
    }

    const targetPublic = targetVisibility === "public";
    const serviceSupabase = getServiceSupabase();

    let { error: updateError } = await serviceSupabase
      .from("profiles")
      .update({
        is_public: targetPublic,
        visibility: targetVisibility,
        updated_at: new Date().toISOString(),
      })
      .eq("id", user.id);

    // Backwards-compatible fallback if the `visibility` column migration is pending
    if (updateError && updateError.message.includes("visibility")) {
      const retry = await serviceSupabase
        .from("profiles")
        .update({
          is_public: targetPublic,
          updated_at: new Date().toISOString(),
        })
        .eq("id", user.id);
      updateError = retry.error;
    }

    if (updateError && !updateError.message.includes("column")) {
      return serverErrorResponse(
        "POST /api/profile/visibility (update)",
        updateError,
        "Unable to update profile visibility right now."
      );
    }

    // Keep auth user_metadata synced as fallback
    try {
      await serviceSupabase.auth.admin.updateUserById(user.id, {
        user_metadata: {
          ...(user.user_metadata || {}),
          is_public: targetPublic,
          visibility: targetVisibility,
        },
      });
    } catch (metaErr) {
      console.warn("Could not sync visibility to user_metadata:", metaErr);
    }

    revalidateTag("public-directory-talents", { expire: 0 });
    return NextResponse.json({
      success: true,
      isPublic: targetPublic,
      visibility: targetVisibility,
    });
  } catch (err: unknown) {
    return serverErrorResponse(
      "POST /api/profile/visibility",
      err,
      "Failed to update profile visibility."
    );
  }
}
