import { Suspense } from "react";
import { notFound, permanentRedirect } from "next/navigation";
import type { Metadata } from "next";
import { createServerAuthClient } from "@/lib/supabase/server";
import {
  getPublicCandidateById,
  getPublicCandidateLookupById,
} from "@/lib/supabase/public-candidates";
import { getCandidateViewerAccess } from "@/lib/supabase/candidate-requests";
import { buildCandidateMetadata } from "@/lib/seo/candidate-metadata";
import { CandidateDetailSkeleton } from "@/app/components/CandidateDetailSkeleton";
import PrivateProfileView from "@/app/components/PrivateProfileView";
import CandidatePublicClient from "./CandidatePublicClient";

export const dynamic = "force-dynamic";

interface CandidatePageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({
  params,
}: CandidatePageProps): Promise<Metadata> {
  const { id } = await params;
  const candidate = await getPublicCandidateById(id, null);
  return buildCandidateMetadata(candidate);
}

async function CandidateDetailContent({ id }: { id: string }) {
  let viewerUserId: string | null = null;
  try {
    const authSupabase = await createServerAuthClient();
    const { data } = await authSupabase.auth.getUser();
    viewerUserId = data?.user?.id ?? null;
  } catch {
    // Anonymous visitor
  }

  const lookup = await getPublicCandidateLookupById(id, viewerUserId);
  if (lookup.status === "not_found") {
    notFound();
  }
  if (lookup.status === "private") {
    return <PrivateProfileView isSignedIn={Boolean(viewerUserId)} />;
  }
  const candidate = lookup.candidate;

  if (candidate.username) {
    permanentRedirect(`/in/${candidate.username}`);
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

export default async function CandidatePublicProfilePage({
  params,
}: CandidatePageProps) {
  const { id } = await params;

  return (
    <Suspense fallback={<CandidateDetailSkeleton />}>
      <CandidateDetailContent id={id} />
    </Suspense>
  );
}
