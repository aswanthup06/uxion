import JobCardSkeleton from "@/app/components/JobCardSkeleton";

export default function JobsLoading() {
  return (
    <div className="min-h-full bg-surface-page text-text-primary lg:grid lg:h-full lg:min-h-0 lg:grid-cols-[272px_minmax(0,1fr)] lg:overflow-hidden">
      {/* Sidebar Skeleton (Desktop) */}
      <aside className="hidden flex-col gap-7 bg-surface-card p-5 ring-1 ring-surface-muted lg:flex lg:h-full lg:min-h-0 lg:self-stretch lg:p-6 lg:pb-8 animate-pulse">
        {/* Navigation items */}
        <div className="space-y-2">
          <div className="h-9 w-full rounded-control bg-surface-subtle" />
          <div className="h-9 w-full rounded-control bg-surface-subtle/60" />
        </div>

        {/* Filters */}
        <div className="space-y-6 border-t border-surface-muted pt-6">
          {/* Job Type */}
          <div>
            <div className="h-3 w-16 rounded-control bg-surface-muted mb-3" />
            <div className="flex flex-wrap gap-2">
              <div className="h-7 w-20 rounded-pill bg-surface-subtle" />
              <div className="h-7 w-20 rounded-pill bg-surface-subtle" />
              <div className="h-7 w-20 rounded-pill bg-surface-subtle" />
            </div>
          </div>

          {/* Categories */}
          <div>
            <div className="h-3 w-20 rounded-control bg-surface-muted mb-3" />
            <div className="space-y-2">
              <div className="h-5 w-full rounded-control bg-surface-subtle" />
              <div className="h-5 w-4/5 rounded-control bg-surface-subtle" />
              <div className="h-5 w-3/4 rounded-control bg-surface-subtle" />
              <div className="h-5 w-5/6 rounded-control bg-surface-subtle" />
            </div>
          </div>

          {/* Experience Select */}
          <div>
            <div className="h-3 w-20 rounded-control bg-surface-muted mb-2" />
            <div className="h-10 w-full rounded-control bg-surface-subtle" />
          </div>

          {/* Salary Select */}
          <div>
            <div className="h-3 w-28 rounded-control bg-surface-muted mb-2" />
            <div className="h-10 w-full rounded-control bg-surface-subtle" />
          </div>
        </div>
      </aside>

      {/* Main Content Skeleton */}
      <div className="min-w-0 bg-surface-base px-5 py-5 sm:px-8 lg:h-full lg:overflow-y-auto lg:px-10 lg:py-6">
        {/* Header */}
        <header className="animate-pulse">
          <div className="h-7 w-48 rounded-control bg-surface-muted sm:h-8" />
          <div className="mt-2 h-4 w-80 max-w-full rounded-control bg-surface-subtle" />
        </header>

        {/* Work Mode Switcher & Mobile Filter Toolbar Skeleton */}
        <div className="mt-5 flex items-center justify-between gap-3 animate-pulse">
          <div className="flex h-9.5 items-center gap-1 rounded-control bg-surface-card p-1 ring-1 ring-surface-muted">
            <div className="h-7.5 w-12 rounded-control bg-surface-muted" />
            <div className="h-7.5 w-18 rounded-control bg-surface-subtle" />
            <div className="h-7.5 w-16 rounded-control bg-surface-subtle" />
            <div className="h-7.5 w-18 rounded-control bg-surface-subtle" />
          </div>
          <div className="h-9.5 w-20 rounded-control bg-surface-card ring-1 ring-surface-muted lg:hidden" />
        </div>

        {/* Search Bar Skeleton */}
        <div className="mt-4 grid grid-cols-1 rounded-control bg-surface-card ring-1 ring-surface-muted sm:grid-cols-2 animate-pulse">
          <div className="flex items-center gap-3 px-4 py-3.5">
            <div className="h-4 w-4 rounded-full bg-surface-muted shrink-0" />
            <div className="h-4 w-48 rounded-control bg-surface-subtle" />
          </div>
          <div className="flex items-center gap-3 border-t border-surface-muted px-4 py-3.5 sm:border-l sm:border-t-0">
            <div className="h-4 w-4 rounded-full bg-surface-muted shrink-0" />
            <div className="h-4 w-36 rounded-control bg-surface-subtle" />
          </div>
        </div>

        {/* Quick Location Pills Skeleton */}
        <div className="mt-3 hidden sm:flex items-center gap-1.5 overflow-hidden animate-pulse">
          <div className="h-4 w-24 rounded-control bg-surface-muted shrink-0 mr-1" />
          <div className="h-6 w-20 rounded-control bg-surface-card ring-1 ring-surface-muted shrink-0" />
          <div className="h-6 w-24 rounded-control bg-surface-card ring-1 ring-surface-muted shrink-0" />
          <div className="h-6 w-16 rounded-control bg-surface-card ring-1 ring-surface-muted shrink-0" />
          <div className="h-6 w-20 rounded-control bg-surface-card ring-1 ring-surface-muted shrink-0" />
          <div className="h-6 w-20 rounded-control bg-surface-card ring-1 ring-surface-muted shrink-0" />
        </div>

        {/* Job Cards Grid Skeleton */}
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <JobCardSkeleton key={i} />
          ))}
        </div>
      </div>
    </div>
  );
}

