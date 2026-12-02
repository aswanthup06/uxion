export default function CommunitiesLoading() {
  return (
    <div className="min-h-screen bg-surface-base text-text-primary">
      <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8 animate-pulse">
        <div className="mx-auto max-w-2xl space-y-3 text-center">
          <div className="mx-auto h-3 w-32 rounded-control bg-surface-subtle" />
          <div className="mx-auto h-9 w-80 max-w-full rounded-control bg-surface-muted" />
          <div className="mx-auto h-4 w-96 max-w-full rounded-control bg-surface-subtle" />
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="space-y-3 rounded-panel bg-surface-card p-5 ring-1 ring-surface-muted"
            >
              <div className="flex items-center justify-between">
                <div className="h-9 w-9 rounded-control bg-surface-muted" />
                <div className="h-4 w-16 rounded-control bg-surface-subtle" />
              </div>
              <div className="h-5 w-40 rounded-control bg-surface-muted" />
              <div className="h-3 w-full rounded-control bg-surface-subtle" />
              <div className="h-9 w-full rounded-control bg-surface-subtle" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
