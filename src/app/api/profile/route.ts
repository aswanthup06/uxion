import { NextRequest, NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { createServerAuthClient, getServiceSupabase } from "@/lib/supabase/server";
import { serverErrorResponse } from "@/lib/api/error-response";
import { validateAndSanitizeProfilePayload } from "@/lib/validation/profile";
import { buildUsernameSlug, USERNAME_MAX_LENGTH } from "@/lib/validation/username";

export const dynamic = "force-dynamic";

const MAX_PROFILE_PAYLOAD_BYTES = 200 * 1024; // 200 KB

async function resolveAuthenticatedUser(req: NextRequest) {
  try {
    const authSupabase = await createServerAuthClient();
    const { data, error } = await authSupabase.auth.getUser();
    if (!error && data?.user) return data.user;
  } catch {
    // Fallback to Bearer token below
  }

  const authHeader = req.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    const token = authHeader.substring(7);
    const serviceSupabase = getServiceSupabase();
    const { data, error } = await serviceSupabase.auth.getUser(token);
    if (!error && data?.user) return data.user;
  }

  return null;
}

/**
 * PUT /api/profile
 * Server-validated profile update endpoint for candidate basics, preferences,
 * experiences, educations, and projects.
 */
export async function PUT(req: NextRequest) {
  try {
    const user = await resolveAuthenticatedUser(req);
    if (!user) {
      return NextResponse.json(
        { error: "Unauthorized. Please sign in to update your profile." },
        { status: 401 }
      );
    }

    const rawText = await req.text();
    if (Buffer.byteLength(rawText, "utf8") > MAX_PROFILE_PAYLOAD_BYTES) {
      return NextResponse.json(
        { error: "Profile payload exceeds maximum allowed size." },
        { status: 413 }
      );
    }

    let parsedBody: unknown;
    try {
      parsedBody = JSON.parse(rawText);
    } catch {
      return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
    }

    const validation = validateAndSanitizeProfilePayload(parsedBody);
    if (validation.error || !validation.data) {
      return NextResponse.json(
        { error: validation.error || "Invalid profile data." },
        { status: 400 }
      );
    }

    const clean = validation.data;
    const serviceSupabase = getServiceSupabase();

    const compatPayload: Record<string, unknown> = {
      id: user.id,
      email: user.email || "",
      ...clean,
      updated_at: new Date().toISOString(),
    };

    const optionalColumns = [
      "expected_salary",
      "notice_period",
      "show_immediate_badge",
      "categories",
      "target_roles",
      "target_locations",
      "work_modes",
      "experiences",
      "educations",
      "projects",
      "behance_url",
      "experience_years",
      "custom_links",
    ];

    if (!compatPayload.username) {
      const { data: existing } = await serviceSupabase
        .from("profiles")
        .select("username, full_name")
        .eq("id", user.id)
        .maybeSingle();

      if (!existing?.username) {
        const base = buildUsernameSlug(
          (compatPayload.full_name as string | undefined) || existing?.full_name,
          user.id
        );
        let candidate = base;
        for (let attempt = 2; attempt <= 20; attempt++) {
          const { data: taken } = await serviceSupabase
            .from("profiles")
            .select("id")
            .eq("username", candidate)
            .neq("id", user.id)
            .maybeSingle();
          if (!taken) break;
          const suffix = `-${attempt}`;
          candidate = `${base.slice(0, USERNAME_MAX_LENGTH - suffix.length)}${suffix}`;
        }
        compatPayload.username = candidate;
      }
    }

    let upsertDone = false;
    while (!upsertDone) {
      const { error } = await serviceSupabase
        .from("profiles")
        .upsert(compatPayload, { onConflict: "id" });

      if (!error) {
        upsertDone = true;
        break;
      }

      if (error.message.includes("column")) {
        let stripped = false;
        for (const col of optionalColumns) {
          if (error.message.includes(col) && col in compatPayload) {
            delete compatPayload[col];
            stripped = true;
          }
        }
        if (!stripped) {
          return serverErrorResponse(
            "PUT /api/profile",
            error,
            "Failed to save profile changes."
          );
        }
      } else {
        return serverErrorResponse(
          "PUT /api/profile",
          error,
          "Failed to save profile changes."
        );
      }
    }

    // Sync preferences & structured arrays to user_metadata when present
    const metaUpdates: Record<string, unknown> = {};
    for (const metaKey of [
      "full_name",
      "expected_salary",
      "notice_period",
      "show_immediate_badge",
      "categories",
      "target_roles",
      "target_locations",
      "work_modes",
      "experiences",
      "educations",
      "projects",
      "behance_url",
      "experience_years",
      "custom_links",
    ]) {
      if (metaKey in clean) {
        metaUpdates[metaKey] = clean[metaKey];
      }
    }

    if (Object.keys(metaUpdates).length > 0) {
      try {
        await serviceSupabase.auth.admin.updateUserById(user.id, {
          user_metadata: metaUpdates,
        });
      } catch (metaErr) {
        console.warn("Could not sync profile updates to auth metadata:", metaErr);
      }
    }

    revalidateTag("public-directory-talents", { expire: 0 });
    revalidatePath("/candidates");

    return NextResponse.json({ success: true });
  } catch (err) {
    return serverErrorResponse(
      "PUT /api/profile",
      err,
      "Failed to update profile."
    );
  }
}
