import type { Metadata } from "next";
import HeroSection, { type HeroRole } from "./components/home/HeroSection";
import StatsBand, { type Stat } from "./components/home/StatsBand";
import HowItWorks from "./components/home/HowItWorks";
import HappyWork from "./components/home/HappyWork";
import Faq from "./components/home/Faq";

import SiteFooter from "./components/home/SiteFooter";
import { getRecentPublishedJobs, getPublishedJobStats } from "@/lib/supabase/jobs";
import { formatLocationLabel } from "@/lib/supabase/locations-data";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Zenoway | Find Your Next Opportunity",
  description:
    "Find genuine job opportunities for UI/UX designers, frontend developers, and creative professionals across India.",
  alternates: {
    canonical: "https://www.zenoway.online",
  },
};

const organizationJsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "Zenoway",
  url: "https://www.zenoway.online",
  logo: "https://www.zenoway.online/og-image.jpg",
  areaServed: "IN",
  description:
    "Zenoway is a dedicated job portal for UI/UX designers, UI developers, frontend developers, and creative professionals.",
  sameAs: [],
};

const websiteJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "Zenoway",
  alternateName: "Zenoway.online",
  url: "https://www.zenoway.online",
  potentialAction: {
    "@type": "SearchAction",
    target: {
      "@type": "EntryPoint",
      urlTemplate: "https://www.zenoway.online/jobs?q={search_term_string}",
    },
    "query-input": "required name=search_term_string",
  },
};

export default async function Home() {
  const [{ activeJobsCount, companiesCount }, publishedJobs] = await Promise.all([
    getPublishedJobStats(),
    getRecentPublishedJobs(6),
  ]);

  const heroJobs: HeroRole[] = publishedJobs
    .filter((job) => job.title?.trim())
    .slice(0, 3)
    .map((job) => {
      const company = job.company?.trim() || "Hiring team";
      const formattedPlace = formatLocationLabel(job);
      const place =
        job.workMode?.toLowerCase() === "remote"
          ? formattedPlace
          : job.primaryCity?.trim() ||
            (formattedPlace && formattedPlace !== "Location not specified"
              ? formattedPlace
              : job.location?.trim() || "India");

      return {
        id: job.id,
        company,
        title: job.title.trim(),
        place,
        exp: job.experience?.trim() || "Fresher",
        mark: company.charAt(0).toUpperCase() || "Z",
      };
    });

  const stats: Stat[] = [
    { value: activeJobsCount || 70, suffix: "+", label: "Active jobs" },
    { value: companiesCount || 60, suffix: "+", label: "Companies hiring" },
    { value: 500, suffix: "+", label: "Job seekers" },
    { text: "Direct", label: "HR email on every listing" },
  ];

  return (
    <div className="text-text-primary">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(organizationJsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(websiteJsonLd).replace(/</g, "\\u003c"),
        }}
      />

      <HeroSection jobs={heroJobs.length > 0 ? heroJobs : undefined} />

      <StatsBand stats={stats} />

      <HowItWorks />

      <HappyWork />
      <Faq />

      <SiteFooter />
    </div>
  );
}
