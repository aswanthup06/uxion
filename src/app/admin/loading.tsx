export default function AdminLoading() {
  return (
    <div className="flex-1 bg-surface-base text-text-primary">
      <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8 sm:px-6 animate-pulse">
        <div className="flex items-center justify-between gap-4">
          <div className="h-7 w-48 rounded-control bg-surface-muted" />
          <div className="h-9 w-28 rounded-control bg-brand-soft" />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="space-y-2 rounded-panel bg-surface-card p-5">
              <div className="h-4 w-24 rounded-control bg-surface-subtle" />
              <div className="h-7 w-16 rounded-control bg-surface-muted" />
            </div>
          ))}
        </div>
        <div className="space-y-3 rounded-panel bg-surface-card p-5">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-12 w-full rounded-control bg-surface-subtle" />
          ))}
        </div>
      </div>
    </div>
  );
}
