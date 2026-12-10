// src/lib/referral/referral-service.ts
// Core business logic for Zenoway Referral Program

import crypto from "crypto";
import { getServiceSupabase } from "@/lib/supabase/server";
import {
  MIN_PAYOUT_PAISE,
  JOB_UNLOCK_PRICE_PAISE,
  getCommissionRatePaise,
  isValidUpiId,
} from "./constants";
import type {
  DbReferralPartner,
  DbReferralConversion,
  DbReferralPayout,
} from "@/lib/supabase/types";

export type PartnerDashboardData = {
  partnerName: string;
  referralCode: string;
  referralLink: string;
  totalEarned: number; // in Rupees
  available: number; // in Rupees
  underReview: number; // in Rupees
  totalPaidOut: number; // in Rupees
  totalUnlocks: number; // count of eligible unlocks
  minPayout: number; // ₹500
  last14Days: number[]; // 14 daily unlock counts (oldest -> newest)
  jobs: Array<{
    id: string;
    title: string;
    company: string;
    place: string;
    applications: number; // count of unlocks for this job
    earned: number; // in Rupees
  }>;
  payouts: Array<{
    id: string;
    date: string;
    amount: number; // in Rupees
    status: "Paid" | "Processing" | "Pending" | "Rejected";
    transactionRef?: string | null;
    upiId: string;
  }>;
};

/**
 * Generate a clean, memorable referral code.
 * E.g., 'zen_k8d2a1'
 */
export function generateRandomCode(): string {
  const chars = "abcdefghjkmnpqrstuvwxyz23456789";
  let code = "zen_";
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(crypto.randomInt(0, chars.length));
  }
  return code;
}

/**
 * Fetches or creates a referral partner record for an authenticated user.
 */
export async function getOrCreatePartner(
  userId: string,
  userName?: string
): Promise<DbReferralPartner> {
  const supabase = getServiceSupabase();

  // 1. Check if partner record exists
  const { data: existing, error: fetchErr } = await supabase
    .from("referral_partners")
    .select("*")
    .eq("id", userId)
    .maybeSingle();

  if (existing && !fetchErr) {
    return existing as DbReferralPartner;
  }

  // 2. Generate unique referral code
  let referralCode = generateRandomCode();
  let attempts = 0;
  while (attempts < 5) {
    const { data: collision } = await supabase
      .from("referral_partners")
      .select("id")
      .eq("referral_code", referralCode)
      .maybeSingle();

    if (!collision) break;
    referralCode = generateRandomCode();
    attempts++;
  }

  // 3. Create new partner record
  const { data: created, error: insertErr } = await supabase
    .from("referral_partners")
    .insert({
      id: userId,
      referral_code: referralCode,
      status: "active",
      updated_at: new Date().toISOString(),
    })
    .select("*")
    .single();

  if (insertErr || !created) {
    console.error("Error creating referral partner in Supabase:", insertErr);

    // If conflict happened concurrently, fetch again
    const { data: fallback } = await supabase
      .from("referral_partners")
      .select("*")
      .eq("id", userId)
      .single();

    if (fallback) return fallback as DbReferralPartner;
    throw new Error(
      insertErr?.message || "Failed to initialize referral partner record in Supabase database."
    );
  }

  return created as DbReferralPartner;
}

/**
 * Find active partner by their referral code.
 */
export async function getPartnerByCode(
  referralCode: string
): Promise<DbReferralPartner | null> {
  if (!referralCode?.trim()) return null;

  const supabase = getServiceSupabase();
  const { data } = await supabase
    .from("referral_partners")
    .select("*")
    .eq("referral_code", referralCode.trim().toLowerCase())
    .eq("status", "active")
    .maybeSingle();

  return (data as DbReferralPartner) || null;
}

/**
 * Records a verified referral conversion on a ₹5 unlock.
 * Enforces all anti-fraud rules:
 * 1. Self-referrals strictly excluded (applicant !== partner).
 * 2. Duplicate payments on the same job excluded.
 * 3. Verified Razorpay payment only.
 */
