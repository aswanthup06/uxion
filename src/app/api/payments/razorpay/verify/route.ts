import { NextResponse } from "next/server";
import { createServerAuthClient, getServiceSupabase } from "@/lib/supabase/server";
import { getJobById } from "@/lib/supabase/jobs";
import {
  verifyRazorpaySignature,
  UNLOCK_PRICE_PAISE,
} from "@/lib/payments/razorpay";
import { recordReferralConversion } from "@/lib/referral/referral-service";
import { REFERRAL_COOKIE_NAME } from "@/lib/referral/constants";

export async function POST(req: Request) {
  try {
    const authClient = await createServerAuthClient();
    const {
      data: { user },
      error: authError,
    } = await authClient.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Please log in to complete verification." },
        { status: 401 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const { jobId, orderId, paymentId, signature } = body;

    if (!jobId || !orderId || !paymentId || !signature) {
      return NextResponse.json(
        { error: "Missing required payment verification details." },
        { status: 400 }
      );
    }

    const job = await getJobById(jobId);
    if (!job) {
      return NextResponse.json(
        { error: "Job opportunity not found." },
        { status: 404 }
      );
    }

    // Verify cryptographic HMAC-SHA256 signature
    const isValidSignature = verifyRazorpaySignature({
      orderId,
      paymentId,
      signature,
    });

    if (!isValidSignature) {
      return NextResponse.json(
        { error: "Payment verification failed. Invalid signature received." },
        { status: 400 }
      );
    }

    // Record the verified unlock in Supabase
    try {
      const serviceSupabase = getServiceSupabase();
      await serviceSupabase.from("unlocked_job_emails").upsert(
        {
          user_id: user.id,
          job_id: job.id,
          amount: UNLOCK_PRICE_PAISE,
          currency: "INR",
          razorpay_order_id: orderId,
          razorpay_payment_id: paymentId,
          razorpay_signature: signature,
          status: "paid",
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id,job_id" }
      );
    } catch (dbErr) {
      console.error("Failed to persist unlock record in DB:", dbErr);
    }

    // Process Referral Program attribution if referral code is present
    try {
      // 1. Check body for referralCode
      let refCode = typeof body?.referralCode === "string" ? body.referralCode.trim() : null;

      // 2. Fallback to cookie
      if (!refCode) {
        const cookieHeader = req.headers.get("cookie") || "";
        const match = cookieHeader.match(
          new RegExp(`(?:^|; )${REFERRAL_COOKIE_NAME}=([^;]*)`)
        );
        if (match && match[1]) {
          refCode = decodeURIComponent(match[1]).trim();
        }
      }

      if (refCode) {
        const refResult = await recordReferralConversion({
          referralCode: refCode,
          applicantUserId: user.id,
          jobId: job.id,
          razorpayPaymentId: paymentId,
          unlockAmountPaise: UNLOCK_PRICE_PAISE,
        });

        if (!refResult.success) {
          console.info(`[Referral] Unlock not credited: ${refResult.reason}`);
        } else {
          console.info(`[Referral] Credited unlock to partner via code: ${refCode}`);
        }
      }
    } catch (refErr) {
      console.warn("Non-blocking referral attribution error:", refErr);
    }

    // Return the unmasked email securely
    return NextResponse.json({
      success: true,
      isUnlocked: true,
      email: (job.mail || "").trim(),
    });
  } catch (error: unknown) {
    console.error("Payment verification error:", error);
    const message =
      error instanceof Error
        ? error.message
        : "An unexpected error occurred while verifying your payment.";
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}
