import { NextResponse } from "next/server";
import { getServiceSupabase } from "@/lib/supabase/server";
import {
  getRazorpayClient,
  UNLOCK_PRICE_PAISE,
  verifyRazorpayWebhookSignature,
} from "@/lib/payments/razorpay";

export const dynamic = "force-dynamic";

type RazorpayWebhookPayload = {
  event?: string;
  payload?: {
    payment?: {
      entity?: {
        id?: string;
        order_id?: string;
        amount?: number;
        currency?: string;
        status?: string;
        notes?: Record<string, unknown>;
      };
    };
    order?: {
      entity?: {
        id?: string;
        notes?: Record<string, unknown>;
      };
    };
  };
};

export async function POST(req: Request) {
  try {
    if (!process.env.RAZORPAY_WEBHOOK_SECRET?.trim()) {
      return NextResponse.json(
        { error: "Razorpay webhook secret is not configured." },
        { status: 503 }
      );
    }

    const rawBody = await req.text();
    const signature = req.headers.get("x-razorpay-signature");

    if (!verifyRazorpayWebhookSignature({ rawBody, signature })) {
      return NextResponse.json(
        { error: "Invalid webhook signature." },
        { status: 400 }
      );
    }

    const eventBody = JSON.parse(rawBody) as RazorpayWebhookPayload;
    const event = eventBody.event || "";

    if (event !== "payment.captured" && event !== "order.paid") {
      return NextResponse.json({ received: true, ignored: event }, { status: 200 });
    }

    const payment = eventBody.payload?.payment?.entity;
    const orderEntity = eventBody.payload?.order?.entity;
    const orderId = payment?.order_id || orderEntity?.id;
    const paymentId = payment?.id;

    if (!orderId || !paymentId) {
      return NextResponse.json({ received: true, skipped: "missing_ids" }, { status: 200 });
    }

    if (
      Number(payment?.amount) !== UNLOCK_PRICE_PAISE ||
      String(payment?.currency || "").toUpperCase() !== "INR"
    ) {
      return NextResponse.json({ received: true, skipped: "amount_mismatch" }, { status: 200 });
    }

    // Resolve userId & jobId from order notes (fetch from Razorpay if omitted in payment payload)
    let notes = payment?.notes || orderEntity?.notes || {};
    if (!notes.userId || !notes.jobId) {
      try {
        const razorpay = getRazorpayClient();
        const fetchedOrder = await razorpay.orders.fetch(orderId);
        notes = (fetchedOrder?.notes || {}) as Record<string, unknown>;
      } catch (fetchErr) {
        console.warn("Webhook could not fetch Razorpay order:", fetchErr);
      }
    }

    const userId = typeof notes.userId === "string" ? notes.userId : "";
    const jobId = typeof notes.jobId === "string" ? notes.jobId : "";

    if (!userId || !jobId) {
      return NextResponse.json({ received: true, skipped: "missing_notes" }, { status: 200 });
    }

    const serviceSupabase = getServiceSupabase();

    // Ensure payment ID is not already bound to another unlock
    const { data: existingPayment } = await serviceSupabase
      .from("unlocked_job_emails")
      .select("user_id, job_id")
      .eq("razorpay_payment_id", paymentId)
      .maybeSingle();

    if (
      existingPayment &&
      (existingPayment.user_id !== userId || existingPayment.job_id !== jobId)
    ) {
      return NextResponse.json({ received: true, skipped: "payment_conflict" }, { status: 200 });
    }

    const { error: upsertErr } = await serviceSupabase
      .from("unlocked_job_emails")
      .upsert(
        {
          user_id: userId,
          job_id: jobId,
          amount: UNLOCK_PRICE_PAISE,
          currency: "INR",
          razorpay_order_id: orderId,
          razorpay_payment_id: paymentId,
          status: "paid",
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id,job_id" }
      );

    if (upsertErr) {
      console.error("Webhook failed to persist paid unlock:", upsertErr);
      return NextResponse.json({ error: "Database persistence failed" }, { status: 500 });
    }

    return NextResponse.json({ received: true, unlocked: true }, { status: 200 });
  } catch (error) {
    console.error("Razorpay webhook handler error:", error);
    return NextResponse.json({ error: "Webhook processing failed" }, { status: 500 });
  }
}