export async function recordReferralConversion(params: {
  referralCode: string;
  applicantUserId: string;
  jobId: string;
  razorpayPaymentId: string;
  unlockAmountPaise?: number;
}): Promise<{ success: boolean; reason?: string; conversionId?: string }> {
  const {
    referralCode,
    applicantUserId,
    jobId,
    razorpayPaymentId,
    unlockAmountPaise = 500,
  } = params;

  if (!referralCode || !applicantUserId || !jobId || !razorpayPaymentId) {
    return { success: false, reason: "Missing required parameters." };
  }

  const partner = await getPartnerByCode(referralCode);
  if (!partner) {
    return { success: false, reason: "Invalid or inactive referral code." };
  }

  // Anti-Fraud Rule 1: Exclude self-referrals
  if (partner.id === applicantUserId) {
    return { success: false, reason: "Self-referral excluded." };
  }

  const supabase = getServiceSupabase();

  // Anti-Fraud Rule 2: Check for existing conversion for this payment ID
  const { data: existingPayment } = await supabase
    .from("referral_conversions")
    .select("id")
    .eq("razorpay_payment_id", razorpayPaymentId)
    .maybeSingle();

  if (existingPayment) {
    return { success: false, reason: "Payment ID already credited." };
  }

  // Anti-Fraud Rule 3: Deduplicate candidate on same job
  const { data: existingCandidateJob } = await supabase
    .from("referral_conversions")
    .select("id")
    .eq("partner_id", partner.id)
    .eq("applicant_user_id", applicantUserId)
    .eq("job_id", jobId)
    .maybeSingle();

  if (existingCandidateJob) {
    return { success: false, reason: "Duplicate job unlock for candidate." };
  }

  // Permanent commission rate: ₹2 per verified unlock
  const commissionPaise = getCommissionRatePaise();

  const { data: inserted, error: insertErr } = await supabase
    .from("referral_conversions")
    .insert({
      partner_id: partner.id,
      applicant_user_id: applicantUserId,
      job_id: jobId,
      razorpay_payment_id: razorpayPaymentId,
      unlock_amount_paise: unlockAmountPaise,
      commission_amount_paise: commissionPaise,
      status: "eligible",
    })
    .select("id")
    .single();

  if (insertErr || !inserted) {
    console.error("Failed to insert referral conversion:", insertErr);
    return { success: false, reason: "Database error recording conversion." };
  }

  return { success: true, conversionId: inserted.id };
}

/**
 * Fetches all metrics and aggregates for a partner's dashboard.
 */
