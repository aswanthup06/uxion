import { NextRequest, NextResponse } from "next/server";
import { getServiceSupabase } from "@/lib/supabase/server";
import { isAuthorizedAdminRequest } from "@/lib/auth/admin";

type UnlockType = "paid" | "free" | "referral_balance";

export async function GET(req: NextRequest) {
  const isAuthorized = await isAuthorizedAdminRequest(req);
  if (!isAuthorized) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const jobId = req.nextUrl.searchParams.get("jobId")?.trim() || null;
    const supabase = getServiceSupabase();

    let query = supabase
      .from("unlocked_job_emails")
      .select("id, user_id, job_id, amount, razorpay_order_id, razorpay_payment_id, created_at")
      .eq("status", "paid")
      .order("created_at", { ascending: false });

    if (jobId) {
      query = query.eq("job_id", jobId);
    }

    const { data, error } = await query;

    if (error) {
      if (error.code === "42P01" || error.message.includes("does not exist")) {
        return NextResponse.json(
          { totalUnlocks: 0, totalEarningsInr: 0, unlocks: [], unlocksByJob: {} },
          { status: 200 }
        );
      }
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const rows = data || [];

    // Fetch candidate profiles, job metadata & referral commissions in parallel
    const userIds = Array.from(new Set(rows.map((r) => r.user_id).filter(Boolean)));
    const jobIds = Array.from(new Set(rows.map((r) => r.job_id).filter(Boolean)));
    const paymentIds = Array.from(
      new Set(rows.map((r) => r.razorpay_payment_id).filter((p): p is string => Boolean(p)))
    );

    const [profilesRes, jobsRes, conversionsRes] = await Promise.all([
      userIds.length > 0
        ? supabase.from("profiles").select("id, full_name, email").in("id", userIds)
        : Promise.resolve({ data: [] }),
      jobIds.length > 0
        ? supabase.from("jobs").select("id, title, company").in("id", jobIds)
        : Promise.resolve({ data: [] }),
      paymentIds.length > 0
        ? supabase
            .from("referral_conversions")
            .select("razorpay_payment_id, commission_amount_paise, status")
            .in("razorpay_payment_id", paymentIds)
            .in("status", ["eligible", "paid"])
        : Promise.resolve({ data: [] }),
    ]);

    const profileMap = new Map(
      (profilesRes.data || []).map((p) => [p.id as string, p])
    );
    const jobMap = new Map(
      (jobsRes.data || []).map((j) => [j.id as string, j])
    );
    const commissionByPaymentId = new Map<string, number>();
    for (const c of conversionsRes.data || []) {
      const pid = c.razorpay_payment_id as string;
      const comm = Number(c.commission_amount_paise) || 0;
      commissionByPaymentId.set(pid, (commissionByPaymentId.get(pid) || 0) + comm);
    }

    let paidTotalPaise = 0;
    let totalReferralCutPaise = 0;
    const unlocksByJob: Record<string, { count: number; earningsInr: number }> = {};

    const unlocks = rows.map((u) => {
      const orderId = (u.razorpay_order_id || "").toLowerCase();
      const paymentId = (u.razorpay_payment_id || "").toLowerCase();
      const amount = Number(u.amount) || 0;

      let unlockType: UnlockType = "paid";
      if (amount === 0 || orderId.includes("free") || paymentId.includes("free")) {
        unlockType = "free";
      } else if (
        orderId.includes("ref_bal") ||
        paymentId.includes("ref_bal") ||
        orderId.includes("balance")
      ) {
        unlockType = "referral_balance";
      } else {
        unlockType = "paid";
        paidTotalPaise += amount;
      }

      const grossPaise = unlockType === "paid" ? amount : 0;
      const referralCutPaise =
        unlockType === "paid" && u.razorpay_payment_id
          ? commissionByPaymentId.get(u.razorpay_payment_id) || 0
          : 0;
      totalReferralCutPaise += referralCutPaise;

      const grossInr = grossPaise / 100;
      const referralCutInr = referralCutPaise / 100;
      const netInr = Math.max(grossInr - referralCutInr, 0);

      if (!unlocksByJob[u.job_id]) {
        unlocksByJob[u.job_id] = { count: 0, earningsInr: 0 };
      }
      unlocksByJob[u.job_id].count += 1;
      unlocksByJob[u.job_id].earningsInr += netInr;

      const profile = profileMap.get(u.user_id);
      const job = jobMap.get(u.job_id);

      return {
        id: u.id as string,
        userId: u.user_id as string,
        userName: (profile?.full_name as string) || null,
        userEmail: (profile?.email as string) || null,
        jobId: u.job_id as string,
        jobTitle: (job?.title as string) || "Job Listing",
        jobCompany: (job?.company as string) || "Company",
        amountInr: netInr,
        grossInr,
        referralCutInr,
        unlockType,
        razorpayOrderId: (u.razorpay_order_id as string) || "",
        razorpayPaymentId: (u.razorpay_payment_id as string) || null,
        createdAt: u.created_at as string,
      };
    });

    const totalGrossEarningsInr = paidTotalPaise / 100;
    const totalReferralCutInr = totalReferralCutPaise / 100;
    const totalEarningsInr = Math.max(totalGrossEarningsInr - totalReferralCutInr, 0);

    return NextResponse.json(
      {
        totalUnlocks: unlocks.length,
        totalEarningsInr,
        totalGrossEarningsInr,
        totalReferralCutInr,
        unlocks,
        unlocksByJob,
      },
      { status: 200 }
    );
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Internal Server Error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
