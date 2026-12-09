import type { Metadata } from "next";
import type { PublicCandidateView } from "@/lib/supabase/public-candidates";
import { getPublicProfilePath } from "@/lib/validation/username";

const SITE_ORIGIN = "https://www.zenoway.online";

export function buildCandidateMetadata(
  candidate: PublicCandidateView | null
): Metadata {
  if (!candidate) {
    return {
      title: "Candidate Profile | Zenoway",
      robots: { index: false, follow: false },
    };
  }

  const name = candidate.fullName || "Candidate";
  const title = candidate.headline
    ? `${name} — ${candidate.headline}`
    : `${name} — Candidate Profile`;
  const description =
    candidate.summary?.trim() ||
    `View ${name}'s verified design and development credentials, projects, and portfolio on Zenoway.`;
  const canonicalUrl = `${SITE_ORIGIN}${getPublicProfilePath(candidate)}`;

  return {
    title: `${title} | Zenoway`,
    description,
    ...(!candidate.isListedOnTalents
      ? { robots: { index: false, follow: false } }
      : {}),
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: `${title} | Zenoway`,
      description,
      url: canonicalUrl,
      type: "profile",
      ...(candidate.avatarUrl
        ? { images: [{ url: candidate.avatarUrl, alt: name }] }
        : {}),
    },
  };
}
