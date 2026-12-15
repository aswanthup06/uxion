"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  RiArrowRightUpLine,
  RiBriefcase4Fill,
  RiBuilding2Fill,
  RiCheckLine,
  RiComputerFill,
  RiDownloadLine,
  RiExternalLinkLine,
  RiEyeFill,
  RiGithubFill,
  RiGlobalFill,
  RiLinkedinBoxFill,
  RiLockFill,
  RiLockUnlockFill,
  RiMailFill,
  RiMapPin2Fill,
  RiPhoneFill,
  RiStackFill,
} from "react-icons/ri";
import { useAuth, type CandidateProject } from "@/context/AuthContext";
import { LinkPlatformIcon } from "@/app/profile/LinkPlatformIcon";
import CandidateDetailSkeleton from "@/app/components/CandidateDetailSkeleton";
import Modal from "@/app/components/Modal";
import {
  extractCandidateViewData,
  formatExperienceDescription,
  formatExperienceMonth,
  splitFeaturedProject,
} from "../profile-view-helpers";
import {
  FeaturedProjectSection,
  MoreProjectsSection,
  ProjectPreviewModal,
} from "../ProjectSections";

const LINK_ICONS: Record<string, React.ReactNode> = {
  Portfolio: <RiGlobalFill size={13} />,
  LinkedIn: <RiLinkedinBoxFill size={13} />,
  GitHub: <RiGithubFill size={13} />,
};

function Heading({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-text-muted">
      {children}
    </h2>
  );
}

