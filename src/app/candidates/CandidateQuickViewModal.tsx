"use client";

import { useEffect, useState } from "react";
import Link, { useLinkStatus } from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  RiArrowRightUpLine,
  RiBookmarkFill,
  RiCheckLine,
  RiCloseLine,
  RiExternalLinkLine,
  RiFileCopyLine,
  RiFolder3Fill,
  RiLoader4Line,
  RiMapPin2Fill,
  RiVerifiedBadgeFill,
} from "react-icons/ri";
import Modal from "@/app/components/Modal";
import type { DirectoryTalent } from "@/lib/supabase/public-candidates";
import { getPublicProfilePath } from "@/lib/validation/username";

function ProfileLinkArrow() {
  const { pending } = useLinkStatus();
  return pending ? (
    <RiLoader4Line className="h-4 w-4 animate-spin" />
  ) : (
    <RiArrowRightUpLine className="h-4 w-4" />
  );
}

interface CandidateQuickViewModalProps {
  activeCandidate: DirectoryTalent | null;
  onClose: () => void;
  isShortlisted: boolean;
  onToggleShortlist: (id: string) => void;
  onHideOwnProfile?: () => void;
  isHidingProfile?: boolean;
  isOwnCard: boolean;
}

export function CandidateQuickViewModal({
  activeCandidate,
  onClose,
  isShortlisted,
  onToggleShortlist,
  onHideOwnProfile,
  isHidingProfile = false,
  isOwnCard,
}: CandidateQuickViewModalProps) {
  const [copiedLink, setCopiedLink] = useState(false);

  const handleCopyProfileLink = async (path: string) => {
    const siteOrigin = (
      process.env.NEXT_PUBLIC_SITE_URL || "https://www.zenoway.online"
    ).replace(/\/+$/, "");
    try {
      await navigator.clipboard.writeText(`${siteOrigin}${path}`);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };
  const router = useRouter();
  const [cachedCandidate, setCachedCandidate] =
    useState<DirectoryTalent | null>(activeCandidate);

  if (activeCandidate && activeCandidate !== cachedCandidate) {
    setCachedCandidate(activeCandidate);
  }

  const current = activeCandidate || cachedCandidate;
  const profileHref = current
    ? isOwnCard && !current.username
      ? "/profile"
      : getPublicProfilePath(current)
    : null;

  useEffect(() => {
    if (activeCandidate && profileHref) {
      router.prefetch(profileHref);
    }
  }, [activeCandidate, profileHref, router]);

  if (!current || !profileHref) return null;

  const initials = current.name
    .split(" ")
    .filter(Boolean)
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <Modal
      isOpen={Boolean(activeCandidate)}
      onClose={onClose}
      maxWidth="2xl"
      variant="auto"
      showCloseButton={false}
      className="overflow-hidden p-0 shadow-modal"
      bodyClassName="flex min-h-0 flex-1 flex-col overflow-hidden bg-surface-card"
    >
      <div className="flex h-full min-h-0 flex-1 flex-col">
        {/* Header */}
        <div className="relative shrink-0 border-b border-border-subtle bg-surface-card px-6 pt-5 pb-4 sm:px-8 sm:pt-6 sm:pb-5">
          <div className="flex items-start justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3.5">
              {current.avatarUrl ? (
                <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full bg-brand-soft">
                  <Image
                    src={current.avatarUrl}
                    alt={current.name}
                    fill
                    sizes="48px"
                    unoptimized
                    className="object-cover"
                  />
                </div>
              ) : (
                <div className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-brand-soft text-sm font-semibold text-brand">
                  {initials || "C"}
                </div>
              )}

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="truncate text-lg font-semibold tracking-tight text-text-primary">
                    {current.name}
                  </h2>
                  {current.isProfileComplete ? (
                    <span
                      title="100% profile complete"
                      className="inline-flex shrink-0 items-center gap-0.5 text-xs font-semibold tabular-nums text-brand"
                    >
                      <RiVerifiedBadgeFill className="h-3.5 w-3.5 shrink-0" />
                      <span>100%</span>
                    </span>
                  ) : (
                    current.completionPct > 0 && (
                      <span
                        title={`${current.completionPct}% profile complete`}
                        className="shrink-0 text-xs font-medium tabular-nums text-text-muted"
                      >
                        {current.completionPct}%
                      </span>
                    )
                  )}
                  {isOwnCard && (
                    <span className="shrink-0 text-[10px] font-semibold uppercase tracking-wider text-text-muted">
                      You
                    </span>
                  )}
                </div>
                <p className="mt-0.5 truncate text-sm text-text-secondary">
                  {current.hasProfileDetails
                    ? current.role
                    : "Profile not added"}
                </p>
              </div>
            </div>

            <button
              type="button"
              aria-label="Close candidate preview"
              onClick={onClose}
              className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-text-muted transition-colors hover:bg-surface-subtle hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand active:scale-95"
            >
              <RiCloseLine className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5 sm:px-8 sm:py-6">
          {!current.hasProfileDetails ? (
            <p className="text-sm leading-relaxed text-text-muted">
              {isOwnCard
                ? "You haven't started your profile yet. Complete it so recruiters can discover you, or hide it from the talents directory."
                : "This candidate hasn't added their profile details yet. You can still open their full profile page to see updates."}
            </p>
          ) : (
            <>
              {/* Key Metadata (BG-less editorial row) */}
              {(current.workModes.length > 0 ||
                current.experienceYears > 0 ||
                current.projectsCount > 0 ||
                current.location) && (
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-xs text-text-secondary">
                  {current.workModes.length > 0 && (
                    <span className="font-semibold text-brand">
                      {current.workModes.join(" / ")}
                    </span>
                  )}
                  {current.experienceYears > 0 && (
                    <>
                      {current.workModes.length > 0 && (
                        <span className="select-none text-border-strong">·</span>
                      )}
                      <span>{current.experienceYears} yrs experience</span>
                    </>
                  )}
                  {current.projectsCount > 0 && (
                    <>
                      {(current.workModes.length > 0 ||
                        current.experienceYears > 0) && (
                        <span className="select-none text-border-strong">·</span>
                      )}
                      <span>
                        {current.projectsCount}{" "}
                        {current.projectsCount === 1 ? "project" : "projects"}
                      </span>
                    </>
                  )}
                  {current.location && (
                    <>
                      {(current.workModes.length > 0 ||
                        current.experienceYears > 0 ||
                        current.projectsCount > 0) && (
                        <span className="select-none text-border-strong">·</span>
                      )}
                      <span className="inline-flex items-center gap-1 font-medium text-text-primary">
                        <RiMapPin2Fill className="h-3.5 w-3.5 text-brand" />
                        <span>{current.location}</span>
                      </span>
                    </>
                  )}
                </div>
              )}

              {/* Bio */}
              {current.bio && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                    About
                  </h3>
                  <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-text-secondary">
                    {current.bio}
                  </p>
                </div>
              )}

              {/* Candidate Links */}
              {(current.portfolioUrl ||
                current.linkedinUrl ||
                current.githubUrl ||
                current.behanceUrl) && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                    Links
                  </h3>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5">
                    {current.portfolioUrl && (
                      <a
                        href={current.portfolioUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
                      >
                        <span>Portfolio</span>
                        <RiExternalLinkLine className="h-3 w-3 shrink-0" />
                      </a>
                    )}
                    {current.linkedinUrl && (
                      <a
                        href={current.linkedinUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
                      >
                        <span>LinkedIn</span>
                        <RiExternalLinkLine className="h-3 w-3 shrink-0" />
                      </a>
                    )}
                    {current.githubUrl && (
                      <a
                        href={current.githubUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
                      >
                        <span>GitHub</span>
                        <RiExternalLinkLine className="h-3 w-3 shrink-0" />
                      </a>
                    )}
                    {current.behanceUrl && (
                      <a
                        href={current.behanceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
                      >
                        <span>Behance</span>
                        <RiExternalLinkLine className="h-3 w-3 shrink-0" />
                      </a>
                    )}
                  </div>
                </div>
              )}

              {/* Featured Project */}
              {current.featuredProjectTitle && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                    Featured Project
                  </h3>
                  <div className="mt-2 flex items-center gap-3">
                    {current.featuredProjectThumbnail ? (
                      <img
                        src={current.featuredProjectThumbnail}
                        alt={current.featuredProjectTitle}
                        loading="lazy"
                        className="h-20 w-28 shrink-0 rounded-control object-cover bg-surface-muted"
                      />
                    ) : (
                      <div className="grid h-20 w-28 shrink-0 place-items-center rounded-control bg-surface-muted text-brand">
                        <RiFolder3Fill className="h-5 w-5" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-text-primary">
                        {current.featuredProjectTitle}
                      </p>
                      {current.featuredProjectDescription && (
                        <p className="mt-0.5 line-clamp-2 text-2xs leading-relaxed text-text-secondary">
                          {current.featuredProjectDescription}
                        </p>
                      )}
                      {current.featuredProjectUrl && (
                        <a
                          href={current.featuredProjectUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-1 inline-flex items-center gap-1 text-2xs font-semibold text-brand hover:underline"
                        >
                          <span>View project</span>
                          <RiExternalLinkLine className="h-3 w-3 shrink-0" />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Skills (BG-less) */}
              {current.skills.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                    Skills
                  </h3>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-text-secondary">
                    {current.skills.map((skill) => (
                      <span key={skill}>{skill}</span>
                    ))}
                  </div>
                </div>
              )}

              {/* Preferred Locations */}
              {current.preferredLocations.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                    Preferred Locations
                  </h3>
                  <p className="mt-1.5 text-xs text-text-secondary">
                    {current.preferredLocations.join(" · ")}
                  </p>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex shrink-0 flex-col gap-3 border-t border-border-subtle bg-surface-card px-5 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom,0px))] sm:flex-row sm:items-center sm:justify-between sm:px-8 sm:py-4">
          <span
            className={
              current.activeDaysAgo === 0
                ? "inline-flex items-center gap-1.5 text-xs font-medium text-status-success"
                : "text-xs text-text-muted"
            }
          >
            {current.activeDaysAgo === 0 && (
              <span className="h-1.5 w-1.5 rounded-full bg-status-success" />
            )}
            {current.lastActive}
          </span>

          <div className="flex w-full items-center gap-2.5 sm:w-auto">
            {isOwnCard && !current.hasProfileDetails ? (
              <>
                {onHideOwnProfile && (
                  <button
                    type="button"
                    disabled={isHidingProfile}
                    onClick={onHideOwnProfile}
                    className="inline-flex h-9 flex-1 sm:flex-initial cursor-pointer items-center justify-center rounded-control px-3.5 text-xs font-medium text-text-secondary transition-colors hover:bg-surface-subtle hover:text-text-primary disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isHidingProfile ? "Hiding..." : "Hide profile"}
                  </button>
                )}
                <Link
                  href={profileHref}
                  prefetch={true}
                  onClick={onClose}
                  className="inline-flex h-9 flex-1 sm:flex-initial items-center justify-center gap-1.5 rounded-control bg-brand px-4 text-xs font-semibold text-text-inverse shadow-subtle transition-colors hover:bg-brand-hover"
                >
                  <span>Complete profile</span>
                  <ProfileLinkArrow />
                </Link>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => handleCopyProfileLink(profileHref)}
                  className="inline-flex h-9 flex-1 sm:flex-initial cursor-pointer items-center justify-center gap-1.5 rounded-control bg-surface-subtle px-3 text-xs font-semibold text-text-secondary transition-colors hover:text-text-primary"
                >
                  {copiedLink ? (
                    <>
                      <RiCheckLine className="h-3.5 w-3.5 text-brand" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <RiFileCopyLine className="h-3.5 w-3.5" />
                      <span>Copy &amp; Share</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => onToggleShortlist(current.id)}
                  className={`inline-flex h-9 flex-1 sm:flex-initial cursor-pointer items-center justify-center gap-1.5 rounded-control px-3 text-xs font-semibold transition-colors ${
                    isShortlisted
                      ? "bg-brand-soft text-brand"
                      : "bg-surface-subtle text-text-secondary hover:text-text-primary"
                  }`}
                >
                  <RiBookmarkFill className="h-3.5 w-3.5" />
                  <span>{isShortlisted ? "Shortlisted" : "Shortlist"}</span>
                </button>

                <Link
                  href={profileHref}
                  prefetch={true}
                  onClick={onClose}
                  className="inline-flex h-9 flex-1 sm:flex-initial items-center justify-center gap-1.5 rounded-control bg-brand px-4 text-xs font-semibold text-text-inverse shadow-subtle transition-colors hover:bg-brand-hover"
                >
                  <span>Open full profile</span>
                  <ProfileLinkArrow />
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
}
