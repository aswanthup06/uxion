import { NextRequest, NextResponse } from "next/server";
import { createServerAuthClient, getServiceSupabase } from "@/lib/supabase/server";
import { isValidUpiId } from "@/lib/referral/constants";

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

    // 2. Fetch profile visibility (default to true if not explicitly false)
    const isPublic = user.user_metadata?.is_public !== false;
    const upiId = partner?.upi_id || user.user_metadata?.payout_upi_id || "";

    return NextResponse.json({
      success: true,
      settings: {
        isPublic,
        upiId,
        email: user.email,
      },
    });
  } catch (error: unknown) {
    console.error("Error fetching user settings:", error);
    const message = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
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

    const body = await req.json();
    const { isPublic, upiId } = body;
    const serviceSupabase = getServiceSupabase();

    const userMetadataUpdates: Record<string, unknown> = {};

    // 1. Handle isPublic visibility update
    if (typeof isPublic === "boolean") {
      userMetadataUpdates.is_public = isPublic;

      // Attempt update to profiles table if column exists
      try {
        await serviceSupabase
          .from("profiles")
          .update({ is_public: isPublic, updated_at: new Date().toISOString() })
          .eq("id", user.id);
      } catch {
        // If column is not present, user_metadata holds the truth
      }
    }

    // 2. Handle UPI ID update
    let trimmedUpi = typeof upiId === "string" ? upiId.trim() : undefined;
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
      await authClient.auth.updateUser({
        data: userMetadataUpdates,
      });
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
    console.error("Error updating user settings:", error);
    const message = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
