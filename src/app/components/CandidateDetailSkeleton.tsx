import * as React from "react";

export function CandidateDetailSkeleton() {
  return (
    <div className="min-h-screen bg-surface-base text-text-primary antialiased">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-6 animate-pulse">
        {/* Top Breadcrumb Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle pb-4">
          <div className="flex items-center gap-2">
            <div className="h-4 w-20 rounded-control bg-surface-subtle" />
            <span className="text-xs text-text-muted">/</span>
            <div className="h-4 w-32 rounded-control bg-surface-muted" />
          </div>

          <div className="flex items-center gap-2">
            <div className="h-8.5 w-24 rounded-control border border-border-default bg-surface-card" />
            <div className="h-8.5 w-20 rounded-control bg-surface-subtle" />
          </div>
        </div>

        {/* Hero Card */}
        <div className="rounded-panel border border-border-default bg-surface-card p-6 sm:p-8 shadow-xs">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 sm:gap-6">
            {/* Avatar Circle */}
            <div className="h-20 w-20 shrink-0 rounded-full bg-surface-muted" />

            {/* Candidate Identity Details */}
            <div className="min-w-0 flex-1 space-y-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="h-7 w-48 rounded-control bg-surface-muted" />
                <div className="h-5 w-28 rounded-pill bg-surface-subtle" />
                <div className="h-5 w-20 rounded-pill bg-surface-subtle" />
              </div>

              <div className="h-4 w-72 rounded-control bg-surface-subtle" />

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <div className="h-3.5 w-40 rounded-control bg-surface-subtle" />
                <div className="h-3.5 w-32 rounded-control bg-surface-subtle" />
                <div className="h-3.5 w-28 rounded-control bg-surface-subtle" />
              </div>
            </div>
          </div>
        </div>

        {/* 2-Column Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column */}
          <div className="lg:col-span-2 space-y-6">
            <div className="rounded-panel border border-border-default bg-surface-card p-6 space-y-4">
              <div className="h-4 w-28 rounded-control bg-surface-muted" />
              <div className="space-y-2.5">
                <div className="h-3.5 w-full rounded-control bg-surface-subtle" />
                <div className="h-3.5 w-11/12 rounded-control bg-surface-subtle" />
                <div className="h-3.5 w-4/5 rounded-control bg-surface-subtle" />
              </div>
            </div>

            <div className="rounded-panel border border-border-default bg-surface-card p-6 space-y-4">
              <div className="h-4 w-32 rounded-control bg-surface-muted" />
              <div className="flex flex-wrap gap-2">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="h-7 w-20 rounded-pill bg-surface-subtle" />
                ))}
              </div>
            </div>
          </div>

          {/* Right Column */}
          <div className="space-y-6">
            <div className="rounded-panel border border-border-default bg-surface-card p-6 space-y-4">
              <div className="h-4 w-36 rounded-control bg-surface-muted" />
              <div className="space-y-3">
                <div className="h-10 w-full rounded-control bg-surface-subtle" />
                <div className="h-10 w-full rounded-control bg-surface-subtle" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default CandidateDetailSkeleton;
