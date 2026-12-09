import type { Metadata } from "next";
import CandidatesDirectoryClient from "./CandidatesDirectoryClient";
import { getPublicDirectoryTalents } from "@/lib/supabase/public-candidates";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Talents | Zenoway",
  description:
    "Browse vetted product designers, frontend engineers, full-stack developers, and growth specialists on Zenoway.",
};

export default async function CandidatesPage() {
  const talents = await getPublicDirectoryTalents();
  return <CandidatesDirectoryClient talents={talents} />;
}
