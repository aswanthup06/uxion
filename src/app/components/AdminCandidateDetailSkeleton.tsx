import * as React from "react";

function Shimmer({ className }: { className?: string }) {
  return (
    <div
      className={`animate-pulse rounded-control bg-surface-subtle ${className ?? ""}`}
    />
  );
}

export function AdminCandidateDetailSkeleton() {
  return (
    <div className="min-h-screen bg-surface-base text-text-primary antialiased">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
        {/* HERO CARD */}
        <div className="rounded-panel ring-1 ring-surface-muted bg-surface-card p-6 sm:p-8 shadow-xs animate-pulse">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5 sm:gap-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 sm:gap-6 min-w-0 flex-1">
              <div className="h-20 w-20 shrink-0 rounded-full bg-surface-muted" />

              <div className="min-w-0 flex-1 space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Shimmer className="h-7 w-44 bg-surface-muted" />
                  <Shimmer className="h-5 w-28 !rounded-pill" />
                  <Shimmer className="h-5 w-20 !rounded-pill" />
                </div>

                <Shimmer className="h-4 w-64 max-w-full" />

                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-0.5">
                  <Shimmer className="h-3.5 w-40" />
                  <Shimmer className="h-3.5 w-28" />
                  <Shimmer className="h-3.5 w-24" />
                </div>
              </div>
            </div>

            <div className="shrink-0 sm:self-start">
              <Shimmer className="h-8.5 w-20 !rounded-control" />
            </div>
          </div>
        </div>

        {/* NAVIGATION TABS */}
        <div className="inline-flex flex-wrap items-center gap-1 rounded-control bg-surface-subtle p-1 animate-pulse">
          <Shimmer className="h-7 w-32 bg-surface-card" />
          <Shimmer className="h-7 w-44" />
          <Shimmer className="h-7 w-28" />
          <Shimmer className="h-7 w-32" />
        </div>

        {/* OVERVIEW 3-COLUMN GRID */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* LEFT 2 COLUMNS */}
          <div className="lg:col-span-2 space-y-6">
            {/* About / Summary */}
            <div className="rounded-panel ring-1 ring-surface-muted bg-surface-card p-6 shadow-xs space-y-3 animate-pulse">
              <Shimmer className="h-3.5 w-28 bg-surface-muted" />
              <div className="space-y-2">
                <Shimmer className="h-3.5 w-full" />
                <Shimmer className="h-3.5 w-11/12" />
                <Shimmer className="h-3.5 w-4/5" />
              </div>
            </div>

            {/* Work Experience */}
            <div className="rounded-panel ring-1 ring-surface-muted bg-surface-card p-6 shadow-xs space-y-4 animate-pulse">
              <Shimmer className="h-3.5 w-32 bg-surface-muted" />
              <div className="space-y-4">
                {Array.from({ length: 2 }).map((_, i) => (
                  <div key={i} className="space-y-1.5">
                    <Shimmer className="h-4 w-44 bg-surface-muted" />
                    <Shimmer className="h-3.5 w-52" />
                    <Shimmer className="h-3 w-5/6" />
                  </div>
                ))}
              </div>
            </div>

            {/* Skills & Expertise */}
            <div className="rounded-panel ring-1 ring-surface-muted bg-surface-card p-6 shadow-xs space-y-3 animate-pulse">
              <Shimmer className="h-3.5 w-36 bg-surface-muted" />
              <div className="flex flex-wrap gap-2">
                {Array.from({ length: 8 }).map((_, i) => (
                  <Shimmer key={i} className="h-7 w-20 !rounded-control" />
                ))}
              </div>
            </div>

            {/* Resume / CV Document */}
            <div className="rounded-panel ring-1 ring-surface-muted bg-surface-card p-6 shadow-xs space-y-3 animate-pulse">
              <Shimmer className="h-3.5 w-36 bg-surface-muted" />
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 rounded-card ring-1 ring-surface-muted bg-surface-subtle/50 p-4">
                <div className="flex items-center gap-3">
                  <Shimmer className="h-10 w-10 shrink-0 bg-surface-muted" />
                  <div className="space-y-1.5">
                    <Shimmer className="h-3.5 w-40 bg-surface-muted" />
                    <Shimmer className="h-3 w-20" />
                  </div>
                </div>
                <Shimmer className="h-9 w-36 !rounded-control bg-surface-muted" />
              </div>
            </div>

            {/* Portfolio & External Links */}
            <div className="rounded-panel ring-1 ring-surface-muted bg-surface-card p-6 shadow-xs space-y-3 animate-pulse">
              <Shimmer className="h-3.5 w-44 bg-surface-muted" />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Shimmer key={i} className="h-11 w-full !rounded-card" />
                ))}
              </div>
            </div>
          </div>

          {/* RIGHT SIDEBAR */}
          <div className="space-y-6">
            {/* Job Preferences */}
            <div className="rounded-panel ring-1 ring-surface-muted bg-surface-card p-6 shadow-xs space-y-4 animate-pulse">
              <Shimmer className="h-3.5 w-28 bg-surface-muted" />
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <Shimmer className="h-3 w-20" />
                  <div className="flex flex-wrap gap-1.5">
                    <Shimmer className="h-6 w-24 !rounded-pill" />
                    <Shimmer className="h-6 w-20 !rounded-pill" />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Shimmer className="h-3 w-24" />
                  <div className="flex flex-wrap gap-1.5">
                    <Shimmer className="h-6 w-28 !rounded-pill" />
                    <Shimmer className="h-6 w-24 !rounded-pill" />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Shimmer className="h-3 w-28" />
                  <div className="flex flex-wrap gap-1.5">
                    <Shimmer className="h-6 w-20 !rounded-pill" />
                    <Shimmer className="h-6 w-24 !rounded-pill" />
                  </div>
                </div>
              </div>
            </div>

            {/* Account & Auth Details */}
            <div className="rounded-panel ring-1 ring-surface-muted bg-surface-card p-6 shadow-xs space-y-4 animate-pulse">
              <Shimmer className="h-3.5 w-40 bg-surface-muted" />
              <div className="space-y-3.5">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="space-y-1.5">
                    <Shimmer className="h-3 w-24" />
                    <Shimmer className="h-4 w-36 bg-surface-muted" />
                  </div>
                ))}
              </div>
            </div>

            {/* Admin Actions */}
            <div className="rounded-panel ring-1 ring-surface-muted bg-surface-card p-6 shadow-xs space-y-3 animate-pulse">
              <Shimmer className="h-3.5 w-28 bg-surface-muted" />
              <Shimmer className="h-9 w-full !rounded-control bg-surface-muted" />
              <Shimmer className="h-9 w-full !rounded-control" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AdminCandidateDetailSkeleton;
