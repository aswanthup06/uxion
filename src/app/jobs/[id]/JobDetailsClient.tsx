"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  RiArrowRightUpLine,
  RiBuilding2Fill,
  RiCheckboxCircleFill,
  RiCompass3Fill,
  RiExternalLinkLine,
  RiGlobalFill,
  RiImageAddFill,
  RiMapPin2Fill,
  RiShareFill,
  RiWhatsappFill,
} from "react-icons/ri";

import ApplyModal from "./ApplyModal";
import { Button } from "@/app/components/Button";
import SiteFooter from "@/app/components/home/SiteFooter";
import JobCard from "@/app/components/JobCard";
import type { MatchedCommunityGroup } from "@/lib/community/match-group";
import FormattedDescription from "@/app/components/jobs/FormattedDescription";
import { isDisclosedSalary, isJobExpired, formatLocationPreference } from "@/app/components/jobs/jobs-utils";
import { parseSalaryFromJob, calculateNumericSalary } from "@/app/admin/comp/job-wizard/wizard-utils";
import type { Job } from "@/app/types/job";
import { useUserReferralCode } from "@/lib/referral/use-referral-code";
import {
  normalizeWorkMode,
  formatLocationLabel,
  COUNTRY_BY_CODE,
} from "@/lib/supabase/locations-data";

export type { Job };

type JobDetailsClientProps = {
  job: Job;
  relatedJobs?: Job[];
  matchedGroup?: MatchedCommunityGroup | null;
  isEmailUnlocked?: boolean;
};

const EASE = [0.22, 1, 0.36, 1] as const;

function normalizeUrl(raw?: string | null): string | null {
  const value = raw?.trim();
  if (!value) return null;

  try {
    const url = new URL(
      /^https?:\/\//i.test(value) ? value : `https://${value}`,
    );

    if (!["http:", "https:"].includes(url.protocol)) return null;
    return url.toString();
  } catch {
    return null;
  }
}

function formatDate(dateString?: string) {
  if (!dateString) return "";

  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "";

  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(date);
}


async function copyText(value: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(value);
      return true;
    }
  } catch {
    // Fall back to document.execCommand for older browsers.
  }

  const textarea = document.createElement("textarea");
  textarea.value = value;
  textarea.style.position = "fixed";
  textarea.style.left = "-9999px";
  textarea.style.opacity = "0";
  textarea.setAttribute("readonly", "");

  document.body.appendChild(textarea);
  textarea.focus();
  textarea.select();

  let copied = false;

  try {
    copied = document.execCommand("copy");
  } catch {
    copied = false;
  }

  document.body.removeChild(textarea);
  return copied;
}

function ActionButton({
  children,
  href,
  onClick,
  primary = false,
  external = false,
  disabled = false,
  className = "",
}: {
  children: React.ReactNode;
  href?: string;
  onClick?: () => void;
  primary?: boolean;
  external?: boolean;
  disabled?: boolean;
  className?: string;
}) {
  if (href && external) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={`inline-flex h-9 cursor-pointer items-center justify-center gap-2 rounded-control px-4 py-2 text-xs font-semibold transition-colors duration-normal ease-standard focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
          primary
            ? "bg-brand text-text-inverse shadow-subtle hover:bg-brand-hover"
            : "bg-surface-subtle text-text-primary hover:bg-brand-soft hover:text-brand"
        } ${disabled ? "cursor-not-allowed opacity-50 pointer-events-none" : ""} ${className}`}
      >
        {children}
      </a>
    );
  }

  return (
    <Button
      variant={primary ? "primary" : "secondary"}
      size="sm"
      href={href}
      onClick={onClick}
      disabled={disabled}
      className={className}
    >
      {children}
    </Button>
  );
}


