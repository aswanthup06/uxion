export default function PostJobLoading() {
  return (
    <div className="min-h-screen bg-surface-base text-text-primary">
      <div className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6 animate-pulse">
        <div className="space-y-2">
          <div className="h-7 w-52 rounded-control bg-surface-muted" />
          <div className="h-4 w-80 max-w-full rounded-control bg-surface-subtle" />
        </div>
        <div className="space-y-4 rounded-panel bg-surface-card p-6 ring-1 ring-surface-muted">
          <div className="h-10 w-full rounded-control bg-surface-subtle" />
          <div className="h-10 w-full rounded-control bg-surface-subtle" />
          <div className="h-32 w-full rounded-control bg-surface-subtle" />
          <div className="h-10 w-36 rounded-control bg-surface-muted" />
        </div>
      </div>
    </div>
  );
}
