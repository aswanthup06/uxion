import type { User } from "@supabase/supabase-js";
import type { CandidateProfile, WorkExperience } from "@/context/AuthContext";
import { normalizeHttpUrl } from "@/lib/validation/url";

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
  const summary = profile?.summary || "";
  const resumeUrl = profile?.resume_url || "";
  const resumeName = profile?.resume_name || "Candidate_Resume.pdf";

  const skills = profile?.skills || [];
  const experiences = pickNonEmptyArray<WorkExperience>(
    profile?.experiences,
    user?.user_metadata?.experiences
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
  if (safePortfolio) activeLinks.push({ label: "Portfolio", href: safePortfolio });
  if (safeLinkedin) activeLinks.push({ label: "LinkedIn", href: safeLinkedin });
  if (safeGithub) activeLinks.push({ label: "GitHub", href: safeGithub });

  return {
    name,
    initials,
    avatarUrl,
    email,
    headline,
    location,
    phone,
    summary,
    resumeUrl,
    resumeName,
    skills,
    experiences,
    categories,
    targetRoles,
    targetLocations,
    workModes,
    activeLinks,
  };
}