export default function JobDetailsClient({
  job,
  relatedJobs = [],
  matchedGroup = null,
  isEmailUnlocked = false,
}: JobDetailsClientProps) {
  const reduceMotion = useReducedMotion();
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const userReferralCode = useUserReferralCode();

  const [toast, setToast] = useState<string | null>(null);
  const [applyOpen, setApplyOpen] = useState(false);
  const [unlockedEmailOverride, setUnlockedEmailOverride] = useState<string | null>(null);
  const isUnlocked = Boolean(isEmailUnlocked || unlockedEmailOverride);
  const currentEmail = unlockedEmailOverride || job.mail;

  useEffect(() => {
    if (!job?.id) return;
    try {
      const storageKey = `zenoway_viewed_${job.id}`;
      if (!sessionStorage.getItem(storageKey)) {
        sessionStorage.setItem(storageKey, "1");
        fetch("/api/jobs/view", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: job.id }),
        }).catch(() => {});
      }
    } catch {
      // Ignore errors in environments where sessionStorage is restricted
    }
  }, [job?.id]);

  const description = job.description?.trim() || "";

  const companyUrl = useMemo(
    () => normalizeUrl(job.companyLink),
    [job.companyLink],
  );

  const postedDate = useMemo(
    () => formatDate(job.postedDate),
    [job.postedDate],
  );

  const workMode = normalizeWorkMode(job.workMode, job.location);
  const isRemote = workMode === "Remote";
  const isHybrid = workMode === "Hybrid";
  const locationLabel = formatLocationLabel(job);

  const locDetails = useMemo(() => {
    const raw = (job.location || "").trim();
    let officeText = raw;
    let preferenceNote = job.workModeNotes?.trim() || null;

    // Check parenthetical if not already in workModeNotes
    const parenMatch = raw.match(/^(.*?)\s*\((.*?)\)$/);
    if (parenMatch) {
      officeText = parenMatch[1].trim();
      if (!preferenceNote) {
        preferenceNote = parenMatch[2].trim();
      }
    }

    // For Remote jobs: Country-wide (All-India) or Worldwide jobs do not have regional state preferences
    if (
      workMode === "Remote" &&
      (job.remoteEligibilityType === "COUNTRIES" ||
        job.remoteEligibilityType === "WORLDWIDE" ||
        officeText.toLowerCase().includes("remote · india") ||
        officeText.toLowerCase().includes("remote · worldwide") ||
        officeText.toLowerCase() === "remote")
    ) {
      preferenceNote = null;
    }

    let officeCities: string[] = [];
    if (job.physicalLocations && job.physicalLocations.length > 0) {
      officeCities = job.physicalLocations
        .map((pl) => pl.city)
        .filter((c): c is string => Boolean(c));
    } else if (job.primaryCity) {
      officeCities = [job.primaryCity];
    } else if (workMode !== "Remote" && officeText) {
      officeCities = officeText
        .split(",")
        .map((c) => c.trim())
        .filter(Boolean);
    }

    let cleanLocationText = "";
    if (workMode === "Remote") {
      const elType = job.remoteEligibilityType?.toUpperCase();
      const geo = officeText.replace(/^remote\s*[·-]?\s*/i, "").trim();

      if (elType === "WORLDWIDE" || geo.toLowerCase().includes("worldwide")) {
        cleanLocationText = "Remote · Worldwide";
      } else if (
        elType === "COUNTRIES" ||
        geo.toLowerCase().includes("pan-india") ||
        geo.toLowerCase() === "india"
      ) {
        cleanLocationText = "Remote · Pan-India";
      } else if (elType === "REGIONS" && job.remoteEligibilityRegions && job.remoteEligibilityRegions.length > 0) {
        cleanLocationText = `Remote · ${job.remoteEligibilityRegions.map((r) => r.region).join(", ")}`;
      } else if (elType === "CITIES" && job.remoteEligibilityCities && job.remoteEligibilityCities.length > 0) {
        cleanLocationText = `Remote · ${job.remoteEligibilityCities.map((c) => c.city).join(", ")}`;
      } else if (geo && !geo.toLowerCase().includes("remote")) {
        cleanLocationText = `Remote · ${geo.replace(/india/i, "Pan-India")}`;
      } else {
        cleanLocationText = "Remote · Pan-India";
      }
    } else if (workMode === "Hybrid") {
      const geo = officeText.replace(/^hybrid\s*[·-]?\s*/i, "").trim();
      cleanLocationText = geo ? `Hybrid · ${geo}` : "Hybrid";
    } else {
      cleanLocationText = officeText || "On-site";
    }

    const preferenceText = formatLocationPreference(preferenceNote);

    return {
      officeCities,
      preferenceNote,
      preferenceText,
      cleanLocationText,
      displayLocation: officeText || locationLabel,
    };
  }, [
    job.location,
    job.workModeNotes,
    job.physicalLocations,
    job.remoteEligibilityType,
    job.remoteEligibilityCities,
    job.remoteEligibilityRegions,
    job.primaryCity,
    workMode,
    locationLabel,
  ]);

  const showToast = (message: string) => {
    setToast(message);

    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2600);
  };

  useEffect(() => {
    const expired = isJobExpired(job);
  const canApply = Boolean(job.mail?.trim()) && !expired;

  return () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, []);

  const shareJob = async () => {
    const baseUrl = `${window.location.origin}/jobs/${job.id}`;
    const url = userReferralCode
      ? `${baseUrl}?ref=${encodeURIComponent(userReferralCode)}`
      : baseUrl;

    const shareText = [
      job.title,
      `Company: ${job.company}`,
      `Location: ${locationLabel}`,
      `Experience: ${job.experience || "Not specified"}`,
      "",
      description.slice(0, 180),
    ].join("\n");

    if (navigator.share) {
      try {
        await navigator.share({
          title: job.title,
          text: shareText,
          url,
        });
      } catch {
        // The user may cancel sharing.
      }
      return;
    }

    const copied = await copyText(`${shareText}\n\n${url}`);

    showToast(
      copied
        ? userReferralCode
          ? "Referral link copied to clipboard!"
          : "Job details copied to clipboard"
        : "Couldn't copy the job details",
    );
  };

  const schema = useMemo(() => {
    if (
      !job.title?.trim() ||
      !job.company?.trim() ||
      !description ||
      !job.postedDate ||
      !job.mail?.trim()
    ) {
      return null;
    }

    const parsedPostedDate = new Date(job.postedDate);
    if (Number.isNaN(parsedPostedDate.getTime())) return null;

    const rawOptionalExpiry = job.validThrough ? new Date(job.validThrough) : null;
    const optionalExpiry =
      rawOptionalExpiry && !Number.isNaN(rawOptionalExpiry.getTime())
        ? rawOptionalExpiry
        : null;

    const locationParts = (job.location || "")
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);

    const allowedEmploymentTypes = new Set([
      "FULL_TIME",
      "PART_TIME",
      "CONTRACTOR",
      "TEMPORARY",
      "INTERN",
      "VOLUNTEER",
      "PER_DIEM",
      "OTHER",
    ]);

    const employmentType = job.employmentType?.trim().toUpperCase();

    const buildBaseSalarySchema = (): Record<string, unknown> => {
      const isDisclosed = job.salaryIsDisclosed !== false && isDisclosedSalary(job.salary);
      if (!isDisclosed) return {};

      let min = job.salaryMin;
      let max = job.salaryMax;
      const currency = job.salaryCurrency || "INR";
      const unitText =
        job.salaryPeriod === "MONTH" ? "MONTH" : job.salaryPeriod === "HOUR" ? "HOUR" : "YEAR";

      if (min === undefined && max === undefined && job.salary) {
        const parsed = parseSalaryFromJob(job);
        if (parsed.isDisclosed) {
          const num = calculateNumericSalary({
            isDisclosed: true,
            min: parsed.min,
            max: parsed.max,
            period: parsed.period,
            currency: parsed.currency,
            type: parsed.type,
          });
          min = num.salaryMin;
          max = num.salaryMax;
        }
      }

      if (min === undefined && max === undefined) return {};

      if (min !== undefined && max !== undefined && min === max) {
        return {
          baseSalary: {
            "@type": "MonetaryAmount",
            currency,
            value: {
              "@type": "QuantitativeValue",
              value: min,
              unitText,
            },
          },
        };
      }

      return {
        baseSalary: {
          "@type": "MonetaryAmount",
          currency,
          value: {
            "@type": "QuantitativeValue",
            ...(min !== undefined ? { minValue: min } : {}),
            ...(max !== undefined ? { maxValue: max } : {}),
            unitText,
          },
        },
      };
    };

    const effectiveExpiry =
      optionalExpiry ??
      new Date(parsedPostedDate.getTime() + 30 * 24 * 60 * 60 * 1000);

    const baseSchema: Record<string, unknown> = {
      "@context": "https://schema.org",
      "@type": "JobPosting",
      title: job.title,
      description,
      datePosted: parsedPostedDate.toISOString().split("T")[0],
      validThrough: effectiveExpiry.toISOString().split("T")[0],
      ...(employmentType && allowedEmploymentTypes.has(employmentType)
        ? { employmentType }
        : {}),
      ...buildBaseSalarySchema(),
      hiringOrganization: {
        "@type": "Organization",
        name: job.company,
        ...(companyUrl ? { sameAs: companyUrl } : {}),
      },
    };

    if (isRemote) {
      const eligibilityType = job.remoteEligibilityType?.toUpperCase();
      const countries =
        job.remoteEligibilityCountries && job.remoteEligibilityCountries.length > 0
          ? job.remoteEligibilityCountries
          : job.applicantCountry
            ? [job.applicantCountry]
            : ["IN"];

      if (eligibilityType === "WORLDWIDE") {
        return {
          ...baseSchema,
          jobLocationType: "TELECOMMUTE",
          applicantLocationRequirements: {
            "@type": "Country",
            name: "Worldwide",
          },
        };
      }

      if (eligibilityType === "REGIONS") {
        const regions = job.remoteEligibilityRegions;
        if (Array.isArray(regions) && regions.length > 1) {
          return {
            ...baseSchema,
            jobLocationType: "TELECOMMUTE",
            applicantLocationRequirements: regions.map((r) => ({
              "@type": "AdministrativeArea",
              name: r.region,
            })),
          };
        }
        const stateName =
          job.primaryState ||
          job.remoteEligibilityRegions?.[0]?.region;
        return {
          ...baseSchema,
          jobLocationType: "TELECOMMUTE",
          applicantLocationRequirements: {
            "@type": "AdministrativeArea",
            name: stateName || "India",
          },
        };
      }

      const applicantRequirements =
        countries.length === 1
          ? {
            "@type": "Country",
            name: COUNTRY_BY_CODE.get(countries[0]) || countries[0],
          }
          : countries.map((c) => ({
            "@type": "Country",
            name: COUNTRY_BY_CODE.get(c) || c,
          }));

      return {
        ...baseSchema,
        jobLocationType: "TELECOMMUTE",
        applicantLocationRequirements: applicantRequirements,
      };
    }

    // Physical work location (On-site or Hybrid)
    const city = job.primaryCity || locationParts[0];
    const state =
      job.primaryState ||
      (locationParts.length > 1 ? locationParts[1] : undefined);
    const country = job.primaryCountryCode || "IN";

    if (!city && !locationParts.length && !job.physicalLocations?.length) {
      return null;
    }

    const primaryPlace: Record<string, unknown> = {
      "@type": "Place",
      address: {
        "@type": "PostalAddress",
        ...(job.locality ? { streetAddress: job.locality } : {}),
        ...(city ? { addressLocality: city } : {}),
        ...(state ? { addressRegion: state } : {}),
        ...(job.postalCode ? { postalCode: job.postalCode } : {}),
        addressCountry: country,
      },
    };

    let jobLocationValue: unknown = primaryPlace;
    if (job.physicalLocations && job.physicalLocations.length > 1) {
      jobLocationValue = job.physicalLocations.map((pl) => ({
        "@type": "Place",
        address: {
          "@type": "PostalAddress",
          ...(pl.locality ? { streetAddress: pl.locality } : {}),
          ...(pl.city ? { addressLocality: pl.city } : {}),
          ...(pl.state ? { addressRegion: pl.state } : {}),
          ...(pl.postalCode ? { postalCode: pl.postalCode } : {}),
          addressCountry: pl.countryCode || "IN",
        },
      }));
    }

    return {
      ...baseSchema,
      jobLocation: jobLocationValue,
    };
  }, [
    job,
    description,
    companyUrl,
    isRemote,
  ]);
  const expired = isJobExpired(job);
  const canApply = Boolean(job.mail?.trim()) && !expired;

  return (
    <div className="flex-1 bg-surface-base text-text-primary">
      {schema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(schema).replace(/</g, "\\u003c"),
          }}
        />
      )}

      <AnimatePresence>
        {toast && (
          <motion.div
            role="status"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="fixed left-1/2 top-5 z-[80] -translate-x-1/2 rounded-panel bg-surface-card px-4 py-3 text-sm font-medium text-text-primary shadow-modal"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mx-auto w-full max-w-4xl px-5 pb-20 pt-8 sm:px-8 sm:pt-12">
        {expired && (
          <div
            role="status"
            className="mb-6 rounded-panel bg-surface-subtle px-4 py-3 text-xs font-medium text-text-secondary"
          >
            This job posting has expired and is no longer accepting applications.
          </div>
        )}

        <header className="pb-2">
          {/* Title & Primary Action Row */}
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0 flex-1">
              <h1 className="text-3xl font-semibold leading-tight tracking-[-0.035em] text-text-primary sm:text-4xl">
                {job.title}
              </h1>

              {/* Company Info */}
              <div className="mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-text-secondary">
                <span className="font-semibold text-text-primary">{job.company}</span>
                {companyUrl && (
                  <>
                    <span className="text-border-strong">·</span>
                    <a
                      href={companyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-brand transition-colors hover:underline"
                    >
                      <span>Website</span>
                      <RiExternalLinkLine size={12} />
                    </a>
                  </>
                )}
                {postedDate && (
                  <>
                    <span className="text-border-strong">·</span>
                    <span className="text-xs text-text-muted">{postedDate}</span>
                  </>
                )}
              </div>

              {/* Editorial Key Details Row */}
              <div className="mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-text-secondary">
                {/* Salary */}
                {isDisclosedSalary(job.salary) && (
                  <>
                    <span className="font-semibold text-text-primary">
                      {job.salary!.trim()}
                    </span>
                    <span className="text-border-strong">·</span>
                  </>
                )}

                {/* Experience */}
                {job.experience?.trim() && (
                  <span>
                    {job.experience.trim()}
                  </span>
                )}

                {job.experience?.trim() && <span className="text-border-strong">·</span>}

                {/* Employment Type */}
                {job.employmentType && (
                  <span className="capitalize">
                    {job.employmentType.toLowerCase().replace(/_/g, " ")}
                  </span>
                )}

                {job.employmentType && <span className="text-border-strong">·</span>}

                {/* Unified Work Mode & Location */}
                <span className="inline-flex items-center gap-1.5 font-medium text-text-primary">
                  {isRemote ? (
                    <RiGlobalFill size={14} className="text-brand shrink-0" />
                  ) : isHybrid ? (
                    <RiBuilding2Fill size={14} className="text-brand shrink-0" />
                  ) : (
                    <RiMapPin2Fill size={14} className="text-brand shrink-0" />
                  )}
                  <span>{locDetails.cleanLocationText}</span>
                </span>
              </div>

              {/* Candidate Residency Requirement / Preference Note */}
              {locDetails.preferenceText && (
                <div className="mt-2.5 flex items-center gap-1.5 text-xs text-text-secondary">
                  <RiCompass3Fill size={13} className="shrink-0 text-brand" />
                  <span>{locDetails.preferenceText}</span>
                </div>
              )}
            </div>

            {/* Top Actions: Desktop Only (Beside title) */}
            <div className="hidden shrink-0 flex-wrap items-center gap-2.5 sm:flex">
              <ActionButton onClick={shareJob}>
                <RiShareFill size={14} />
                Share
              </ActionButton>

              {canApply ? (
                <ActionButton primary onClick={() => setApplyOpen(true)}>
                  Apply now
                  <RiArrowRightUpLine size={16} />
                </ActionButton>
              ) : (
                <ActionButton primary disabled>
                  {expired ? "Posting expired" : "Applications closed"}
                </ActionButton>
              )}
            </div>
          </div>

          {/* Top Actions: Mobile Only (Below metadata - 50/50 Equal Split) */}
          <div className="mt-5 grid grid-cols-2 gap-2.5 sm:hidden">
            <ActionButton onClick={shareJob} className="w-full h-10 font-semibold">
              <RiShareFill size={14} />
              <span>Share</span>
            </ActionButton>

            {canApply ? (
              <ActionButton
                primary
                onClick={() => setApplyOpen(true)}
                className="w-full h-10 font-semibold"
              >
                <span>Apply now</span>
                <RiArrowRightUpLine size={16} />
              </ActionButton>
            ) : (
              <ActionButton primary disabled className="w-full h-10 font-semibold">
                {expired ? "Posting expired" : "Applications closed"}
              </ActionButton>
            )}
          </div>
        </header>

        {/* Main Content Area */}
        <div className="mt-8">
          <section className="w-full">
            <h2
              id="about-role-heading"
              className="mb-2 text-base-compact font-bold text-text-primary"
            >
              About the role
            </h2>

            <div>
              <FormattedDescription content={description} />
            </div>

            {/* End of JD Actions */}
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              {/* Secondary Actions: Download Poster & Share (Row 2 on mobile: 50/50 equal width, Desktop: compact inline) */}
              <div className="grid grid-cols-2 gap-2.5 sm:flex sm:items-center sm:w-auto">
                <ActionButton
                  href={`/job-posters?jobId=${encodeURIComponent(job.id)}${userReferralCode ? `&ref=${encodeURIComponent(userReferralCode)}` : ""}`}
                  className="w-full sm:w-auto h-11 sm:h-9 text-xs font-semibold"
                >
                  <RiImageAddFill size={14} />
                  <span>Download Poster</span>
                </ActionButton>

                <ActionButton
                  onClick={shareJob}
                  className="w-full sm:w-auto h-11 sm:h-9 text-xs font-semibold"
                >
                  <RiShareFill size={14} />
                  <span>Share</span>
                </ActionButton>
              </div>

              {/* Primary Action: Apply Now (Mobile only: full-width above secondary actions) */}
              <div className="order-first w-full sm:hidden">
                {canApply ? (
                  <ActionButton
                    primary
                    onClick={() => setApplyOpen(true)}
                    className="w-full h-11 text-sm font-semibold"
                  >
                    <span>Apply now</span>
                    <RiArrowRightUpLine size={16} />
                  </ActionButton>
                ) : (
                  <ActionButton
                    primary
                    disabled
                    className="w-full h-11 text-sm font-semibold"
                  >
                    {expired ? "Posting expired" : "Applications closed"}
                  </ActionButton>
                )}
              </div>
            </div>
          </section>
        </div>

        {/* WhatsApp Community Group Callout */}
        {matchedGroup && (
          <section
            aria-label="Job community group"
            className="mt-12 rounded-panel bg-surface-card p-6 sm:p-7 shadow-subtle relative overflow-hidden"
          >
            {/* Ambient brand glow */}
            <div
              className="pointer-events-none absolute right-0 top-0 h-36 w-36 rounded-full bg-brand/5 blur-2xl"
              aria-hidden="true"
            />

            <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0 flex-1">
                {/* Eyebrow */}
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand">
                    <RiWhatsappFill size={14} className="shrink-0" />
                    {matchedGroup.isCommonFallback
                      ? "Zenoway WhatsApp Community"
                      : "Verified WhatsApp Group"}
                  </span>
                  <span className="text-xs text-border-strong select-none">·</span>
                  <span className="text-xs font-medium text-text-muted">
                    {matchedGroup.regionName}
                  </span>
                </div>

                {/* Title */}
                <h2 className="mt-2.5 text-lg font-bold tracking-tight text-text-primary sm:text-xl">
                  Join our {matchedGroup.categoryName} WhatsApp Group
                </h2>

                {/* Description */}
                <p className="mt-1.5 text-xs sm:text-sm text-text-secondary leading-relaxed max-w-xl">
                  Never miss an opening. Get instant alerts for verified{" "}
                  <span className="font-medium text-text-primary">
                    {matchedGroup.categoryName}
                  </span>{" "}
                  roles in {matchedGroup.regionName} delivered straight to your WhatsApp.
                </p>

                {/* Benefits */}
                <div className="mt-3.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-text-muted">
                  <span className="inline-flex items-center gap-1.5 text-[11.5px]">
                    <RiCheckboxCircleFill size={13} className="text-brand shrink-0" />
                    Instant job notifications
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[11.5px]">
                    <RiCheckboxCircleFill size={13} className="text-brand shrink-0" />
                    Direct recruiter openings
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[11.5px]">
                    <RiCheckboxCircleFill size={13} className="text-brand shrink-0" />
                    Free to join
                  </span>
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex shrink-0 flex-col sm:items-end gap-2.5">
                <a
                  href={matchedGroup.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-9 cursor-pointer items-center justify-center gap-2 rounded-control bg-brand px-5 text-xs font-semibold text-text-inverse shadow-subtle transition-colors duration-normal hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                >
                  <RiWhatsappFill size={15} />
                  Join WhatsApp Group
                  <RiArrowRightUpLine size={14} />
                </a>

                <Link
                  href="/communities"
                  className="text-[11.5px] font-medium text-text-muted hover:text-brand transition-colors text-center sm:text-right"
                >
                  Explore all 100+ state & domain groups →
                </Link>
              </div>
            </div>
          </section>
        )}

        {/* Related Jobs Section */}
        {relatedJobs && relatedJobs.length > 0 && (
          <section
            aria-label="Related opportunities"
            className="mt-12"
          >
            <div className="mb-6 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="text-xl font-bold tracking-tight text-text-primary">
                  Related Jobs
                </h2>
                <p className="mt-1 text-xs text-text-muted">
                  Similar opportunities in {matchedGroup?.categoryName || "this field"} you might be interested in
                </p>
              </div>

              <Link
                href="/jobs"
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand transition-colors hover:underline"
              >
                <span>View all jobs</span>
                <RiArrowRightUpLine size={13} />
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {relatedJobs.map((relatedJob) => (
                <JobCard key={relatedJob.id} job={relatedJob} />
              ))}
            </div>
          </section>
        )}
      </div>

      <SiteFooter />

      <ApplyModal
        open={applyOpen}
        onClose={() => setApplyOpen(false)}
        email={currentEmail}
        jobId={job.id}
        jobTitle={job.title}
        company={job.company}
        isInitialUnlocked={isUnlocked}
        onUnlocked={(newEmail) => {
          setUnlockedEmailOverride(newEmail);
        }}
      />
    </div>
  );
}
