"use client";

import React from "react";
import {
  RiBriefcase2Fill,
  RiCheckboxCircleFill,
  RiMailFill,
  RiMapPin2Fill,
  RiMoneyRupeeCircleFill,
  RiTimeFill,
} from "react-icons/ri";

export function HeroVisual() {
  return (
    <div className="relative mx-auto flex w-full max-w-[460px] flex-col items-center justify-center sm:py-8">
      {/* Main Job Listing Preview Card */}
      <div className="relative z-10 w-full rounded-panel border border-border-default bg-surface-card p-6 shadow-card space-y-5">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 text-3xs font-bold uppercase tracking-wider text-brand">
            <RiCheckboxCircleFill size={12} />
            Live Listing Preview
          </span>
          <span className="text-2xs font-medium text-text-muted">
            Just now
          </span>
        </div>

        {/* Role & Company */}
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-control border border-border-default bg-brand-soft text-brand">
            <RiBriefcase2Fill size={18} />
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-bold tracking-tight text-text-primary">
              Senior Product Designer
            </h2>
            <p className="mt-0.5 text-xs font-medium text-text-secondary">
              Your Company Name
            </p>
          </div>
        </div>

        {/* Metadata pills */}
        <div className="flex flex-wrap gap-2 text-2xs font-medium text-text-secondary">
          <span className="inline-flex items-center gap-1.5 rounded-control border border-border-subtle bg-surface-subtle px-2.5 py-1">
            <RiMapPin2Fill size={12} className="text-brand" />
            Bengaluru · Hybrid
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-control border border-border-subtle bg-surface-subtle px-2.5 py-1">
            <RiMoneyRupeeCircleFill size={12} className="text-brand" />
            ₹18–24 LPA
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-control border border-border-subtle bg-surface-subtle px-2.5 py-1">
            3–5 years
          </span>
        </div>

        {/* Description lines preview */}
        <div className="space-y-2 border-t border-border-subtle pt-4">
          <p className="text-xs leading-relaxed text-text-muted">
            Lead end-to-end product design across web and mobile. Collaborate directly with engineering and founders.
          </p>
        </div>

        {/* Direct Apply CTA preview */}
        <div className="flex items-center justify-between gap-3 rounded-control border border-border-subtle bg-surface-subtle px-3.5 py-2.5">
          <div className="flex items-center gap-2 text-xs text-text-secondary">
            <RiMailFill size={14} className="shrink-0 text-brand" />
            <span className="truncate font-medium">hiring@yourcompany.com</span>
          </div>
          <span className="shrink-0 rounded-control bg-brand px-2.5 py-1 text-3xs font-semibold text-text-inverse">
            Copy Mail
          </span>
        </div>
      </div>

      {/* Single subtle floating badge */}
      <div className="mt-3 flex items-center gap-2 rounded-card border border-border-default bg-surface-card px-3.5 py-2.5 text-2xs font-semibold text-text-primary shadow-subtle sm:mt-0 sm:absolute sm:-bottom-1 sm:-left-4 sm:z-20">
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-pill bg-brand-soft text-brand">
          <RiTimeFill size={13} />
        </span>
        <span>Reviewed &amp; approved within 24h</span>
      </div>
    </div>
  );
}
