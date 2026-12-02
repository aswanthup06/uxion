export default function CandidatesLoading() {
  return (
    <div className="min-h-screen bg-surface-base text-text-primary">
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8 animate-pulse">
        <div className="space-y-2">
          <div className="h-3 w-28 rounded-control bg-surface-subtle" />
          <div className="h-8 w-64 rounded-control bg-surface-muted" />
          <div className="h-4 w-80 max-w-full rounded-control bg-surface-subtle" />
        </div>

        <div className="h-10 w-full rounded-control bg-surface-card ring-1 ring-surface-muted" />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="space-y-4 rounded-panel bg-surface-card p-5 ring-1 ring-surface-muted"
            >
              <div className="flex items-center gap-3">
                <div className="h-11 w-11 rounded-full bg-surface-muted" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-32 rounded-control bg-surface-muted" />
                  <div className="h-3 w-24 rounded-control bg-surface-subtle" />
                </div>
              </div>
              <div className="h-3 w-full rounded-control bg-surface-subtle" />
              <div className="h-3 w-2/3 rounded-control bg-surface-subtle" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
