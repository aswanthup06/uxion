import type { Metadata } from "next";
import CandidatesDirectoryClient from "./CandidatesDirectoryClient";

export const metadata: Metadata = {
  title: "Talents | Uxion",
  description:
    "Browse vetted product designers, frontend engineers, full-stack developers, and growth specialists on Uxion.",
};

export default function CandidatesPage() {
  return <CandidatesDirectoryClient />;
}