export async function getPartnerDashboardData(
  userId: string,
  origin: string = "https://www.zenoway.online"
): Promise<PartnerDashboardData> {
  const supabase = getServiceSupabase();
  const partner = await getOrCreatePartner(userId);

  // Fetch partner profile name
  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", userId)
    .maybeSingle();
  const partnerName = profile?.full_name || "Partner";

  // Fetch all conversions for partner
  const { data: conversionsRaw } = await supabase
    .from("referral_conversions")
    .select("*")
    .eq("partner_id", userId)
    .order("created_at", { ascending: false });

  const conversions = (conversionsRaw as DbReferralConversion[]) || [];

  // Fetch all payouts for partner
  const { data: payoutsRaw } = await supabase
    .from("referral_payouts")
    .select("*")
    .eq("partner_id", userId)
    .order("created_at", { ascending: false });

  const payouts = (payoutsRaw as DbReferralPayout[]) || [];

  // Compute financial totals (in Paise first to eliminate float errors)
  let totalEarnedPaise = 0;
  let underReviewPaise = 0;

  for (const c of conversions) {
    if (c.status === "eligible" || c.status === "paid") {
      totalEarnedPaise += c.commission_amount_paise;
    } else if (c.status === "under_review") {
      underReviewPaise += c.commission_amount_paise;
    }
  }

  let totalPaidOutPaise = 0;
  let pendingPayoutsPaise = 0;

  for (const p of payouts) {
    if (p.status === "paid") {
      totalPaidOutPaise += p.amount_paise;
    } else if (p.status === "pending" || p.status === "processing") {
      pendingPayoutsPaise += p.amount_paise;
    }
  }

  const availablePaise = Math.max(
    totalEarnedPaise - totalPaidOutPaise - pendingPayoutsPaise,
    0
  );

  // Compute 14-day daily unlock counts (today - 13 days to today)
  const now = new Date();
  const dayBuckets = Array(14).fill(0);

  for (const c of conversions) {
    if (c.status !== "eligible" && c.status !== "paid") continue;
    const date = new Date(c.created_at);
    const diffMs = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    if (diffDays >= 0 && diffDays < 14) {
      // Index 13 is today, 0 is 13 days ago
      const bucketIdx = 13 - diffDays;
      dayBuckets[bucketIdx]++;
    }
  }

  // Aggregate unlocks by job
  const jobMap = new Map<
    string,
    { count: number; earnedPaise: number }
  >();

  for (const c of conversions) {
    if (c.status !== "eligible" && c.status !== "paid") continue;
    const current = jobMap.get(c.job_id) || { count: 0, earnedPaise: 0 };
    current.count++;
    current.earnedPaise += c.commission_amount_paise;
    jobMap.set(c.job_id, current);
  }

  // Fetch job meta for top jobs
  const jobIds = Array.from(jobMap.keys()).slice(0, 15);
  let jobRows: Array<{
    id: string;
    title: string;
    company: string;
    place: string;
    applications: number;
    earned: number;
  }> = [];

  if (jobIds.length > 0) {
    const { data: jobsData } = await supabase
      .from("jobs")
      .select("id, title, company, location")
      .in("id", jobIds);

    const jobsById = new Map<string, { title: string; company: string; location: string }>();
    if (jobsData) {
      for (const j of jobsData) {
        jobsById.set(j.id, j);
      }
    }

    jobRows = jobIds.map((id) => {
      const stats = jobMap.get(id)!;
      const job = jobsById.get(id);
      return {
        id,
        title: job?.title || "Job Opportunity",
        company: job?.company || "Hiring Company",
        place: job?.location || "India",
        applications: stats.count,
        earned: stats.earnedPaise / 100,
      };
    });
  }

  // Format payout history
  const formattedPayouts = payouts.map((p) => {
    const dateStr = new Intl.DateTimeFormat("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "Asia/Kolkata",
    }).format(new Date(p.created_at));

    const statusMap = {
      paid: "Paid" as const,
      processing: "Processing" as const,
      pending: "Pending" as const,
      rejected: "Rejected" as const,
    };

    return {
      id: p.id,
      date: dateStr,
      amount: p.amount_paise / 100,
      status: statusMap[p.status] || "Pending",
      transactionRef: p.transaction_ref,
      upiId: p.upi_id,
    };
  });

  return {
    partnerName,
    referralCode: partner.referral_code,
    referralLink: `${origin}/jobs?ref=${partner.referral_code}`,
    totalEarned: totalEarnedPaise / 100,
    available: availablePaise / 100,
    underReview: underReviewPaise / 100,
    totalPaidOut: totalPaidOutPaise / 100,
    totalUnlocks: conversions.filter(
      (c) => c.status === "eligible" || c.status === "paid"
    ).length,
    minPayout: MIN_PAYOUT_PAISE / 100,
    last14Days: dayBuckets,
    jobs: jobRows,
    payouts: formattedPayouts,
  };
}

/**
 * Creates a monthly payout request for an authenticated partner.
 */
