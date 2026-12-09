import JobCardSkeleton from "@/app/components/JobCardSkeleton";

export default function JobsLoading() {
  return (
    <div className="min-h-full bg-surface-page text-text-primary lg:grid lg:grid-cols-[272px_minmax(0,1fr)]">
      {/* Sidebar Skeleton (Matches JobFilterSidebar) */}
      <aside className="hidden bg-surface-card lg:flex lg:sticky lg:top-[calc(var(--spacing-nav-height)+1px)] lg:self-start lg:h-[calc(100vh-var(--spacing-nav-height)-1px)] lg:w-[272px] lg:shrink-0">
        <div className="flex w-full animate-pulse flex-col gap-7 p-6 pb-8 [&>*]:shrink-0">
          {/* Navigation views: All jobs & Unlocked */}
          <nav className="space-y-1">
            <div className="flex h-9 w-full items-center justify-between rounded-control bg-brand-soft px-3">
              <div className="h-3.5 w-20 rounded-control bg-brand/20" />
              <div className="h-3 w-6 rounded-control bg-brand/20" />
            </div>
            <div className="flex h-9 w-full items-center justify-between rounded-control px-3">
              <div className="h-3.5 w-20 rounded-control bg-surface-subtle" />
              <div className="h-3 w-4 rounded-control bg-surface-subtle" />
            </div>
          </nav>

          {/* Filters */}
          <div className="space-y-6 border-t border-surface-muted/60 pt-6">
            {/* Job Type */}
            <div>
              <div className="h-3 w-16 rounded-control bg-surface-muted" />
              <div className="mt-3 flex flex-wrap gap-2">
                <div className="h-7 w-18 rounded-control bg-surface-subtle" />
                <div className="h-7 w-18 rounded-control bg-surface-subtle" />
                <div className="h-7 w-20 rounded-control bg-surface-subtle" />
                <div className="h-7 w-20 rounded-control bg-surface-subtle" />
              </div>
            </div>

            {/* Category list */}
            <div>
              <div className="h-3 w-20 rounded-control bg-surface-muted" />
              <div className="mt-3 space-y-2.5">
                {[
                  "w-12",
                  "w-36",
                  "w-32",
                  "w-28",
                  "w-40",
                  "w-24",
                ].map((widthCls, idx) => (
                  <div key={idx} className="flex items-center justify-between py-0.5">
                    <div
                      className={`h-3.5 ${widthCls} rounded-control ${
                        idx === 0 ? "bg-brand-soft" : "bg-surface-subtle"
                      }`}
                    />
                    <div className="h-3 w-5 rounded-control bg-surface-subtle" />
                  </div>
                ))}
              </div>
            </div>

            {/* Experience Select */}
            <div>
              <div className="h-3 w-20 rounded-control bg-surface-muted" />
              <div className="mt-2 h-10 w-full rounded-control bg-surface-subtle" />
            </div>

            {/* Min. monthly salary Select */}
            <div>
              <div className="h-3 w-28 rounded-control bg-surface-muted" />
              <div className="mt-2 h-10 w-full rounded-control bg-surface-subtle" />
            </div>
          </div>

          {/* Reset filters button */}
          <div className="mt-2 h-9 w-full rounded-control bg-surface-subtle" />
        </div>
      </aside>

      {/* Main Content Skeleton */}
      <div className="min-w-0 bg-surface-base px-5 py-5 sm:px-8 lg:px-10 lg:py-6">
        {/* Header */}
        <header className="animate-pulse">
          <div className="h-8 w-52 rounded-control bg-surface-muted sm:h-9" />
          <div className="mt-2 h-4 w-96 max-w-full rounded-control bg-surface-subtle" />
        </header>

        {/* Work Mode Switcher & Mobile Filter Toolbar Skeleton */}
        <div className="mt-5 flex min-w-0 max-w-full items-center justify-between gap-2.5 sm:gap-3 animate-pulse">
          <div className="flex h-9.5 flex-1 sm:flex-initial items-center gap-1 rounded-control bg-surface-card p-1 shadow-xs">
            <div className="h-full w-14 rounded-control bg-brand-soft" />
            <div className="h-full w-20 rounded-control bg-surface-subtle/70" />
            <div className="h-full w-18 rounded-control bg-surface-subtle/70" />
            <div className="h-full w-20 rounded-control bg-surface-subtle/70" />
          </div>
          <div className="h-9.5 w-20 shrink-0 rounded-control bg-surface-card shadow-xs lg:hidden" />
        </div>

        {/* Search & Location Bar Skeleton */}
        <div className="mt-4 grid grid-cols-1 rounded-control bg-surface-card sm:grid-cols-2 animate-pulse">
          <div className="flex items-center gap-3 px-4 py-3.5">
            <div className="h-[18px] w-[18px] rounded-full bg-brand-soft shrink-0" />
            <div className="h-4 w-48 rounded-control bg-surface-subtle" />
          </div>
          <div className="flex items-center gap-3 border-t border-surface-muted/60 px-4 py-3.5 sm:border-l sm:border-t-0">
            <div className="h-[18px] w-[18px] rounded-full bg-brand-soft shrink-0" />
            <div className="h-4 w-36 rounded-control bg-surface-subtle" />
          </div>
        </div>

        {/* Quick Location Inline Links Skeleton */}
        <div className="mt-3 hidden sm:flex items-center gap-3 overflow-hidden pb-1 animate-pulse">
          <div className="h-3.5 w-24 rounded-control bg-surface-muted shrink-0" />
          <div className="h-3.5 w-14 rounded-control bg-surface-subtle shrink-0" />
          <div className="h-3.5 w-18 rounded-control bg-surface-subtle shrink-0" />
          <div className="h-3.5 w-16 rounded-control bg-surface-subtle shrink-0" />
          <div className="h-3.5 w-16 rounded-control bg-surface-subtle shrink-0" />
          <div className="h-3.5 w-14 rounded-control bg-surface-subtle shrink-0" />
        </div>

        {/* Job Cards Grid Skeleton */}
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 12 }).map((_, i) => (
            <JobCardSkeleton key={i} />
          ))}
        </div>
      </div>
    </div>
  );
}

