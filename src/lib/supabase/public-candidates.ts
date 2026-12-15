import { cache } from "react";
import { unstable_cache } from "next/cache";
import { computeProfileCompletion } from "@/app/profile/profile-view-helpers";
import { getServiceSupabase } from "@/lib/supabase/server";
import type {
  CandidateCustomLink,
  CandidateEducation,
  CandidateProfile,
  CandidateProject,
  WorkExperience,
} from "@/context/AuthContext";
import {
  resolveProfileVisibility,
  type ProfileVisibilityMode,
} from "@/lib/validation/visibility";
import { normalizeHttpUrl } from "@/lib/validation/url";
import { validateUsername } from "@/lib/validation/username";
import {
  computeExperienceYears,
  parseExperienceYears,
  resolveDisplayExperienceYears,
} from "@/lib/validation/profile";

export { computeExperienceYears };

export type ExperienceLevel = "Junior" | "Mid-Level" | "Senior" | "Lead";

export interface DirectoryTalent {
  id: string;
  username: string | null;
  name: string;
  role: string;
  category: string;
  categories: string[];
  avatarUrl: string;
  location: string;
  preferredLocations: string[];
  readyToRelocate: boolean;
  workMode: string;
  workModes: string[];
  experienceYears: number;
  isImmediateJoiner: boolean;
  experienceLevel: ExperienceLevel;
  bio: string;
  skills: string[];
  projectsCount: number;
  featuredProjectTitle: string | null;
  featuredProjectDescription?: string | null;
  featuredProjectThumbnail?: string | null;
  featuredProjectUrl?: string | null;
  portfolioUrl?: string | null;
  linkedinUrl?: string | null;
  githubUrl?: string | null;
  behanceUrl?: string | null;
  lastActive: string;
  activeDaysAgo: number;
  isDummy: boolean;
  isProfileComplete: boolean;
  completionPct: number;
  hasProfileDetails: boolean;
}

export interface PublicCandidateView {
  id: string;
  username: string | null;
  fullName: string;
  avatarUrl: string | null;
  headline: string;
  location: string;
  summary: string;
  skills: string[];
  experiences: WorkExperience[];
  experienceYears: number | null;
  educations: CandidateEducation[];
  projects: CandidateProject[];
  categories: string[];
  targetRoles: string[];
  targetLocations: string[];
  workModes: string[];
  portfolioUrl: string | null;
  linkedinUrl: string | null;
  githubUrl: string | null;
  behanceUrl: string | null;
  customLinks: CandidateCustomLink[];
  hasResume: boolean;
  hasPhone: boolean;
  isImmediateJoiner: boolean;
  isPublic: boolean;
  visibility: ProfileVisibilityMode;
  isListedOnTalents: boolean;
  isOwner: boolean;
  isOwnerPreview: boolean;
  isDummy: boolean;
}

function pickNonEmptyArray<T>(primary: unknown, fallback: unknown): T[] {
  if (Array.isArray(primary) && primary.length > 0) return primary as T[];
  if (Array.isArray(fallback) && fallback.length > 0) return fallback as T[];
  return [];
}

function isImmediateNoticePeriod(value: unknown): boolean {
  return typeof value === "string" && value.trim().toLowerCase() === "immediate";
}

export function getExperienceLevel(years: number): ExperienceLevel {
  if (years >= 8) return "Lead";
  if (years >= 5) return "Senior";
  if (years >= 2) return "Mid-Level";
  return "Junior";
}

function formatRelativeActive(dateStr?: string | null): {
  label: string;
  daysAgo: number;
} {
  if (!dateStr) return { label: "Active recently", daysAgo: 7 };
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) {
    return { label: "Active recently", daysAgo: 7 };
  }
  const diffMs = Math.max(0, Date.now() - parsed.getTime());
  const daysAgo = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (daysAgo === 0) return { label: "Active today", daysAgo: 0 };
  if (daysAgo === 1) return { label: "Active 1d ago", daysAgo: 1 };
  if (daysAgo <= 30) return { label: `Active ${daysAgo}d ago`, daysAgo };
  return { label: "Active recently", daysAgo };
}

