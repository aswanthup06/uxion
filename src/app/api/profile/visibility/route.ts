import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { createServerAuthClient, getServiceSupabase } from "@/lib/supabase/server";
import { serverErrorResponse } from "@/lib/api/error-response";

export const dynamic = "force-dynamic";

/**
 * POST /api/profile/visibility
 * Allows a candidate to toggle `is_public` on the Talents directory.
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
    if (!body || typeof body.isPublic !== "boolean") {
      return NextResponse.json(
        { error: "Invalid request payload. Expected { isPublic: boolean }." },
        { status: 400 }
      );
    }

    const targetPublic = body.isPublic;
    const serviceSupabase = getServiceSupabase();

    const { error: updateError } = await serviceSupabase
      .from("profiles")
      .update({
        is_public: targetPublic,
        updated_at: new Date().toISOString(),
      })
      .eq("id", user.id);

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
        },
      });
    } catch (metaErr) {
      console.warn("Could not sync is_public to user_metadata:", metaErr);
    }

    revalidateTag("public-directory-talents", { expire: 0 });
    return NextResponse.json({ success: true, isPublic: targetPublic });
  } catch (err: unknown) {
    return serverErrorResponse(
      "POST /api/profile/visibility",
      err,
      "Failed to update profile visibility."
    );
  }
}
