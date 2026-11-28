// src/app/api/admin/referrals/payouts/[id]/route.ts
// Admin endpoint to update a payout status (e.g. mark Paid with UTR, or Reject)

import { NextRequest, NextResponse } from "next/server";
import { verifyAdminToken } from "@/lib/auth/admin";
import { getServiceSupabase } from "@/lib/supabase/server";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const authCookie = req.cookies.get("admin-auth");
    const isAdmin = await verifyAdminToken(authCookie?.value);

    if (!isAdmin) {
      return NextResponse.json({ error: "Unauthorized admin access" }, { status: 401 });
    }

    const { id } = await context.params;
    if (!id) {
      return NextResponse.json({ error: "Payout ID is required." }, { status: 400 });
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