export function mergeProfileRowWithMeta(
  row: Record<string, unknown> | null,
  authUser?: {
    id: string;
    email?: string;
    created_at?: string;
    updated_at?: string;
    user_metadata?: Record<string, unknown>;
  } | null
): CandidateProfile | null {
  if (!row && !authUser) return null;
  const meta = (authUser?.user_metadata || {}) as Record<string, unknown>;

  const id = (row?.id as string) || authUser?.id || "";
  if (!id) return null;

  const isPublic =
    typeof row?.is_public === "boolean"
      ? row.is_public
      : typeof meta.is_public === "boolean"
        ? meta.is_public
        : true;
  const visibility = resolveProfileVisibility(
    row?.visibility ?? meta.visibility,
    isPublic
  );

  const rawUsername =
    (row?.username as string | null) ||
    (typeof meta.username === "string" ? meta.username : null);
  const usernameCheck = validateUsername(rawUsername);

  return {
    id,
    username: usernameCheck.valid ? usernameCheck.normalized : null,
    email: (row?.email as string) || authUser?.email || "",
    full_name:
      (row?.full_name as string | null) ||
      (typeof meta.full_name === "string" ? meta.full_name : null) ||
      (typeof meta.name === "string" ? meta.name : null) ||
      "Candidate",
    avatar_url:
      (row?.avatar_url as string | null) ||
      (typeof meta.avatar_url === "string" ? meta.avatar_url : null) ||
      (typeof meta.picture === "string" ? meta.picture : null),
    headline: (row?.headline as string | null) || null,
    phone: (row?.phone as string | null) || null,
    location: (row?.location as string | null) || null,
    expected_salary:
      (row?.expected_salary as string | null) ||
      (typeof meta.expected_salary === "string" ? meta.expected_salary : null),
    notice_period:
      (row?.notice_period as string | null) ||
      (typeof meta.notice_period === "string" ? meta.notice_period : null),
    show_immediate_badge:
      typeof row?.show_immediate_badge === "boolean"
        ? row.show_immediate_badge
        : typeof meta.show_immediate_badge === "boolean"
          ? meta.show_immediate_badge
          : true,
    experience_years:
      parseExperienceYears(row?.experience_years) ??
      parseExperienceYears(meta.experience_years),
    summary: (row?.summary as string | null) || null,
    resume_url:
      (row?.resume_url as string | null) ||
      (typeof meta.resume_url === "string" ? meta.resume_url : null),
    resume_name:
      (row?.resume_name as string | null) ||
      (typeof meta.resume_name === "string" ? meta.resume_name : null),
    skills: pickNonEmptyArray<string>(row?.skills, meta.skills),
    experiences: pickNonEmptyArray<WorkExperience>(
      row?.experiences,
      meta.experiences
    ),
    educations: pickNonEmptyArray<CandidateEducation>(
      row?.educations,
      meta.educations
    ),
    projects: pickNonEmptyArray<CandidateProject>(row?.projects, meta.projects),
    categories: pickNonEmptyArray<string>(row?.categories, meta.categories),
    target_roles: pickNonEmptyArray<string>(row?.target_roles, meta.target_roles),
    target_locations: pickNonEmptyArray<string>(
      row?.target_locations,
      meta.target_locations
    ),
    work_modes: pickNonEmptyArray<string>(row?.work_modes, meta.work_modes),
    linkedin_url:
      (row?.linkedin_url as string | null) ||
      (typeof meta.linkedin_url === "string" ? meta.linkedin_url : null),
    github_url:
      (row?.github_url as string | null) ||
      (typeof meta.github_url === "string" ? meta.github_url : null),
    behance_url:
      (row?.behance_url as string | null) ||
      (typeof meta.behance_url === "string" ? meta.behance_url : null),
    portfolio_url:
      (row?.portfolio_url as string | null) ||
      (typeof meta.portfolio_url === "string" ? meta.portfolio_url : null),
    custom_links: pickNonEmptyArray<CandidateCustomLink>(
      row?.custom_links,
      meta.custom_links
    ),
    role: (row?.role as string | null) || "candidate",
    is_public: visibility === "public",
    visibility,
    created_at: (row?.created_at as string | undefined) || authUser?.created_at,
    updated_at: (row?.updated_at as string | undefined) || authUser?.updated_at,
  };
}

