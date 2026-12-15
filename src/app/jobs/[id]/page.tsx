// src/app/jobs/[id]/page.tsx
import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import JobDetailsClient from "./JobDetailsClient";
import JobDetailsLoading from "./loading";
import { getJobById, isJobExpired, maskPublicJob } from "@/lib/supabase/jobs";
import { formatLocationLabel } from "@/lib/supabase/locations-data";
import { getRelatedJobs } from "@/lib/jobs/related";
import { matchCommunityGroupFromDb } from "@/lib/community/match-group";
import { createServerAuthClient } from "@/lib/supabase/server";
import { isJobEmailUnlocked, maskEmail } from "@/lib/payments/razorpay";

interface JobDetailsPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({
  params,
}: JobDetailsPageProps): Promise<Metadata> {
  const { id } = await params;
  const job = await getJobById(id);

  if (!job) {
    return {
      title: "Job Not Found | Zenoway",
      description: "The requested career opportunity could not be found.",
      robots: {
        index: false,
        follow: false,
      },
    };
  }

  const locationText = formatLocationLabel(job);
  const excerpt = job.description
    ? job.description.replace(/[#*`_]/g, "").slice(0, 155).trim() + "..."
    : `Apply for ${job.title} at ${job.company} in ${locationText} on Zenoway.`;

  const expired = isJobExpired(job);

  return {
    title: `${job.title} at ${job.company} | Zenoway`,
    description: excerpt,
    ...(expired ? { robots: { index: false, follow: false } } : {}),
    alternates: {
      canonical: `https://www.zenoway.online/jobs/${job.id}`,
    },
    openGraph: {
      title: `${job.title} at ${job.company}`,
      description: excerpt,
      url: `https://www.zenoway.online/jobs/${job.id}`,
      type: "website",
      images: [
        {
          url: "https://www.zenoway.online/og-image.jpg",
          secureUrl: "https://www.zenoway.online/og-image.jpg",
          width: 1200,
          height: 630,
          type: "image/jpeg",
          alt: `${job.title} at ${job.company} — Zenoway`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${job.title} at ${job.company}`,
      description: excerpt,
      images: ["https://www.zenoway.online/og-image.jpg"],
    },
  };
}

async function JobDetailsContent({ id }: { id: string }) {
  const [job, userId] = await Promise.all([
    getJobById(id),
    (async () => {
      try {
        const authClient = await createServerAuthClient();
        const {
          data: { user },
        } = await authClient.auth.getUser();
        return user?.id ?? null;
      } catch (err) {
        console.warn("Unable to check auth status on server:", err);
        return null;
      }
    })(),
  ]);

  if (!job) {
    notFound();
  }

  const [isUnlocked, relatedJobs, matchedGroup] = await Promise.all([
    userId ? isJobEmailUnlocked(userId, job.id).catch(() => false) : Promise.resolve(false),
    getRelatedJobs(job, 3),
    matchCommunityGroupFromDb(job),
  ]);

  // Securely mask email on server if not unlocked
  const clientJob = {
    ...job,
    mail: isUnlocked ? job.mail : maskEmail(job.mail),
  };

  const expired = isJobExpired(job);
  const plainDescription = (job.description || "")
    .replace(/[#*`_>~]/g, "")
    .replace(/\s+/g, " ")
    .trim();

  const employmentTypeMap: Record<string, string> = {
    FULL_TIME: "FULL_TIME",
    "FULL-TIME": "FULL_TIME",
    PART_TIME: "PART_TIME",
    "PART-TIME": "PART_TIME",
    CONTRACT: "CONTRACTOR",
    CONTRACTOR: "CONTRACTOR",
    INTERNSHIP: "INTERN",
    INTERN: "INTERN",
    FREELANCE: "CONTRACTOR",
  };
  const normalizedEmpType =
    employmentTypeMap[(job.employmentType || "FULL_TIME").toUpperCase()] ||
    "FULL_TIME";

  const fallbackValidThrough = (() => {
    if (job.validThrough) return job.validThrough;
    if (!job.postedDate) return undefined;
    const d = new Date(job.postedDate);
    if (Number.isNaN(d.getTime())) return undefined;
    d.setUTCDate(d.getUTCDate() + 30);
    return d.toISOString().split("T")[0];
  })();

  const jobPostingJsonLd = !expired
    ? {
        "@context": "https://schema.org",
        "@type": "JobPosting",
        title: job.title,
        description:
          plainDescription ||
          `Apply for ${job.title} at ${job.company} in ${formatLocationLabel(job)}.`,
        datePosted: job.postedDate,
        ...(fallbackValidThrough ? { validThrough: fallbackValidThrough } : {}),
        employmentType: normalizedEmpType,
        directApply: true,
        url: `https://www.zenoway.online/jobs/${job.id}`,
        hiringOrganization: {
          "@type": "Organization",
          name: job.company,
          ...(job.companyLink ? { sameAs: job.companyLink } : {}),
        },
        ...(job.workMode === "REMOTE"
          ? {
              jobLocationType: "TELECOMMUTE",
              applicantLocationRequirements: {
                "@type": "Country",
                name: job.applicantCountry || "IN",
              },
            }
          : {}),
        jobLocation: {
          "@type": "Place",
          address: {
            "@type": "PostalAddress",
            ...(job.primaryCity ? { addressLocality: job.primaryCity } : {}),
            ...(job.primaryState ? { addressRegion: job.primaryState } : {}),
            ...(job.postalCode ? { postalCode: job.postalCode } : {}),
            addressCountry: job.primaryCountry || job.applicantCountry || "IN",
          },
        },
        ...(job.salaryIsDisclosed && (job.salaryMin || job.salaryMax)
          ? {
              baseSalary: {
                "@type": "MonetaryAmount",
                currency: job.salaryCurrency || "INR",
                value: {
                  "@type": "QuantitativeValue",
                  ...(job.salaryMin ? { minValue: job.salaryMin } : {}),
                  ...(job.salaryMax ? { maxValue: job.salaryMax } : {}),
                  unitText: job.salaryPeriod || "YEAR",
                },
              },
            }
          : {}),
      }
    : null;

  return (
    <>
      {jobPostingJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(jobPostingJsonLd).replace(/</g, "\\u003c"),
          }}
        />
      )}
      <JobDetailsClient
        job={clientJob}
        relatedJobs={relatedJobs.map(maskPublicJob)}
        matchedGroup={matchedGroup}
        isEmailUnlocked={isUnlocked}
      />
    </>
  );
}

export default async function JobDetailsPage({ params }: JobDetailsPageProps) {
  const { id } = await params;

  return (
    <Suspense fallback={<JobDetailsLoading />}>
      <JobDetailsContent id={id} />
    </Suspense>
  );
}