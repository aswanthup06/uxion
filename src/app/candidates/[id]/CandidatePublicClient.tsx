"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import toast from "react-hot-toast";
import {
  RiArrowRightUpLine,
  RiBriefcase4Fill,
  RiBuilding2Fill,
  RiCheckboxCircleFill,
  RiCheckLine,
  RiComputerFill,
  RiDownloadLine,
  RiEyeFill,
  RiLoader4Line,
  RiLockFill,
  RiLockUnlockFill,
  RiMailFill,
  RiMapPin2Fill,
  RiPencilFill,
  RiPhoneFill,
  RiShareFill,
  RiStackFill,
  RiTimeFill,
} from "react-icons/ri";
import { LinkPlatformIcon } from "@/app/profile/LinkPlatformIcon";
import Modal from "@/app/components/Modal";
import { useAuth, type CandidateProject } from "@/context/AuthContext";
import { createClient } from "@/lib/supabase/client";
import type { PublicCandidateView } from "@/lib/supabase/public-candidates";
import type {
  AccessRequestType,
  CandidateViewerAccess,
} from "@/lib/supabase/candidate-requests";
import {
  formatExperienceDescription,
  formatExperienceMonth,
  splitFeaturedProject,
} from "@/app/profile/profile-view-helpers";
import {
  FeaturedProjectSection,
  MoreProjectsSection,
  ProjectPreviewModal,
} from "@/app/profile/ProjectSections";

function Heading({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-text-muted">
      {children}
    </h2>
  );
}

const EMPTY_ACCESS: CandidateViewerAccess = {
  basicStatus: "locked",
  contactStatus: "locked",
  unlockedDetails: null,
};

interface CandidatePublicClientProps {
  candidate: PublicCandidateView;
  initialAccess?: CandidateViewerAccess;
}

