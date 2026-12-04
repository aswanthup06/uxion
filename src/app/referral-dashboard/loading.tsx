export default function ReferralDashboardLoading() {
  return (
    <main className="w-full min-w-0 overflow-x-hidden bg-surface-base text-text-primary">
      <div className="mx-auto w-full max-w-7xl px-4 pb-16 pt-6 sm:px-6 sm:pt-8 md:px-10 lg:px-12 animate-pulse">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-3">
            <div className="h-3 w-32 rounded-control bg-surface-subtle" />
            <div className="h-9 w-80 max-w-full rounded-control bg-surface-muted" />
            <div className="h-4 w-72 max-w-full rounded-control bg-surface-subtle" />
          </div>
          <div className="flex gap-2">
            <div className="h-9 w-36 rounded-control bg-surface-subtle" />
            <div className="h-9 w-40 rounded-control bg-brand-soft" />
          </div>
        </div>

        {/* Coming Soon Banner Placeholder */}
        <div className="mt-6 h-10 w-full rounded-panel bg-surface-card/70" />

        {/* 4 Stat Cards */}
        <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="space-y-3 rounded-panel bg-surface-card p-3.5 sm:p-5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="h-3.5 w-24 rounded-control bg-surface-subtle" />
                <div className="h-8 w-8 shrink-0 rounded-control bg-brand-soft" />
              </div>
              <div className="h-8 w-20 rounded-control bg-surface-muted" />
            </div>
          ))}
        </div>

        {/* Main 2-Column Dashboard Grid */}
        <div className="mt-4 grid gap-4 lg:grid-cols-[1.6fr_1fr]">
          <div className="space-y-4">
            <div className="h-64 rounded-panel bg-surface-card p-4 sm:p-6 space-y-4">
              <div className="h-4 w-32 rounded-control bg-surface-muted" />
              <div className="h-40 rounded-control bg-surface-subtle/50" />
            </div>
            <div className="h-52 rounded-panel bg-surface-card p-4 sm:p-6 space-y-3">
              <div className="h-4 w-36 rounded-control bg-surface-muted" />
              <div className="h-28 rounded-control bg-surface-subtle/50" />
            </div>
          </div>
          <div className="space-y-4">
            <div className="h-56 rounded-panel bg-surface-card p-4 sm:p-6 space-y-4">
              <div className="h-4 w-24 rounded-control bg-surface-muted" />
              <div className="h-8 w-24 rounded-control bg-surface-muted" />
              <div className="h-1.5 w-full rounded-pill bg-surface-subtle" />
              <div className="h-9 w-full rounded-control bg-surface-subtle" />
            </div>
            <div className="h-48 rounded-panel bg-surface-card p-4 sm:p-6 space-y-3">
              <div className="h-4 w-32 rounded-control bg-surface-muted" />
              <div className="h-20 rounded-control bg-surface-subtle/50" />
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
