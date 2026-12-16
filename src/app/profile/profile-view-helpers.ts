import type { User } from "@supabase/supabase-js";
import type {
  CandidateEducation,
  CandidateProfile,
  CandidateProject,
  WorkExperience,
} from "@/context/AuthContext";
import { normalizeHttpUrl } from "@/lib/validation/url";
import {
  parseExperienceYears,
  resolveDisplayExperienceYears,
} from "@/lib/validation/profile";

export function formatExperienceMonth(ym?: string | null): string {
  if (!ym) return "";
  const [year, month] = ym.split("-");
  if (!year || !month) return ym;
  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  const mIdx = parseInt(month, 10) - 1;
  return `${months[mIdx] || month} ${year}`;
}

export function formatExperienceDescription(text: string): string {
  return text
    .replace(/\r\n?/g, "\n")
    .split(/\n{2,}/)
    .map((block) => {
      const lines = block
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean);
      const isBulletBlock = lines.some((line) =>
        /^(?:[-•*]|\d+[.)])\s+/.test(line)
      );
      return isBulletBlock ? lines.join("\n") : lines.join(" ");
    })
    .filter(Boolean)
    .join("\n\n");
}

export function sanitizeProjectThumbnailUrl(raw?: string | null): string | null {
  const value = raw?.trim();
  if (!value) return null;
  // Reject protocol-relative paths (// or /\) and backslashes outright
  if (/^[/\\]{2}/.test(value) || value.includes("\\")) {
    return null;
  }
  // Allow clean relative paths (e.g. /projects/chroma-design-system.svg)
  if (value.startsWith("/")) {
    return value;
  }
  return normalizeHttpUrl(value);
}

/**
 * Returns true when `src` can be safely passed to `next/image` without throwing
 * `next-image-unconfigured-host` (relative path or configured remotePatterns).
 */
export function isNextImageSupportedUrl(src?: string | null): boolean {
  if (!src) return false;
  if (src.startsWith("/")) return true;
  try {
    const { hostname } = new URL(src);
    const host = hostname.toLowerCase();
    return (
      host === "images.unsplash.com" ||
      host.endsWith(".googleusercontent.com") ||
      host.endsWith(".supabase.co")
    );
  } catch {
    return false;
  }
}

/**
 * Splits candidate projects into a single featured project (the one with
 * `is_featured === true`, or the first project as fallback) and the rest.
 */
export function splitFeaturedProject(projects: CandidateProject[]): {
  featuredProject: CandidateProject | null;
  otherProjects: CandidateProject[];
} {
  if (!projects || projects.length === 0) {
    return { featuredProject: null, otherProjects: [] };
  }
  const explicitFeatured = projects.find((p) => p.is_featured === true);
  const featuredProject = explicitFeatured ?? projects[0];
  const otherProjects = projects.filter((p) => p.id !== featuredProject.id);
  return { featuredProject, otherProjects };
}

function evaluateProfileSteps(
  profile: CandidateProfile | null | undefined,
  user?: User | null
): { label: string; done: boolean }[] {
  const meta = (user?.user_metadata || {}) as Record<string, unknown>;
  const hasAvatar = Boolean(
    profile?.avatar_url?.trim() ||
      (typeof meta.avatar_url === "string" && meta.avatar_url.trim()) ||
      (typeof meta.picture === "string" && meta.picture.trim())
  );
  const hasHeadline = Boolean(profile?.headline?.trim());
  const hasLocation = Boolean(profile?.location?.trim());
  const hasBio = Boolean(profile?.summary && profile.summary.trim().length >= 40);

  const skills = pickNonEmptyArray<string>(profile?.skills, meta.skills);
  const hasSkills = skills.length >= 3;

  const experiences = pickNonEmptyArray<WorkExperience>(
    profile?.experiences,
    meta.experiences
  );
  const educations = pickNonEmptyArray<CandidateEducation>(
    profile?.educations,
    meta.educations
  );
  const projects = pickNonEmptyArray<CandidateProject>(
    profile?.projects,
    meta.projects
  );
  const hasEducation = educations.length > 0;
  const experienceYears =
    parseExperienceYears(
      (profile as { experience_years?: unknown })?.experience_years
    ) ?? parseExperienceYears(meta.experience_years);
  const hasExplicitExperienceYears = experienceYears !== null;
  const hasExperienceOrProject =
    experiences.length > 0 || projects.length > 0 || hasExplicitExperienceYears;

  const hasResume = Boolean(
    profile?.resume_url?.trim() ||
      (typeof meta.resume_url === "string" && meta.resume_url.trim())
  );

  const roles = pickNonEmptyArray<string>(profile?.target_roles, meta.target_roles);
  const modes = pickNonEmptyArray<string>(profile?.work_modes, meta.work_modes);
  const hasPreferences = roles.length > 0 && modes.length > 0;

  const customLinks = pickNonEmptyArray<{ id?: string; label?: string; url?: string }>(
    profile?.custom_links,
    meta.custom_links
  );

  const hasLinks = Boolean(
    profile?.linkedin_url?.trim() ||
      profile?.portfolio_url?.trim() ||
      profile?.behance_url?.trim() ||
      customLinks.length > 0 ||
      (typeof meta.linkedin_url === "string" && meta.linkedin_url.trim()) ||
      (typeof meta.portfolio_url === "string" && meta.portfolio_url.trim()) ||
      (typeof meta.behance_url === "string" && meta.behance_url.trim())
  );

  return [
    { label: "Photo", done: hasAvatar },
    { label: "Headline", done: hasHeadline },
    { label: "Location", done: hasLocation },
    { label: "Bio", done: hasBio },
    { label: "Skills (3+)", done: hasSkills },
    { label: "Education", done: hasEducation },
    { label: "Experience / Project", done: hasExperienceOrProject },
    { label: "Resume", done: hasResume },
    { label: "Job preferences", done: hasPreferences },
    { label: "Links", done: hasLinks },
  ];
}

