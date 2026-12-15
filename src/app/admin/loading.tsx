export default function AdminLoading() {
  return (
    <div className="flex-1 bg-surface-base text-text-primary">
      <div className="mx-auto w-full max-w-[1360px] space-y-6 px-4 py-8 sm:px-6 sm:py-10 lg:px-8 animate-pulse">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2">
            <div className="h-3.5 w-36 rounded-control bg-surface-subtle" />
            <div className="h-8 w-56 rounded-control bg-surface-muted" />
            <div className="h-4 w-80 max-w-full rounded-control bg-surface-subtle" />
          </div>
          <div className="h-9 w-36 rounded-control bg-surface-card" />
        </div>

        {/* 4 KPI Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="space-y-3 rounded-panel bg-surface-card p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="h-3.5 w-24 rounded-control bg-surface-subtle" />
                <div className="h-4 w-4 rounded-control bg-surface-subtle" />
              </div>
              <div className="h-8 w-20 rounded-control bg-surface-muted" />
              <div className="pt-2">
                <div className="h-3.5 w-32 rounded-control bg-surface-subtle" />
              </div>
            </div>
          ))}
        </div>

        {/* Main Content Panel */}
        <div className="overflow-hidden rounded-panel bg-surface-card">
          <div className="flex flex-wrap items-center justify-between gap-3 p-5">
            <div className="space-y-1.5">
              <div className="h-4 w-40 rounded-control bg-surface-muted" />
              <div className="h-3 w-56 rounded-control bg-surface-subtle" />
            </div>
            <div className="h-9 w-56 rounded-control bg-surface-subtle" />
          </div>
          <div className="space-y-4 p-6">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="flex items-center justify-between gap-4">
                <div className="flex-1 space-y-2">
                  <div className="h-3.5 w-1/3 rounded-control bg-surface-subtle" />
                  <div className="h-3 w-1/2 rounded-control bg-surface-muted" />
                </div>
                <div className="hidden items-center gap-3 sm:flex">
                  <div className="h-6 w-16 rounded-pill bg-surface-subtle" />
                  <div className="h-6 w-20 rounded-pill bg-surface-muted" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
