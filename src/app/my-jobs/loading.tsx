export default function MyJobsLoading() {
  return (
    <div className="min-h-screen bg-surface-base text-text-primary">
      <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-8 sm:px-6 sm:py-10 animate-pulse">
        {/* Header */}
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2">
            <div className="h-8 w-48 rounded-control bg-surface-muted" />
            <div className="h-4 w-80 max-w-full rounded-control bg-surface-subtle" />
          </div>
          <div className="flex items-center gap-2">
            <div className="h-9 w-28 rounded-control bg-brand-soft" />
          </div>
        </header>

        {/* 3 Borderless Summary Cards */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="space-y-2 rounded-panel bg-surface-card p-4"
            >
              <div className="h-3.5 w-24 rounded-control bg-surface-subtle" />
              <div className="h-7 w-12 rounded-control bg-surface-muted" />
            </div>
          ))}
        </div>

        {/* Filter Tabs */}
        <div className="flex flex-wrap gap-2 pb-3">
          <div className="h-8 w-16 rounded-control bg-brand-soft" />
          <div className="h-8 w-24 rounded-control bg-surface-subtle" />
          <div className="h-8 w-32 rounded-control bg-surface-subtle" />
        </div>

        {/* Stacked Job Cards matching my-jobs/page.tsx */}
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="rounded-panel bg-surface-card p-5"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-2.5 flex-1">
                  <div className="flex items-center gap-2.5">
                    <div className="h-5 w-48 rounded-control bg-surface-muted" />
                    <div className="h-4 w-20 rounded-control bg-brand-soft" />
                  </div>
                  <div className="h-3.5 w-32 rounded-control bg-surface-subtle" />
                  <div className="flex flex-wrap gap-3 pt-1">
                    <div className="h-3.5 w-24 rounded-control bg-surface-subtle" />
                    <div className="h-3.5 w-20 rounded-control bg-surface-subtle" />
                    <div className="h-3.5 w-24 rounded-control bg-surface-subtle" />
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <div className="h-8 w-16 rounded-control bg-surface-subtle" />
                  <div className="h-8 w-16 rounded-control bg-surface-subtle" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
