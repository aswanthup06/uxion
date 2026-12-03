import type { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Talents | Zenoway",
  description:
    "Browse vetted product designers, frontend engineers, full-stack developers, and growth specialists on Zenoway.",
  robots: { index: false, follow: false },
};

export default function CandidatesPage() {
  redirect("/jobs");
}
