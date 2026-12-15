import { Suspense } from "react";
import nextDynamic from "next/dynamic";
import { notFound, permanentRedirect } from "next/navigation";
import type { Metadata } from "next";
import { createServerAuthClient } from "@/lib/supabase/server";
import {
  getPublicCandidateByUsername,
  getPublicCandidateLookupByUsername,
} from "@/lib/supabase/public-candidates";
import { getCandidateViewerAccess } from "@/lib/supabase/candidate-requests";
import { validateUsername } from "@/lib/validation/username";
import { buildCandidateMetadata } from "@/lib/seo/candidate-metadata";
import CandidatePublicClient from "@/app/candidates/[id]/CandidatePublicClient";
import { CandidateDetailSkeleton } from "@/app/components/CandidateDetailSkeleton";
import PrivateProfileView from "@/app/components/PrivateProfileView";

const FullCandidateProfile = nextDynamic(
  () => import("@/app/profile/FullCandidateProfile")
);

export const dynamic = "force-dynamic";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface UsernameProfilePageProps {
  params: Promise<{ username: string }>;
}

export async function generateMetadata({
  params,
}: UsernameProfilePageProps): Promise<Metadata> {
  const { username } = await params;
  if (UUID_RE.test(username)) {
    permanentRedirect(`/candidates/${username}`);
  }
  const check = validateUsername(username);
  if (!check.valid) {
    return buildCandidateMetadata(null);
  }

  const candidate = await getPublicCandidateByUsername(check.normalized, null);
  return buildCandidateMetadata(candidate);
}

async function UsernameProfileContent({
  normalizedUsername,
}: {
  normalizedUsername: string;
}) {
  let viewerUserId: string | null = null;
  try {
    const authSupabase = await createServerAuthClient();
    const { data } = await authSupabase.auth.getUser();
    viewerUserId = data?.user?.id ?? null;
  } catch {
    // Anonymous visitor
  }

  const lookup = await getPublicCandidateLookupByUsername(
    normalizedUsername,
    viewerUserId
  );
  if (lookup.status === "not_found") {
    notFound();
  }
  if (lookup.status === "private") {
    return <PrivateProfileView isSignedIn={Boolean(viewerUserId)} />;
  }
  const candidate = lookup.candidate;

  if (candidate.isOwner) {
    return <FullCandidateProfile />;
  }

  const initialAccess = await getCandidateViewerAccess(
    candidate.id,
    viewerUserId
  );

  return (
    <CandidatePublicClient
      candidate={candidate}
      initialAccess={initialAccess}
    />
  );
}

export default async function UsernamePublicProfilePage({
  params,
}: UsernameProfilePageProps) {
  const { username } = await params;
  const check = validateUsername(username);
  if (!check.valid) {
    notFound();
  }

  if (username !== check.normalized) {
    permanentRedirect(`/in/${check.normalized}`);
  }

  return (
    <Suspense fallback={<CandidateDetailSkeleton />}>
      <UsernameProfileContent normalizedUsername={check.normalized} />
    </Suspense>
  );
}
