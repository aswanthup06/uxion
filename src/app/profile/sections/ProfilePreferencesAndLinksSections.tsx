"use client";

import Link from "next/link";
import {
  RiAddLine,
  RiArrowRightUpLine,
  RiBriefcase4Fill,
  RiBuilding2Fill,
  RiComputerFill,
  RiDownloadLine,
  RiEyeFill,
  RiFileTextFill,
  RiLink,
  RiMapPin2Fill,
  RiStackFill,
  RiUpload2Line,
  RiWhatsappFill,
} from "react-icons/ri";
import type { RecommendedCommunityGroup } from "@/lib/community/constants";
import { LinkPlatformIcon } from "../LinkPlatformIcon";
import type { ProfileModalType } from "../modals/profile-modal-helpers";
import { ProfileSectionHeading } from "./SectionHeading";

interface ActiveLinkItem {
  label: string;
  href: string;
}

interface ProfilePreferencesAndLinksSectionsProps {
  categories: string[];
  targetRoles: string[];
  targetLocations: string[];
  workModes: string[];
  skills: string[];
  resumeUrl: string;
  resumeName: string;
  activeLinks: ActiveLinkItem[];
  recommendedGroups: RecommendedCommunityGroup[];
  onOpenModal: (type: ProfileModalType) => void;
}

