import { NextRequest, NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { isAuthorizedAdminRequest } from "@/lib/auth/admin";
import { getServiceSupabase } from "@/lib/supabase/server";
import { getAdminCommunityOverview } from "@/lib/supabase/communities";
import {
  buildFallbackCommunityGroups,
  DEFAULT_COMMUNITY_SETTINGS,
} from "@/lib/community/constants";
import { JOB_CATEGORIES } from "@/data/categories";

function invalidateCommunityCaches() {
  revalidateTag("communities", "max");
  revalidatePath("/communities");
  revalidatePath("/jobs/[id]", "page");
}

function sanitizeOptionalLink(raw?: string | null): string | null {
  const trimmed = raw?.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

function isValidHttpUrl(raw?: string | null): boolean {
  const trimmed = raw?.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

function slugifyRegionKey(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

export async function GET(req: NextRequest) {
  if (!(await isAuthorizedAdminRequest(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const overview = await getAdminCommunityOverview();
    return NextResponse.json(overview);
  } catch (err) {
    console.error("GET /api/admin/communities error:", err);
    return NextResponse.json(
      { error: "Failed to load community management data" },
      { status: 500 },
    );
  }
}

export async function POST(req: NextRequest) {
  if (!(await isAuthorizedAdminRequest(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const applyToAllCategories = Boolean(body.applyToAllCategories);
    const category = String(body.category || "").trim();
    const groupName = String(body.groupName || "").trim();
    const description = String(body.description || "").trim();
    const rawRegionKey = String(body.regionKey || groupName).trim();
    const regionKey = slugifyRegionKey(rawRegionKey);
    const rawInviteLink = body.inviteLink ? String(body.inviteLink).trim() : "";

    if ((!applyToAllCategories && !category) || !groupName || !regionKey) {
      return NextResponse.json(
        { error: "Category, group name, and region key are required." },
        { status: 400 },
      );
    }

    if (rawInviteLink && !isValidHttpUrl(rawInviteLink)) {
      return NextResponse.json(
        { error: "Please enter a valid http/https WhatsApp link." },
        { status: 400 },
      );
    }

    const stateMatches = Array.isArray(body.stateMatches)
      ? body.stateMatches.map((s: unknown) => String(s).trim()).filter(Boolean)
      : String(body.stateMatches || "")
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);

    const supabase = getServiceSupabase();

    if (applyToAllCategories) {
      const targetCategories = Array.isArray(body.categories) && body.categories.length > 0
        ? body.categories.map((c: unknown) => String(c).trim()).filter(Boolean)
        : [...JOB_CATEGORIES];

      const rows = targetCategories.map((cat: string, idx: number) => ({
        category: cat,
        region_key: regionKey,
        group_name: groupName,
        description,
        invite_link: rawInviteLink || null,
        state_matches: stateMatches,
        is_remote: Boolean(body.isRemote),
        is_other_states: Boolean(body.isOtherStates),
        is_active: body.isActive !== false,
        display_order: (idx + 1) * 100 + 50,
      }));

      const { data, error } = await supabase
        .from("community_groups")
        .upsert(rows, {
          onConflict: "category,region_key",
          ignoreDuplicates: true,
        })
        .select("*");

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }

      invalidateCommunityCaches();
      return NextResponse.json(
        { groups: data || [], createdCount: (data || []).length },
        { status: 201 },
      );
    }

    const { data, error } = await supabase
      .from("community_groups")
      .insert({
        category,
        region_key: regionKey,
        group_name: groupName,
        description,
        invite_link: rawInviteLink || null,
        state_matches: stateMatches,
        is_remote: Boolean(body.isRemote),
        is_other_states: Boolean(body.isOtherStates),
        is_active: body.isActive !== false,
        display_order: Number(body.displayOrder) || 999,
      })
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    invalidateCommunityCaches();
    return NextResponse.json({ group: data }, { status: 201 });
  } catch (err) {
    console.error("POST /api/admin/communities error:", err);
    return NextResponse.json(
      { error: "Failed to create community group" },
      { status: 500 },
    );
  }
}

export async function PATCH(req: NextRequest) {
  if (!(await isAuthorizedAdminRequest(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const supabase = getServiceSupabase();

    if (body.action === "update_settings") {
      const commonInviteLink = String(body.commonInviteLink || "").trim();
      const updatesChannelLink = String(body.updatesChannelLink || "").trim();
      const updatesChannelName =
        String(body.updatesChannelName || "").trim() ||
        DEFAULT_COMMUNITY_SETTINGS.updatesChannelName;
      const updatesChannelDescription =
        String(body.updatesChannelDescription || "").trim() ||
        DEFAULT_COMMUNITY_SETTINGS.updatesChannelDescription;

      if (!isValidHttpUrl(commonInviteLink)) {
        return NextResponse.json(
          { error: "Common fallback link must be a valid URL." },
          { status: 400 },
        );
      }

      if (!isValidHttpUrl(updatesChannelLink)) {
        return NextResponse.json(
          { error: "Updates channel link must be a valid URL." },
          { status: 400 },
        );
      }

      const { error } = await supabase.from("community_settings").upsert(
        {
          id: "default",
          common_invite_link: commonInviteLink,
          updates_channel_name: updatesChannelName,
          updates_channel_description: updatesChannelDescription,
          updates_channel_link: updatesChannelLink,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "id" },
      );

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }

      invalidateCommunityCaches();
      return NextResponse.json({ ok: true });
    }

    if (body.action === "seed_defaults") {
      await supabase.from("community_settings").upsert(
        {
          id: "default",
          common_invite_link: DEFAULT_COMMUNITY_SETTINGS.commonInviteLink,
          updates_channel_name: DEFAULT_COMMUNITY_SETTINGS.updatesChannelName,
          updates_channel_description:
            DEFAULT_COMMUNITY_SETTINGS.updatesChannelDescription,
          updates_channel_link: DEFAULT_COMMUNITY_SETTINGS.updatesChannelLink,
        },
        { onConflict: "id", ignoreDuplicates: true },
      );

      const defaults = buildFallbackCommunityGroups();
      const rows = defaults.map((g) => ({
        category: g.category,
        region_key: g.regionKey,
        group_name: g.groupName,
        description: g.description,
        invite_link: g.inviteLink,
        state_matches: g.stateMatches,
        is_remote: g.isRemote,
        is_other_states: g.isOtherStates,
        is_active: g.isActive,
        display_order: g.displayOrder,
      }));

      const { error } = await supabase
        .from("community_groups")
        .upsert(rows, {
          onConflict: "category,region_key",
          ignoreDuplicates: true,
        });

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }

      invalidateCommunityCaches();
      return NextResponse.json({ ok: true, seeded: rows.length });
    }

    const id = String(body.id || "").trim();
    if (!id) {
      return NextResponse.json(
        { error: "Group ID is required for update." },
        { status: 400 },
      );
    }

    const updatePayload: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };

    if (body.category !== undefined) {
      updatePayload.category = String(body.category).trim();
    }
    if (body.groupName !== undefined) {
      updatePayload.group_name = String(body.groupName).trim();
    }
    if (body.description !== undefined) {
      updatePayload.description = String(body.description).trim();
    }
    if (body.inviteLink !== undefined) {
      const raw = String(body.inviteLink || "").trim();
      if (raw && !isValidHttpUrl(raw)) {
        return NextResponse.json(
          { error: "Invite link must be a valid http/https URL or left empty." },
          { status: 400 },
        );
      }
      updatePayload.invite_link = sanitizeOptionalLink(raw);
    }
    if (body.stateMatches !== undefined) {
      updatePayload.state_matches = Array.isArray(body.stateMatches)
        ? body.stateMatches.map((s: unknown) => String(s).trim()).filter(Boolean)
        : String(body.stateMatches || "")
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean);
    }
    if (body.isRemote !== undefined) {
      updatePayload.is_remote = Boolean(body.isRemote);
    }
    if (body.isOtherStates !== undefined) {
      updatePayload.is_other_states = Boolean(body.isOtherStates);
    }
    if (body.isActive !== undefined) {
      updatePayload.is_active = Boolean(body.isActive);
    }

    const { data, error } = await supabase
      .from("community_groups")
      .update(updatePayload)
      .eq("id", id)
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    invalidateCommunityCaches();
    return NextResponse.json({ group: data });
  } catch (err) {
    console.error("PATCH /api/admin/communities error:", err);
    return NextResponse.json(
      { error: "Failed to update community group" },
      { status: 500 },
    );
  }
}

export async function DELETE(req: NextRequest) {
  if (!(await isAuthorizedAdminRequest(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const id = req.nextUrl.searchParams.get("id")?.trim();
    if (!id) {
      return NextResponse.json(
        { error: "Group ID is required." },
        { status: 400 },
      );
    }

    const supabase = getServiceSupabase();
    const { error } = await supabase
      .from("community_groups")
      .delete()
      .eq("id", id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    invalidateCommunityCaches();
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/admin/communities error:", err);
    return NextResponse.json(
      { error: "Failed to delete community group" },
      { status: 500 },
    );
  }
}