export async function requestPayout(
  userId: string,
  upiId: string,
  origin?: string
): Promise<{ success: boolean; error?: string; payoutId?: string }> {
  const trimmedUpi = upiId?.trim();
  if (!isValidUpiId(trimmedUpi)) {
    return {
      success: false,
      error: "Please provide a valid Indian UPI ID (e.g. name@oksbi, phone@paytm).",
    };
  }

  const supabase = getServiceSupabase();
  const now = new Date();
  const payoutMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

  // Prefer atomic transactional RPC when deployed
  if (typeof (supabase as { rpc?: unknown }).rpc === "function") {
    const { data: rpcResult, error: rpcErr } = await supabase.rpc(
      "request_referral_payout",
      {
        p_user_id: userId,
        p_upi_id: trimmedUpi,
        p_min_payout_paise: MIN_PAYOUT_PAISE,
        p_payout_month: payoutMonth,
      }
    );

    if (!rpcErr && rpcResult && typeof rpcResult === "object") {
      const resObj = rpcResult as {
        success?: boolean;
        error?: string;
        payout_id?: string;
      };
      return {
        success: Boolean(resObj.success),
        error: resObj.error,
        payoutId: resObj.payout_id,
      };
    }

    if (rpcErr && !rpcErr.message.includes("Could not find the function")) {
      console.error("Atomic payout RPC failed:", rpcErr);
      return {
        success: false,
        error: "Unable to process payout request. Please try again later.",
      };
    }

    if (rpcErr && process.env.NODE_ENV === "production") {
      console.error("Atomic payout RPC is missing in production:", rpcErr);
      return {
        success: false,
        error: "Unable to process payout request. Please try again later.",
      };
    }
  }

  const dashboard = await getPartnerDashboardData(userId, origin);

  if (dashboard.available < MIN_PAYOUT_PAISE / 100) {
    return {
      success: false,
      error: `Minimum payout threshold is ₹${MIN_PAYOUT_PAISE / 100}. Current available balance is ₹${dashboard.available}.`,
    };
  }

  // Update saved UPI ID on partner record
  await supabase
    .from("referral_partners")
    .update({ upi_id: trimmedUpi, updated_at: new Date().toISOString() })
    .eq("id", userId);

  const amountPaise = Math.round(dashboard.available * 100);

  const { data: created, error } = await supabase
    .from("referral_payouts")
    .insert({
      partner_id: userId,
      amount_paise: amountPaise,
      upi_id: trimmedUpi,
      status: "pending",
      payout_month: payoutMonth,
    })
    .select("id")
    .single();

  if (error || !created) {
    console.error("Failed to insert payout request:", error);
    return {
      success: false,
      error: "Unable to process payout request. Please try again later.",
    };
  }

  return { success: true, payoutId: created.id };
}

/**
 * Fast calculation of available referral balance in paise.
 * Queries only conversions and payouts in parallel without loading jobs or profile data.
 */
export async function getPartnerBalancePaise(userId: string): Promise<number> {
  const supabase = getServiceSupabase();
  const [conversionsRes, payoutsRes] = await Promise.all([
    supabase
      .from("referral_conversions")
      .select("commission_amount_paise, status")
      .eq("partner_id", userId)
      .order("created_at", { ascending: false }),
    supabase
      .from("referral_payouts")
      .select("amount_paise, status")
      .eq("partner_id", userId)
      .order("created_at", { ascending: false }),
  ]);

  let totalEarnedPaise = 0;
  for (const c of (conversionsRes.data || []) as DbReferralConversion[]) {
    if (c.status === "eligible" || c.status === "paid") {
      totalEarnedPaise += c.commission_amount_paise;
    }
  }

  let totalDeductionsPaise = 0;
  for (const p of (payoutsRes.data || []) as DbReferralPayout[]) {
    if (p.status === "paid" || p.status === "pending" || p.status === "processing") {
      totalDeductionsPaise += p.amount_paise;
    }
  }

  return Math.max(totalEarnedPaise - totalDeductionsPaise, 0);
}

/**
 * Redeems ₹5 of available referral partner balance to unlock an employer contact for a job.
 * Enforces:
 * 1. User must have at least ₹5 (500 paise) available in referral balance.
 * 2. Checks if job exists and has a valid recruiter email.
 * 3. Records deduction in referral_payouts as a settled internal redemption.
 * 4. Records unlock in unlocked_job_emails.
 * 5. CRITICAL: Does NOT trigger any referral commission (0 new commission created).
 */
