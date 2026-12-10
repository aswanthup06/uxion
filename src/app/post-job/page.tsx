import type { Metadata } from "next";
import JobFormWizard from "@/app/admin/comp/JobFormWizard";
import SiteFooter from "@/app/components/home/SiteFooter";

export const metadata: Metadata = {
  title: "Post a Job | Zenoway",
  description:
    "Post tech, design, and engineering openings on Zenoway and receive direct applications from vetted candidates across India.",
  alternates: {
    canonical: "https://www.zenoway.online/post-job",
  },
};

export default function PostJobPage() {
  return (
    <div className="flex min-h-full flex-col justify-between">
      <JobFormWizard mode="public" skipHero />
      <SiteFooter />
    </div>
  );
}
