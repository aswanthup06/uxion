export default function ResumeBuilderLoading() {
  return (
    <div className="flex h-full flex-1 bg-surface-base text-text-primary animate-pulse">
      <div className="mx-auto grid w-full max-w-6xl gap-6 p-4 sm:p-6 lg:grid-cols-2">
        <div className="space-y-4 rounded-panel bg-surface-card p-6">
          <div className="h-6 w-44 rounded-control bg-surface-muted" />
          <div className="h-10 w-full rounded-control bg-surface-subtle" />
          <div className="h-28 w-full rounded-control bg-surface-subtle" />
          <div className="h-28 w-full rounded-control bg-surface-subtle" />
        </div>
        <div className="hidden rounded-panel bg-surface-card p-8 lg:block">
          <div className="h-7 w-52 rounded-control bg-surface-muted" />
          <div className="mt-4 space-y-3">
            <div className="h-4 w-full rounded-control bg-surface-subtle" />
            <div className="h-4 w-5/6 rounded-control bg-surface-subtle" />
            <div className="h-4 w-4/6 rounded-control bg-surface-subtle" />
          </div>
        </div>
      </div>
    </div>
  );
}
