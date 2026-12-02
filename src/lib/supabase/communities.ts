// src/lib/supabase/communities.ts
// Server-side data access layer for Zenoway WhatsApp communities and settings.

import { unstable_cache } from "next/cache";
import { getServerSupabase, getServiceSupabase, isSupabaseConfigured } from "./server";
import {
  buildFallbackCommunityGroups,
  DEFAULT_COMMON_INVITE_LINK,
  DEFAULT_COMMUNITY_SETTINGS,
  groupRecordsByCategory,
  type CommunityCategoryItem,
  type CommunityGroupRecord,
  type CommunitySettings,
} from "@/lib/community/constants";

interface DbCommunitySettingsRow {
  id: string;
  common_invite_link: string;
  updates_channel_name: string;
  updates_channel_description: string;
  updates_channel_link: string;
}

interface DbCommunityGroupRow {
  id: string;
  category: string;
  region_key: string;
  group_name: string;
  description: string | null;
  invite_link: string | null;
  state_matches: string[] | null;
  is_remote: boolean | null;
  is_other_states: boolean | null;
  is_active: boolean | null;
  display_order: number | null;
}

export interface CommunityDataPayload {
  settings: CommunitySettings;
  groups: CommunityGroupRecord[];
  categories: CommunityCategoryItem[];
  fromDatabase: boolean;
}

function mapSettingsRow(row?: DbCommunitySettingsRow | null): CommunitySettings {
  if (!row) return { ...DEFAULT_COMMUNITY_SETTINGS };
  return {
    commonInviteLink:
      row.common_invite_link?.trim() || DEFAULT_COMMON_INVITE_LINK,
    updatesChannelName:
      row.updates_channel_name?.trim() ||
      DEFAULT_COMMUNITY_SETTINGS.updatesChannelName,
    updatesChannelDescription:
      row.updates_channel_description?.trim() ||
      DEFAULT_COMMUNITY_SETTINGS.updatesChannelDescription,
    updatesChannelLink:
      row.updates_channel_link?.trim() ||
      DEFAULT_COMMUNITY_SETTINGS.updatesChannelLink,
  };
}

export function mapGroupRow(
  row: DbCommunityGroupRow,
  commonInviteLink: string,
): CommunityGroupRecord {
  const rawInvite = row.invite_link?.trim() || null;
  const effectiveLink = rawInvite || commonInviteLink || DEFAULT_COMMON_INVITE_LINK;

  return {
    id: row.id,
    category: row.category,
    regionKey: row.region_key,
    groupName: row.group_name,
    description: row.description || "",
    inviteLink: rawInvite,
    effectiveLink,
    isCommonFallback: !rawInvite,
    stateMatches: Array.isArray(row.state_matches) ? row.state_matches : [],
    isRemote: Boolean(row.is_remote),
    isOtherStates: Boolean(row.is_other_states),
    isActive: row.is_active !== false,
    displayOrder: typeof row.display_order === "number" ? row.display_order : 0,
  };
}