export default function ProfilePreviewPage() {
  const { user, profile, isLoading } = useAuth();
  const [avatarError, setAvatarError] = useState(false);
  const [isUnlockedPreview, setIsUnlockedPreview] = useState(false);
  const [isSummaryOpen, setIsSummaryOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState<CandidateProject | null>(null);

  const data = useMemo(
    () => extractCandidateViewData(profile, user),
    [profile, user]
  );

  const { featuredProject, otherProjects } = useMemo(
    () => splitFeaturedProject(data.projects),
    [data.projects]
  );

  if (isLoading || (user && !profile)) {
    return <CandidateDetailSkeleton />;
  }

  if (!user) {
    return (
      <div className="flex min-h-[60vh] w-full items-center justify-center bg-surface-base px-4">
        <div className="w-full max-w-sm text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-surface-subtle text-text-muted">
            <RiLockFill size={18} />
          </div>
          <h2 className="mt-4 text-base font-semibold text-text-primary">
            Sign in to preview your profile
          </h2>
          <p className="mt-1 text-xs text-text-muted">
            Your recruiter preview is private and only visible to your account.
          </p>
          <Link
            href="/login?redirect=/profile/preview"
            className="mt-5 inline-flex h-9 w-full cursor-pointer items-center justify-center rounded-control bg-brand text-xs font-semibold text-text-inverse transition hover:bg-brand-hover active:scale-[0.99]"
          >
            Sign In
          </Link>
        </div>
      </div>
    );
  }

  const {
    name,
    initials,
    avatarUrl,
    email,
    headline,
    location,
    phone,
    expectedSalary,
    noticePeriod,
    summary,
    resumeUrl,
    resumeName,
    skills,
    experiences,
    displayExperienceYears,
    educations,
    projects,
    categories,
    targetRoles,
    targetLocations,
    workModes,
    activeLinks,
  } = data;

  const hasPreferences =
    categories.length > 0 ||
    targetRoles.length > 0 ||
    targetLocations.length > 0 ||
    workModes.length > 0;

  const hasAnyContent =
    Boolean(summary) ||
    experiences.length > 0 ||
    educations.length > 0 ||
    projects.length > 0 ||
    hasPreferences ||
    skills.length > 0 ||
    activeLinks.length > 0;

  return (
    <div className="flex-1 overflow-x-hidden bg-surface-base text-text-primary antialiased selection:bg-brand-soft selection:text-brand">
      <style>{`
        @keyframes hero-in {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .hero-in {
          opacity: 0;
          animation: hero-in 0.6s cubic-bezier(0.2, 0.7, 0.2, 1) forwards;
          animation-delay: var(--d, 0ms);
        }
        @media (prefers-reduced-motion: reduce) {
          .hero-in { opacity: 1; animation: none; }
        }
      `}</style>

      {/* TOP PREVIEW BAR */}
      <div>
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 pt-4 pb-2 sm:px-8">
          <div className="flex items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand">
              <RiEyeFill size={12} />
              <span>Recruiter Preview</span>
            </span>
            <span className="hidden text-text-muted sm:inline">
              This is how hiring teams see your profile
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Locked / Unlocked preview switcher */}
            <div
              className="inline-flex rounded-control bg-surface-subtle p-0.5 text-2xs font-semibold"
              role="group"
              aria-label="Preview access state"
            >
              <button
                type="button"
                onClick={() => setIsUnlockedPreview(false)}
                className={`inline-flex cursor-pointer items-center gap-1 rounded-control px-2.5 py-1 transition-colors ${!isUnlockedPreview
                  ? "bg-surface-card text-text-primary"
                  : "text-text-muted hover:text-text-primary"
                  }`}
              >
                <RiLockFill size={11} />
                <span>Locked</span>
              </button>
              <button
                type="button"
                onClick={() => setIsUnlockedPreview(true)}
                className={`inline-flex cursor-pointer items-center gap-1 rounded-control px-2.5 py-1 transition-colors ${isUnlockedPreview
                  ? "bg-surface-card text-brand"
                  : "text-text-muted hover:text-text-primary"
                  }`}
              >
                <RiLockUnlockFill size={11} />
                <span>Unlocked</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* HERO */}
      <div className="relative overflow-hidden">
        <div className="relative mx-auto max-w-5xl px-4 pb-6 pt-6 sm:px-8 sm:pb-8 sm:pt-8">
          <header className="flex flex-col items-center text-center sm:items-start sm:text-left">
            <div
              className="hero-in relative h-20 w-20 sm:h-24 sm:w-24"
              style={{ "--d": "0ms" } as React.CSSProperties}
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-1/2 h-[min(56rem,90vw)] w-[min(56rem,90vw)] -translate-x-1/2 -translate-y-1/2 text-brand"
                style={{
                  WebkitMaskImage:
                    "radial-gradient(circle closest-side, black 20%, transparent 100%)",
                  maskImage:
                    "radial-gradient(circle closest-side, black 20%, transparent 100%)",
                }}
              >
                {[
                  { size: "20%", o: 0.22 },
                  { size: "34%", o: 0.17 },
                  { size: "50%", o: 0.13 },
                  { size: "70%", o: 0.09 },
                  { size: "100%", o: 0.06 },
                ].map((r) => (
                  <span
                    key={r.size}
                    className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-current"
                    style={{ width: r.size, height: r.size, opacity: r.o }}
                  />
                ))}
              </div>

              {avatarUrl && !avatarError ? (
                <Image
                  src={avatarUrl}
                  alt={name}
                  width={96}
                  height={96}
                  priority
                  unoptimized
                  onError={() => setAvatarError(true)}
                  className="relative h-20 w-20 sm:h-24 sm:w-24 rounded-full object-cover ring-4 ring-surface-base"
                />
              ) : (
                <div className="relative flex h-20 w-20 sm:h-24 sm:w-24 items-center justify-center rounded-full bg-brand text-xl sm:text-2xl font-bold text-text-inverse ring-4 ring-surface-base">
                  {initials}
                </div>
              )}
            </div>

            <h1
              className="hero-in mt-3.5 text-3xl font-bold tracking-tight sm:mt-4 sm:text-5xl lg:text-6xl break-words"
              style={{ "--d": "120ms" } as React.CSSProperties}
            >
              {name}
            </h1>
            {headline && (
              <p
                className="hero-in mt-2 text-base text-text-secondary sm:text-lg lg:text-xl leading-snug sm:leading-normal"
                style={{ "--d": "240ms" } as React.CSSProperties}
              >
                {headline}
              </p>
            )}

            {(location || displayExperienceYears !== null || activeLinks.length > 0) && (
              <div
                className="hero-in mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs sm:mt-5 sm:justify-start sm:gap-x-5 sm:text-sm"
                style={{ "--d": "320ms" } as React.CSSProperties}
              >
                {location && (
                  <span className="inline-flex items-center gap-1.5 font-medium text-text-secondary">
                    <RiMapPin2Fill size={14} className="text-brand" />
                    {location}
                  </span>
                )}
                {displayExperienceYears !== null && (
                  <span className="inline-flex items-center gap-1.5 font-medium text-text-secondary">
                    <RiBriefcase4Fill size={13} className="text-brand" />
                    {displayExperienceYears === 0
                      ? "Fresher"
                      : `${displayExperienceYears} yrs experience`}
                  </span>
                )}
                {activeLinks.map((l) => (
                  <a
                    key={`${l.label}-${l.href}`}
                    href={l.href}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 font-medium text-brand transition hover:underline"
                  >
                    <LinkPlatformIcon url={l.href} size={13} />
                    <span>{l.label}</span>
                  </a>
                ))}
              </div>
            )}

            {summary && (
              <p
                className="hero-in mt-4 max-w-2xl text-sm leading-relaxed text-text-secondary whitespace-pre-line sm:mt-5"
                style={{ "--d": "360ms" } as React.CSSProperties}
              >
                {summary}
              </p>
            )}

            {/* HERO CTAS */}
            <div
              className="hero-in mt-6 flex flex-wrap items-center justify-center gap-2.5 sm:mt-7 sm:justify-start sm:gap-3"
              style={{ "--d": "400ms" } as React.CSSProperties}
            >
              {isUnlockedPreview ? (
                resumeUrl ? (
                  <>
                    <a
                      href="/api/profile/resume"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-9 items-center justify-center gap-1.5 rounded-control bg-brand px-4 text-xs font-semibold text-text-inverse transition hover:bg-brand-hover active:scale-[0.98]"
                    >
                      <RiEyeFill size={13} />
                      <span>View Resume</span>
                    </a>
                    <a
                      href="/api/profile/resume?download=1"
                      download={resumeName}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-9 items-center justify-center gap-1.5 rounded-control bg-surface-subtle px-4 text-xs font-semibold text-text-primary transition hover:bg-brand-soft hover:text-brand active:scale-[0.98]"
                    >
                      <RiDownloadLine size={13} />
                      <span>Download PDF</span>
                    </a>
                  </>
                ) : (
                  <span className="inline-flex h-9 items-center gap-2 rounded-control bg-brand-soft px-4 text-xs font-semibold text-brand">
                    <span
                      aria-hidden="true"
                      className="grid h-4 w-4 shrink-0 place-items-center rounded-full bg-brand text-text-inverse"
                    >
                      <RiCheckLine size={10} />
                    </span>
                    <span>Contact Unlocked</span>
                  </span>
                )
              ) : (
                <button
                  type="button"
                  onClick={() => setIsUnlockedPreview(true)}
                  className="inline-flex h-9 cursor-pointer items-center justify-center rounded-control bg-brand px-5 text-xs font-semibold text-text-inverse transition hover:bg-brand-hover active:scale-[0.98]"
                >
                  Get in touch
                </button>
              )}

              <button
                type="button"
                onClick={() => setIsSummaryOpen(true)}
                className="inline-flex h-9 cursor-pointer items-center justify-center rounded-control bg-surface-subtle px-4 text-xs font-semibold text-text-primary transition-colors hover:bg-brand-soft hover:text-brand"
              >
                Preview Summary
              </button>
            </div>
          </header>
        </div>
      </div>

      {/* BODY */}
      <div className="mx-auto max-w-5xl px-4 pb-16 sm:px-8 sm:pb-20">
        {featuredProject && (
          <FeaturedProjectSection
            project={featuredProject}
            onPreview={setSelectedProject}
          />
        )}

        <div className="grid gap-6 pt-2 sm:gap-10 sm:pt-4 lg:grid-cols-[17rem_1fr] lg:gap-14">
          {/* LEFT SIDEBAR */}
          <aside className="space-y-4 sm:space-y-6 lg:sticky lg:top-14 lg:self-start lg:space-y-7">
            <section className="space-y-3 rounded-control bg-surface-card p-4 lg:rounded-none lg:bg-transparent lg:p-0">
              <Heading>At a glance</Heading>

              <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-xs sm:text-sm lg:block lg:space-y-3">
                {headline && (
                  <div className="min-w-0">
                    <dt className="text-2xs text-text-muted">Role focus</dt>
                    <dd className="mt-0.5 text-text-secondary truncate sm:whitespace-normal">
                      {headline}
                    </dd>
                  </div>
                )}

                {workModes.length > 0 && (
                  <div className="min-w-0">
                    <dt className="text-2xs text-text-muted">Work mode</dt>
                    <dd className="mt-0.5 text-text-secondary truncate">
                      {workModes.join(" / ")}
                    </dd>
                  </div>
                )}

                {skills.length > 0 && (
                  <div className="min-w-0">
                    <dt className="text-2xs text-text-muted">Skills</dt>
                    <dd className="mt-0.5 text-text-secondary truncate">
                      {skills.length} listed
                    </dd>
                  </div>
                )}

                <div className="min-w-0">
                  <dt className="text-2xs text-text-muted">Resume</dt>
                  <dd className="mt-0.5 font-medium text-brand truncate">
                    {resumeUrl ? "Attached" : "Not uploaded"}
                  </dd>
                </div>
              </dl>
            </section>

            {isUnlockedPreview ? (
              <section className="rounded-control bg-surface-card p-3.5 text-xs space-y-2.5">
                <div className="flex items-center gap-1.5 font-semibold text-brand">
                  <RiLockUnlockFill size={12} />
                  <span>Direct Contact Unlocked</span>
                </div>
                <div className="space-y-1.5 text-2xs">
                  {email && (
                    <a
                      href={`mailto:${email}`}
                      className="flex items-center gap-1.5 font-medium text-text-primary hover:text-brand hover:underline break-all"
                    >
                      <RiMailFill size={12} className="shrink-0 text-brand" />
                      <span>{email}</span>
                    </a>
                  )}
                  {phone && (
                    <a
                      href={`tel:${phone.replace(/\s/g, "")}`}
                      className="flex items-center gap-1.5 font-medium text-text-primary hover:text-brand hover:underline"
                    >
                      <RiPhoneFill size={12} className="shrink-0 text-brand" />
                      <span>{phone}</span>
                    </a>
                  )}
                  {expectedSalary && (
                    <p className="text-text-secondary">
                      Expected CTC:{" "}
                      <span className="font-semibold text-text-primary">
                        {expectedSalary}
                      </span>
                    </p>
                  )}
                  {noticePeriod && (
                    <p className="text-text-secondary">
                      Notice Period:{" "}
                      <span className="font-semibold text-text-primary">
                        {noticePeriod}
                      </span>
                    </p>
                  )}
                </div>
                {resumeUrl && (
                  <div className="grid grid-cols-2 gap-2">
                    <a
                      href="/api/profile/resume"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 rounded-control bg-brand-soft py-1.5 text-2xs font-semibold text-brand transition hover:bg-brand-soft/80"
                    >
                      <RiEyeFill size={12} />
                      <span>View Resume</span>
                    </a>
                    <a
                      href="/api/profile/resume?download=1"
                      download={resumeName || "Resume.pdf"}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 rounded-control bg-surface-subtle py-1.5 text-2xs font-semibold text-text-primary transition hover:bg-brand-soft hover:text-brand"
                    >
                      <RiDownloadLine size={12} />
                      <span>Download PDF</span>
                    </a>
                  </div>
                )}
              </section>
            ) : (
              <section className="rounded-control bg-surface-card p-3.5 text-xs">
                <div className="flex items-center gap-1.5 font-semibold text-text-primary">
                  <RiLockFill size={12} className="text-brand" />
                  <span>Direct Contact Hidden</span>
                </div>
                <p className="mt-1 text-2xs leading-relaxed text-text-muted">
                  Your email, phone, and resume PDF remain private until unlocked.
                </p>
              </section>
            )}
          </aside>

          {/* RIGHT MAIN STORY */}
          <div className="min-w-0 space-y-8 sm:space-y-10">
            {!hasAnyContent && (
              <div className="rounded-control bg-surface-card p-6 text-center">
                <p className="text-sm font-semibold text-text-primary">
                  Your public preview is empty
                </p>
                <p className="mt-1 text-xs text-text-muted">
                  Add your summary, experience, preferences, or skills on your profile to see them here.
                </p>
                <Link
                  href="/profile"
                  className="mt-4 inline-flex h-8 items-center justify-center rounded-control bg-brand px-4 text-xs font-semibold text-text-inverse transition hover:bg-brand-hover"
                >
                  Edit Profile
                </Link>
              </div>
            )}

            {experiences.length > 0 && (
              <section className="space-y-4">
                <Heading>Work Experience</Heading>
                <div className="space-y-5">
                  {experiences.map((exp) => (
                    <article key={exp.id} className="space-y-1.5">
                      <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between">
                        <h3 className="text-sm font-semibold text-text-primary">
                          {exp.role}
                        </h3>
                        <span className="text-xs text-text-muted">
                          {formatExperienceMonth(exp.start_date)} –{" "}
                          {exp.is_current
                            ? "Present"
                            : formatExperienceMonth(exp.end_date)}
                        </span>
                      </div>
                      <p className="text-xs font-medium text-brand">
                        {exp.company_url && /^https?:\/\//i.test(exp.company_url) ? (
                          <a
                            href={exp.company_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-0.5 hover:underline"
                          >
                            <span>{exp.company}</span>
                            <RiArrowRightUpLine size={11} />
                          </a>
                        ) : (
                          exp.company
                        )}
                      </p>
                      {exp.description && (
                        <p className="pt-0.5 text-xs leading-relaxed text-text-secondary whitespace-pre-line sm:text-sm">
                          {formatExperienceDescription(exp.description)}
                        </p>
                      )}
                    </article>
                  ))}
                </div>
              </section>
            )}

            {educations.length > 0 && (
              <section className="space-y-4">
                <Heading>Education</Heading>
                <div className="space-y-4">
                  {educations.map((edu) => (
                    <article key={edu.id} className="space-y-1">
                      <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between">
                        <h3 className="text-sm font-semibold text-text-primary">
                          {edu.degree}
                          {edu.field_of_study ? ` · ${edu.field_of_study}` : ""}
                        </h3>
                        <span className="text-xs text-text-muted">
                          {edu.start_year} –{" "}
                          {edu.is_current ? "Present" : edu.end_year || ""}
                        </span>
                      </div>
                      <p className="text-xs font-medium text-brand">
                        {edu.institution}
                        {edu.grade ? (
                          <span className="ml-2 text-text-muted font-normal">
                            · {edu.grade}
                          </span>
                        ) : null}
                      </p>
                    </article>
                  ))}
                </div>
              </section>
            )}

            <MoreProjectsSection
              totalProjectsCount={projects.length}
              otherProjects={otherProjects}
              onPreview={setSelectedProject}
            />

            {hasPreferences && (
              <section className="space-y-4">
                <Heading>Job Preferences</Heading>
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
                              className={`inline-flex items-center gap-1.5 rounded-pill px-2.5 py-1 text-2xs font-medium ${isRemote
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
              </section>
            )}

            {skills.length > 0 && (
              <section className="space-y-3.5">
                <Heading>Skills</Heading>
                <div className="flex flex-wrap gap-2">
                  {skills.map((s) => (
                    <span
                      key={s}
                      className="rounded-pill bg-surface-card px-3 py-1 text-xs font-medium text-text-secondary dark:bg-surface-subtle"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              </section>
            )}

            {activeLinks.length > 0 && (
              <section className="space-y-3.5">
                <Heading>Online Portfolios &amp; Links</Heading>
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
                        <LinkPlatformIcon url={l.href} size={13} className="shrink-0" />
                        <span className="font-semibold truncate">{l.label}</span>
                      </span>
                      <RiArrowRightUpLine size={13} className="shrink-0" />
                    </a>
                  ))}
                </div>
              </section>
            )}
          </div>
        </div>
      </div>

      {/* SUMMARY PREVIEW MODAL */}
      <Modal
        isOpen={isSummaryOpen}
        onClose={() => setIsSummaryOpen(false)}
        maxWidth="2xl"
        variant="auto"
        bodyClassName="p-5 sm:p-6"
        title={resumeName}
        description="Public summary preview. Direct contact & full PDF unlock upon approval."
      >
        <div className="max-h-[60vh] space-y-4 overflow-y-auto rounded-control bg-surface-base p-5 text-xs text-text-primary sm:p-6">
          <div className="pb-2">
            <h2 className="text-lg font-bold">{name}</h2>
            {headline && <p className="font-semibold text-brand">{headline}</p>}
            {location && <p className="mt-1 text-2xs text-text-muted">{location}</p>}
          </div>

          {summary && (
            <div>
              <h3 className="pb-1 text-xs font-bold uppercase tracking-wider text-text-muted">
                Summary
              </h3>
              <p className="leading-relaxed text-text-secondary whitespace-pre-line">
                {summary}
              </p>
            </div>
          )}

          {experiences.length > 0 && (
            <div>
              <h3 className="pb-1 text-xs font-bold uppercase tracking-wider text-text-muted">
                Experience
              </h3>
              <div className="mt-1.5 space-y-3">
                {experiences.map((exp) => (
                  <div key={exp.id}>
                    <div className="flex justify-between gap-2 font-bold">
                      <span>
                        {exp.role} — <span className="text-brand">{exp.company}</span>
                      </span>
                      <span className="shrink-0 text-text-muted">
                        {formatExperienceMonth(exp.start_date)} –{" "}
                        {exp.is_current
                          ? "Present"
                          : formatExperienceMonth(exp.end_date)}
                      </span>
                    </div>
                    {exp.description && (
                      <p className="mt-1 leading-relaxed text-text-secondary whitespace-pre-line">
                        {formatExperienceDescription(exp.description)}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {skills.length > 0 && (
            <div>
              <h3 className="pb-1 text-xs font-bold uppercase tracking-wider text-text-muted">
                Skills
              </h3>
              <p className="text-text-secondary">{skills.join(" · ")}</p>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 pt-4">
          <button
            type="button"
            onClick={() => setIsSummaryOpen(false)}
            className="inline-flex h-9 cursor-pointer items-center justify-center rounded-control bg-surface-subtle px-4 text-xs font-semibold text-text-primary transition-colors hover:bg-surface-muted"
          >
            Close
          </button>
        </div>
      </Modal>

      <ProjectPreviewModal
        project={selectedProject}
        onClose={() => setSelectedProject(null)}
      />
    </div>
  );
}
