export default function PostJobLoading() {
  return (
    <div className="min-h-full bg-surface-base text-text-primary">
      <div className="mx-auto w-full max-w-7xl px-5 pb-16 pt-4 sm:px-8 sm:pt-6 lg:px-10 animate-pulse">
        {/* Header matching JobFormWizard skipHero public mode */}
        <header className="mb-6 flex flex-col gap-2 border-b border-surface-muted pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <div className="h-6 w-48 rounded-control bg-surface-muted" />
            <div className="h-3.5 w-64 rounded-control bg-surface-subtle" />
          </div>
          <div className="hidden h-4 w-52 rounded-control bg-surface-subtle sm:block" />
        </header>

        {/* Stepper + Form Card */}
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-12 rounded-control bg-surface-card ring-1 ring-surface-muted"
              />
            ))}
          </div>

          <div className="space-y-5 rounded-panel bg-surface-card p-6 ring-1 ring-surface-muted">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="h-11 rounded-control bg-surface-subtle" />
              <div className="h-11 rounded-control bg-surface-subtle" />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="h-11 rounded-control bg-surface-subtle" />
              <div className="h-11 rounded-control bg-surface-subtle" />
            </div>
            <div className="h-36 rounded-control bg-surface-subtle" />
            <div className="flex justify-end">
              <div className="h-10 w-32 rounded-control bg-surface-muted" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