const DIRECTORY_BASE_COLUMNS = [
  "id",
  "username",
  "email",
  "full_name",
  "avatar_url",
  "headline",
  "location",
  "summary",
  "skills",
  "experiences",
  "experience_years",
  "notice_period",
  "educations",
  "projects",
  "categories",
  "target_roles",
  "target_locations",
  "work_modes",
  "resume_url",
  "linkedin_url",
  "portfolio_url",
  "github_url",
  "is_public",
  "visibility",
  "created_at",
  "updated_at",
];

const DIRECTORY_PROFILE_COLUMNS = [
  ...DIRECTORY_BASE_COLUMNS,
  "show_immediate_badge",
].join(", ");

const DIRECTORY_PROFILE_FALLBACK_COLUMNS = DIRECTORY_BASE_COLUMNS.join(", ");

function buildDirectoryTalentFromRow(
  row: Record<string, unknown>
): DirectoryTalent | null {
  const id = row.id as string | undefined;
  if (!id) return null;

  const merged = mergeProfileRowWithMeta(row);
  if (!merged) return null;

  const experiences = merged.experiences || [];
  const educations = merged.educations || [];
  const projects = merged.projects || [];
  const categories = merged.categories || [];
  const targetLocations = merged.target_locations || [];
  const workModes = merged.work_modes || [];

  const completion = computeProfileCompletion(merged);
  const hasProfileDetails = Boolean(
    merged.headline?.trim() ||
      merged.summary?.trim() ||
      (merged.skills || []).length > 0 ||
      experiences.length > 0 ||
      educations.length > 0 ||
      projects.length > 0
  );

  const explicitExpYears = parseExperienceYears(merged.experience_years);
  const expYears =
    explicitExpYears !== null
      ? explicitExpYears
      : computeExperienceYears(experiences);
  const expLevel = getExperienceLevel(expYears);
  const active = formatRelativeActive(merged.updated_at || merged.created_at);
  const featuredProj =
    projects.find((p) => p.is_featured) ?? projects[0] ?? null;

  const currentCity = (merged.location || "").split(",")[0]?.trim().toLowerCase() || "";
  const readyToRelocate =
    targetLocations.length > 1 ||
    targetLocations.some((l) => {
      const lower = l.trim().toLowerCase();
      const targetCity = lower.split(",")[0]?.trim() || "";
      return (
        (currentCity && targetCity && targetCity !== currentCity) ||
        lower.includes("remote") ||
        lower.includes("pan-india") ||
        lower.includes("worldwide")
      );
    });

  return {
    id: merged.id,
    username: merged.username || null,
    name: merged.full_name || "Candidate",
    role: merged.headline || "Tech & Design Talent",
    category: categories[0] || "Other Tech & Creative",
    categories,
    avatarUrl: merged.avatar_url || "",
    location: merged.location || "",
    preferredLocations: targetLocations,
    readyToRelocate,
    workMode: workModes[0] || "",
    workModes,
    experienceYears: expYears,
    isImmediateJoiner:
      isImmediateNoticePeriod(merged.notice_period) &&
      merged.show_immediate_badge !== false,
    experienceLevel: expLevel,
    bio: merged.summary || "",
    skills: merged.skills || [],
    projectsCount: projects.length,
    featuredProjectTitle: featuredProj?.title || null,
    featuredProjectDescription: featuredProj?.description || null,
    featuredProjectThumbnail: featuredProj?.thumbnail_url || null,
    featuredProjectUrl: featuredProj?.demo_url || null,
    portfolioUrl: normalizeHttpUrl(merged.portfolio_url),
    linkedinUrl: normalizeHttpUrl(merged.linkedin_url),
    githubUrl: normalizeHttpUrl(merged.github_url),
    behanceUrl: normalizeHttpUrl(merged.behance_url),
    lastActive: active.label,
    activeDaysAgo: active.daysAgo,
    isDummy: merged.email.toLowerCase().endsWith("@zenoway.local"),
    isProfileComplete: completion.isComplete,
    completionPct: completion.pct,
    hasProfileDetails,
  };
}

/**
 * Fetches all public candidate profiles for the /candidates directory.
 * Strictly strips private PII (email, phone, resume_url) and skips Auth Admin listUsers.
 */
