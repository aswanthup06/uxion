import type { Metadata } from "next";
import CandidatesDirectoryClient from "./CandidatesDirectoryClient";
import { getPublicDirectoryTalents } from "@/lib/supabase/public-candidates";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Explore Talents | Zenoway",
  description:
    "Discover vetted product designers, frontend engineers, full-stack developers, and growth specialists on Zenoway.",
  alternates: {
    canonical: "https://www.zenoway.online/candidates",
  },
};

export default async function CandidatesPage() {
  const talents = await getPublicDirectoryTalents();
  return <CandidatesDirectoryClient talents={talents} />;
}
