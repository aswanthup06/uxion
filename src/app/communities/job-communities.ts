// Fallback static community definitions aligned to the 15 JOB_CATEGORIES in src/data/categories.ts.
// Primary runtime source is Supabase (community_groups & community_settings), managed via /admin/communities.

import {
  buildFallbackCommunityGroups,
  COMMUNITY_REGIONS,
  DEFAULT_COMMON_INVITE_LINK,
  groupRecordsByCategory,
} from "@/lib/community/constants";

export const REGIONS = COMMUNITY_REGIONS.map((region) => ({
  name: region.name,
  description: region.description,
}));

export const COMMON_WHATSAPP_LINK = DEFAULT_COMMON_INVITE_LINK;

export const CATEGORIES = groupRecordsByCategory(
  buildFallbackCommunityGroups(DEFAULT_COMMON_INVITE_LINK),
);
