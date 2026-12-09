import * as React from "react";

function Shimmer({ className }: { className?: string }) {
  return (
    <div
      className={`animate-pulse rounded-control bg-surface-subtle ${className ?? ""}`}
    />
  );
}

export function CandidateDetailSkeleton() {
  return (
    <div className="min-h-screen bg-surface-base text-text-primary antialiased">
      {/* ── Hero (matches FullCandidateProfile & CandidatePublicClient) ── */}
      <div className="mx-auto max-w-5xl px-4 pb-6 pt-6 sm:px-8 sm:pb-8 sm:pt-8">
        <div className="flex flex-col items-center text-center sm:items-start sm:text-left">
          {/* Avatar */}
          <div className="h-20 w-20 sm:h-24 sm:w-24 rounded-full bg-surface-muted animate-pulse ring-4 ring-surface-base" />

          {/* Name */}
          <Shimmer className="mt-3.5 h-8 w-52 sm:mt-4 sm:h-12 sm:w-72" />

          {/* Headline */}
          <Shimmer className="mt-2.5 h-5 w-64 sm:w-96" />

          {/* Location & Links Bar */}
          <div className="mt-4 flex flex-wrap items-center justify-center sm:justify-start gap-x-4 gap-y-2 sm:mt-5 sm:gap-x-5">
            <Shimmer className="h-3.5 w-32" />
            <Shimmer className="h-3.5 w-20" />
            <Shimmer className="h-3.5 w-20" />
            <Shimmer className="h-3.5 w-20" />
          </div>

          {/* About / Summary above buttons */}
          <div className="mt-4 w-full max-w-2xl space-y-2 sm:mt-5">
            <Shimmer className="h-3.5 w-full" />
            <Shimmer className="h-3.5 w-11/12 mx-auto sm:mx-0" />
            <Shimmer className="h-3.5 w-3/4 mx-auto sm:mx-0" />
          </div>

          {/* Action buttons */}
          <div className="mt-6 flex flex-wrap items-center justify-center sm:justify-start gap-2.5 sm:mt-7 sm:gap-3">
            <Shimmer className="h-9 w-28" />
            <Shimmer className="h-9 w-24" />
            <Shimmer className="h-9 w-28" />
          </div>
        </div>
      </div>

      {/* ── MAIN CONTAINER ── */}
      <div className="mx-auto max-w-5xl px-4 pb-16 sm:px-8 sm:pb-20">
        {/* Featured Project Showcase above 2-column grid */}
        <section className="space-y-3.5 pb-8 pt-2 sm:pb-10 animate-pulse">
          <div className="flex items-center justify-between gap-2">
            <Shimmer className="h-3 w-32" />
            <Shimmer className="h-3 w-20" />
          </div>

          <div className="grid gap-4 sm:grid-cols-[17rem_1fr] sm:items-start lg:gap-14">
            <div className="aspect-[16/10] w-full rounded-control bg-surface-subtle" />

            <div className="min-w-0 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <Shimmer className="h-5 w-52 bg-surface-muted" />
                <div className="flex items-center gap-3">
                  <Shimmer className="h-3.5 w-10" />
                  <Shimmer className="h-3.5 w-14" />
                </div>
              </div>
              <Shimmer className="h-3 w-48" />
              <div className="space-y-1.5 pt-1">
                <Shimmer className="h-3.5 w-full" />
                <Shimmer className="h-3.5 w-5/6" />
              </div>
              <Shimmer className="h-3 w-64" />
              <Shimmer className="h-3 w-48" />
            </div>
          </div>
        </section>

        {/* 2-column body: 17rem left + 1fr right */}
        <div className="grid gap-6 pt-2 sm:gap-10 sm:pt-4 lg:grid-cols-[17rem_1fr] lg:gap-14">
          {/* ── LEFT SIDEBAR ── */}
          <aside className="space-y-4 sm:space-y-6 lg:space-y-7">
            {/* Profile progress card */}
            <div className="rounded-control bg-surface-card p-3.5 space-y-3 animate-pulse">
              <div className="flex items-center justify-between">
                <Shimmer className="h-3.5 w-28" />
                <Shimmer className="h-5 w-10" />
              </div>
              <div className="h-1.5 w-full rounded-full bg-surface-subtle" />
              <div className="space-y-1.5">
                <Shimmer className="h-6 w-full" />
                <Shimmer className="h-6 w-5/6" />
              </div>
            </div>

            {/* At a glance */}
            <div className="space-y-3 rounded-control bg-surface-card p-4 lg:rounded-none lg:bg-transparent lg:p-0 animate-pulse">
              <Shimmer className="h-3 w-20" />
              <div className="grid grid-cols-2 gap-x-4 gap-y-3 lg:block lg:space-y-3">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="space-y-1">
                    <Shimmer className="h-2.5 w-16" />
                    <Shimmer className="h-3.5 w-28" />
                  </div>
                ))}
              </div>
            </div>

            {/* Contact / Hidden notice */}
            <div className="space-y-2.5 rounded-control bg-surface-card p-4 lg:rounded-none lg:bg-transparent lg:p-0 animate-pulse">
              <Shimmer className="h-3 w-20" />
              <Shimmer className="h-3.5 w-44" />
              <Shimmer className="h-3.5 w-28" />
            </div>

            {/* Account & Privacy */}
            <div className="space-y-3 rounded-control bg-surface-card p-4 lg:rounded-none lg:bg-transparent lg:p-0 animate-pulse">
              <Shimmer className="h-3 w-28" />
              <div className="flex items-center justify-between gap-3">
                <div className="space-y-1.5 flex-1">
                  <Shimmer className="h-3.5 w-24" />
                  <Shimmer className="h-3 w-40" />
                </div>
                <Shimmer className="h-6 w-16 !rounded-pill" />
              </div>
              <Shimmer className="h-8.5 w-full" />
            </div>
          </aside>

          {/* ── RIGHT CONTENT ── */}
          <div className="min-w-0 space-y-8 sm:space-y-10">
            {/* Work Experience */}
            <div className="space-y-4 animate-pulse">
              <div className="flex items-center justify-between">
                <Shimmer className="h-3 w-28" />
                <Shimmer className="h-3 w-24" />
              </div>
              {Array.from({ length: 2 }).map((_, i) => (
                <div key={i} className="space-y-1.5">
                  <Shimmer className="h-4 w-48 bg-surface-muted" />
                  <Shimmer className="h-3 w-44" />
                  <Shimmer className="h-3.5 w-full" />
                  <Shimmer className="h-3.5 w-5/6" />
                </div>
              ))}
            </div>

            {/* More Projects */}
            <div className="space-y-5 animate-pulse">
              <div className="flex items-center justify-between">
                <Shimmer className="h-3 w-28" />
                <Shimmer className="h-3 w-20" />
              </div>
              <div className="space-y-3">
                <div className="grid gap-4 sm:grid-cols-[12rem_1fr] sm:items-start">
                  <div className="aspect-[16/10] w-full rounded-control bg-surface-subtle" />
                  <div className="space-y-2">
                    <Shimmer className="h-4 w-48 bg-surface-muted" />
                    <Shimmer className="h-3 w-40" />
                    <Shimmer className="h-3 w-56" />
                  </div>
                </div>
                <Shimmer className="h-3.5 w-full" />
                <Shimmer className="h-3.5 w-4/5" />
              </div>
            </div>

            {/* Job Preferences */}
            <div className="space-y-4 animate-pulse">
              <div className="flex items-center justify-between">
                <Shimmer className="h-3 w-28" />
                <Shimmer className="h-3 w-24" />
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                {Array.from({ length: 2 }).map((_, i) => (
                  <div key={i} className="space-y-2">
                    <Shimmer className="h-3 w-24" />
                    <div className="flex flex-wrap gap-1.5">
                      <Shimmer className="h-6 w-24 !rounded-pill" />
                      <Shimmer className="h-6 w-20 !rounded-pill" />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Skills */}
            <div className="space-y-3.5 animate-pulse">
              <div className="flex items-center justify-between">
                <Shimmer className="h-3 w-16" />
                <Shimmer className="h-3 w-20" />
              </div>
              <div className="flex flex-wrap gap-2">
                {Array.from({ length: 8 }).map((_, i) => (
                  <Shimmer key={i} className="h-7 w-20 !rounded-pill" />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default CandidateDetailSkeleton;
