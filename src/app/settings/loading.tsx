export default function SettingsLoading() {
  return (
    <div className="flex-1 bg-surface-base text-text-primary">
      <div className="mx-auto w-full max-w-3xl space-y-6 px-4 py-8 sm:px-6 sm:py-10 animate-pulse">
        <div className="space-y-2">
          <div className="h-7 w-36 rounded-control bg-surface-muted" />
          <div className="h-4 w-64 max-w-full rounded-control bg-surface-subtle" />
        </div>
        {[1, 2, 3].map((i) => (
          <div key={i} className="space-y-4 rounded-panel bg-surface-card p-6">
            <div className="h-5 w-40 rounded-control bg-surface-muted" />
            <div className="h-9 w-full rounded-control bg-surface-subtle" />
            <div className="h-9 w-2/3 rounded-control bg-surface-subtle" />
          </div>
        ))}
      </div>
    </div>
  );
}
