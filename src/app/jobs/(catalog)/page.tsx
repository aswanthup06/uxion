import type { Metadata } from "next";
import { getAllJobs, maskPublicJob } from "@/lib/supabase/jobs";
import JobsClient from "../JobsClient";

export const metadata: Metadata = {
  title: "Search Jobs | Zenoway",
  description:
    "Browse verified UI/UX, frontend, full-stack, and tech openings across India with direct hiring team emails.",
  alternates: {
    canonical: "https://www.zenoway.online/jobs",
  },
};

export const revalidate = 60;

export default async function JobsPage() {
  const initialJobs = (await getAllJobs()).map(maskPublicJob);

  return <JobsClient initialJobs={initialJobs} />;
}

