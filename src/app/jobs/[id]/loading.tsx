export default function JobDetailsLoading() {
  return (
    <main className="min-h-screen bg-surface-base text-text-primary">
      <div className="mx-auto w-full max-w-4xl px-5 pb-20 pt-8 sm:px-8 sm:pt-12 animate-pulse">
        {/* Header Skeleton (matches JobDetailsClient header pb-2) */}
        <header className="pb-2">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            {/* Title, Company & Editorial Key Details */}
            <div className="min-w-0 flex-1">
              <div className="h-9 w-4/5 max-w-md rounded-control bg-surface-muted sm:h-11" />

              {/* Company · Website · Posted Date */}
              <div className="mt-3 flex flex-wrap items-center gap-2.5">
                <div className="h-4 w-28 rounded-control bg-surface-subtle" />
                <div className="h-1 w-1 rounded-full bg-surface-muted" />
                <div className="h-3.5 w-16 rounded-control bg-brand-soft" />
                <div className="h-1 w-1 rounded-full bg-surface-muted" />
                <div className="h-3.5 w-20 rounded-control bg-surface-subtle" />
              </div>

              {/* Salary · Experience · Employment Type · Location */}
              <div className="mt-3 flex flex-wrap items-center gap-2.5">
                <div className="h-4 w-24 rounded-control bg-surface-muted" />
                <div className="h-1 w-1 rounded-full bg-surface-muted" />
                <div className="h-4 w-20 rounded-control bg-surface-subtle" />
                <div className="h-1 w-1 rounded-full bg-surface-muted" />
                <div className="h-4 w-18 rounded-control bg-surface-subtle" />
                <div className="h-1 w-1 rounded-full bg-surface-muted" />
                <div className="h-4 w-36 rounded-control bg-surface-subtle" />
              </div>

              {/* Residency Note */}
              <div className="mt-3 flex items-center gap-2">
                <div className="h-3.5 w-3.5 rounded-full bg-brand-soft" />
                <div className="h-3.5 w-52 rounded-control bg-surface-subtle" />
              </div>
            </div>

            {/* Desktop Top Actions: Share + Apply now */}
            <div className="hidden shrink-0 items-center gap-2.5 sm:flex">
              <div className="h-9 w-22 rounded-control bg-surface-subtle" />
              <div className="h-9 w-28 rounded-control bg-brand-soft" />
            </div>
          </div>

          {/* Mobile Top Actions: 50/50 Equal Split */}
          <div className="mt-5 grid grid-cols-2 gap-2.5 sm:hidden">
            <div className="h-10 w-full rounded-control bg-surface-subtle" />
            <div className="h-10 w-full rounded-control bg-brand-soft" />
          </div>
        </header>

        {/* Main Content Area: About the role */}
        <div className="mt-8 space-y-6">
          <div className="space-y-3">
            <div className="h-5 w-36 rounded-control bg-surface-muted" />
            <div className="space-y-2.5 pt-1">
              <div className="h-4 w-full rounded-control bg-surface-subtle" />
              <div className="h-4 w-11/12 rounded-control bg-surface-subtle" />
              <div className="h-4 w-4/5 rounded-control bg-surface-subtle" />
              <div className="h-4 w-full rounded-control bg-surface-subtle" />
              <div className="h-4 w-3/4 rounded-control bg-surface-subtle" />
            </div>
          </div>

          <div className="space-y-2.5 pt-2">
            <div className="h-5 w-32 rounded-control bg-surface-muted" />
            <div className="h-4 w-full rounded-control bg-surface-subtle" />
            <div className="h-4 w-5/6 rounded-control bg-surface-subtle" />
            <div className="h-4 w-4/5 rounded-control bg-surface-subtle" />
          </div>

          {/* End of JD Actions */}
          <div className="pt-2 flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="grid grid-cols-2 gap-2.5 sm:flex sm:items-center">
              <div className="h-11 sm:h-9 w-full sm:w-36 rounded-control bg-surface-subtle" />
              <div className="h-11 sm:h-9 w-full sm:w-24 rounded-control bg-surface-subtle" />
            </div>
          </div>
        </div>

        {/* WhatsApp Community Group Callout Skeleton */}
        <div className="mt-12 rounded-panel bg-surface-card p-6 sm:p-7">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex-1 space-y-2.5">
              <div className="h-3.5 w-44 rounded-control bg-brand-soft" />
              <div className="h-6 w-72 max-w-full rounded-control bg-surface-muted" />
              <div className="h-4 w-96 max-w-full rounded-control bg-surface-subtle" />
            </div>
            <div className="h-10 w-36 shrink-0 rounded-control bg-brand-soft" />
          </div>
        </div>
      </div>
    </main>
  );
}