export default function ProfilePreferencesAndLinksSections({
  categories,
  targetRoles,
  targetLocations,
  workModes,
  skills,
  resumeUrl,
  resumeName,
  activeLinks,
  recommendedGroups,
  onOpenModal,
}: ProfilePreferencesAndLinksSectionsProps) {
  const hasAnyPref =
    categories.length > 0 ||
    targetRoles.length > 0 ||
    targetLocations.length > 0 ||
    workModes.length > 0;

  return (
    <>
      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-2">
          <ProfileSectionHeading>Job Preferences</ProfileSectionHeading>
          <button
            type="button"
            onClick={() => onOpenModal("preferences")}
            className="text-xs font-semibold text-brand hover:underline cursor-pointer"
          >
            {categories.length > 0 ||
            targetRoles.length > 0 ||
            targetLocations.length > 0
              ? "Edit preferences"
              : "+ Add preferences"}
          </button>
        </div>

        {hasAnyPref ? (
          <div className="grid gap-5 sm:grid-cols-2">
            {targetRoles.length > 0 && (
              <div className="space-y-2">
                <span className="flex items-center gap-1.5 text-2xs font-semibold uppercase tracking-wider text-text-muted">
                  <RiBriefcase4Fill size={12} className="text-brand" />
                  Target Roles
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {targetRoles.map((role) => (
                    <span
                      key={role}
                      className="inline-flex items-center rounded-pill bg-surface-card px-2.5 py-1 text-2xs font-medium text-text-secondary dark:bg-surface-subtle"
                    >
                      {role}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {categories.length > 0 && (
              <div className="space-y-2">
                <span className="flex items-center gap-1.5 text-2xs font-semibold uppercase tracking-wider text-text-muted">
                  <RiStackFill size={12} className="text-brand" />
                  Categories
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {categories.map((cat, idx) => (
                    <span
                      key={cat}
                      className="inline-flex items-center gap-1.5 rounded-pill bg-surface-card px-2.5 py-1 text-2xs font-medium text-text-secondary dark:bg-surface-subtle"
                    >
                      <span>{cat}</span>
                      {idx === 0 && categories.length > 1 && (
                        <span className="text-[10px] font-semibold text-brand">
                          Primary
                        </span>
                      )}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {targetLocations.length > 0 && (
              <div className="space-y-2">
                <span className="flex items-center gap-1.5 text-2xs font-semibold uppercase tracking-wider text-text-muted">
                  <RiMapPin2Fill size={12} className="text-brand" />
                  Target Locations
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {targetLocations.map((loc) => {
                    const isRemote = loc.toLowerCase().includes("remote");
                    return (
                      <span
                        key={loc}
                        className={`inline-flex items-center gap-1.5 rounded-pill px-2.5 py-1 text-2xs font-medium ${
                          isRemote
                            ? "bg-brand-soft text-brand"
                            : "bg-surface-card text-text-secondary dark:bg-surface-subtle"
                        }`}
                      >
                        {isRemote && <RiComputerFill size={11} />}
                        <span>{loc}</span>
                      </span>
                    );
                  })}
                </div>
              </div>
            )}

            {workModes.length > 0 && (
              <div className="space-y-2">
                <span className="flex items-center gap-1.5 text-2xs font-semibold uppercase tracking-wider text-text-muted">
                  <RiBuilding2Fill size={12} className="text-brand" />
                  Work Modes
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {workModes.map((mode) => (
                    <span
                      key={mode}
                      className="inline-flex items-center rounded-pill bg-surface-card px-2.5 py-1 text-2xs font-medium text-text-secondary dark:bg-surface-subtle"
                    >
                      {mode}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-control bg-surface-card p-5 text-center">
            <p className="text-xs text-text-muted">
              No target roles, categories, or locations set yet.
            </p>
            <button
              type="button"
              onClick={() => onOpenModal("preferences")}
              className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-control bg-brand px-4 py-1.5 text-xs font-semibold text-text-inverse hover:bg-brand-hover"
            >
              <RiAddLine size={13} />
              <span>Add Preferences</span>
            </button>
          </div>
        )}
      </section>

      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-2">
          <ProfileSectionHeading>Skills</ProfileSectionHeading>
          <button
            type="button"
            onClick={() => onOpenModal("skills")}
            className="text-xs font-semibold text-brand hover:underline"
          >
            Edit skills
          </button>
        </div>

        {skills.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {skills.map((s) => (
              <span
                key={s}
                className="rounded-pill bg-surface-card px-3 py-1 text-xs font-medium text-text-secondary transition-colors hover:bg-brand-soft hover:text-brand dark:bg-surface-subtle"
              >
                {s}
              </span>
            ))}
          </div>
        ) : (
          <div className="rounded-control bg-surface-card p-5 text-center">
            <p className="text-xs text-text-muted">
              No skills added. Add tools like Figma, Next.js, Design Systems, React, or TypeScript.
            </p>
            <button
              type="button"
              onClick={() => onOpenModal("skills")}
              className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-control bg-brand px-4 py-1.5 text-xs font-semibold text-text-inverse hover:bg-brand-hover"
            >
              <RiAddLine size={13} />
              <span>Add Skills</span>
            </button>
          </div>
        )}
      </section>

      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-2">
          <ProfileSectionHeading>Resume &amp; Documents</ProfileSectionHeading>
          <button
            type="button"
            onClick={() => onOpenModal("resume")}
            className="text-xs font-semibold text-brand hover:underline"
          >
            {resumeUrl ? "Update resume" : "+ Upload resume"}
          </button>
        </div>

        {resumeUrl ? (
          <div className="flex flex-col gap-4 rounded-control bg-surface-card p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-control bg-brand-soft text-brand">
                <RiFileTextFill size={18} />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-text-primary truncate max-w-[220px] sm:max-w-xs">
                  {resumeName}
                </h3>
                <p className="text-xs text-text-muted">
                  ATS-ready candidate resume · Max 1 MB
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <a
                href="/api/profile/resume"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand underline-offset-4 hover:underline"
              >
                <RiEyeFill size={13} />
                <span>View Resume</span>
              </a>
              <a
                href="/api/profile/resume?download=1"
                download={resumeName}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-secondary underline-offset-4 hover:text-brand hover:underline"
              >
                <RiDownloadLine size={13} />
                <span>Download PDF</span>
              </a>
            </div>
          </div>
        ) : (
          <div className="rounded-control bg-surface-card p-5 text-center">
            <span className="mx-auto grid h-10 w-10 place-items-center rounded-full bg-brand-soft text-brand">
              <RiFileTextFill size={16} />
            </span>
            <p className="mt-2 text-xs font-semibold text-text-primary">
              No resume uploaded yet
            </p>
            <p className="mt-1 text-2xs text-text-muted">
              Profiles with resumes receive 3x more views from hiring teams. PDF format, up to 1 MB.
            </p>
            <button
              type="button"
              onClick={() => onOpenModal("resume")}
              className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-control bg-brand px-4 py-1.5 text-xs font-semibold text-text-inverse hover:bg-brand-hover"
            >
              <RiUpload2Line size={13} />
              <span>Upload Resume (PDF)</span>
            </button>
          </div>
        )}
      </section>

      {recommendedGroups.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-baseline justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <RiWhatsappFill size={13} className="text-brand" />
              <ProfileSectionHeading>
                Matching WhatsApp Groups
              </ProfileSectionHeading>
            </div>
            <Link
              href="/communities"
              className="text-xs font-semibold text-brand hover:underline"
            >
              Browse all
            </Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {recommendedGroups.slice(0, 3).map((group) => (
              <a
                key={group.id}
                href={group.link}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center justify-between gap-2 rounded-control bg-surface-card p-3 transition-colors hover:bg-brand-soft hover:text-brand"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-text-primary group-hover:text-brand">
                    {group.groupName}
                  </p>
                  <p className="truncate text-3xs text-text-muted">
                    {group.isCommonFallback
                      ? "Zenoway General Community"
                      : group.category}
                  </p>
                </div>
                <RiArrowRightUpLine
                  size={13}
                  className="shrink-0 text-text-muted transition-colors group-hover:text-brand"
                />
              </a>
            ))}
          </div>
        </section>
      )}

      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-2">
          <ProfileSectionHeading>
            Online Portfolios &amp; Links
          </ProfileSectionHeading>
          <button
            type="button"
            onClick={() => onOpenModal("links")}
            className="text-xs font-semibold text-brand hover:underline cursor-pointer"
          >
            {activeLinks.length > 0 ? "Edit links" : "+ Add links"}
          </button>
        </div>

        {activeLinks.length > 0 ? (
          <div className="grid gap-3 sm:grid-cols-3">
            {activeLinks.map((l) => (
              <a
                key={`${l.label}-${l.href}`}
                href={l.href}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between rounded-control bg-surface-card p-3 text-xs text-brand transition-colors hover:bg-brand-soft"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <LinkPlatformIcon
                    url={l.href}
                    size={13}
                    className="shrink-0"
                  />
                  <span className="font-semibold truncate">{l.label}</span>
                </span>
                <RiArrowRightUpLine size={13} className="shrink-0" />
              </a>
            ))}

            {activeLinks.length < 8 && (
              <button
                type="button"
                onClick={() => onOpenModal("links")}
                className="flex items-center justify-center gap-1.5 rounded-control bg-brand-soft/60 p-3 text-xs font-semibold text-brand transition-colors hover:bg-brand-soft cursor-pointer"
              >
                <RiLink size={14} />
                <span>Add more link</span>
              </button>
            )}
          </div>
        ) : (
          <div className="rounded-control bg-surface-card p-4 text-center">
            <p className="text-xs text-text-muted">
              Connect your portfolio, GitHub, or LinkedIn to showcase your work.
            </p>
            <button
              type="button"
              onClick={() => onOpenModal("links")}
              className="mt-2 text-xs font-semibold text-brand hover:underline"
            >
              + Add links
            </button>
          </div>
        )}
      </section>
    </>
  );
}