export async function redeemReferralBalanceForJobUnlock(
  userId: string,
  jobId: string,
  _origin?: string
): Promise<{
  success: boolean;
  error?: string;
  alreadyUnlocked?: boolean;
  email?: string;
  remainingBalance?: number;
}> {
  if (!userId || !jobId) {
    return { success: false, error: "Missing required parameters." };
  }

  const supabase = getServiceSupabase();
  const unlockCostPaise = JOB_UNLOCK_PRICE_PAISE; // 500 paise = ₹5
  const now = new Date();
  const payoutMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

  // Prefer atomic PostgreSQL RPC when deployed to eliminate double-spend races
  if (typeof (supabase as { rpc?: unknown }).rpc === "function") {
    const { data: rpcResult, error: rpcErr } = await supabase.rpc(
      "redeem_referral_balance_for_job_unlock",
      {
        p_user_id: userId,
        p_job_id: jobId,
        p_unlock_cost_paise: unlockCostPaise,
        p_payout_month: payoutMonth,
      }
    );

    if (!rpcErr && rpcResult && typeof rpcResult === "object") {
      const resObj = rpcResult as {
        success?: boolean;
        error?: string;
        already_unlocked?: boolean;
        email?: string;
        remaining_balance?: number;
      };
      return {
        success: Boolean(resObj.success),
        error: resObj.error,
        alreadyUnlocked: resObj.already_unlocked,
        email: resObj.email,
        remainingBalance: resObj.remaining_balance,
      };
    }

    if (rpcErr && !rpcErr.message.includes("Could not find the function")) {
      console.error("Atomic referral balance unlock RPC failed:", rpcErr);
      return {
        success: false,
        error: "Unable to process balance unlock right now. Please try again.",
      };
    }

    if (rpcErr && process.env.NODE_ENV === "production") {
      console.error("Atomic referral balance unlock RPC is missing in production:", rpcErr);
      return {
        success: false,
        error: "Unable to process balance unlock right now. Please try again.",
      };
    }
  }

  // Fallback path (pre-migration / unit test mocks)
  const [jobRes, existingUnlockRes, availablePaise] = await Promise.all([
    supabase
      .from("jobs")
      .select("id, title, company, mail, status")
      .eq("id", jobId)
      .maybeSingle(),
    supabase
      .from("unlocked_job_emails")
      .select("id, status")
      .eq("user_id", userId)
      .eq("job_id", jobId)
      .eq("status", "paid")
      .maybeSingle(),
    getPartnerBalancePaise(userId),
  ]);

  const job = jobRes.data;
  if (jobRes.error || !job || (job.status && job.status !== "published")) {
    return { success: false, error: "Job opportunity not found." };
  }

  if (!job.mail || typeof job.mail !== "string" || !job.mail.trim()) {
    return { success: false, error: "Recruiter contact email not available for this role." };
  }

  if (existingUnlockRes.data) {
    return {
      success: true,
      alreadyUnlocked: true,
      email: job.mail,
    };
  }

  // Verify available referral balance (minimum ₹5)
  const unlockCostRupees = unlockCostPaise / 100;
  const availableRupees = availablePaise / 100;

  if (availablePaise < unlockCostPaise) {
    return {
      success: false,
      error: `Insufficient referral balance. You have ₹${availableRupees}, but ₹${unlockCostRupees} is required.`,
    };
  }

  // Record balance deduction in referral_payouts (marked as paid immediately)
  const { data: payoutRecord, error: payoutErr } = await supabase
    .from("referral_payouts")
    .insert({
      partner_id: userId,
      amount_paise: unlockCostPaise,
      upi_id: "internal_job_unlock",
      status: "paid",
      payout_month: payoutMonth,
      transaction_ref: `job_${job.id}`,
      admin_notes: `Redeemed ₹${unlockCostRupees} referral balance to unlock job: ${job.title || "Job"} (${job.company || ""})`,
      processed_at: now.toISOString(),
    })
    .select("id")
    .single();

  if (payoutErr || !payoutRecord) {
    console.error("Failed to record referral balance deduction:", payoutErr);
    return {
      success: false,
      error: "Failed to deduct referral balance. Please try again.",
    };
  }

  // Record the unlock in unlocked_job_emails
  const { error: unlockErr } = await supabase.from("unlocked_job_emails").upsert(
    {
      user_id: userId,
      job_id: job.id,
      amount: unlockCostPaise,
      currency: "INR",
      razorpay_order_id: `ref_balance_${payoutRecord.id}`,
      razorpay_payment_id: `ref_balance_${payoutRecord.id}`,
      status: "paid",
      updated_at: now.toISOString(),
    },
    { onConflict: "user_id,job_id" }
  );

  if (unlockErr) {
    console.error("Failed to record unlocked job email; compensating deduction:", unlockErr);
    // Compensating rollback of the deduction if unlock persistence failed
    await supabase.from("referral_payouts").delete().eq("id", payoutRecord.id);
    return {
      success: false,
      error: "Failed to unlock contact email. Please contact support.",
    };
  }

  // Note: We deliberately do NOT call recordReferralConversion here.
  // Balance redemptions generate ZERO referral commissions (prevents loops and self-dealing).

  return {
    success: true,
    email: job.mail,
    remainingBalance: Math.max((availablePaise - unlockCostPaise) / 100, 0),
  };
}