export function computeProfileCompletion(
  profile: CandidateProfile | null | undefined,
  user?: User | null
): {
  completed: number;
  total: number;
  pct: number;
  isComplete: boolean;
} {
  const steps = evaluateProfileSteps(profile, user);
  const completed = steps.filter((s) => s.done).length;
  const total = steps.length;
  const pct = Math.round((completed / total) * 100);

  return {
    completed,
    total,
    pct,
    isComplete: completed === total,
  };
}

/** Returns labels of incomplete profile steps for nudges and checklists. */
export function getMissingProfileSteps(
  profile: CandidateProfile | null | undefined,
  user?: User | null
): string[] {
  return evaluateProfileSteps(profile, user)
    .filter((s) => !s.done)
    .map((s) => s.label);
}

function pickNonEmptyArray<T>(primary?: T[] | null, fallback?: unknown): T[] {
  if (primary && primary.length > 0) return primary;
  if (Array.isArray(fallback) && fallback.length > 0) return fallback as T[];
  return [];
}

export function extractCandidateViewData(
  profile: CandidateProfile | null,
  user: User | null
) {
  const name =
    profile?.full_name ||
    (user?.user_metadata?.full_name as string | undefined) ||
    (user?.user_metadata?.name as string | undefined) ||
    user?.email?.split("@")[0] ||
    "Candidate";

  const initials =
    name
      .split(" ")
      .map((n: string) => n[0])
      .filter(Boolean)
      .slice(0, 2)
      .join("")
      .toUpperCase() || "C";

  const avatarUrl =
    profile?.avatar_url ||
    (user?.user_metadata?.avatar_url as string | undefined) ||
    (user?.user_metadata?.picture as string | undefined) ||
    "";

  const email = user?.email || profile?.email || "";
  const headline = profile?.headline || "";
  const location = profile?.location || "";
  const phone = profile?.phone || "";
  const expectedSalary =
    profile?.expected_salary ||
    (typeof user?.user_metadata?.expected_salary === "string"
      ? user.user_metadata.expected_salary
      : "");
  const noticePeriod =
    profile?.notice_period ||
    (typeof user?.user_metadata?.notice_period === "string"
      ? user.user_metadata.notice_period
      : "");
  const summary = profile?.summary || "";
  const resumeUrl = profile?.resume_url || "";
  const resumeName = profile?.resume_name || "Candidate_Resume.pdf";

  const skills = profile?.skills || [];
  const experiences = pickNonEmptyArray<WorkExperience>(
    profile?.experiences,
    user?.user_metadata?.experiences
  );
  const experienceYears =
    parseExperienceYears(profile?.experience_years) ??
    parseExperienceYears(user?.user_metadata?.experience_years);
  const displayExperienceYears = resolveDisplayExperienceYears(
    experienceYears,
    experiences
  );
  const educations = pickNonEmptyArray<CandidateEducation>(
    profile?.educations,
    user?.user_metadata?.educations
  );
  const projects = pickNonEmptyArray<CandidateProject>(
    profile?.projects,
    user?.user_metadata?.projects
  );
  const categories = pickNonEmptyArray<string>(
    profile?.categories,
    user?.user_metadata?.categories
  );
  const targetRoles = pickNonEmptyArray<string>(
    profile?.target_roles,
    user?.user_metadata?.target_roles
  );
  const targetLocations = pickNonEmptyArray<string>(
    profile?.target_locations,
    user?.user_metadata?.target_locations
  );
  const workModes = pickNonEmptyArray<string>(
    profile?.work_modes,
    user?.user_metadata?.work_modes
  );

  const activeLinks: { label: string; href: string }[] = [];
  const safePortfolio = normalizeHttpUrl(profile?.portfolio_url);
  const safeLinkedin = normalizeHttpUrl(profile?.linkedin_url);
  const safeGithub = normalizeHttpUrl(profile?.github_url);
  const safeBehance = normalizeHttpUrl(profile?.behance_url);
  if (safePortfolio) activeLinks.push({ label: "Portfolio", href: safePortfolio });
  if (safeLinkedin) activeLinks.push({ label: "LinkedIn", href: safeLinkedin });
  if (safeGithub) activeLinks.push({ label: "GitHub", href: safeGithub });
  if (safeBehance) activeLinks.push({ label: "Behance", href: safeBehance });

  const customLinks = pickNonEmptyArray<{ id?: string; label?: string; url?: string }>(
    profile?.custom_links,
    user?.user_metadata?.custom_links
  );
  for (const item of customLinks) {
    const safeUrl = normalizeHttpUrl(item?.url);
    if (safeUrl) {
      activeLinks.push({
        label: (item.label || "Website").trim().slice(0, 40),
        href: safeUrl,
      });
    }
  }

  return {
    name,
    initials,
    avatarUrl,
    email,
    headline,
    location,
    phone,
    expectedSalary,
    noticePeriod,
    summary,
    resumeUrl,
    resumeName,
    skills,
    experiences,
    experienceYears,
    displayExperienceYears,
    educations,
    projects,
    categories,
    targetRoles,
    targetLocations,
    workModes,
    activeLinks,
  };
}
