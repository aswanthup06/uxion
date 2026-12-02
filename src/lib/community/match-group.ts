// src/lib/community/match-group.ts
import { matchJobCategory } from "@/data/categories";
import type { Job } from "@/app/types/job";
import { normalizeWorkMode } from "@/lib/supabase/locations-data";
import {
  buildFallbackCommunityGroups,
  DEFAULT_COMMON_INVITE_LINK,
  DEFAULT_COMMUNITY_SETTINGS,
  type CommunityGroupRecord,
} from "./constants";
import { getCachedCommunityData } from "@/lib/supabase/communities";

export interface MatchedCommunityGroup {
  categoryName: string;
  regionName: string;
  groupName: string;
  groupDescription: string;
  link: string;
  isCommonFallback?: boolean;
}

function resolveJobCategory(
  job: Job,
  availableCategories: string[],
): string {
  // 1. Direct match on job.category
  if (job.category) {
    const direct = availableCategories.find(
      (c) => c.toLowerCase() === job.category?.trim().toLowerCase(),
    );
    if (direct) return direct;
  }

  // 2. Canonical category from job title
  const canonical = matchJobCategory(job.title);
  if (availableCategories.includes(canonical)) {
    return canonical;
  }

  // 3. Fallback to first available category (UI/UX & Product Design)
  return availableCategories[0] || "UI/UX & Product Design";
}

function textContainsMatch(locText: string, token: string): boolean {
  const normalized = token.trim().toLowerCase();
  if (!normalized) return false;
  const escaped = normalized.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`\\b${escaped}\\b`, "i").test(locText);
}

function selectRegionGroup(
  job: Job,
  categoryGroups: CommunityGroupRecord[],
): CommunityGroupRecord {
  const workMode = normalizeWorkMode(job.workMode, job.location);
  const locText = [
    job.primaryCity,
    job.primaryState,
    job.location,
    job.rawLocation,
    job.workModeNotes,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  const remoteGroup = categoryGroups.find((g) => g.isRemote);
  const otherStatesGroup = categoryGroups.find((g) => g.isOtherStates);

  // If remote with no strict physical state preference
  if (workMode === "Remote" && !job.primaryState && remoteGroup) {
    return remoteGroup;
  }

  // Check state_matches configured per group in DB
  for (const group of categoryGroups) {
    if (group.isRemote || group.isOtherStates) continue;
    if (group.stateMatches.some((token) => textContainsMatch(locText, token))) {
      return group;
    }
  }

  if ((workMode === "Remote" || locText.includes("remote")) && remoteGroup) {
    return remoteGroup;
  }

  return otherStatesGroup || remoteGroup || categoryGroups[0];
}

export function matchCommunityGroup(
  job: Job,
  groups?: CommunityGroupRecord[],
  fallbackCommonLink: string = DEFAULT_COMMON_INVITE_LINK,
): MatchedCommunityGroup {
  const pool =
    groups && groups.length > 0
      ? groups.filter((g) => g.isActive)
      : buildFallbackCommunityGroups(fallbackCommonLink);

  const availableCategories = Array.from(new Set(pool.map((g) => g.category)));
  const categoryName = resolveJobCategory(job, availableCategories);
  const categoryGroups = pool.filter((g) => g.category === categoryName);
  const effectiveGroups = categoryGroups.length > 0 ? categoryGroups : pool;

  const matchedGroup = selectRegionGroup(job, effectiveGroups);
  const cleanRegion = matchedGroup.groupName
    .replace(/\s+Jobs(\s+Group)?$/i, "")
    .trim();

  return {
    categoryName: matchedGroup.category,
    regionName: cleanRegion,
    groupName: matchedGroup.groupName,
    groupDescription: matchedGroup.description,
    link: matchedGroup.effectiveLink || DEFAULT_COMMUNITY_SETTINGS.updatesChannelLink,
    isCommonFallback: matchedGroup.isCommonFallback,
  };
}

export async function matchCommunityGroupFromDb(
  job: Job,
): Promise<MatchedCommunityGroup> {
  const data = await getCachedCommunityData();
  return matchCommunityGroup(
    job,
    data.groups,
    data.settings.commonInviteLink,
  );
}
