import { NextRequest, NextResponse } from "next/server";
import { createServerAuthClient, getServiceSupabase } from "@/lib/supabase/server";
import { serverErrorResponse } from "@/lib/api/error-response";
import { normalizeHttpUrl } from "@/lib/validation/url";

export async function POST(request: NextRequest) {
  try {
    let userId: string | null = null;
    let email: string | null = null;
    let fullName: string = "Candidate";
    let avatarUrl: string = "";

    // 1. Authenticate user from session cookies
    try {
      const supabase = await createServerAuthClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        userId = user.id;
        email = user.email || null;
        fullName =
          user.user_metadata?.full_name ||
          user.user_metadata?.name ||
          user.email?.split("@")[0] ||
          "Candidate";
        avatarUrl =
          user.user_metadata?.avatar_url ||
          user.user_metadata?.picture ||
          "";
      }
    } catch {
      // Cookies not yet established or SSR client error
    }

    // 2. Alternatively authenticate via verified Bearer token
    if (!userId) {
      const authHeader = request.headers.get("authorization");
      if (authHeader?.startsWith("Bearer ")) {
        try {
          const token = authHeader.replace(/^Bearer\s+/i, "").trim();
          const service = getServiceSupabase();
          const {
            data: { user },
          } = await service.auth.getUser(token);
          if (user) {
            userId = user.id;
            email = user.email || null;
            fullName =
              user.user_metadata?.full_name ||
              user.user_metadata?.name ||
              user.email?.split("@")[0] ||
              "Candidate";
            avatarUrl =
              user.user_metadata?.avatar_url ||
              user.user_metadata?.picture ||
              "";
          }
        } catch {
          // Token invalid
        }
      }
    }

    // Strictly reject unauthenticated requests to prevent IDOR / arbitrary profile overwrite
    if (!userId || !email) {
      return NextResponse.json(
        { error: "Unauthorized. Valid user authentication session is required." },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => ({}));
    if (!avatarUrl && typeof body?.avatar_url === "string") {
      const safeAvatar = normalizeHttpUrl(body.avatar_url, 500);
      if (safeAvatar) {
        avatarUrl = safeAvatar;
      }
    }
    if ((!fullName || fullName === "Candidate") && typeof body?.full_name === "string" && body.full_name) {
      fullName = body.full_name;
    }

    const serviceSupabase = getServiceSupabase();

    // Preserve user's custom-edited name and uploaded avatar if already set in profiles
    const { data: existingProfile } = await serviceSupabase
      .from("profiles")
      .select("full_name, avatar_url")
      .eq("id", userId)
      .maybeSingle();

    const preservedName =
      existingProfile?.full_name?.trim() && existingProfile.full_name.trim() !== "Candidate"
        ? existingProfile.full_name.trim()
        : fullName;

    const preservedAvatar = existingProfile?.avatar_url?.trim()
      ? existingProfile.avatar_url.trim()
      : avatarUrl;

    const { error: upsertError } = await serviceSupabase.from("profiles").upsert(
      {
        id: userId,
        email: email,
        full_name: preservedName.slice(0, 100),
        avatar_url: preservedAvatar.slice(0, 500),
        role: "candidate",
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id", ignoreDuplicates: false }
    );

    if (upsertError) {
      return serverErrorResponse(
        "POST /api/auth/sync-profile (upsert)",
        upsertError,
        "Unable to sync your profile right now. Please try again."
      );
    }

    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    return serverErrorResponse(
      "POST /api/auth/sync-profile",
      err,
      "Unable to sync your profile right now. Please try again."
    );
  }
}
