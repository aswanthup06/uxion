export default function CommunitiesLoading() {
  return (
    <div className="w-full bg-surface-page text-text-primary">
      <div className="mx-auto w-full max-w-7xl px-5 sm:px-8 lg:px-10 animate-pulse">
        {/* Hero Grid matching CommunitiesClient */}
        <header className="bg-surface-base py-4 sm:py-6 lg:py-8">
          <div className="grid items-center gap-8 lg:min-h-[420px] lg:grid-cols-[1.12fr_0.88fr] lg:gap-8">
            <div className="space-y-4 py-3 lg:py-5">
              <div className="h-3.5 w-40 rounded-control bg-surface-subtle" />
              <div className="space-y-2.5">
                <div className="h-11 w-4/5 max-w-[540px] rounded-control bg-surface-muted sm:h-13" />
                <div className="h-11 w-3/5 max-w-[400px] rounded-control bg-brand-soft sm:h-13" />
              </div>
              <div className="space-y-2 pt-1">
                <div className="h-4 w-96 max-w-full rounded-control bg-surface-subtle" />
                <div className="h-4 w-72 max-w-full rounded-control bg-surface-subtle" />
              </div>
              <div className="flex flex-wrap gap-3 pt-2">
                <div className="h-9 w-40 rounded-control bg-brand-soft" />
                <div className="h-9 w-40 rounded-control bg-surface-subtle" />
              </div>
              <div className="flex flex-wrap gap-5 pt-2">
                <div className="h-3.5 w-32 rounded-control bg-surface-subtle" />
                <div className="h-3.5 w-24 rounded-control bg-surface-subtle" />
                <div className="h-3.5 w-20 rounded-control bg-surface-subtle" />
              </div>
            </div>

            {/* Right Bento Skeleton (matches 3-tile grid: 8 + 4 top, 12 bottom) */}
            <div className="mx-auto grid w-full max-w-[430px] grid-cols-1 gap-2.5 sm:grid-cols-12">
              <div className="h-28 rounded-panel bg-surface-card p-3.5 shadow-xs sm:col-span-8 space-y-3">
                <div className="h-3 w-28 rounded-control bg-brand-soft" />
                <div className="flex items-center gap-2.5">
                  <div className="h-8 w-8 rounded-control bg-brand-soft" />
                  <div className="space-y-1.5 flex-1">
                    <div className="h-3.5 w-36 rounded-control bg-surface-muted" />
                    <div className="h-3 w-28 rounded-control bg-surface-subtle" />
                  </div>
                </div>
              </div>
              <div className="h-28 rounded-panel bg-brand-soft p-3.5 sm:col-span-4 flex flex-col justify-between">
                <div className="h-3 w-14 rounded-control bg-brand/20" />
                <div className="space-y-1.5">
                  <div className="h-6 w-12 rounded-control bg-brand/25" />
                  <div className="h-3 w-16 rounded-control bg-brand/20" />
                </div>
              </div>
              <div className="rounded-panel bg-surface-card p-4 shadow-xs sm:col-span-12 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="space-y-1.5">
                    <div className="h-3 w-24 rounded-control bg-brand-soft" />
                    <div className="h-3 w-44 rounded-control bg-surface-subtle" />
                  </div>
                  <div className="h-5 w-24 rounded-pill bg-brand-soft" />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="h-12 rounded-card bg-surface-subtle/80" />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Community Benefits Strip Skeleton */}
        <section className="py-14 sm:py-16 lg:py-20">
          <div className="max-w-2xl space-y-3">
            <div className="h-3 w-44 rounded-control bg-brand-soft" />
            <div className="h-8 w-96 max-w-full rounded-control bg-surface-muted" />
            <div className="h-4 w-80 max-w-full rounded-control bg-surface-subtle" />
          </div>

          <div className="mt-8 grid gap-7 py-7 sm:grid-cols-3 sm:gap-8">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="flex gap-3">
                <div className="h-10 w-10 shrink-0 rounded-control bg-brand-soft" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-36 rounded-control bg-surface-muted" />
                  <div className="h-3.5 w-full rounded-control bg-surface-subtle" />
                  <div className="h-3.5 w-4/5 rounded-control bg-surface-subtle" />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Find Your Community Flat Grid Skeleton */}
        <section className="space-y-6 pb-14 sm:pb-16 lg:pb-20">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-2.5">
              <div className="h-3 w-36 rounded-control bg-brand-soft" />
              <div className="h-7 w-56 rounded-control bg-surface-muted" />
              <div className="h-4 w-80 max-w-full rounded-control bg-surface-subtle" />
            </div>
            <div className="h-9 w-44 rounded-control bg-surface-subtle" />
          </div>
          <div className="mt-7 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="flex items-start gap-4 py-4">
                <div className="h-10 w-10 shrink-0 rounded-control bg-brand-soft" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-40 rounded-control bg-surface-muted" />
                  <div className="h-3.5 w-full rounded-control bg-surface-subtle" />
                  <div className="h-3.5 w-2/3 rounded-control bg-surface-subtle" />
                  <div className="h-3.5 w-28 rounded-control bg-brand-soft" />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
