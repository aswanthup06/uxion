import * as React from "react";

export function AdminJobDetailSkeleton() {
  return (
    <div className="min-h-screen bg-surface-base text-text-primary antialiased">
      <div className="mx-auto w-full max-w-[1360px] px-4 py-8 sm:px-6 sm:py-10 lg:px-8 space-y-8 animate-pulse">
        {/* Header */}
        <header>
          <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
            <div className="min-w-0 flex-1 space-y-3">
              {/* Eyebrow */}
              <div className="flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-brand/50" />
                <div className="h-3.5 w-24 rounded-control bg-surface-subtle" />
                <span className="text-text-muted">•</span>
                <div className="h-3.5 w-16 rounded-control bg-surface-subtle" />
              </div>

              {/* Badges */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="h-6 w-20 rounded-control bg-surface-subtle" />
                <div className="h-6 w-24 rounded-control bg-surface-subtle" />
                <div className="h-6 w-28 rounded-control bg-surface-subtle" />
              </div>

              {/* Title */}
              <div className="h-8 sm:h-9 w-3/4 max-w-lg rounded-control bg-surface-muted" />

              {/* Subtitle Meta */}
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1">
                <div className="h-4 w-32 rounded-control bg-surface-subtle" />
                <div className="h-4 w-28 rounded-control bg-surface-subtle" />
                <div className="h-4 w-24 rounded-control bg-surface-subtle" />
              </div>
            </div>

            {/* Action Buttons Cluster */}
            <div className="flex shrink-0 flex-wrap items-center gap-2.5">
              <div className="h-9 w-28 rounded-control border border-border-default bg-surface-card" />
              <div className="h-9 w-24 rounded-control border border-border-default bg-surface-card" />
              <div className="h-9 w-20 rounded-control bg-surface-subtle" />
              <div className="h-9 w-24 rounded-control border border-status-error-border bg-surface-card" />
            </div>
          </div>
        </header>

        {/* 4 Key Metrics Cards */}
        <section className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="rounded-card border border-border-default bg-surface-card p-4.5 shadow-subtle space-y-3"
            >
              <div className="flex items-center justify-between">
                <div className="h-3.5 w-20 rounded-control bg-surface-subtle" />
                <div className="h-7 w-7 rounded-control bg-surface-subtle" />
              </div>
              <div className="h-6 w-16 rounded-control bg-surface-muted" />
            </div>
          ))}
        </section>

        {/* 2-Column Content Grid */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left: Editorial Specs */}
          <div className="lg:col-span-4 space-y-6">
            <div className="rounded-card border border-border-default bg-surface-card p-6 space-y-4">
              <div className="h-4 w-32 rounded-control bg-surface-muted" />
              <div className="space-y-3 divide-y divide-border-subtle">
                {Array.from({ length: 5 }).map((_, idx) => (
                  <div key={idx} className="pt-3 first:pt-0 space-y-1.5">
                    <div className="h-3 w-20 rounded-control bg-surface-subtle" />
                    <div className="h-4 w-32 rounded-control bg-surface-muted" />
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Job Description */}
          <div className="lg:col-span-8">
            <div className="rounded-card border border-border-default bg-surface-card p-6 sm:p-8 space-y-4">
              <div className="h-5 w-40 rounded-control bg-surface-muted mb-4" />
              <div className="space-y-2.5">
                <div className="h-4 w-full rounded-control bg-surface-subtle" />
                <div className="h-4 w-11/12 rounded-control bg-surface-subtle" />
                <div className="h-4 w-4/5 rounded-control bg-surface-subtle" />
                <div className="h-4 w-full rounded-control bg-surface-subtle" />
                <div className="h-4 w-3/4 rounded-control bg-surface-subtle" />
              </div>

              <div className="pt-4 space-y-2.5">
                <div className="h-4 w-36 rounded-control bg-surface-muted mb-3" />
                <div className="h-4 w-full rounded-control bg-surface-subtle" />
                <div className="h-4 w-5/6 rounded-control bg-surface-subtle" />
                <div className="h-4 w-4/5 rounded-control bg-surface-subtle" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AdminJobDetailSkeleton;
