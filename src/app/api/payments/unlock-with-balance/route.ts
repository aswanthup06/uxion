// src/app/api/payments/unlock-with-balance/route.ts
// Allows authenticated users to redeem ₹5 of referral balance to unlock employer contact details

import { NextRequest, NextResponse } from "next/server";
import { createServerAuthClient } from "@/lib/supabase/server";
import { redeemReferralBalanceForJobUnlock } from "@/lib/referral/referral-service";
import { serverErrorResponse } from "@/lib/api/error-response";

export async function POST(req: NextRequest) {
  try {
    const authClient = await createServerAuthClient();
    const {
      data: { user },
      error: authError,
    } = await authClient.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Unauthorized. Please log in to unlock job details." },
        { status: 401 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const { jobId } = body;

    if (!jobId || typeof jobId !== "string") {
      return NextResponse.json(
        { error: "A valid jobId is required." },
        { status: 400 }
      );
    }

    const origin = req.nextUrl.origin || "https://www.zenoway.online";
    const result = await redeemReferralBalanceForJobUnlock(
      user.id,
      jobId.trim(),
      origin
    );

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || "Unable to unlock job with referral balance." },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        alreadyUnlocked: result.alreadyUnlocked || false,
        email: result.email,
        remainingBalance: result.remainingBalance,
        message: result.alreadyUnlocked
          ? "Job details are already unlocked!"
          : "Successfully unlocked using ₹5 of your referral balance!",
      },
      { status: 200 }
    );
  } catch (error: unknown) {
    return serverErrorResponse(
      "POST /api/payments/unlock-with-balance",
      error,
      "Unable to unlock job details right now. Please try again."
    );
  }
}
