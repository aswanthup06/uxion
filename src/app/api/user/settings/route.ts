import { NextRequest, NextResponse } from "next/server";
import { createServerAuthClient, getServiceSupabase } from "@/lib/supabase/server";
import { isValidUpiId } from "@/lib/referral/constants";
import { serverErrorResponse } from "@/lib/api/error-response";
import { resolveProfileVisibility, type ProfileVisibilityMode } from "@/lib/validation/visibility";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const authClient = await createServerAuthClient();
    const {
      data: { user },
      error: authError,
    } = await authClient.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Unauthorized. Please sign in." },
        { status: 401 }
      );
    }

    const serviceSupabase = getServiceSupabase();

    // 1. Fetch partner record for saved UPI ID
    const { data: partner } = await serviceSupabase
      .from("referral_partners")
      .select("upi_id")
      .eq("id", user.id)
      .maybeSingle();

    // 2. Fetch profile visibility (default to public)
    const visibility = resolveProfileVisibility(
      user.user_metadata?.visibility,
      user.user_metadata?.is_public
    );
    const isPublic = visibility === "public";
    const upiId = partner?.upi_id || user.user_metadata?.payout_upi_id || "";

    return NextResponse.json({
      success: true,
      settings: {
        isPublic,
        visibility,
        upiId,
        email: user.email,
      },
    });
  } catch (error: unknown) {
    return serverErrorResponse(
      "GET /api/user/settings",
      error,
      "Unable to load your settings right now. Please try again."
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const authClient = await createServerAuthClient();
    const {
      data: { user },
      error: authError,
    } = await authClient.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Unauthorized. Please sign in." },
        { status: 401 }
      );
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
    }
    const { isPublic, visibility, upiId } = body as {
      isPublic?: unknown;
      visibility?: unknown;
      upiId?: unknown;
    };
    const serviceSupabase = getServiceSupabase();

    const userMetadataUpdates: Record<string, unknown> = {};

    // 1. Handle visibility update
    const nextVisibility: ProfileVisibilityMode | null =
      visibility === "public" || visibility === "unlisted" || visibility === "private"
        ? visibility
        : typeof isPublic === "boolean"
          ? isPublic
            ? "public"
            : "unlisted"
          : null;

    if (nextVisibility) {
      const nextIsPublic = nextVisibility === "public";
      userMetadataUpdates.is_public = nextIsPublic;
      userMetadataUpdates.visibility = nextVisibility;

      // Attempt update to profiles table if column exists
      try {
        const { error: visErr } = await serviceSupabase
          .from("profiles")
          .update({
            is_public: nextIsPublic,
            visibility: nextVisibility,
            updated_at: new Date().toISOString(),
          })
          .eq("id", user.id);
        if (visErr && visErr.message.includes("visibility")) {
          await serviceSupabase
            .from("profiles")
            .update({ is_public: nextIsPublic, updated_at: new Date().toISOString() })
            .eq("id", user.id);
        }
      } catch {
        // If column is not present, user_metadata holds the truth
      }
    }

    // 2. Handle UPI ID update
    const trimmedUpi = typeof upiId === "string" ? upiId.trim() : undefined;
    if (trimmedUpi !== undefined) {
      if (trimmedUpi.length > 0 && !isValidUpiId(trimmedUpi)) {
        return NextResponse.json(
          { error: "Please enter a valid Indian UPI ID (e.g. name@okhdfcbank or 9876543210@paytm)." },
          { status: 400 }
        );
      }

      userMetadataUpdates.payout_upi_id = trimmedUpi || null;

      // Ensure partner record exists or update it
      const { data: partner } = await serviceSupabase
        .from("referral_partners")
        .select("id")
        .eq("id", user.id)
        .maybeSingle();

      if (partner) {
        await serviceSupabase
          .from("referral_partners")
          .update({
            upi_id: trimmedUpi || null,
            updated_at: new Date().toISOString(),
          })
          .eq("id", user.id);
      }
    }

    // Sync to Supabase auth user_metadata
    if (Object.keys(userMetadataUpdates).length > 0) {
      const { error: metadataError } = await authClient.auth.updateUser({
        data: userMetadataUpdates,
      });
      if (metadataError) {
        return serverErrorResponse(
          "POST /api/user/settings (updateUser)",
          metadataError,
          "Unable to save your settings right now. Please try again."
        );
      }
    }

    return NextResponse.json({
      success: true,
      message: "Settings updated successfully.",
      settings: {
        isPublic: typeof isPublic === "boolean" ? isPublic : user.user_metadata?.is_public !== false,
        upiId: trimmedUpi !== undefined ? trimmedUpi : (user.user_metadata?.payout_upi_id || ""),
      },
    });
  } catch (error: unknown) {
    return serverErrorResponse(
      "POST /api/user/settings",
      error,
      "Unable to save your settings right now. Please try again."
    );
  }
}
