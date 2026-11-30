// src/app/api/referral/me/route.ts
// Returns live metrics, referral code, and payout status for the authenticated partner.

import { NextRequest, NextResponse } from "next/server";
import { createServerAuthClient } from "@/lib/supabase/server";
import { getPartnerDashboardData } from "@/lib/referral/referral-service";
import { serverErrorResponse } from "@/lib/api/error-response";

export async function GET(req: NextRequest) {
  try {
    const authClient = await createServerAuthClient();
    const {
      data: { user },
      error: authError,
    } = await authClient.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Unauthorized. Please sign in to view referral earnings." },
        { status: 401 }
      );
    }

    const origin = req.nextUrl.origin || "https://www.zenoway.online";
    const data = await getPartnerDashboardData(user.id, origin);

    return NextResponse.json({ success: true, data }, { status: 200 });
  } catch (error: unknown) {
    return serverErrorResponse(
      "GET /api/referral/me",
      error,
      "Unable to load referral details right now. Please try again."
    );
  }
}
