import TableSkeleton from "@/app/components/TableSkeleton";

export default function MyJobsLoading() {
  return (
    <div className="min-h-screen bg-surface-base text-text-primary">
      <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 animate-pulse">
        <div className="space-y-2">
          <div className="h-7 w-48 rounded-control bg-surface-muted" />
          <div className="h-4 w-72 max-w-full rounded-control bg-surface-subtle" />
        </div>
        <div className="overflow-hidden rounded-panel bg-surface-card ring-1 ring-surface-muted">
          <TableSkeleton rows={5} showHeader />
        </div>
      </div>
    </div>
  );
}
