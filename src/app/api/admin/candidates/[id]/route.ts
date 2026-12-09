import { NextRequest, NextResponse } from "next/server";
import { getServiceSupabase } from "@/lib/supabase/server";
import { isAuthorizedAdminRequest } from "@/lib/auth/admin";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const isAuthorized = await isAuthorizedAdminRequest(req);
  if (!isAuthorized) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    if (!id) {
      return NextResponse.json({ error: "Candidate ID is required" }, { status: 400 });
    }

    const supabase = getServiceSupabase();

    let { data: candidate } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    let authMeta = {
      provider: "google",
      last_sign_in_at: null as string | null,
      created_at: null as string | null,
      email_confirmed_at: null as string | null,
    };

    try {
      const { data: authUser } = await supabase.auth.admin.getUserById(id);
      if (authUser?.user) {
        const u = authUser.user;
        authMeta = {
          provider: (u.app_metadata?.provider as string) || (u.identities?.[0]?.provider as string) || "google",
          last_sign_in_at: u.last_sign_in_at || null,
          created_at: u.created_at || null,
          email_confirmed_at: u.email_confirmed_at || null,
        };

        const meta = u.user_metadata || {};

        if (!candidate) {
          candidate = {
            id: u.id,
            username: typeof meta.username === "string" ? meta.username : null,
            email: u.email || "",
            full_name:
              meta.full_name ||
              meta.name ||
              u.email?.split("@")[0] ||
              "Candidate",
            avatar_url:
              meta.avatar_url ||
              meta.picture ||
              null,
            headline: null,
            phone: null,
            location: null,
            summary: null,
            resume_url: meta.resume_url || null,
            resume_name: meta.resume_name || null,
            skills: [],
            experiences: Array.isArray(meta.experiences) ? meta.experiences : [],
            educations: Array.isArray(meta.educations) ? meta.educations : [],
            projects: Array.isArray(meta.projects) ? meta.projects : [],
            categories: Array.isArray(meta.categories) ? meta.categories : [],
            target_roles: Array.isArray(meta.target_roles) ? meta.target_roles : [],
            target_locations: Array.isArray(meta.target_locations) ? meta.target_locations : [],
            work_modes: Array.isArray(meta.work_modes) ? meta.work_modes : [],
            linkedin_url: null,
            github_url: null,
            portfolio_url: null,
            role: "candidate",
            is_public:
              typeof meta.is_public === "boolean" ? meta.is_public : true,
            created_at: u.created_at,
            updated_at: u.updated_at,
          };
        } else {
          // Merge user_metadata fallbacks for fields not yet in DB or empty
          if (!candidate.avatar_url) {
            const avatar = meta.avatar_url || meta.picture || null;
            if (avatar) {
              candidate.avatar_url = avatar;
            }
          }
          candidate.username =
            candidate.username ||
            (typeof meta.username === "string" ? meta.username : null);
          candidate.resume_url = candidate.resume_url || meta.resume_url || null;
          candidate.resume_name = candidate.resume_name || meta.resume_name || null;
          candidate.experiences =
            Array.isArray(candidate.experiences) && candidate.experiences.length > 0
              ? candidate.experiences
              : Array.isArray(meta.experiences)
                ? meta.experiences
                : [];
          candidate.educations =
            Array.isArray(candidate.educations) && candidate.educations.length > 0
              ? candidate.educations
              : Array.isArray(meta.educations)
                ? meta.educations
                : [];
          candidate.projects =
            Array.isArray(candidate.projects) && candidate.projects.length > 0
              ? candidate.projects
              : Array.isArray(meta.projects)
                ? meta.projects
                : [];
          candidate.is_public =
            typeof candidate.is_public === "boolean"
              ? candidate.is_public
              : typeof meta.is_public === "boolean"
                ? meta.is_public
                : true;
          candidate.categories =
            Array.isArray(candidate.categories) && candidate.categories.length > 0
              ? candidate.categories
              : Array.isArray(meta.categories)
                ? meta.categories
                : [];
          candidate.target_roles =
            Array.isArray(candidate.target_roles) && candidate.target_roles.length > 0
              ? candidate.target_roles
              : Array.isArray(meta.target_roles)
                ? meta.target_roles
                : [];
          candidate.target_locations =
            Array.isArray(candidate.target_locations) && candidate.target_locations.length > 0
              ? candidate.target_locations
              : Array.isArray(meta.target_locations)
                ? meta.target_locations
                : [];
          candidate.work_modes =
            Array.isArray(candidate.work_modes) && candidate.work_modes.length > 0
              ? candidate.work_modes
              : Array.isArray(meta.work_modes)
                ? meta.work_modes
                : [];
        }
      }
    } catch (authErr) {
      console.warn("Could not fetch auth user details for candidate:", authErr);
    }

    if (!candidate) {
      return NextResponse.json({ error: "Candidate not found" }, { status: 404 });
    }

    // 3. Fetch referral partner data & payouts for this candidate
    let referralData: {
      isPartner: boolean;
      partnerCode?: string;
      status?: string;
      upiId?: string | null;
      createdAt?: string;
      totalEarned?: number;
      available?: number;
      totalPaidOut?: number;
      totalUnlocks?: number;
      payouts?: Array<{
        id: string;
        amount: number;
        upiId: string;
        status: string;
        payoutMonth: string;
        transactionRef: string | null;
        adminNotes: string | null;
        createdAt: string;
        processedAt: string | null;
      }>;
    } = { isPartner: false };

    try {
      const { data: partner } = await supabase
        .from("referral_partners")
        .select("*")
        .eq("id", id)
        .maybeSingle();

      if (partner) {
        const [convRes, payoutsRes] = await Promise.all([
          supabase
            .from("referral_conversions")
            .select("commission_amount_paise, status")
            .eq("partner_id", id),
          supabase
            .from("referral_payouts")
            .select("*")
            .eq("partner_id", id)
            .order("created_at", { ascending: false }),
        ]);

        const conversions = convRes.data || [];
        const payouts = payoutsRes.data || [];

        let totalEarnedPaise = 0;
        let eligibleUnlocks = 0;
        for (const c of conversions) {
          if (c.status === "eligible" || c.status === "paid") {
            totalEarnedPaise += c.commission_amount_paise;
            eligibleUnlocks++;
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

        referralData = {
          isPartner: true,
          partnerCode: partner.referral_code,
          status: partner.status,
          upiId: partner.upi_id || null,
          createdAt: partner.created_at,
          totalEarned: totalEarnedPaise / 100,
          available: availablePaise / 100,
          totalPaidOut: totalPaidOutPaise / 100,
          totalUnlocks: eligibleUnlocks,
          payouts: payouts.map((p) => ({
            id: p.id,
            amount: p.amount_paise / 100,
            upiId: p.upi_id,
            status: p.status,
            payoutMonth: p.payout_month,
            transactionRef: p.transaction_ref,
            adminNotes: p.admin_notes,
            createdAt: p.created_at,
            processedAt: p.processed_at,
          })),
        };
      }
    } catch (refErr) {
      console.warn("Could not fetch referral details for candidate:", refErr);
    }

    // 4. Fetch contact unlock activity (unlocked_job_emails)
    let unlockActivity = {
      total: 0,
      paidCount: 0,
      paidTotalInr: 0,
      freeCount: 0,
      referralBalanceCount: 0,
      history: [] as Array<{
        id: string;
        jobId: string;
        jobTitle: string;
        jobCompany: string;
        jobLocation: string;
        amountInr: number;
        unlockType: "paid" | "free" | "referral_balance";
        razorpayOrderId: string;
        razorpayPaymentId: string | null;
        status: string;
        createdAt: string;
      }>,
    };

    try {
      const { data: rawUnlocks, error: unlockErr } = await supabase
        .from("unlocked_job_emails")
        .select("*")
        .eq("user_id", id)
        .eq("status", "paid")
        .order("created_at", { ascending: false });

      if (!unlockErr && rawUnlocks && rawUnlocks.length > 0) {
        // Fetch job metadata for all unlocked jobs
        const jobIds = Array.from(new Set(rawUnlocks.map((u) => u.job_id)));
        const { data: jobs } = await supabase
          .from("jobs")
          .select("id, title, company, location")
          .in("id", jobIds);

        const jobMap = new Map((jobs || []).map((j) => [j.id, j]));

        let paidCount = 0;
        let paidTotalPaise = 0;
        let freeCount = 0;
        let referralBalanceCount = 0;

        const history = rawUnlocks.map((u) => {
          const job = jobMap.get(u.job_id);
          const orderId = (u.razorpay_order_id || "").toLowerCase();
          const paymentId = (u.razorpay_payment_id || "").toLowerCase();
          const amount = Number(u.amount) || 0;

          let unlockType: "paid" | "free" | "referral_balance" = "paid";
          if (amount === 0 || orderId.includes("free") || paymentId.includes("free")) {
            unlockType = "free";
            freeCount++;
          } else if (orderId.includes("ref_bal") || paymentId.includes("ref_bal") || orderId.includes("balance")) {
            unlockType = "referral_balance";
            referralBalanceCount++;
          } else {
            unlockType = "paid";
            paidCount++;
            paidTotalPaise += amount;
          }

          return {
            id: u.id,
            jobId: u.job_id,
            jobTitle: job?.title || "Job Listing",
            jobCompany: job?.company || "Company",
            jobLocation: job?.location || "—",
            amountInr: amount / 100,
            unlockType,
            razorpayOrderId: u.razorpay_order_id,
            razorpayPaymentId: u.razorpay_payment_id || null,
            status: u.status || "paid",
            createdAt: u.created_at,
          };
        });

        unlockActivity = {
          total: history.length,
          paidCount,
          paidTotalInr: paidTotalPaise / 100,
          freeCount,
          referralBalanceCount,
          history,
        };
      }
    } catch (unlockEx) {
      console.warn("Could not fetch unlock activity for candidate:", unlockEx);
    }

    // 5. Fetch jobs posted by this user
    let postedJobs: Array<{
      id: string;
      title: string;
      company: string;
      location: string;
      status: string;
      requiresReview: boolean;
      postedDate: string;
      views: number;
    }> = [];

    try {
      const { data: userJobs } = await supabase
        .from("jobs")
        .select("id, title, company, location, status, requires_review, posted_date, views")
        .eq("user_id", id)
        .order("posted_date", { ascending: false });

      postedJobs = (userJobs || []).map((j) => ({
        id: j.id,
        title: j.title,
        company: j.company,
        location: j.location || "—",
        status: j.status || "published",
        requiresReview: Boolean(j.requires_review),
        postedDate: j.posted_date,
        views: Number(j.views) || 0,
      }));
    } catch (postedErr) {
      console.warn("Could not fetch posted jobs for candidate:", postedErr);
    }

    return NextResponse.json(
      { candidate, authMeta, referralData, unlockActivity, postedJobs },
      { status: 200 }
    );
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Internal Server Error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const isAuthorized = await isAuthorizedAdminRequest(req);
  if (!isAuthorized) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    if (!id) {
      return NextResponse.json({ error: "Candidate ID is required" }, { status: 400 });
    }

    const supabase = getServiceSupabase();

    // 1. Clean up storage files (best-effort)
    await Promise.allSettled([
      supabase.storage.from("avatars").remove([`${id}.webp`]),
      supabase.storage.from("resumes").remove([`${id}/resume.pdf`]),
    ]);

    // 2. Delete candidate profile
    const { error: profileError } = await supabase
      .from("profiles")
      .delete()
      .eq("id", id);

    if (profileError) {
      return NextResponse.json({ error: profileError.message }, { status: 500 });
    }

    // 3. Delete candidate auth record
    const { error: authError } = await supabase.auth.admin.deleteUser(id);
    if (authError && !authError.message.toLowerCase().includes("not found")) {
      return NextResponse.json({ error: authError.message }, { status: 500 });
    }

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Internal Server Error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const isAuthorized = await isAuthorizedAdminRequest(req);
  if (!isAuthorized) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const body = await req.json().catch(() => ({}));
    const supabase = getServiceSupabase();

    if (body.action === "reset_avatar") {
      // 1. Remove file from avatars storage
      await supabase.storage.from("avatars").remove([`${id}.webp`]);

      // 2. Clear from profiles table
      await supabase
        .from("profiles")
        .update({ avatar_url: null, updated_at: new Date().toISOString() })
        .eq("id", id);

      // 3. Reset in auth metadata
      try {
        await supabase.auth.admin.updateUserById(id, {
          user_metadata: { avatar_url: null, picture: null },
        });
      } catch (e) {
        console.warn("Could not reset avatar in auth metadata:", e);
      }

      return NextResponse.json({ success: true, message: "Avatar reset successfully" });
    }

    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Internal Server Error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
