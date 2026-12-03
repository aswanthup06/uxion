import { NextResponse } from "next/server";
import { createServerAuthClient, getServiceSupabase } from "@/lib/supabase/server";
import { getJobById } from "@/lib/supabase/jobs";
import {
  getRazorpayClient,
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
    const jobId = typeof body?.jobId === "string" ? body.jobId.trim() : "";
    const orderId = typeof body?.orderId === "string" ? body.orderId.trim() : "";
    const paymentId = typeof body?.paymentId === "string" ? body.paymentId.trim() : "";
    const signature = typeof body?.signature === "string" ? body.signature.trim() : "";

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

    // 1. Verify cryptographic HMAC-SHA256 signature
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

    // 2. Verify order ownership, payment status, and paid amount directly with Razorpay
    const razorpay = getRazorpayClient();
    const [order, payment] = await Promise.all([
      razorpay.orders.fetch(orderId),
      razorpay.payments.fetch(paymentId),
    ]);

    const orderNotes = (order?.notes || {}) as Record<string, unknown>;
    const noteUserId = typeof orderNotes.userId === "string" ? orderNotes.userId : "";
    const noteJobId = typeof orderNotes.jobId === "string" ? orderNotes.jobId : "";

    if (!order || noteUserId !== user.id || noteJobId !== job.id) {
      return NextResponse.json(
        { error: "Payment order does not match this user or job listing." },
        { status: 403 }
      );
    }

    if (
      !payment ||
      payment.order_id !== orderId ||
      (payment.status !== "captured" && payment.status !== "authorized") ||
      Number(payment.amount) !== UNLOCK_PRICE_PAISE ||
      String(payment.currency || "").toUpperCase() !== "INR"
    ) {
      return NextResponse.json(
        { error: "Payment is not captured or amount does not match ₹5 INR." },
        { status: 400 }
      );
    }

    // Auto-capture authorized-only payments if needed
    if (payment.status === "authorized") {
      try {
        await razorpay.payments.capture(paymentId, UNLOCK_PRICE_PAISE, "INR");
      } catch (captureErr) {
        console.error("Failed to capture authorized Razorpay payment:", captureErr);
        return NextResponse.json(
          { error: "Payment could not be captured. Please try again." },
          { status: 402 }
        );
      }
    }

    const serviceSupabase = getServiceSupabase();

    // 3. Prevent replaying the same Razorpay payment ID across different jobs/users
    const { data: existingPaymentRow } = await serviceSupabase
      .from("unlocked_job_emails")
      .select("user_id, job_id")
      .eq("razorpay_payment_id", paymentId)
      .maybeSingle();

    if (
      existingPaymentRow &&
      (existingPaymentRow.user_id !== user.id || existingPaymentRow.job_id !== job.id)
    ) {
      return NextResponse.json(
        { error: "This payment has already been used for another unlock." },
        { status: 409 }
      );
    }

    // 4. Record the verified unlock in Supabase and fail loudly if persistence fails
    const { error: upsertErr } = await serviceSupabase
      .from("unlocked_job_emails")
      .upsert(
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

    if (upsertErr) {
      console.error("Failed to persist unlock record in DB:", upsertErr);
      return NextResponse.json(
        { error: "Failed to record unlock confirmation. Please retry verification." },
        { status: 500 }
      );
    }

    // 5. Process Referral Program attribution if referral code is present
    try {
      let refCode = typeof body?.referralCode === "string" ? body.referralCode.trim() : null;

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
