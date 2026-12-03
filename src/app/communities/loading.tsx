export default function CommunitiesLoading() {
  return (
    <div className="w-full bg-surface-page text-text-primary">
      <div className="mx-auto w-full max-w-7xl px-5 sm:px-8 lg:px-10 animate-pulse">
        {/* Hero Grid matching CommunitiesClient */}
        <header className="bg-surface-base py-4 sm:py-6 lg:py-8">
          <div className="grid items-center gap-8 lg:min-h-[420px] lg:grid-cols-[1.12fr_0.88fr] lg:gap-8">
            <div className="space-y-4 py-3 lg:py-5">
              <div className="h-3.5 w-36 rounded-control bg-surface-subtle" />
              <div className="space-y-2.5">
                <div className="h-11 w-4/5 max-w-[520px] rounded-control bg-surface-muted sm:h-12" />
                <div className="h-11 w-3/5 max-w-[400px] rounded-control bg-surface-muted sm:h-12" />
              </div>
              <div className="h-4 w-96 max-w-full rounded-control bg-surface-subtle" />
              <div className="flex flex-wrap gap-3 pt-2">
                <div className="h-9 w-40 rounded-control bg-surface-muted" />
                <div className="h-9 w-40 rounded-control bg-surface-card ring-1 ring-surface-muted" />
              </div>
              <div className="flex flex-wrap gap-5 pt-2">
                <div className="h-3.5 w-28 rounded-control bg-surface-subtle" />
                <div className="h-3.5 w-24 rounded-control bg-surface-subtle" />
                <div className="h-3.5 w-20 rounded-control bg-surface-subtle" />
              </div>
            </div>

            {/* Right Bento Skeleton */}
            <div className="mx-auto grid w-full max-w-[430px] grid-cols-1 gap-2.5 sm:grid-cols-12">
              <div className="h-32 rounded-panel bg-surface-card p-3.5 ring-1 ring-surface-muted sm:col-span-8" />
              <div className="h-32 rounded-panel bg-surface-card p-3.5 ring-1 ring-surface-muted sm:col-span-4" />
              <div className="h-28 rounded-panel bg-surface-card p-3.5 ring-1 ring-surface-muted sm:col-span-5" />
              <div className="h-28 rounded-panel bg-surface-card p-3.5 ring-1 ring-surface-muted sm:col-span-7" />
            </div>
          </div>
        </header>

        {/* Categories / Groups Section Skeleton */}
        <section className="space-y-6 pb-16 pt-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-2.5">
              <div className="h-3 w-36 rounded-control bg-surface-subtle" />
              <div className="h-7 w-56 rounded-control bg-surface-muted" />
              <div className="h-4 w-80 max-w-full rounded-control bg-surface-subtle" />
            </div>
            <div className="h-9 w-44 rounded-control bg-surface-subtle" />
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="space-y-3 rounded-panel bg-surface-card p-5 ring-1 ring-surface-muted"
              >
                <div className="h-5 w-40 rounded-control bg-surface-muted" />
                <div className="h-3.5 w-full rounded-control bg-surface-subtle" />
                <div className="h-4 w-32 rounded-control bg-surface-subtle" />
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
