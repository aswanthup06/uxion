import * as React from "react";
import { cn } from "@/lib/utils";

export interface TableSkeletonProps {
  rows?: number;
  className?: string;
  showHeader?: boolean;
}

export function TableSkeleton({
  rows = 5,
  className,
  showHeader = false,
}: TableSkeletonProps) {
  return (
    <div className={cn("w-full overflow-hidden", className)}>
      {showHeader && (
        <div className="flex animate-pulse items-center gap-4 bg-surface-subtle/50 px-6 py-3.5 border-b border-border-subtle">
          <div className="h-3.5 w-1/4 rounded-control bg-surface-muted" />
          <div className="h-3.5 w-1/6 rounded-control bg-surface-muted" />
          <div className="h-3.5 w-1/6 rounded-control bg-surface-muted" />
          <div className="h-3.5 w-1/5 rounded-control bg-surface-muted" />
        </div>
      )}
      <div className="space-y-4 p-6">
        {Array.from({ length: rows }).map((_, index) => (
          <div key={index} className="flex animate-pulse items-center justify-between gap-4">
            <div className="flex-1 space-y-2">
              <div className="h-3.5 w-1/3 rounded-control bg-surface-subtle" />
              <div className="h-3 w-1/2 rounded-control bg-surface-muted" />
            </div>
            <div className="hidden sm:flex items-center gap-3">
              <div className="h-6 w-16 rounded-pill bg-surface-subtle" />
              <div className="h-6 w-20 rounded-pill bg-surface-muted" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default TableSkeleton;
