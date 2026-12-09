import { NextResponse } from "next/server";
import { createServerAuthClient, getServiceSupabase } from "@/lib/supabase/server";
import { getJobById, isJobExpired } from "@/lib/supabase/jobs";
import {
  getRazorpayClient,
  isFreeEmailUnlockEnabled,
  isJobEmailUnlocked,
  UNLOCK_PRICE_PAISE,
} from "@/lib/payments/razorpay";

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const { jobId } = body;

    if (!jobId || typeof jobId !== "string") {
      return NextResponse.json(
        { error: "A valid jobId is required." },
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

    if (isJobExpired(job)) {
      return NextResponse.json(
        { error: "This job posting has expired and is no longer accepting applications." },
        { status: 400 }
      );
    }

    if (!job.mail || !job.mail.trim()) {
      return NextResponse.json(
        { error: "This job opportunity has no direct recruitment email to unlock." },
        { status: 400 }
      );
    }

    // Attempt to get user session if available
    let currentUser: { id: string; email?: string; user_metadata?: Record<string, unknown> } | null = null;
    try {
      const authClient = await createServerAuthClient();
      const { data } = await authClient.auth.getUser();
      currentUser = data?.user || null;
    } catch {
      currentUser = null;
    }

    // 1. FREE LAUNCH MODE: Free unlock, but strictly requires login!
    if (isFreeEmailUnlockEnabled()) {
      if (!currentUser) {
        return NextResponse.json(
          { error: "Please sign in to unlock verified recruiter contact details.", requiresLogin: true },
          { status: 401 }
        );
      }

      try {
        const serviceSupabase = getServiceSupabase();
        const { error: upsertErr } = await serviceSupabase
          .from("unlocked_job_emails")
          .upsert(
            {
              user_id: currentUser.id,
              job_id: job.id,
              amount: 0,
              currency: "INR",
              razorpay_order_id: `free_launch_${job.id}_${currentUser.id}`,
              razorpay_payment_id: null,
              status: "paid",
              updated_at: new Date().toISOString(),
            },
            { onConflict: "user_id,job_id", ignoreDuplicates: true }
          );
        if (upsertErr) {
          console.warn("Failed to record free unlock in DB:", upsertErr.message);
        }
      } catch (dbErr) {
        console.warn("Failed to record free unlock in DB:", dbErr);
      }

      return NextResponse.json({
        success: true,
        isFree: true,
        isUnlocked: true,
        email: job.mail.trim(),
      });
    }

    // 2. PAID MODE: Requires authenticated user
    if (!currentUser) {
      return NextResponse.json(
        { error: "Please log in to unlock this contact email." },
        { status: 401 }
      );
    }

    // Check if the user already unlocked this job's email
    const alreadyUnlocked = await isJobEmailUnlocked(currentUser.id, jobId);
    if (alreadyUnlocked) {
      return NextResponse.json({
        alreadyUnlocked: true,
        email: job.mail.trim(),
      });
    }

    // Create Razorpay order for ₹5
    const razorpay = getRazorpayClient();
    const sanitizedJobId = jobId.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 10);
    const receipt = `rcpt_${sanitizedJobId}_${Date.now().toString().slice(-6)}`;

    const order = await razorpay.orders.create({
      amount: UNLOCK_PRICE_PAISE,
      currency: "INR",
      receipt,
      notes: {
        userId: currentUser.id,
        userEmail: currentUser.email || "",
        jobId: job.id,
        jobTitle: job.title,
        company: job.company,
        purpose: "job_email_unlock",
      },
    });

    // Record pending unlock intent so webhooks or recovery can reconcile interrupted checkouts
    try {
      const serviceSupabase = getServiceSupabase();
      await serviceSupabase.from("unlocked_job_emails").upsert(
        {
          user_id: currentUser.id,
          job_id: job.id,
          amount: UNLOCK_PRICE_PAISE,
          currency: "INR",
          razorpay_order_id: order.id,
          status: "pending",
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id,job_id" }
      );
    } catch (pendingErr) {
      console.warn("Non-blocking error recording pending order:", pendingErr);
    }

    const keyId =
      process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || process.env.RAZORPAY_KEY_ID;

    return NextResponse.json({
      success: true,
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId,
    });
  } catch (error: unknown) {
    console.error("Create Razorpay order error:", error);
    const message =
      error instanceof Error
        ? error.message
        : "Failed to initiate payment. Please verify your Razorpay credentials.";
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}
