import { cn } from "@/lib/utils";

export interface JobCardSkeletonProps {
  className?: string;
}

export function JobCardSkeleton({ className }: JobCardSkeletonProps = {}) {
  return (
    <div
      className={cn(
        "flex animate-pulse flex-col justify-between rounded-card bg-surface-card p-5",
        className
      )}
    >
      <div>
        {/* Top: Job Title */}
        <div className="h-[22px] w-4/5 rounded-control bg-surface-muted" />

        {/* Company · Posted Time */}
        <div className="mt-2 flex items-center gap-2">
          <div className="h-3.5 w-24 rounded-control bg-surface-subtle" />
          <div className="h-1 w-1 rounded-full bg-surface-muted" />
          <div className="h-3 w-12 rounded-control bg-surface-subtle" />
        </div>

        {/* Clean Editorial Metadata: Work Mode · Experience · Job Type */}
        <div className="mt-3.5 flex items-center gap-2">
          <div className="h-3.5 w-14 rounded-control bg-brand-soft" />
          <div className="h-1 w-1 rounded-full bg-surface-muted" />
          <div className="h-3.5 w-18 rounded-control bg-surface-subtle" />
          <div className="h-1 w-1 rounded-full bg-surface-muted" />
          <div className="h-3.5 w-16 rounded-control bg-surface-subtle" />
        </div>
      </div>

      {/* Bottom Row: Salary on left, Location on right */}
      <div className="mt-5 flex items-center justify-between gap-3 pt-1">
        <div className="h-4 w-24 rounded-control bg-surface-muted" />
        <div className="flex items-center gap-1.5">
          <div className="h-3.5 w-3.5 rounded-full bg-brand-soft" />
          <div className="h-3.5 w-24 rounded-control bg-surface-subtle" />
        </div>
      </div>
    </div>
  );
}

export default JobCardSkeleton;
