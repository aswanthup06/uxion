export default function NotificationsLoading() {
  return (
    <div className="flex-1 bg-surface-base text-text-primary">
      <div className="mx-auto w-full max-w-3xl space-y-5 px-4 py-8 sm:px-6 sm:py-10 animate-pulse">
        <div className="space-y-2">
          <div className="h-7 w-44 rounded-control bg-surface-muted" />
          <div className="h-4 w-72 max-w-full rounded-control bg-surface-subtle" />
        </div>
        <div className="space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="space-y-2.5 rounded-panel bg-surface-card p-5">
              <div className="flex items-center justify-between gap-3">
                <div className="h-4 w-48 rounded-control bg-surface-muted" />
                <div className="h-3.5 w-20 rounded-control bg-surface-subtle" />
              </div>
              <div className="h-3.5 w-full rounded-control bg-surface-subtle" />
              <div className="h-3.5 w-2/3 rounded-control bg-surface-subtle" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
