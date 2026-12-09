// src/app/api/referral/payout/route.ts
// Handles monthly payout requests (minimum ₹500 threshold, validated Indian UPI ID)

import { NextRequest, NextResponse } from "next/server";
import { createServerAuthClient } from "@/lib/supabase/server";
import { requestPayout } from "@/lib/referral/referral-service";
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
        { error: "Unauthorized. Please sign in to request a payout." },
        { status: 401 }
      );
    }

    const rawText = await req.text();
    if (Buffer.byteLength(rawText, "utf8") > 16 * 1024) {
      return NextResponse.json(
        { error: "Request payload exceeds maximum size." },
        { status: 413 }
      );
    }
    const body = (() => {
      try {
        return JSON.parse(rawText);
      } catch {
        return {};
      }
    })();
    const upiId = body?.upiId;

    if (!upiId || typeof upiId !== "string") {
      return NextResponse.json(
        { error: "A valid Indian UPI ID is required (e.g. name@oksbi, phone@paytm)." },
        { status: 400 }
      );
    }

    const origin = req.nextUrl.origin || "https://www.zenoway.online";
    const result = await requestPayout(user.id, upiId, origin);

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || "Unable to request payout." },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: "Payout request submitted successfully. Payouts are reconciled and settled monthly via UPI.",
        payoutId: result.payoutId,
      },
      { status: 200 }
    );
  } catch (error: unknown) {
    return serverErrorResponse(
      "POST /api/referral/payout",
      error,
      "Unable to submit your payout request right now. Please try again."
    );
  }
}
