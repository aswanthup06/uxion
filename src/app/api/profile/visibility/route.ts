import { NextRequest, NextResponse } from "next/server";
import { createServerAuthClient, getServiceSupabase } from "@/lib/supabase/server";
import { serverErrorResponse } from "@/lib/api/error-response";
import { computeProfileCompletion } from "@/app/profile/profile-view-helpers";
import type { CandidateProfile } from "@/context/AuthContext";

export const dynamic = "force-dynamic";

function pickArray<T>(primary: unknown, fallback: unknown): T[] {
  if (Array.isArray(primary) && primary.length > 0) return primary as T[];
  if (Array.isArray(fallback) && fallback.length > 0) return fallback as T[];
  return [];
}

/**
 * POST /api/profile/visibility
 * Allows a candidate to toggle `is_public`, gated on 100% profile completion
 * before enabling public discovery.
 */
export async function POST(req: NextRequest) {
  try {
    let user: {
      id: string;
      email?: string;
      user_metadata?: Record<string, unknown>;
    } | null = null;

    try {
      const authSupabase = await createServerAuthClient();
      const { data, error } = await authSupabase.auth.getUser();
      if (!error && data?.user) {
        user = data.user;
      }
    } catch {
      // Fallback to Bearer token below
    }

    if (!user) {
      const authHeader = req.headers.get("authorization");
      if (authHeader?.startsWith("Bearer ")) {
        const token = authHeader.substring(7);
        const serviceSupabase = getServiceSupabase();
        const { data, error } = await serviceSupabase.auth.getUser(token);
        if (!error && data?.user) {
          user = data.user;
        }
      }
    }

    if (!user) {
      return NextResponse.json(
        { error: "Unauthorized. Please sign in to update profile visibility." },
        { status: 401 }
      );
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body.isPublic !== "boolean") {
      return NextResponse.json(
        { error: "Invalid request payload. Expected { isPublic: boolean }." },
        { status: 400 }
      );
    }

    const targetPublic = body.isPublic;
    const serviceSupabase = getServiceSupabase();

    if (targetPublic) {
      const { data: profileRow } = await serviceSupabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .maybeSingle();

      const meta = user.user_metadata || {};
      const mergedProfile: CandidateProfile = {
        id: user.id,
        email: (profileRow?.email as string) || user.email || "",
        full_name:
          (profileRow?.full_name as string | null) ||
          (typeof meta.full_name === "string" ? meta.full_name : null),
        avatar_url:
          (profileRow?.avatar_url as string | null) ||
          (typeof meta.avatar_url === "string" ? meta.avatar_url : null) ||
          (typeof meta.picture === "string" ? meta.picture : null),
        headline: (profileRow?.headline as string | null) || null,
        phone: (profileRow?.phone as string | null) || null,
        location: (profileRow?.location as string | null) || null,
        summary: (profileRow?.summary as string | null) || null,
        resume_url:
          (profileRow?.resume_url as string | null) ||
          (typeof meta.resume_url === "string" ? meta.resume_url : null),
        resume_name:
          (profileRow?.resume_name as string | null) ||
          (typeof meta.resume_name === "string" ? meta.resume_name : null),
        skills: pickArray<string>(profileRow?.skills, meta.skills),
        experiences: pickArray(profileRow?.experiences, meta.experiences),
        educations: pickArray(profileRow?.educations, meta.educations),
        projects: pickArray(profileRow?.projects, meta.projects),
        categories: pickArray<string>(profileRow?.categories, meta.categories),
        target_roles: pickArray<string>(profileRow?.target_roles, meta.target_roles),
        target_locations: pickArray<string>(
          profileRow?.target_locations,
          meta.target_locations
        ),
        work_modes: pickArray<string>(profileRow?.work_modes, meta.work_modes),
        linkedin_url:
          (profileRow?.linkedin_url as string | null) ||
          (typeof meta.linkedin_url === "string" ? meta.linkedin_url : null),
        github_url:
          (profileRow?.github_url as string | null) ||
          (typeof meta.github_url === "string" ? meta.github_url : null),
        portfolio_url:
          (profileRow?.portfolio_url as string | null) ||
          (typeof meta.portfolio_url === "string" ? meta.portfolio_url : null),
        role: (profileRow?.role as string | null) || "candidate",
        is_public: Boolean(profileRow?.is_public),
      };

      const completion = computeProfileCompletion(mergedProfile);
      if (!completion.isComplete) {
        return NextResponse.json(
          {
            error: `Complete 100% of your profile before making it public (${completion.pct}% completed).`,
            completion,
          },
          { status: 400 }
        );
      }
    }

    const { error: updateError } = await serviceSupabase
      .from("profiles")
      .update({
        is_public: targetPublic,
        updated_at: new Date().toISOString(),
      })
      .eq("id", user.id);

    if (updateError && !updateError.message.includes("column")) {
      return serverErrorResponse(
        "POST /api/profile/visibility (update)",
        updateError,
        "Unable to update profile visibility right now."
      );
    }

    // Keep auth user_metadata synced as fallback
    try {
      await serviceSupabase.auth.admin.updateUserById(user.id, {
        user_metadata: {
          ...(user.user_metadata || {}),
          is_public: targetPublic,
        },
      });
    } catch (metaErr) {
      console.warn("Could not sync is_public to user_metadata:", metaErr);
    }

    return NextResponse.json({ success: true, isPublic: targetPublic });
  } catch (err: unknown) {
    return serverErrorResponse(
      "POST /api/profile/visibility",
      err,
      "Failed to update profile visibility."
    );
  }
}
