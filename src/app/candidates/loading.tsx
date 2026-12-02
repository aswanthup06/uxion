export default function CandidatesLoading() {
  return (
    <div className="min-h-full bg-surface-page text-text-primary lg:grid lg:grid-cols-[272px_minmax(0,1fr)]">
      {/* Left Sticky Filter Sidebar Skeleton */}
      <aside className="hidden flex-col gap-7 bg-surface-card p-6 ring-1 ring-surface-muted lg:flex lg:sticky lg:top-[calc(var(--spacing-nav-height)+1px)] lg:h-[calc(100vh-var(--spacing-nav-height)-1px)] lg:w-[272px] animate-pulse">
        <div className="space-y-2">
          <div className="h-9 w-full rounded-control bg-surface-subtle" />
          <div className="h-9 w-full rounded-control bg-surface-subtle/60" />
        </div>

        <div className="space-y-6 border-t border-surface-muted pt-6">
          <div className="space-y-2">
            <div className="h-3 w-20 rounded-control bg-surface-muted" />
            <div className="h-9 w-full rounded-control bg-surface-subtle" />
          </div>

          <div className="space-y-2">
            <div className="h-3 w-24 rounded-control bg-surface-muted" />
            <div className="flex flex-wrap gap-2">
              <div className="h-7 w-20 rounded-control bg-surface-subtle" />
              <div className="h-7 w-24 rounded-control bg-surface-subtle" />
              <div className="h-7 w-16 rounded-control bg-surface-subtle" />
            </div>
          </div>

          <div className="space-y-2">
            <div className="h-3 w-20 rounded-control bg-surface-muted" />
            <div className="space-y-2">
              <div className="h-5 w-full rounded-control bg-surface-subtle" />
              <div className="h-5 w-4/5 rounded-control bg-surface-subtle" />
              <div className="h-5 w-3/4 rounded-control bg-surface-subtle" />
            </div>
          </div>

          <div className="space-y-2">
            <div className="h-3 w-20 rounded-control bg-surface-muted" />
            <div className="h-10 w-full rounded-control bg-surface-subtle" />
          </div>
        </div>
      </aside>

      {/* Main Content Skeleton */}
      <div className="min-w-0 bg-surface-base px-5 py-5 pb-24 sm:px-8 lg:px-10 lg:py-6 animate-pulse">
        <header className="flex items-start justify-between gap-3">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <div className="h-7 w-44 rounded-control bg-surface-muted" />
              <div className="h-5 w-12 rounded-pill bg-surface-subtle" />
            </div>
            <div className="h-4 w-80 max-w-full rounded-control bg-surface-subtle" />
          </div>
          <div className="h-9.5 w-20 rounded-control bg-surface-card ring-1 ring-surface-muted lg:hidden" />
        </header>

        {/* Search & Location Split Bar */}
        <div className="mt-5 grid gap-3 sm:grid-cols-[minmax(0,1fr)_330px]">
          <div className="h-10.5 w-full rounded-control bg-surface-card ring-1 ring-surface-muted" />
          <div className="h-10.5 w-full rounded-control bg-surface-card ring-1 ring-surface-muted" />
        </div>

        {/* Cards Grid */}
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="space-y-4 rounded-card bg-surface-card p-5 ring-1 ring-surface-muted"
            >
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-surface-muted" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-32 rounded-control bg-surface-muted" />
                  <div className="h-3 w-24 rounded-control bg-surface-subtle" />
                </div>
              </div>
              <div className="h-3 w-full rounded-control bg-surface-subtle" />
              <div className="h-3 w-3/4 rounded-control bg-surface-subtle" />
              <div className="flex gap-2 pt-1">
                <div className="h-5 w-16 rounded-control bg-surface-subtle" />
                <div className="h-5 w-20 rounded-control bg-surface-subtle" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
