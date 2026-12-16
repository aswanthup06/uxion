"use client";

import Link from "next/link";
import type { User } from "@supabase/supabase-js";
import {
  RiCheckLine,
  RiLoader4Line,
  RiSettings3Fill,
  RiFileCopyLine,
} from "react-icons/ri";
import type {
  CandidateProfile,
  ProfileVisibilityMode,
} from "@/context/AuthContext";
import ProfileProgress from "../ProfileProgress";
import type { ProfileModalType } from "../modals/profile-modal-helpers";
import { ProfileSectionHeading } from "./SectionHeading";

interface ProfileSidebarProps {
  profile: CandidateProfile | null;
  user: User;
  headline: string;
  skillsCount: number;
  resumeUrl: string;
  email: string;
  phone: string;
  currentUsername: string | null;
  currentVisibility: ProfileVisibilityMode;
  isUpdatingVisibility: boolean;
  copiedLink: boolean;
  onOpenModal: (type: ProfileModalType) => void;
  onCopyEmail: () => void;
  onCopyPublicLink: () => void;
  onUpdateVisibility: (mode: ProfileVisibilityMode) => void;
}

export default function ProfileSidebar({
  profile,
  user,
  headline,
  skillsCount,
  resumeUrl,
  email,
  phone,
  currentUsername,
  currentVisibility,
  isUpdatingVisibility,
  copiedLink,
  onOpenModal,
  onCopyEmail,
  onCopyPublicLink,
  onUpdateVisibility,
}: ProfileSidebarProps) {
  return (
    <aside className="space-y-4 sm:space-y-6 lg:sticky lg:top-[calc(var(--spacing-nav-height)+1.5rem)] lg:self-start lg:space-y-7">
      <ProfileProgress
        profile={profile}
        user={user}
        onOpenModal={onOpenModal}
      />

      <section className="space-y-4 rounded-control bg-surface-card p-4 lg:rounded-none lg:bg-transparent lg:p-0">
        <div className="flex items-baseline justify-between gap-2">
          <ProfileSectionHeading>At a glance</ProfileSectionHeading>
          <button
            type="button"
            onClick={() => onOpenModal("basics")}
            className="text-xs font-semibold text-brand hover:underline lg:hidden"
          >
            Edit
          </button>
        </div>

        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-xs sm:text-sm lg:block lg:space-y-3">
          {headline && (
            <div className="min-w-0">
              <dt className="text-2xs text-text-muted">Role focus</dt>
              <dd className="mt-0.5 text-text-secondary truncate sm:whitespace-normal">
                {headline}
              </dd>
            </div>
          )}

          {skillsCount > 0 && (
            <div className="min-w-0">
              <dt className="text-2xs text-text-muted">Skills</dt>
              <dd className="mt-0.5 text-text-secondary truncate">
                {skillsCount} listed
              </dd>
            </div>
          )}

          <div className="min-w-0">
            <dt className="text-2xs text-text-muted">Resume</dt>
            <dd className="mt-0.5 text-brand font-medium truncate">
              {resumeUrl ? "Attached & active" : "None uploaded"}
            </dd>
          </div>

          {profile?.expected_salary && (
            <div className="min-w-0">
              <dt className="text-2xs text-text-muted">
                Expected CTC (Private)
              </dt>
              <dd className="mt-0.5 text-text-secondary truncate">
                {profile.expected_salary}
              </dd>
            </div>
          )}

          {profile?.notice_period && (
            <div className="min-w-0">
              <dt className="text-2xs text-text-muted">
                Notice Period (Private)
              </dt>
              <dd className="mt-0.5 text-text-secondary truncate">
                {profile.notice_period}
              </dd>
            </div>
          )}
        </dl>
      </section>

      <section className="space-y-4 rounded-control bg-surface-card p-4 lg:rounded-none lg:bg-transparent lg:p-0">
        <ProfileSectionHeading>Contact</ProfileSectionHeading>
        <div className="space-y-1.5 text-xs sm:text-sm">
          <a
            href={`mailto:${email}`}
            className="block break-all text-text-secondary transition hover:text-brand"
          >
            {email}
          </a>
          {phone ? (
            <a
              href={`tel:${phone.replace(/\s/g, "")}`}
              className="block text-text-secondary transition hover:text-brand"
            >
              {phone}
            </a>
          ) : (
            <button
              type="button"
              onClick={() => onOpenModal("basics")}
              className="block text-2xs italic text-text-muted hover:text-brand"
            >
              + Add phone number
            </button>
          )}
          <button
            type="button"
            onClick={onCopyEmail}
            className="cursor-pointer text-xs font-medium text-brand transition hover:underline"
          >
            Copy email
          </button>
        </div>
      </section>

      <section className="space-y-4 rounded-control bg-surface-card p-4 lg:rounded-none lg:bg-transparent lg:p-0">
        <ProfileSectionHeading>Account &amp; Privacy</ProfileSectionHeading>
        <div className="space-y-3.5 text-xs">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-text-primary">
                Public URL
              </span>
              <button
                type="button"
                onClick={() => onOpenModal("username")}
                className="cursor-pointer text-xs font-medium text-brand transition hover:underline"
              >
                {currentUsername ? "Edit" : "Claim"}
              </button>
            </div>
            <p className="truncate text-2xs text-text-muted">
              {currentUsername ? (
                <button
                  type="button"
                  onClick={onCopyPublicLink}
                  className="cursor-pointer font-medium text-text-secondary hover:text-brand hover:underline"
                  title="Copy public profile URL"
                >
                  zenoway.online/in/{currentUsername}
                </button>
              ) : (
                "Claim zenoway.online/in/your-name"
              )}
            </p>
          </div>

          <div className="space-y-2.5">
            <div className="min-w-0">
              <span className="block text-xs font-semibold text-text-primary">
                Profile visibility
              </span>
              <p className="mt-0.5 text-2xs leading-relaxed text-text-muted">
                {currentVisibility === "public"
                  ? "Listed on Talents. Email, phone & resume stay private."
                  : currentVisibility === "unlisted"
                    ? "Hidden from Talents, but your resume link works for recruiters."
                    : "Locked. Only you can view your profile."}
              </p>
            </div>
            <div
              role="group"
              aria-label="Profile visibility mode"
              className="grid grid-cols-3 gap-1 rounded-control bg-surface-subtle p-1"
            >
              {(
                [
                  { mode: "public", label: "Public" },
                  { mode: "unlisted", label: "Unlisted" },
                  { mode: "private", label: "Private" },
                ] as const
              ).map(({ mode, label }) => {
                const active = currentVisibility === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    disabled={isUpdatingVisibility}
                    aria-pressed={active}
                    onClick={() => onUpdateVisibility(mode)}
                    className={`inline-flex cursor-pointer items-center justify-center gap-1 rounded-control px-2 py-1.5 text-2xs font-semibold transition-colors disabled:opacity-50 ${
                      active
                        ? "bg-surface-card text-brand shadow-subtle"
                        : "text-text-secondary hover:text-text-primary"
                    }`}
                  >
                    {isUpdatingVisibility && active ? (
                      <RiLoader4Line size={11} className="animate-spin" />
                    ) : null}
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={onCopyPublicLink}
            className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-control bg-brand-soft py-2 text-xs font-semibold text-brand transition-colors hover:bg-brand-soft/80"
          >
            {copiedLink ? (
              <>
                <RiCheckLine size={13} />
                <span>Public Link Copied</span>
              </>
            ) : (
              <>
                <RiFileCopyLine size={13} />
                <span>Copy &amp; Share</span>
              </>
            )}
          </button>

          <div>
            <Link
              href="/settings"
              className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-control bg-surface-subtle py-2 text-xs font-semibold text-text-primary transition-colors hover:bg-brand-soft hover:text-brand"
            >
              <RiSettings3Fill size={13} />
              <span>Account Settings</span>
            </Link>
          </div>
        </div>
      </section>
    </aside>
  );
}
