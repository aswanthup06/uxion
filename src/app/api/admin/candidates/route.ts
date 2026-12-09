import { NextRequest, NextResponse } from "next/server";
import { getServiceSupabase } from "@/lib/supabase/server";
import { isAuthorizedAdminRequest } from "@/lib/auth/admin";

function pickNonEmptyArray<T>(primary: unknown, fallback: unknown): T[] {
  if (Array.isArray(primary) && primary.length > 0) return primary as T[];
  if (Array.isArray(fallback) && fallback.length > 0) return fallback as T[];
  return [];
}

export async function GET(req: NextRequest) {
  const isAuthorized = await isAuthorizedAdminRequest(req);
  if (!isAuthorized) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const supabase = getServiceSupabase();
    const [profilesRes, unlocksRes, authRes] = await Promise.all([
      supabase
        .from("profiles")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase
        .from("unlocked_job_emails")
        .select("user_id, amount, razorpay_order_id")
        .eq("status", "paid"),
      supabase.auth.admin
        .listUsers({ perPage: 1000 })
        .catch((authErr) => {
          console.warn("Could not list auth users for candidate enrichment:", authErr);
          return { data: { users: [] }, error: authErr };
        }),
    ]);

    const { data: candidates, error } = profilesRes;

    if (error) {
      // If table does not exist yet in dev, return empty array gracefully
      if (error.code === "42P01" || error.message.includes("does not exist")) {
        return NextResponse.json({ candidates: [] }, { status: 200 });
      }
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const unlockStatsByUser = new Map<
      string,
      { count: number; spentInr: number }
    >();
    if (!unlocksRes.error && Array.isArray(unlocksRes.data)) {
      for (const row of unlocksRes.data as Array<{
        user_id: string | null;
        amount: number | null;
        razorpay_order_id: string | null;
      }>) {
        if (!row.user_id) continue;
        const current = unlockStatsByUser.get(row.user_id) || {
          count: 0,
          spentInr: 0,
        };
        const orderId = (row.razorpay_order_id || "").toLowerCase();
        const amountPaise = Number(row.amount) || 0;
        const isPaid =
          amountPaise > 0 &&
          !orderId.includes("free") &&
          !orderId.includes("ref_bal") &&
          !orderId.includes("balance");

        current.count += 1;
        if (isPaid) {
          current.spentInr += amountPaise / 100;
        }
        unlockStatsByUser.set(row.user_id, current);
      }
    }

    const authUserMap = new Map(
      (authRes.data?.users || []).map((u) => [u.id, u]),
    );

    const enrichedCandidates = (candidates || []).map((candidate) => {
      const unlockStat = unlockStatsByUser.get(candidate.id) || {
        count: 0,
        spentInr: 0,
      };
      const meta = (authUserMap.get(candidate.id)?.user_metadata ||
        {}) as Record<string, unknown>;

      let avatarUrl = (candidate.avatar_url as string | null) || null;
      if (!avatarUrl) {
        const metaAvatar =
          (typeof meta.avatar_url === "string" && meta.avatar_url) ||
          (typeof meta.picture === "string" && meta.picture) ||
          null;
        if (metaAvatar) {
          avatarUrl = metaAvatar;
        }
      }

      // Merge user_metadata fallbacks (mirrors AuthContext + ProfileProgress) so
      // fields stored only in auth metadata (e.g. experiences, target_roles, work_modes)
      // are reflected identically in admin progress calculations.
      return {
        ...candidate,
        avatar_url: avatarUrl,
        resume_url:
          candidate.resume_url ||
          (typeof meta.resume_url === "string" ? meta.resume_url : null),
        resume_name:
          candidate.resume_name ||
          (typeof meta.resume_name === "string" ? meta.resume_name : null),
        skills: pickNonEmptyArray<string>(candidate.skills, meta.skills),
        experiences: pickNonEmptyArray(candidate.experiences, meta.experiences),
        educations: pickNonEmptyArray(candidate.educations, meta.educations),
        projects: pickNonEmptyArray(candidate.projects, meta.projects),
        categories: pickNonEmptyArray<string>(
          candidate.categories,
          meta.categories,
        ),
        target_roles: pickNonEmptyArray<string>(
          candidate.target_roles,
          meta.target_roles,
        ),
        target_locations: pickNonEmptyArray<string>(
          candidate.target_locations,
          meta.target_locations,
        ),
        work_modes: pickNonEmptyArray<string>(
          candidate.work_modes,
          meta.work_modes,
        ),
        linkedin_url:
          candidate.linkedin_url ||
          (typeof meta.linkedin_url === "string" ? meta.linkedin_url : null),
        portfolio_url:
          candidate.portfolio_url ||
          (typeof meta.portfolio_url === "string" ? meta.portfolio_url : null),
        is_public:
          typeof candidate.is_public === "boolean"
            ? candidate.is_public
            : typeof meta.is_public === "boolean"
              ? meta.is_public
              : true,
        unlock_count: unlockStat.count,
        unlock_spent_inr: unlockStat.spentInr,
      };
    });

    return NextResponse.json({ candidates: enrichedCandidates }, { status: 200 });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Internal Server Error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
