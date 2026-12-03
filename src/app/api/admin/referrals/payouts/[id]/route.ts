// src/app/api/admin/referrals/payouts/[id]/route.ts
// Admin endpoint to update a payout status (e.g. mark Paid with UTR, or Reject)

import { NextRequest, NextResponse } from "next/server";
import { isAuthorizedAdminRequest } from "@/lib/auth/admin";
import { getServiceSupabase } from "@/lib/supabase/server";
import { UUID_REGEX } from "@/lib/resume/server-db";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const isAdmin = await isAuthorizedAdminRequest(req);

    if (!isAdmin) {
      return NextResponse.json({ error: "Unauthorized admin access" }, { status: 401 });
    }

    const { id } = await context.params;
    if (!id || !UUID_REGEX.test(id)) {
      return NextResponse.json({ error: "Valid Payout ID is required." }, { status: 400 });
    }

    const body = await req.json().catch(() => ({}));
    const { status, transactionRef, adminNotes } = body;

    if (!["paid", "processing", "rejected"].includes(status)) {
      return NextResponse.json(
        { error: "Status must be 'paid', 'processing', or 'rejected'." },
        { status: 400 }
      );
    }

    const supabase = getServiceSupabase();

    // Verify payout exists and prevent invalid transitions on settled/internal rows
    const { data: existing, error: fetchErr } = await supabase
      .from("referral_payouts")
      .select("id, status, upi_id")
      .eq("id", id)
      .maybeSingle();

    if (fetchErr) {
      console.error("Supabase payout lookup error:", fetchErr);
      return NextResponse.json(
        { error: "Failed to lookup payout record." },
        { status: 500 }
      );
    }

    if (!existing) {
      return NextResponse.json({ error: "Payout request not found." }, { status: 404 });
    }

    if (existing.upi_id === "internal_job_unlock") {
      return NextResponse.json(
        { error: "Internal balance redemption records cannot be modified." },
        { status: 400 }
      );
    }

    if (existing.status === "paid" || existing.status === "rejected") {
      return NextResponse.json(
        { error: `Cannot update a payout that is already ${existing.status}.` },
        { status: 409 }
      );
    }

    const updatePayload: Record<string, unknown> = {
      status,
      admin_notes: adminNotes || null,
    };

    if (status === "paid") {
      updatePayload.transaction_ref = transactionRef || "UPI_SETTLED";
      updatePayload.processed_at = new Date().toISOString();
    }

    const { data: updated, error } = await supabase
      .from("referral_payouts")
      .update(updatePayload)
      .eq("id", id)
      .in("status", ["pending", "processing"])
      .select("*")
      .single();

    if (error || !updated) {
      console.error("Supabase payout update error:", error);
      return NextResponse.json(
        { error: error?.message || "Failed to update payout record." },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true, payout: updated });
  } catch (error: unknown) {
    console.error("Admin payout update error:", error);
    const message = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