export default function CandidatePublicClient({
  candidate,
  initialAccess,
}: CandidatePublicClientProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isLoading: authLoading } = useAuth();

  const [avatarError, setAvatarError] = useState(false);
  const [isSummaryOpen, setIsSummaryOpen] = useState(false);
  const [isAccessModalOpen, setIsAccessModalOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState<CandidateProject | null>(
    null
  );
  const [access, setAccess] = useState<CandidateViewerAccess>(
    initialAccess || EMPTY_ACCESS
  );
  const [requestCompany, setRequestCompany] = useState("");
  const [requestRole, setRequestRole] = useState("");
  const [submittingType, setSubmittingType] =
    useState<AccessRequestType | null>(null);
  const [isCancellingRequest, setIsCancellingRequest] = useState(false);
  const [copiedProfileLink, setCopiedProfileLink] = useState(false);

  const loginRedirectHref = `/login?redirect=${encodeURIComponent(
    pathname || `/candidates/${candidate.id}`
  )}`;

  const handleOpenAccessModal = () => {
    setIsAccessModalOpen(true);
  };

  const handleShareProfile = async () => {
    const shareUrl =
      typeof window !== "undefined"
        ? window.location.href
        : `https://www.zenoway.online${candidate.username
          ? `/in/${candidate.username}`
          : `/candidates/${candidate.id}`
        }`;

    try {
      if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
        await navigator.share({
          title: `${name} | Zenoway`,
          url: shareUrl,
        });
        return;
      }
    } catch {
      // User dismissed native share or share unsupported; fall back to clipboard
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedProfileLink(true);
      toast.success("Profile link copied!");
      setTimeout(() => setCopiedProfileLink(false), 2000);
    } catch {
      toast.error("Failed to copy link");
    }
  };

  useEffect(() => {
    if (!user?.id || candidate.isOwner) return;
    let cancelled = false;

    const refreshAccess = async () => {
      try {
        const res = await fetch(
          `/api/candidates/requests?candidateId=${encodeURIComponent(candidate.id)}`,
          { cache: "no-store" }
        );
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as CandidateViewerAccess;
        if (!cancelled && data) {
          setAccess(data);
        }
      } catch {
        // Keep SSR initial access
      }
    };

    void refreshAccess();
    return () => {
      cancelled = true;
    };
  }, [user?.id, candidate.id, candidate.isOwner]);

  const handleSendRequest = async (requestType: AccessRequestType) => {
    if (!user) {
      toast("Please sign in to send a request.");
      const target = pathname || `/candidates/${candidate.id}`;
      router.push(`/login?redirect=${encodeURIComponent(target)}`);
      return;
    }

    setSubmittingType(requestType);
    try {
      const supabase = createClient();
      const {
        data: { session },
      } = await supabase.auth.getSession();

      const res = await fetch("/api/candidates/requests", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(session?.access_token
            ? { Authorization: `Bearer ${session.access_token}` }
            : {}),
        },
        body: JSON.stringify({
          candidateId: candidate.id,
          requestType,
          company: requestCompany.trim(),
          role: requestRole.trim(),
        }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "Unable to send request.");
      }

      if (data?.access) {
        setAccess(data.access);
      } else {
        setAccess((prev) => ({
          ...prev,
          ...(requestType === "basic_request"
            ? { basicStatus: "pending" }
            : { contactStatus: "pending" }),
        }));
      }

      setIsAccessModalOpen(false);
      toast.success(`Request sent to ${firstName}!`);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to send request."
      );
    } finally {
      setSubmittingType(null);
    }
  };

  const handleCancelRequest = async () => {
    if (!user || isCancellingRequest) return;

    setIsCancellingRequest(true);
    try {
      const supabase = createClient();
      const {
        data: { session },
      } = await supabase.auth.getSession();

      const res = await fetch(
        `/api/candidates/requests?candidateId=${encodeURIComponent(candidate.id)}`,
        {
          method: "DELETE",
          headers: session?.access_token
            ? { Authorization: `Bearer ${session.access_token}` }
            : undefined,
        }
      );

      const data = await res.json().catch(() => null);
      if (data?.access) {
        setAccess(data.access);
      }
      if (!res.ok) {
        throw new Error(data?.error || "Unable to cancel request.");
      }

      if (!data?.access) {
        setAccess(EMPTY_ACCESS);
      }
      setIsAccessModalOpen(false);
      toast.success("Request cancelled.");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to cancel request."
      );
    } finally {
      setIsCancellingRequest(false);
    }
  };

  const name = candidate.fullName || "Candidate";
  const firstName = name.split(" ")[0] || name;
  const initials =
    name
      .split(" ")
      .map((n: string) => n[0])
      .filter(Boolean)
      .slice(0, 2)
      .join("")
      .toUpperCase() || "C";

  const {
    headline,
    location,
    experienceYears,
    summary,
    skills,
    experiences,
    educations,
    projects,
    categories,
    targetRoles,
    targetLocations,
    workModes,
    hasResume,
    isOwner,
    isDummy,
  } = candidate;

  const { featuredProject, otherProjects } = splitFeaturedProject(projects);

  const links = [
    candidate.portfolioUrl
      ? { label: "Portfolio", href: candidate.portfolioUrl }
      : null,
    candidate.linkedinUrl
      ? { label: "LinkedIn", href: candidate.linkedinUrl }
      : null,
    candidate.githubUrl
      ? { label: "GitHub", href: candidate.githubUrl }
      : null,
    candidate.behanceUrl
      ? { label: "Behance", href: candidate.behanceUrl }
      : null,
    ...(candidate.customLinks || []).map((item) => ({
      label: item.label,
      href: item.url,
    })),
  ].filter(Boolean) as { label: string; href: string }[];

  const hasPreferences =
    categories.length > 0 ||
    targetRoles.length > 0 ||
    targetLocations.length > 0 ||
    workModes.length > 0;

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

      {/* HERO: Concentric rings behind the avatar */}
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

              {candidate.avatarUrl && !avatarError ? (
                <Image
                  src={candidate.avatarUrl}
                  alt={name}
                  width={96}
                  height={96}
                  priority
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarError(true)}
                  className="relative h-20 w-20 sm:h-24 sm:w-24 rounded-full object-cover ring-4 ring-surface-base"
                />
              ) : (
                <div className="relative flex h-20 w-20 sm:h-24 sm:w-24 items-center justify-center rounded-full bg-brand text-xl sm:text-2xl font-bold text-text-inverse ring-4 ring-surface-base">
                  {initials}
                </div>
              )}
            </div>

            <div
              className="hero-in mt-3.5 flex flex-wrap items-center justify-center gap-3 sm:mt-4 sm:justify-start"
              style={{ "--d": "120ms" } as React.CSSProperties}
            >
              <h1 className="text-3xl font-bold tracking-tight sm:text-5xl lg:text-6xl break-words">
                {name}
              </h1>
              {isDummy && (
                <span className="rounded-pill bg-brand-soft px-3 py-1 text-xs font-semibold uppercase tracking-wider text-brand">
                  Dummy
                </span>
              )}
            </div>
            {headline && (
              <p
                className="hero-in mt-2 text-base text-text-secondary sm:text-lg lg:text-xl leading-snug sm:leading-normal"
                style={{ "--d": "240ms" } as React.CSSProperties}
              >
                {headline}
              </p>
            )}

            {(location ||
              experienceYears !== null ||
              candidate.isImmediateJoiner) && (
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

                  {experienceYears !== null && (
                    <span className="inline-flex items-center gap-1.5 font-medium text-text-secondary">
                      <RiBriefcase4Fill size={13} className="text-brand" />
                      {experienceYears === 0
                        ? "Fresher"
                        : `${experienceYears} yrs experience`}
                    </span>
                  )}

                  {candidate.isImmediateJoiner && (
                    <span className="inline-flex items-center gap-1.5 font-semibold text-brand">
                      <RiTimeFill size={13} className="text-brand" />
                      Immediate Joiner
                    </span>
                  )}
                </div>
              )}

            {links.length > 0 && (
              <div
                className="hero-in mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs sm:justify-start sm:gap-x-5 sm:text-sm"
                style={{ "--d": "340ms" } as React.CSSProperties}
              >
                {links.map((l) => (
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

            {/* Hero Action Buttons */}
            <div
              className="hero-in mt-6 flex flex-wrap items-center justify-center gap-2.5 sm:mt-7 sm:justify-start sm:gap-3"
              style={{ "--d": "400ms" } as React.CSSProperties}
            >
              {isOwner ? (
                <Link
                  href="/profile"
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-control bg-brand px-4 text-xs font-semibold text-text-inverse transition hover:bg-brand-hover active:scale-[0.98]"
                >
                  <RiPencilFill size={13} />
                  <span>Edit Profile</span>
                </Link>
              ) : access.contactStatus === "approved" ? (
                hasResume ? (
                  <>
                    <a
                      href={`/api/profile/resume?candidateId=${encodeURIComponent(candidate.id)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-9 items-center justify-center gap-1.5 rounded-control bg-brand px-4 text-xs font-semibold text-text-inverse transition hover:bg-brand-hover active:scale-[0.98]"
                    >
                      <RiEyeFill size={13} />
                      <span>View Resume</span>
                    </a>
                    <a
                      href={`/api/profile/resume?candidateId=${encodeURIComponent(candidate.id)}&download=1`}
                      download={access.unlockedDetails?.resumeName || "Resume.pdf"}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-9 items-center justify-center gap-1.5 rounded-control bg-surface-subtle px-4 text-xs font-semibold text-text-primary transition hover:bg-brand-soft hover:text-brand active:scale-[0.98]"
                    >
                      <RiDownloadLine size={13} />
                      <span>Download PDF</span>
                    </a>
                  </>
                ) : (
                  <span className="inline-flex h-9 items-center justify-center gap-1.5 rounded-control bg-brand-soft px-4 text-xs font-semibold text-brand">
                    <RiCheckboxCircleFill size={13} />
                    <span>Contact Unlocked</span>
                  </span>
                )
              ) : access.contactStatus === "pending" ||
                access.basicStatus === "pending" ? (
                <button
                  type="button"
                  onClick={handleOpenAccessModal}
                  className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-control bg-amber-500/15 px-4 text-xs font-semibold text-amber-700 transition hover:bg-amber-500/20 dark:text-amber-300"
                >
                  <RiTimeFill size={13} />
                  <span>Request Pending</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleOpenAccessModal}
                  className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-control bg-brand px-5 text-xs font-semibold text-text-inverse transition hover:bg-brand-hover active:scale-[0.98]"
                >
                  <span>Get in touch</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setIsSummaryOpen(true)}
                className="inline-flex h-9 cursor-pointer items-center justify-center rounded-control bg-surface-subtle px-5 text-xs font-semibold text-text-primary transition hover:bg-brand-soft hover:text-brand active:scale-[0.98]"
              >
                Preview Summary
              </button>

              <button
                type="button"
                onClick={handleShareProfile}
                aria-label="Share profile"
                title="Share profile"
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-control bg-surface-subtle text-text-primary transition-colors hover:bg-brand-soft hover:text-brand active:scale-[0.98]"
              >
                {copiedProfileLink ? (
                  <RiCheckLine size={15} className="text-brand" />
                ) : (
                  <RiShareFill size={15} />
                )}
              </button>
            </div>
          </header>
        </div>
      </div>

      {/* BODY: Sticky Facts Left + Story Right */}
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
                    {hasResume ? "Verified & attached" : "Not uploaded"}
                  </dd>
                </div>
              </dl>
            </section>

            {!isOwner && access.contactStatus === "approved" && access.unlockedDetails ? (
              <section className="rounded-control bg-surface-card p-3.5 text-xs space-y-2.5">
                <div className="flex items-center gap-1.5 font-semibold text-brand">
                  <RiLockUnlockFill size={12} />
                  <span>Direct Contact Unlocked</span>
                </div>
                <div className="space-y-1.5 text-2xs">
                  {access.unlockedDetails.email && (
                    <a
                      href={`mailto:${access.unlockedDetails.email}`}
                      className="flex items-center gap-1.5 font-medium text-text-primary hover:text-brand hover:underline break-all"
                    >
                      <RiMailFill size={12} className="shrink-0 text-brand" />
                      <span>{access.unlockedDetails.email}</span>
                    </a>
                  )}
                  {access.unlockedDetails.phone && (
                    <a
                      href={`tel:${access.unlockedDetails.phone}`}
                      className="flex items-center gap-1.5 font-medium text-text-primary hover:text-brand hover:underline"
                    >
                      <RiPhoneFill size={12} className="shrink-0 text-brand" />
                      <span>{access.unlockedDetails.phone}</span>
                    </a>
                  )}
                  {access.unlockedDetails.expectedSalary && (
                    <p className="text-text-secondary">
                      Expected CTC:{" "}
                      <span className="font-semibold text-text-primary">
                        {access.unlockedDetails.expectedSalary}
                      </span>
                    </p>
                  )}
                  {access.unlockedDetails.noticePeriod && (
                    <p className="text-text-secondary">
                      Notice Period:{" "}
                      <span className="font-semibold text-text-primary">
                        {access.unlockedDetails.noticePeriod}
                      </span>
                    </p>
                  )}
                </div>
                {access.unlockedDetails.hasResume && (
                  <div className="grid grid-cols-2 gap-2">
                    <a
                      href={`/api/profile/resume?candidateId=${encodeURIComponent(candidate.id)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 rounded-control bg-brand-soft py-1.5 text-2xs font-semibold text-brand transition hover:bg-brand-soft/80"
                    >
                      <RiEyeFill size={12} />
                      <span>View Resume</span>
                    </a>
                    <a
                      href={`/api/profile/resume?candidateId=${encodeURIComponent(candidate.id)}&download=1`}
                      download={access.unlockedDetails.resumeName || "Resume.pdf"}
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
            ) : !isOwner &&
              access.basicStatus === "approved" &&
              access.unlockedDetails ? (
              <section className="rounded-control bg-surface-card p-3.5 text-xs space-y-2.5">
                <div className="flex items-center gap-1.5 font-semibold text-brand">
                  <RiCheckboxCircleFill size={12} />
                  <span>Hiring Expectations Shared</span>
                </div>
                <div className="space-y-1 text-2xs">
                  {access.unlockedDetails.expectedSalary && (
                    <p className="text-text-secondary">
                      Expected CTC:{" "}
                      <span className="font-semibold text-text-primary">
                        {access.unlockedDetails.expectedSalary}
                      </span>
                    </p>
                  )}
                  {access.unlockedDetails.noticePeriod && (
                    <p className="text-text-secondary">
                      Notice Period:{" "}
                      <span className="font-semibold text-text-primary">
                        {access.unlockedDetails.noticePeriod}
                      </span>
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={handleOpenAccessModal}
                  className="inline-flex w-full cursor-pointer items-center justify-center rounded-control bg-surface-subtle py-1.5 text-2xs font-semibold text-text-primary transition hover:bg-brand-soft hover:text-brand"
                >
                  Request Direct Contact
                </button>
              </section>
            ) : (
              <section className="rounded-control bg-surface-card p-3.5 text-xs">
                <div className="flex items-center gap-1.5 font-semibold text-text-primary">
                  <RiLockFill size={12} className="text-brand" />
                  <span>Direct Contact Hidden</span>
                </div>
                <p className="mt-1 text-2xs leading-relaxed text-text-muted">
                  Direct email, phone, and resume PDF remain private until {firstName} approves your request.
                </p>
                {!isOwner && (
                  <button
                    type="button"
                    onClick={handleOpenAccessModal}
                    className="mt-2.5 inline-flex cursor-pointer items-center text-2xs font-semibold text-brand hover:underline"
                  >
                    Request contact &amp; details →
                  </button>
                )}
              </section>
            )}
          </aside>

          {/* RIGHT MAIN STORY */}
          <div className="min-w-0 space-y-8 sm:space-y-10">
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

            {links.length > 0 && (
              <section className="space-y-3.5">
                <Heading>Online Portfolios &amp; Links</Heading>
                <div className="grid gap-3 sm:grid-cols-3">
                  {links.map((l) => (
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
        headerClassName="px-5 py-3.5 sm:px-6 sm:py-4"
        bodyClassName="px-5 pb-5 pt-3.5 sm:px-6 sm:pb-6 sm:pt-4"
        title={`${name} — Summary`}
        description="Public summary preview. Direct contact & full PDF remain private."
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

      {/* UNIFIED REQUEST & GIVE DETAILS MODAL */}
      <Modal
        isOpen={isAccessModalOpen}
        onClose={() => {
          if (!submittingType && !isCancellingRequest) {
            setIsAccessModalOpen(false);
          }
        }}
        maxWidth="md"
        variant="auto"
        headerClassName="px-5 py-4 border-b border-border-subtle"
        bodyClassName="p-0 overflow-hidden"
        title={`Connect with ${firstName}`}
        description="Request full access to contact details, resume PDF, and hiring expectations."
      >
        <div className="p-5 sm:p-6 space-y-4">
          <div className="rounded-card bg-surface-base p-4 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-text-primary">
                Included once {firstName} approves:
              </span>
              <span className="text-3xs font-bold text-brand">
                Free
              </span>
            </div>
            <ul className="mt-3 space-y-2 text-xs text-text-secondary">
              <li className="flex items-center gap-2">
                <RiCheckLine size={13} className="shrink-0 text-brand" />
                <span>Verified Phone &amp; Personal Email</span>
              </li>
              <li className="flex items-center gap-2">
                <RiCheckLine size={13} className="shrink-0 text-brand" />
                <span>Full ATS Resume PDF Download</span>
              </li>
              <li className="flex items-center gap-2">
                <RiCheckLine size={13} className="shrink-0 text-brand" />
                <span>Expected CTC &amp; Notice Period</span>
              </li>
            </ul>
          </div>

          {user &&
            (access.contactStatus === "locked" ||
              access.contactStatus === "declined") && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="req-company"
                    className="mb-1 block text-2xs font-semibold uppercase tracking-wider text-text-muted"
                  >
                    Company <span className="font-normal normal-case">(Optional)</span>
                  </label>
                  <input
                    id="req-company"
                    type="text"
                    maxLength={100}
                    placeholder="e.g. Stripe, Acme Studio"
                    value={requestCompany}
                    onChange={(e) => setRequestCompany(e.target.value)}
                    className="h-9 w-full rounded-control bg-surface-base px-3 text-xs text-text-primary placeholder:text-text-muted focus:border-brand focus:outline-none transition"
                  />
                </div>
                <div>
                  <label
                    htmlFor="req-role"
                    className="mb-1 block text-2xs font-semibold uppercase tracking-wider text-text-muted"
                  >
                    Hiring Role <span className="font-normal normal-case">(Optional)</span>
                  </label>
                  <input
                    id="req-role"
                    type="text"
                    maxLength={100}
                    placeholder="e.g. Senior Product Designer"
                    value={requestRole}
                    onChange={(e) => setRequestRole(e.target.value)}
                    className="h-9 w-full rounded-control bg-surface-base px-3 text-xs text-text-primary placeholder:text-text-muted focus:border-brand focus:outline-none transition"
                  />
                </div>
              </div>
            )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5 bg-surface-card px-5 py-3 sm:px-6">
          <div className="flex items-center">
            {(access.contactStatus === "pending" ||
              access.basicStatus === "pending") && (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-600 dark:text-amber-400">
                  <RiTimeFill size={13} /> Request Sent (Waiting for {firstName})
                </span>
              )}
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={Boolean(submittingType) || isCancellingRequest}
              onClick={() => setIsAccessModalOpen(false)}
              className="h-8.5 cursor-pointer rounded-control bg-surface-subtle px-4 text-xs font-semibold text-text-primary transition-colors hover:bg-brand-soft hover:text-brand disabled:opacity-50"
            >
              Close
            </button>

            {access.contactStatus === "approved" ? (
              <span className="inline-flex items-center gap-1.5 px-2 text-xs font-semibold text-brand">
                <RiCheckboxCircleFill size={13} /> Unlocked on Profile
              </span>
            ) : access.contactStatus === "pending" ||
              access.basicStatus === "pending" ? (
              <button
                type="button"
                disabled={isCancellingRequest}
                onClick={handleCancelRequest}
                className="inline-flex h-8.5 cursor-pointer items-center justify-center gap-1.5 rounded-control bg-status-error-bg px-4 text-xs font-semibold text-status-error transition hover:bg-status-error hover:text-white disabled:opacity-50"
              >
                {isCancellingRequest ? (
                  <>
                    <RiLoader4Line size={13} className="animate-spin" />
                    <span>Cancelling...</span>
                  </>
                ) : (
                  <span>Cancel Request</span>
                )}
              </button>
            ) : !user ? (
              <Link
                href={loginRedirectHref}
                className="inline-flex h-8.5 items-center justify-center gap-1.5 rounded-control bg-brand px-4 text-xs font-semibold text-text-inverse transition hover:bg-brand-hover active:scale-[0.98]"
              >
                <RiLockFill size={13} />
                <span>Sign in to Request</span>
              </Link>
            ) : (
              <button
                type="button"
                disabled={Boolean(submittingType)}
                onClick={() => handleSendRequest("contact_request")}
                className="inline-flex h-8.5 cursor-pointer items-center justify-center gap-1.5 rounded-control bg-brand px-4 text-xs font-semibold text-text-inverse transition hover:bg-brand-hover active:scale-[0.98] disabled:opacity-50"
              >
                {submittingType === "contact_request" ? (
                  <>
                    <RiLoader4Line size={13} className="animate-spin" />
                    <span>Sending...</span>
                  </>
                ) : (
                  <span>
                    {access.contactStatus === "declined"
                      ? "Send Request Again"
                      : "Request Details & Contact"}
                  </span>
                )}
              </button>
            )}
          </div>
        </div>
      </Modal>
    </div>
  );
}
