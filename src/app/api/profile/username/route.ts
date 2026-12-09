import { NextRequest, NextResponse } from "next/server";
import { createServerAuthClient, getServiceSupabase } from "@/lib/supabase/server";
import { serverErrorResponse } from "@/lib/api/error-response";
import { normalizeUsername, validateUsername } from "@/lib/validation/username";

export const dynamic = "force-dynamic";

type AuthUser = {
  id: string;
  email?: string;
  user_metadata?: Record<string, unknown>;
};

async function getRequestUser(req: NextRequest): Promise<AuthUser | null> {
  try {
    const authSupabase = await createServerAuthClient();
    const { data, error } = await authSupabase.auth.getUser();
    if (!error && data?.user) {
      return data.user as AuthUser;
    }
  } catch {
    // Fallback to Bearer token below
  }

  const authHeader = req.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    const token = authHeader.substring(7);
    const serviceSupabase = getServiceSupabase();
    const { data, error } = await serviceSupabase.auth.getUser(token);
    if (!error && data?.user) {
      return data.user as AuthUser;
    }
  }

  return null;
}

async function isUsernameTakenByOther(
  normalized: string,
  excludeUserId?: string | null
): Promise<boolean> {
  const serviceSupabase = getServiceSupabase();

  const { data: profileMatches, error: profileErr } = await serviceSupabase
    .from("profiles")
    .select("id, username")
    .ilike("username", normalized);

  if (!profileErr && Array.isArray(profileMatches)) {
    const takenInProfiles = profileMatches.some(
      (row) => row.id !== excludeUserId
    );
    if (takenInProfiles) return true;
  }

  // Fallback / dual-check against auth.users metadata (handles pre-migration rows)
  try {
    const { data: authList } = await serviceSupabase.auth.admin.listUsers({
      perPage: 1000,
    });
    const users = authList?.users || [];
    for (const u of users) {
      if (excludeUserId && u.id === excludeUserId) continue;
      const metaUsername =
        typeof u.user_metadata?.username === "string"
          ? normalizeUsername(u.user_metadata.username)
          : "";
      if (metaUsername && metaUsername === normalized) {
        return true;
      }
    }
  } catch {
    // Ignore auth list errors when profile index is the source of truth
  }

  return false;
}

/**
 * GET /api/profile/username?username=aswanth
 * Checks slug validity and availability without exposing who owns taken handles.
 */
export async function GET(req: NextRequest) {
  try {
    const raw = req.nextUrl.searchParams.get("username") || "";
    const validation = validateUsername(raw);

    if (!validation.valid) {
      return NextResponse.json(
        {
          available: false,
          normalized: validation.normalized,
          reason: validation.error,
        },
        { status: 200 }
      );
    }

    const user = await getRequestUser(req);
    const taken = await isUsernameTakenByOther(
      validation.normalized,
      user?.id ?? null
    );

    if (taken) {
      return NextResponse.json(
        {
          available: false,
          normalized: validation.normalized,
          reason: "This username is already taken.",
        },
        { status: 200 }
      );
    }

    return NextResponse.json(
      {
        available: true,
        normalized: validation.normalized,
      },
      { status: 200 }
    );
  } catch (err) {
    return serverErrorResponse(
      "GET /api/profile/username",
      err,
      "Failed to check username availability."
    );
  }
}

/**
 * POST /api/profile/username
 * Claims or updates the authenticated candidate's unique `/in/<username>` slug.
 */
export async function POST(req: NextRequest) {
  try {
    const user = await getRequestUser(req);
    if (!user) {
      return NextResponse.json(
        { error: "Unauthorized. Please sign in to set your profile username." },
        { status: 401 }
      );
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body.username !== "string") {
      return NextResponse.json(
        { error: "Invalid request payload. Expected { username: string }." },
        { status: 400 }
      );
    }

    const validation = validateUsername(body.username);
    if (!validation.valid) {
      return NextResponse.json(
        { error: validation.error || "Invalid username format." },
        { status: 400 }
      );
    }

    const normalized = validation.normalized;
    const taken = await isUsernameTakenByOther(normalized, user.id);
    if (taken) {
      return NextResponse.json(
        { error: "That username is already taken. Please try another." },
        { status: 409 }
      );
    }

    const serviceSupabase = getServiceSupabase();

    // Update profiles.username (gracefully tolerate missing column before SQL migration)
    const { error: upsertErr } = await serviceSupabase
      .from("profiles")
      .upsert(
        {
          id: user.id,
          email: user.email || "",
          username: normalized,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "id" }
      );

    if (upsertErr) {
      if (upsertErr.code === "23505") {
        return NextResponse.json(
          { error: "That username is already taken. Please try another." },
          { status: 409 }
        );
      }

      const isMissingColumn =
        upsertErr.code === "42703" ||
        upsertErr.message.includes("column") ||
        upsertErr.message.includes("schema cache");

      if (!isMissingColumn) {
        return serverErrorResponse(
          "POST /api/profile/username upsert",
          upsertErr,
          "Unable to update username."
        );
      }
    }

    // Mirror to auth user_metadata so AuthContext & metadata fallbacks stay synced
    await serviceSupabase.auth.admin.updateUserById(user.id, {
      user_metadata: {
        ...(user.user_metadata || {}),
        username: normalized,
      },
    });

    return NextResponse.json(
      {
        success: true,
        username: normalized,
      },
      { status: 200 }
    );
  } catch (err) {
    return serverErrorResponse(
      "POST /api/profile/username",
      err,
      "Failed to update profile username."
    );
  }
}
