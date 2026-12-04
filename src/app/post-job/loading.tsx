export default function PostJobLoading() {
  return (
    <div className="min-h-full bg-surface-base text-text-primary">
      <div className="mx-auto w-full max-w-7xl px-5 pb-16 pt-4 sm:px-8 sm:pt-6 lg:px-10 animate-pulse">
        {/* Header matching JobFormWizard skipHero public mode */}
        <header className="mb-6 flex flex-col gap-2 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5">
            <div className="h-6 w-48 rounded-control bg-surface-muted" />
            <div className="h-3.5 w-64 rounded-control bg-surface-subtle" />
          </div>
          <div className="hidden h-4 w-52 rounded-control bg-surface-subtle sm:block" />
        </header>

        {/* AI Smart Importer Banner Skeleton */}
        <div className="mb-8 rounded-control bg-brand-soft/45 p-4 sm:p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 shrink-0 rounded-control bg-brand/20" />
              <div className="space-y-1.5">
                <div className="h-4 w-48 rounded-control bg-surface-muted" />
                <div className="h-3 w-72 max-w-full rounded-control bg-surface-subtle" />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-8.5 w-28 rounded-control bg-surface-subtle" />
              <div className="h-8.5 w-36 rounded-control bg-brand/20" />
            </div>
          </div>
        </div>

        {/* 2-Column Wizard Layout: Left Vertical Stepper + Right Form */}
        <div className="flex flex-col gap-10 md:flex-row md:items-start lg:gap-14">
          {/* Left Progress Stepper */}
          <aside className="w-full shrink-0 md:w-64 lg:w-72">
            {/* Mobile Compact Stepper */}
            <div className="mb-6 rounded-control bg-surface-card p-3.5 shadow-subtle md:hidden space-y-2">
              <div className="flex items-center justify-between">
                <div className="h-3.5 w-44 rounded-control bg-surface-muted" />
                <div className="h-3.5 w-10 rounded-control bg-surface-subtle" />
              </div>
              <div className="h-1.5 w-full rounded-full bg-surface-subtle" />
            </div>

            {/* Desktop Vertical Step Cards */}
            <div className="hidden space-y-2.5 md:block">
              {Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className={`flex items-center justify-between rounded-control p-3.5 ${
                    i === 0 ? "bg-surface-card shadow-subtle" : "bg-surface-card/70"
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="h-4 w-28 rounded-control bg-surface-muted" />
                    <div className="h-3 w-40 rounded-control bg-surface-subtle" />
                  </div>
                  {i === 0 && <div className="h-2.5 w-2.5 rounded-full bg-brand-soft" />}
                </div>
              ))}
            </div>
          </aside>

          {/* Right Form Fields Area */}
          <div className="min-w-0 flex-1 space-y-6">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div className="space-y-2">
                <div className="h-3.5 w-20 rounded-control bg-surface-muted" />
                <div className="h-10.5 rounded-control bg-surface-card" />
              </div>
              <div className="space-y-2">
                <div className="h-3.5 w-28 rounded-control bg-surface-muted" />
                <div className="h-10.5 rounded-control bg-surface-card" />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div className="space-y-2">
                <div className="h-3.5 w-24 rounded-control bg-surface-muted" />
                <div className="h-10.5 rounded-control bg-surface-card" />
              </div>
              <div className="space-y-2">
                <div className="h-3.5 w-32 rounded-control bg-surface-muted" />
                <div className="h-10.5 rounded-control bg-surface-card" />
              </div>
            </div>
            <div className="space-y-2">
              <div className="h-3.5 w-28 rounded-control bg-surface-muted" />
              <div className="h-36 rounded-control bg-surface-card" />
            </div>
            <div className="flex justify-end pt-2">
              <div className="h-9.5 w-32 rounded-control bg-brand-soft" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
