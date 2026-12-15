"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  RiArrowRightUpLine,
  RiBriefcase4Fill,
  RiGroupFill,
  RiImageEditFill,
  RiMegaphoneFill,
  RiRocket2Fill,
  RiSearchEyeFill,
  RiUserStarFill,
} from "react-icons/ri";
import Modal from "@/app/components/Modal";

export interface ZenowayFeatureBannerProps {
  isOpen: boolean;
  onClose: () => void;
  defaultAudience?: Audience;
}

type Audience = "hr" | "candidate";

const HR_FEATURES = [
  {
    icon: RiMegaphoneFill,
    title: "Guided Job Posting",
    description: "Publish tech & design roles in minutes.",
    href: "/post-job",
  },
  {
    icon: RiUserStarFill,
    title: "Vetted Talent Directory",
    description: "Browse & unlock designers and developers.",
    href: "/candidates",
  },
  {
    icon: RiImageEditFill,
    title: "Instant Job Posters",
    description: "Share-ready posters for LinkedIn & WhatsApp.",
    href: "/job-posters",
  },
  {
    icon: RiRocket2Fill,
    title: "Direct Hiring",
    description: "Connect with applicants without agency noise.",
    href: "/post-job",
  },
] as const;

const CANDIDATE_FEATURES = [
  {
    icon: RiSearchEyeFill,
    title: "Curated Roles",
    description: "Explore design & frontend jobs, apply directly.",
    href: "/jobs",
  },
  {
    icon: RiBriefcase4Fill,
    title: "Shareable Profile",
    description: "Showcase projects at your /in/username link.",
    href: "/profile",
  },
  {
    icon: RiGroupFill,
    title: "Communities & Referrals",
    description: "Join groups and earn referral rewards.",
    href: "/communities",
  },
] as const;

export function ZenowayFeatureBanner({
  isOpen,
  onClose,
  defaultAudience = "hr",
}: ZenowayFeatureBannerProps) {
  const [audience, setAudience] = useState<Audience>(defaultAudience);
  const isHr = audience === "hr";
  const features = isHr ? HR_FEATURES : CANDIDATE_FEATURES;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="3xl"
      bodyClassName="p-0 overflow-hidden"
    >
      <div className="grid md:h-[510px] md:grid-cols-[0.95fr_1.05fr]">
        {/* Left: Clean unobstructed photo */}
        <div className="relative h-56 md:h-full">
          <Image
            src="/zenoway-banner-v2.jpg"
            alt="Hiring manager and candidate connecting on Zenoway"
            fill
            className="object-cover object-center"
            priority
          />
        </div>

        {/* Right: Crisp white content panel */}
        <div className="flex flex-col justify-between bg-surface-card p-6 sm:p-7">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-text-primary sm:text-xl">
              What you can do on Zenoway
            </h2>
            <p className="mt-1 text-xs text-text-secondary">
              Direct hiring &amp; opportunities, without the noise.
            </p>

            {/* Audience Switcher */}
            <div
              role="tablist"
              aria-label="Select audience"
              className="mt-5 inline-flex rounded-control bg-surface-subtle p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={isHr}
                onClick={() => setAudience("hr")}
                className={`rounded-control px-3 py-1.5 text-xs font-semibold transition-colors ${
                  isHr
                    ? "bg-brand text-text-inverse"
                    : "text-text-secondary hover:text-text-primary"
                }`}
              >
                HR &amp; Employers
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={!isHr}
                onClick={() => setAudience("candidate")}
                className={`rounded-control px-3 py-1.5 text-xs font-semibold transition-colors ${
                  !isHr
                    ? "bg-brand text-text-inverse"
                    : "text-text-secondary hover:text-text-primary"
                }`}
              >
                Candidates
              </button>
            </div>

            {/* Feature List */}
            <div className="mt-5 min-h-[252px] space-y-2">
              {features.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.title}
                    href={item.href}
                    onClick={onClose}
                    className="group -mx-2 flex items-start gap-3 rounded-card px-2 py-2 transition-colors hover:bg-surface-subtle"
                  >
                    <Icon size={16} className="mt-0.5 shrink-0 text-brand" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-text-primary group-hover:text-brand">
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-text-secondary">
                        {item.description}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Footer CTA */}
          <div className="mt-6 flex items-center justify-end gap-2.5">
            <Link
              href={isHr ? "/post-job" : "/jobs"}
              onClick={onClose}
              className="inline-flex h-9 items-center gap-1.5 rounded-control bg-brand px-4 text-xs font-semibold text-text-inverse transition-colors hover:bg-brand-hover"
            >
              {isHr ? "Post a Job" : "Explore Jobs"}
              <RiArrowRightUpLine size={14} />
            </Link>
          </div>
        </div>
      </div>
    </Modal>
  );
}
