"use client";

import Link from "next/link";
import { RiMailCheckFill, RiMapPin2Fill } from "react-icons/ri";
import type { Job } from "@/app/types/job";
import { timeAgo, isDisclosedSalary } from "@/app/components/jobs/jobs-utils";
import { parseCardLocation, getJobType } from "./jobs-client-utils";

interface JobCardItemProps {
  job: Job;
  isUnlocked?: boolean;
  onSelect: (job: Job) => void;
}

export function JobCardItem({
  job,
  isUnlocked = false,
  onSelect,
}: JobCardItemProps) {
  const typeTag = getJobType(job);
  const locInfo = parseCardLocation(job);

  return (
    <article
      onClick={() => onSelect(job)}
      onKeyDown={(e) => {
        if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          onSelect(job);
        }
      }}
      tabIndex={0}
      role="button"
      aria-label={`View ${job.title} at ${job.company}`}
      className="group relative flex cursor-pointer flex-col justify-between rounded-card bg-surface-card p-5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:shadow-card-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
    >
      <div>
        {/* Top: Job Title + Unlocked Badge */}
        <div className="flex items-start justify-between gap-3">
          <h2 className="line-clamp-2 text-[16px] font-semibold leading-snug tracking-[-0.015em] text-text-primary transition-colors group-hover:text-brand">
            <Link
              href={`/jobs/${job.id}`}
              prefetch={true}
              onClick={(e) => e.stopPropagation()}
            >
              {job.title}
            </Link>
          </h2>

          {isUnlocked && (
            <span
              className="shrink-0 text-brand mt-0.5"
              title="Employer recruitment email unlocked"
              aria-label="Email Unlocked"
            >
              <RiMailCheckFill className="h-3.5 w-3.5" />
            </span>
          )}
        </div>

        {/* Company · Posted Date */}
        <p className="mt-1 flex flex-wrap items-center text-sm font-medium text-text-secondary">
          <span className="text-text-primary">{job.company}</span>
          <span className="mx-1.5 text-text-muted/60 select-none">·</span>
          <span className="text-xs text-text-muted font-normal">{timeAgo(job.postedDate)}</span>
        </p>

        {/* Clean Editorial Metadata: Work Mode · Experience · Job Type */}
        <div className="mt-2.5 flex flex-wrap items-center gap-x-1.5 text-xs text-text-secondary">
          <span className="font-semibold text-brand">
            {locInfo.workMode}
          </span>

          {job.experience?.trim() && (
            <>
              <span className="text-text-muted/60 select-none">·</span>
              <span>{job.experience.trim()}</span>
            </>
          )}

          <span className="text-text-muted/60 select-none">·</span>
          <span className="text-text-muted">{typeTag}</span>
        </div>
      </div>

      {/* Bottom Section: Line 1 = Office Location (left), Line 2 = Preferred (left) + Salary (right) */}
      <div className="mt-4 space-y-1.5 text-xs">
        <div
          className="flex items-start gap-1.5 text-text-muted min-w-0"
          title={locInfo.officeLabel}
        >
          <RiMapPin2Fill className="mt-[2px] h-3 w-3 shrink-0 text-brand" />
          <span className="font-medium text-text-secondary break-words leading-4">
            {locInfo.officeLabel.replace(/^(Remote|Hybrid)\s*[·-]\s*/i, "")}
          </span>
        </div>

        {(locInfo.preferenceNote || isDisclosedSalary(job.salary)) && (
          <div className="flex items-center justify-between gap-3">
            {locInfo.preferenceNote ? (
              <span className="text-2xs text-text-muted break-words leading-snug min-w-0">
                {/^(preferred|prefers)\b/i.test(locInfo.preferenceNote)
                  ? locInfo.preferenceNote
                  : `Preferred: ${locInfo.preferenceNote}`}
              </span>
            ) : (
              <span />
            )}

            {isDisclosedSalary(job.salary) && (
              <span className="shrink-0 font-semibold text-text-primary text-[13.5px] tracking-tight">
                {job.salary!.trim()}
              </span>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
