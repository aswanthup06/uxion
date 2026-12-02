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
            <div className="h-9 w-36 rounded-control bg-surface-card ring-1 ring-surface-muted" />
            <div className="h-9 w-40 rounded-control bg-surface-muted" />
          </div>
        </div>

        {/* 4 Stat Cards */}
        <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="space-y-3 rounded-panel bg-surface-card p-4 ring-1 ring-surface-muted sm:p-5"
            >
              <div className="flex items-center justify-between">
                <div className="h-3.5 w-24 rounded-control bg-surface-subtle" />
                <div className="h-8 w-8 rounded-control bg-surface-subtle" />
              </div>
              <div className="h-8 w-20 rounded-control bg-surface-muted" />
            </div>
          ))}
        </div>

        {/* Main 2-Column Dashboard Grid */}
        <div className="mt-4 grid gap-4 lg:grid-cols-[1.6fr_1fr]">
          <div className="space-y-4">
            <div className="h-64 rounded-panel bg-surface-card p-6 ring-1 ring-surface-muted" />
            <div className="h-52 rounded-panel bg-surface-card p-6 ring-1 ring-surface-muted" />
          </div>
          <div className="space-y-4">
            <div className="h-56 rounded-panel bg-surface-card p-6 ring-1 ring-surface-muted" />
            <div className="h-48 rounded-panel bg-surface-card p-6 ring-1 ring-surface-muted" />
          </div>
        </div>
      </div>
    </main>
  );
}