async function fetchPublicDirectoryTalentsUncached(): Promise<DirectoryTalent[]> {
  try {
    const supabase = getServiceSupabase();
    let { data, error } = await supabase
      .from("profiles")
      .select(DIRECTORY_PROFILE_COLUMNS)
      .eq("is_public", true)
      .order("updated_at", { ascending: false })
      .limit(500);

    if (error && error.message?.includes("show_immediate_badge")) {
      const fallback = await supabase
        .from("profiles")
        .select(DIRECTORY_PROFILE_FALLBACK_COLUMNS)
        .eq("is_public", true)
        .order("updated_at", { ascending: false })
        .limit(500);
      data = fallback.data as typeof data;
      error = fallback.error;
    }

    if (error || !Array.isArray(data)) {
      return [];
    }

    const talents: DirectoryTalent[] = [];

    for (const row of data as unknown as Record<string, unknown>[]) {
      if (row.is_public === false) continue;
      const talent = buildDirectoryTalentFromRow(row);
      if (talent) talents.push(talent);
    }

    talents.sort((a, b) => {
      if (a.isProfileComplete !== b.isProfileComplete) {
        return a.isProfileComplete ? -1 : 1;
      }
      if (a.hasProfileDetails !== b.hasProfileDetails) {
        return a.hasProfileDetails ? -1 : 1;
      }
      if (a.completionPct !== b.completionPct) {
        return b.completionPct - a.completionPct;
      }
      return 0;
    });

    return talents;
  } catch (err) {
    console.warn("Could not load public directory talents:", err);
    return [];
  }
}

export const getPublicDirectoryTalents = unstable_cache(
  fetchPublicDirectoryTalentsUncached,
  ["public-directory-talents"],
  {
    revalidate: 60,
    tags: ["public-directory-talents"],
  }
);

async function hasApprovedCandidateAccess(
  candidateId: string,
  viewerUserId: string
): Promise<boolean> {
  try {
    const supabase = getServiceSupabase();
    const { data, error } = await supabase
      .from("candidate_access_requests")
      .select("id")
      .eq("requester_id", viewerUserId)
      .eq("candidate_id", candidateId)
      .eq("status", "approved")
      .limit(1);

    if (error || !Array.isArray(data)) return false;
    return data.length > 0;
  } catch {
    return false;
  }
}

function buildPublicCandidateView(
  merged: CandidateProfile | null,
  viewerUserId?: string | null,
  allowPrivateAccess = false
): PublicCandidateView | null {
  if (!merged) return null;

  const isOwner = Boolean(viewerUserId && viewerUserId === merged.id);
  const visibility = resolveProfileVisibility(merged.visibility, merged.is_public);
  if (visibility === "private" && !isOwner && !allowPrivateAccess) {
    return null;
  }

  const isListedOnTalents = visibility === "public";

  return {
    id: merged.id,
    username: merged.username || null,
    fullName: merged.full_name || "Candidate",
    avatarUrl: merged.avatar_url || null,
    headline: merged.headline || "",
    location: merged.location || "",
    summary: merged.summary || "",
    skills: merged.skills || [],
    experiences: merged.experiences || [],
    experienceYears: resolveDisplayExperienceYears(
      merged.experience_years,
      merged.experiences || []
    ),
    educations: merged.educations || [],
    projects: merged.projects || [],
    categories: merged.categories || [],
    targetRoles: merged.target_roles || [],
    targetLocations: merged.target_locations || [],
    workModes: merged.work_modes || [],
    portfolioUrl: normalizeHttpUrl(merged.portfolio_url),
    linkedinUrl: normalizeHttpUrl(merged.linkedin_url),
    githubUrl: normalizeHttpUrl(merged.github_url),
    behanceUrl: normalizeHttpUrl(merged.behance_url),
    customLinks: (merged.custom_links || [])
      .map((item, idx) => {
        const safeUrl = normalizeHttpUrl(item?.url);
        if (!safeUrl) return null;
        return {
          id: item.id || `link_${idx}`,
          label: (item.label || "Website").trim().slice(0, 40),
          url: safeUrl,
        };
      })
      .filter((x): x is CandidateCustomLink => Boolean(x)),
    hasResume: Boolean(merged.resume_url),
    hasPhone: Boolean(merged.phone),
    isImmediateJoiner:
      isImmediateNoticePeriod(merged.notice_period) &&
      merged.show_immediate_badge !== false,
    isPublic: isListedOnTalents,
    visibility,
    isListedOnTalents,
    isOwner,
    isOwnerPreview: isOwner && !isListedOnTalents,
    isDummy: merged.email.toLowerCase().endsWith("@zenoway.local"),
  };
}