async function fetchPublicCommunityData(): Promise<CommunityDataPayload> {
  if (!isSupabaseConfigured()) {
    const groups = buildFallbackCommunityGroups();
    return {
      settings: { ...DEFAULT_COMMUNITY_SETTINGS },
      groups,
      categories: groupRecordsByCategory(groups),
      fromDatabase: false,
    };
  }

  try {
    const supabase = getServerSupabase();
    const [settingsRes, groupsRes] = await Promise.all([
      supabase
        .from("community_settings")
        .select(
          "id, common_invite_link, updates_channel_name, updates_channel_description, updates_channel_link",
        )
        .eq("id", "default")
        .maybeSingle(),
      supabase
        .from("community_groups")
        .select(
          "id, category, region_key, group_name, description, invite_link, state_matches, is_remote, is_other_states, is_active, display_order",
        )
        .eq("is_active", true)
        .order("display_order", { ascending: true }),
    ]);

    if (groupsRes.error) {
      if (
        groupsRes.error.code === "42P01" ||
        groupsRes.error.message.includes("does not exist")
      ) {
        const groups = buildFallbackCommunityGroups();
        return {
          settings: { ...DEFAULT_COMMUNITY_SETTINGS },
          groups,
          categories: groupRecordsByCategory(groups),
          fromDatabase: false,
        };
      }
      console.error("Failed to fetch community_groups:", groupsRes.error.message);
    }

    const settings = mapSettingsRow(
      settingsRes.data as DbCommunitySettingsRow | null,
    );
    const rows = (groupsRes.data || []) as DbCommunityGroupRow[];

    if (rows.length === 0) {
      const fallback = buildFallbackCommunityGroups(settings.commonInviteLink);
      return {
        settings,
        groups: fallback,
        categories: groupRecordsByCategory(fallback),
        fromDatabase: false,
      };
    }

    const groups = rows.map((row) => mapGroupRow(row, settings.commonInviteLink));
    return {
      settings,
      groups,
      categories: groupRecordsByCategory(groups),
      fromDatabase: true,
    };
  } catch (err) {
    console.error("Error loading community data:", err);
    const groups = buildFallbackCommunityGroups();
    return {
      settings: { ...DEFAULT_COMMUNITY_SETTINGS },
      groups,
      categories: groupRecordsByCategory(groups),
      fromDatabase: false,
    };
  }
}

export const getCachedCommunityData = unstable_cache(
  async () => fetchPublicCommunityData(),
  ["public-community-data"],
  {
    revalidate: 60,
    tags: ["communities"],
  },
);

export interface AdminCommunityOverview {
  settings: CommunitySettings;
  groups: CommunityGroupRecord[];
  jobCountsByCategory: Record<string, number>;
  candidateCountsByCategory: Record<string, number>;
  tableMissing: boolean;
}

export async function getAdminCommunityOverview(): Promise<AdminCommunityOverview> {
  const supabase = getServiceSupabase();

  const [settingsRes, groupsRes, jobsRes, profilesRes] = await Promise.all([
    supabase
      .from("community_settings")
      .select(
        "id, common_invite_link, updates_channel_name, updates_channel_description, updates_channel_link",
      )
      .eq("id", "default")
      .maybeSingle(),
    supabase
      .from("community_groups")
      .select(
        "id, category, region_key, group_name, description, invite_link, state_matches, is_remote, is_other_states, is_active, display_order",
      )
      .order("display_order", { ascending: true }),
    supabase
      .from("jobs")
      .select("category")
      .or("status.eq.published,status.is.null"),
    supabase.from("profiles").select("categories"),
  ]);

  const tableMissing = Boolean(
    groupsRes.error &&
      (groupsRes.error.code === "42P01" ||
        groupsRes.error.message.includes("does not exist")),
  );

  const settings = mapSettingsRow(
    settingsRes.error ? null : (settingsRes.data as DbCommunitySettingsRow | null),
  );

  const groups = tableMissing
    ? []
    : ((groupsRes.data || []) as DbCommunityGroupRow[]).map((row) =>
        mapGroupRow(row, settings.commonInviteLink),
      );

  const jobCountsByCategory: Record<string, number> = {};
  for (const row of (jobsRes.data || []) as Array<{ category: string | null }>) {
    const cat = row.category?.trim();
    if (cat) {
      jobCountsByCategory[cat] = (jobCountsByCategory[cat] || 0) + 1;
    }
  }

  const candidateCountsByCategory: Record<string, number> = {};
  for (const row of (profilesRes.data || []) as Array<{
    categories: string[] | null;
  }>) {
    if (!Array.isArray(row.categories)) continue;
    for (const cat of row.categories) {
      const trimmed = cat?.trim();
      if (trimmed) {
        candidateCountsByCategory[trimmed] =
          (candidateCountsByCategory[trimmed] || 0) + 1;
      }
    }
  }

  return {
    settings,
    groups,
    jobCountsByCategory,
    candidateCountsByCategory,
    tableMissing,
  };
}
