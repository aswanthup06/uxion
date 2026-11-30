import * as React from "react";

function Shimmer({ className }: { className?: string }) {
  return <div className={`animate-pulse rounded-control bg-surface-subtle ${className ?? ""}`} />;
}

export function CandidateDetailSkeleton() {
  return (
    <div className="min-h-screen bg-surface-base text-text-primary antialiased">

      {/* ── Hero banner (matches the brand-gradient header) ── */}
      <div className="bg-surface-card border-b border-border-subtle/60">
        <div className="relative mx-auto max-w-5xl px-4 pb-6 pt-6 sm:px-8 sm:pb-8 sm:pt-8">
          <div className="flex flex-col items-center text-center sm:items-start sm:text-left">

            {/* Avatar */}
            <div className="h-20 w-20 sm:h-24 sm:w-24 rounded-full bg-surface-muted animate-pulse ring-4 ring-surface-base" />

            {/* Name + badges row */}
            <div className="mt-4 flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
              <Shimmer className="h-7 w-44 !rounded-md" />
              <Shimmer className="h-5 w-24 !rounded-pill" />
              <Shimmer className="h-5 w-16 !rounded-pill" />
            </div>

            {/* Headline */}
            <Shimmer className="mt-2.5 h-4 w-72" />

            {/* Meta row: location / phone */}
            <div className="mt-3 flex flex-wrap items-center justify-center sm:justify-start gap-4">
              <Shimmer className="h-3.5 w-32" />
              <Shimmer className="h-3.5 w-28" />
              <Shimmer className="h-3.5 w-24" />
            </div>

            {/* Action buttons */}
            <div className="mt-6 flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
              <Shimmer className="h-9 w-28 !rounded-control" />
              <Shimmer className="h-9 w-28 !rounded-control" />
            </div>
          </div>
        </div>
      </div>

      {/* ── 2-column body: 17rem left + 1fr right ── */}
      <div className="mx-auto max-w-5xl px-4 pb-16 sm:px-8 sm:pb-20">
        <div className="grid gap-6 pt-4 sm:gap-10 sm:pt-6 lg:grid-cols-[17rem_1fr] lg:gap-14">

          {/* ── LEFT SIDEBAR ── */}
          <div className="space-y-6 lg:space-y-8">

            {/* Profile progress card */}
            <div className="rounded-lg border border-border-subtle/80 bg-surface-card/40 p-4 sm:p-5 space-y-3 animate-pulse">
              <div className="flex items-center justify-between">
                <Shimmer className="h-3.5 w-28" />
                <Shimmer className="h-5 w-10" />
              </div>
              <div className="h-1.5 w-full rounded-full bg-surface-subtle" />
              <div className="space-y-2">
                <Shimmer className="h-7 w-full" />
                <Shimmer className="h-7 w-5/6" />
                <Shimmer className="h-7 w-4/5" />
              </div>
            </div>

            {/* At a glance */}
            <div className="space-y-3 rounded-panel border border-border-subtle/80 bg-surface-card/40 p-4 sm:p-5 lg:border-0 lg:bg-transparent lg:p-0 animate-pulse">
              <Shimmer className="h-3 w-20" />
              <div className="grid grid-cols-2 gap-x-4 gap-y-3.5 lg:block lg:space-y-3.5">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="space-y-1">
                    <Shimmer className="h-3 w-16" />
                    <Shimmer className="h-4 w-28" />
                  </div>
                ))}
              </div>
            </div>

            {/* Job preferences */}
            <div className="space-y-3 animate-pulse">
              <div className="flex items-center justify-between">
                <Shimmer className="h-3 w-28" />
                <Shimmer className="h-3 w-10" />
              </div>
              <div className="space-y-2.5">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="flex items-start gap-2.5">
                    <Shimmer className="h-4 w-4 shrink-0 !rounded-sm" />
                    <Shimmer className="h-4 w-32" />
                  </div>
                ))}
              </div>
            </div>

            {/* Resume */}
            <div className="space-y-3 animate-pulse">
              <Shimmer className="h-3 w-24" />
              <Shimmer className="h-16 w-full !rounded-card" />
            </div>
          </div>

          {/* ── RIGHT CONTENT ── */}
          <div className="space-y-10 sm:space-y-12">

            {/* Bio */}
            <div className="space-y-4 animate-pulse">
              <div className="flex items-center justify-between">
                <Shimmer className="h-3 w-16" />
                <Shimmer className="h-3 w-10" />
              </div>
              <div className="space-y-2">
                <Shimmer className="h-3.5 w-full" />
                <Shimmer className="h-3.5 w-11/12" />
                <Shimmer className="h-3.5 w-4/5" />
                <Shimmer className="h-3.5 w-9/12" />
              </div>
            </div>

            {/* Experience */}
            <div className="space-y-4 animate-pulse">
              <div className="flex items-center justify-between">
                <Shimmer className="h-3 w-28" />
                <Shimmer className="h-3 w-10" />
              </div>
              {Array.from({ length: 2 }).map((_, i) => (
                <div key={i} className="flex gap-4 rounded-card border border-border-subtle bg-surface-card/40 p-4">
                  <Shimmer className="h-10 w-10 shrink-0 !rounded-control" />
                  <div className="flex-1 space-y-2">
                    <Shimmer className="h-4 w-40" />
                    <Shimmer className="h-3 w-28" />
                    <Shimmer className="h-3 w-20" />
                  </div>
                </div>
              ))}
            </div>

            {/* Skills */}
            <div className="space-y-4 animate-pulse">
              <div className="flex items-center justify-between">
                <Shimmer className="h-3 w-16" />
                <Shimmer className="h-3 w-10" />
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
