import { notFound, permanentRedirect } from "next/navigation";
import type { Metadata } from "next";
import { createServerAuthClient } from "@/lib/supabase/server";
import { getPublicCandidateById } from "@/lib/supabase/public-candidates";
import { getCandidateViewerAccess } from "@/lib/supabase/candidate-requests";
import { buildCandidateMetadata } from "@/lib/seo/candidate-metadata";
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

export default async function CandidatePublicProfilePage({
  params,
}: CandidatePageProps) {
  const { id } = await params;

  let viewerUserId: string | null = null;
  try {
    const authSupabase = await createServerAuthClient();
    const { data } = await authSupabase.auth.getUser();
    viewerUserId = data?.user?.id ?? null;
  } catch {
    // Anonymous visitor
  }

  const candidate = await getPublicCandidateById(id, viewerUserId);
  if (!candidate) {
    notFound();
  }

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