const fetchMergedCandidateById = cache(async function fetchMergedCandidateById(
  id: string
): Promise<CandidateProfile | null> {
  if (!id) return null;
  try {
    const supabase = getServiceSupabase();
    const { data: profileRow, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    const hasFullName =
      typeof profileRow?.full_name === "string" &&
      profileRow.full_name.trim().length > 0;
    const authRes =
      profileRow && hasFullName
        ? { data: { user: null } }
        : await supabase.auth.admin
            .getUserById(id)
            .catch(() => ({ data: { user: null } }));

    if (error && !authRes.data?.user) return null;

    return mergeProfileRowWithMeta(
      (profileRow as Record<string, unknown> | null) || null,
      authRes.data?.user || null
    );
  } catch (err) {
    console.warn("Could not load public candidate profile:", err);
    return null;
  }
});

const fetchMergedCandidateByUsername = cache(async function fetchMergedCandidateByUsername(
  normalizedUsername: string
): Promise<CandidateProfile | null> {
  try {
    const supabase = getServiceSupabase();
    const { data: profileRow, error: profileErr } = await supabase
      .from("profiles")
      .select("*")
      .ilike("username", normalizedUsername)
      .maybeSingle();

    if (profileErr || !profileRow?.id) {
      return null;
    }

    const hasFullName =
      typeof profileRow.full_name === "string" &&
      profileRow.full_name.trim().length > 0;
    const authRes = hasFullName
      ? { data: { user: null } }
      : await supabase.auth.admin
          .getUserById(profileRow.id as string)
          .catch(() => ({ data: { user: null } }));
    return mergeProfileRowWithMeta(
      profileRow as Record<string, unknown>,
      authRes.data?.user || null
    );
  } catch (err) {
    console.warn("Could not load public candidate by username:", err);
    return null;
  }
});

export type CandidateLookupResult =
  | { status: "found"; candidate: PublicCandidateView }
  | { status: "private" }
  | { status: "not_found" };

async function resolveCandidateLookup(
  merged: CandidateProfile | null,
  viewerUserId?: string | null
): Promise<CandidateLookupResult> {
  if (!merged) return { status: "not_found" };

  const isOwner = Boolean(viewerUserId && viewerUserId === merged.id);
  const visibility = resolveProfileVisibility(merged.visibility, merged.is_public);
  const allowPrivateAccess =
    visibility === "private" && !isOwner && viewerUserId
      ? await hasApprovedCandidateAccess(merged.id, viewerUserId)
      : false;

  const view = buildPublicCandidateView(merged, viewerUserId, allowPrivateAccess);
  if (!view) {
    return { status: "private" };
  }
  return { status: "found", candidate: view };
}

async function resolvePublicCandidateView(
  merged: CandidateProfile | null,
  viewerUserId?: string | null
): Promise<PublicCandidateView | null> {
  const result = await resolveCandidateLookup(merged, viewerUserId);
  return result.status === "found" ? result.candidate : null;
}

/**
 * Fetches a single public candidate profile by ID for direct link access.
 * Talents listing restriction is enforced separately in `getPublicDirectoryTalents()`.
 * Strictly strips email, phone, and raw resume URL from public responses.
 */
export const getPublicCandidateById = cache(async function getPublicCandidateById(
  id: string,
  viewerUserId?: string | null
): Promise<PublicCandidateView | null> {
  const merged = await fetchMergedCandidateById(id);
  return resolvePublicCandidateView(merged, viewerUserId);
});

export const getPublicCandidateLookupById = cache(
  async function getPublicCandidateLookupById(
    id: string,
    viewerUserId?: string | null
  ): Promise<CandidateLookupResult> {
    const merged = await fetchMergedCandidateById(id);
    return resolveCandidateLookup(merged, viewerUserId);
  }
);

/**
 * Fetches a single public candidate profile by unique `/in/<username>` slug.
 * Rejects invalid/reserved slugs before querying Supabase.
 */
export const getPublicCandidateByUsername = cache(async function getPublicCandidateByUsername(
  username: string,
  viewerUserId?: string | null
): Promise<PublicCandidateView | null> {
  const check = validateUsername(username);
  if (!check.valid) return null;

  const merged = await fetchMergedCandidateByUsername(check.normalized);
  return resolvePublicCandidateView(merged, viewerUserId);
});

export const getPublicCandidateLookupByUsername = cache(
  async function getPublicCandidateLookupByUsername(
    username: string,
    viewerUserId?: string | null
  ): Promise<CandidateLookupResult> {
    const check = validateUsername(username);
    if (!check.valid) return { status: "not_found" };

    const merged = await fetchMergedCandidateByUsername(check.normalized);
    return resolveCandidateLookup(merged, viewerUserId);
  }
);

const STATUS_PRIORITY: Record<string, number> = {
  approved: 3,
  pending: 2,
  declined: 1,
};

export async function getRequestedCandidatesSummaryForViewer(
  viewerUserId: string
): Promise<{
  requestedIds: string[];
  statusByCandidateId: Record<string, "pending" | "approved" | "declined">;
  requestedTalents: DirectoryTalent[];
}> {
  if (!viewerUserId) {
    return { requestedIds: [], statusByCandidateId: {}, requestedTalents: [] };
  }

  try {
    const supabase = getServiceSupabase();
    const { data: reqRows, error: reqErr } = await supabase
      .from("candidate_access_requests")
      .select("candidate_id, status")
      .eq("requester_id", viewerUserId)
      .order("created_at", { ascending: false });

    if (reqErr || !Array.isArray(reqRows) || reqRows.length === 0) {
      return { requestedIds: [], statusByCandidateId: {}, requestedTalents: [] };
    }

    const statusByCandidateId: Record<string, "pending" | "approved" | "declined"> = {};
    const orderedIds: string[] = [];

    for (const row of reqRows as Array<{ candidate_id?: string; status?: string }>) {
      const cid = row.candidate_id;
      if (!cid) continue;
      const status =
        row.status === "approved" || row.status === "pending" || row.status === "declined"
          ? row.status
          : "pending";
      if (!statusByCandidateId[cid]) {
        orderedIds.push(cid);
        statusByCandidateId[cid] = status;
      } else if ((STATUS_PRIORITY[status] || 0) > (STATUS_PRIORITY[statusByCandidateId[cid]] || 0)) {
        statusByCandidateId[cid] = status;
      }
    }

    if (orderedIds.length === 0) {
      return { requestedIds: [], statusByCandidateId: {}, requestedTalents: [] };
    }

    let { data: profileRows, error: profileRowsErr } = await supabase
      .from("profiles")
      .select(DIRECTORY_PROFILE_COLUMNS)
      .in("id", orderedIds);

    if (profileRowsErr && profileRowsErr.message?.includes("show_immediate_badge")) {
      const fallback = await supabase
        .from("profiles")
        .select(DIRECTORY_PROFILE_FALLBACK_COLUMNS)
        .in("id", orderedIds);
      profileRows = fallback.data as typeof profileRows;
    }

    const talentById = new Map<string, DirectoryTalent>();
    for (const row of (profileRows || []) as unknown as Record<string, unknown>[]) {
      const id = row.id as string | undefined;
      if (!id) continue;
      const visibility = resolveProfileVisibility(row.visibility, row.is_public);
      if (visibility === "private" && statusByCandidateId[id] !== "approved") {
        continue;
      }
      const talent = buildDirectoryTalentFromRow(row);
      if (talent) {
        talentById.set(id, talent);
      }
    }

    const visibleIds = orderedIds.filter((id) => talentById.has(id));
    const requestedTalents = visibleIds
      .map((id) => talentById.get(id))
      .filter((t): t is DirectoryTalent => Boolean(t));

    return {
      requestedIds: visibleIds,
      statusByCandidateId,
      requestedTalents,
    };
  } catch (err) {
    console.warn("Could not load requested candidates summary:", err);
    return { requestedIds: [], statusByCandidateId: {}, requestedTalents: [] };
  }
}
