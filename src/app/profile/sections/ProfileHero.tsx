"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  RiAddLine,
  RiBriefcase4Fill,
  RiCameraFill,
  RiDownloadLine,
  RiEyeFill,
  RiLink,
  RiLoader4Line,
  RiMapPin2Fill,
  RiPencilFill,
  RiTimeFill,
  RiUpload2Line,
} from "react-icons/ri";
import toast from "react-hot-toast";
import { isSupportedImageFile } from "@/lib/image-compression";
import { LinkPlatformIcon } from "../LinkPlatformIcon";
import type { ProfileModalType } from "../modals/profile-modal-helpers";

interface ActiveLinkItem {
  label: string;
  href: string;
}

interface ProfileHeroProps {
  name: string;
  initials: string;
  avatarUrl: string | null;
  headline: string;
  location: string;
  summary: string;
  resumeUrl: string;
  resumeName: string;
  displayExperienceYears: number | null;
  isImmediateJoiner?: boolean;
  activeLinks: ActiveLinkItem[];
  isUploadingAvatar: boolean;
  onSelectAvatarFile: (file: File) => void;
  onOpenModal: (type: ProfileModalType) => void;
}

export default function ProfileHero({
  name,
  initials,
  avatarUrl,
  headline,
  location,
  summary,
  resumeUrl,
  resumeName,
  displayExperienceYears,
  isImmediateJoiner = false,
  activeLinks,
  isUploadingAvatar,
  onSelectAvatarFile,
  onOpenModal,
}: ProfileHeroProps) {
  const [avatarError, setAvatarError] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!isSupportedImageFile(file)) {
      toast.error(
        "Unsupported image format. Please select a JPG, PNG, or WebP photo."
      );
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    setAvatarError(false);
    onSelectAvatarFile(file);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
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

            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/avif"
              className="hidden"
              onChange={handleFileChange}
              disabled={isUploadingAvatar}
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploadingAvatar}
              title="Change profile photo"
              aria-label="Change profile photo"
              className="relative group inline-block cursor-pointer rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-not-allowed"
            >
              {avatarUrl && !avatarError ? (
                <Image
                  src={avatarUrl}
                  alt={name}
                  width={96}
                  height={96}
                  priority
                  unoptimized
                  onError={() => setAvatarError(true)}
                  className="relative h-20 w-20 sm:h-24 sm:w-24 rounded-full object-cover ring-4 ring-surface-base shadow-subtle transition duration-200 group-hover:brightness-90"
                />
              ) : (
                <div className="relative flex h-20 w-20 sm:h-24 sm:w-24 items-center justify-center rounded-full bg-brand text-xl sm:text-2xl font-bold text-text-inverse ring-4 ring-surface-base shadow-subtle transition duration-200 group-hover:brightness-90">
                  {initials}
                </div>
              )}

              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center rounded-full bg-black/45 text-white opacity-0 backdrop-blur-[2px] transition duration-200 group-hover:opacity-100"
              >
                {isUploadingAvatar ? (
                  <RiLoader4Line size={22} className="animate-spin text-white" />
                ) : (
                  <>
                    <RiCameraFill size={16} />
                    <span className="mt-0.5 text-[10px] font-semibold tracking-wide">
                      Photo
                    </span>
                  </>
                )}
              </span>

              <span
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-0.5 -right-0.5 z-20 flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center rounded-full bg-surface-card text-text-primary shadow-md ring-2 ring-surface-base transition group-hover:bg-brand group-hover:text-text-inverse dark:bg-surface-subtle"
              >
                {isUploadingAvatar ? (
                  <RiLoader4Line size={12} className="animate-spin" />
                ) : (
                  <RiCameraFill size={13} />
                )}
              </span>
            </button>
          </div>

          <h1
            className="hero-in mt-3.5 text-3xl font-bold tracking-tight sm:mt-4 sm:text-5xl lg:text-6xl break-words"
            style={{ "--d": "160ms" } as React.CSSProperties}
          >
            {name}
          </h1>
          <p
            className="hero-in mt-2 text-base text-text-secondary sm:text-lg lg:text-xl leading-snug sm:leading-normal"
            style={{ "--d": "240ms" } as React.CSSProperties}
          >
            {headline || (
              <span className="italic text-text-muted">
                No headline set yet · Click &quot;Edit profile&quot; to describe your role
              </span>
            )}
          </p>

          <div
            className="hero-in mt-4 flex flex-wrap items-center justify-center sm:justify-start gap-x-4 gap-y-2 text-xs sm:mt-5 sm:gap-x-5 sm:text-sm"
            style={{ "--d": "320ms" } as React.CSSProperties}
          >
            {location ? (
              <span className="inline-flex items-center gap-1.5 font-medium text-text-secondary">
                <RiMapPin2Fill size={14} className="text-brand" />
                {location}
              </span>
            ) : (
              <button
                type="button"
                onClick={() => onOpenModal("basics")}
                className="inline-flex cursor-pointer items-center gap-1 text-text-muted hover:text-brand hover:underline"
              >
                <RiMapPin2Fill size={13} />
                <span>+ Add location</span>
              </button>
            )}

            {displayExperienceYears !== null && (
              <span className="inline-flex items-center gap-1.5 font-medium text-text-secondary">
                <RiBriefcase4Fill size={13} className="text-brand" />
                {displayExperienceYears === 0
                  ? "Fresher"
                  : `${displayExperienceYears} yrs experience`}
              </span>
            )}

            {isImmediateJoiner && (
              <span className="inline-flex items-center gap-1.5 font-semibold text-brand">
                <RiTimeFill size={13} className="text-brand" />
                Immediate Joiner
              </span>
            )}
          </div>

          {(activeLinks.length > 0 || activeLinks.length < 9) && (
            <div
              className="hero-in mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs sm:justify-start sm:gap-x-5 sm:text-sm"
              style={{ "--d": "340ms" } as React.CSSProperties}
            >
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

              {activeLinks.length < 9 && (
                <button
                  type="button"
                  onClick={() => onOpenModal("links")}
                  className="inline-flex cursor-pointer items-center gap-1 font-medium text-brand transition hover:underline"
                >
                  <RiLink size={12} />
                  <span>
                    {activeLinks.length === 0
                      ? "Add links (Portfolio, LinkedIn, GitHub, Behance...)"
                      : "Add link"}
                  </span>
                </button>
              )}
            </div>
          )}

          <div
            className="hero-in mt-4 w-full max-w-2xl sm:mt-5"
            style={{ "--d": "360ms" } as React.CSSProperties}
          >
            {summary ? (
              <div className="space-y-1.5">
                <p className="text-sm leading-relaxed text-text-secondary whitespace-pre-line">
                  {summary}
                </p>
                <button
                  type="button"
                  onClick={() => onOpenModal("bio")}
                  className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-brand hover:underline"
                >
                  <RiPencilFill size={11} />
                  <span>Edit summary</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onOpenModal("bio")}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-control bg-surface-card px-3 py-1.5 text-xs font-medium text-text-muted transition hover:text-brand"
              >
                <RiAddLine size={13} />
                <span>Add a short bio / summary</span>
              </button>
            )}
          </div>

          <div
            className="hero-in mt-6 flex flex-wrap items-center justify-center sm:justify-start gap-2.5 sm:mt-7 sm:gap-3"
            style={{ "--d": "400ms" } as React.CSSProperties}
          >
            <button
              type="button"
              onClick={() => onOpenModal("basics")}
              className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-control bg-brand px-4 text-xs font-semibold text-text-inverse transition hover:bg-brand-hover shadow-subtle active:scale-[0.98]"
            >
              <RiPencilFill size={13} />
              <span>Edit Profile</span>
            </button>

            <Link
              href="/profile/preview"
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-control bg-surface-subtle px-4 text-xs font-semibold text-text-primary transition-colors hover:bg-brand-soft hover:text-brand"
            >
              <RiEyeFill size={13} />
              <span>Preview</span>
            </Link>

            {resumeUrl ? (
              <>
                <a
                  href="/api/profile/resume"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-control bg-surface-subtle px-4 text-xs font-semibold text-text-primary transition-colors hover:bg-brand-soft hover:text-brand"
                >
                  <RiEyeFill size={13} />
                  <span>View Resume</span>
                </a>
                <a
                  href="/api/profile/resume?download=1"
                  download={resumeName}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-control bg-surface-subtle px-4 text-xs font-semibold text-text-primary transition-colors hover:bg-brand-soft hover:text-brand"
                >
                  <RiDownloadLine size={13} />
                  <span>Download PDF</span>
                </a>
              </>
            ) : (
              <button
                type="button"
                onClick={() => onOpenModal("resume")}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-control bg-surface-subtle px-3.5 text-xs font-semibold text-brand transition-colors hover:bg-brand-soft"
              >
                <RiUpload2Line size={13} />
                <span>Upload Resume</span>
              </button>
            )}
          </div>
        </header>
      </div>
    </div>
  );
}
