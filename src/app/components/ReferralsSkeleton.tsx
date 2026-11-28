import * as React from "react";
import TableSkeleton from "@/app/components/TableSkeleton";

export function ReferralsSkeleton() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-6 animate-pulse">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <div className="h-7 w-64 rounded-control bg-surface-muted" />
          <div className="h-3.5 w-96 max-w-full rounded-control bg-surface-subtle" />
        </div>
        <div className="h-9 w-24 rounded-control border border-border-default bg-surface-card" />
      </div>

      {/* 3 Overview Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="rounded-panel border border-border-default bg-surface-card p-5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="h-3.5 w-36 rounded-control bg-surface-subtle" />
              <div className="h-7 w-7 rounded-control bg-surface-subtle" />
            </div>
            <div className="h-7 w-24 rounded-control bg-surface-muted" />
            <div className="h-3 w-44 rounded-control bg-surface-subtle" />
          </div>
        ))}
      </div>

      {/* Tabs Bar Skeleton */}
      <div className="flex items-center gap-2 border-b border-border-subtle pb-3">
        <div className="h-8 w-36 rounded-control bg-surface-subtle" />
        <div className="h-8 w-36 rounded-control bg-surface-card border border-border-default" />
      </div>

      {/* Table Skeleton */}
      <div className="rounded-panel border border-border-default bg-surface-card overflow-hidden">
        <TableSkeleton rows={5} showHeader />
      </div>
    </div>
  );
}

export default ReferralsSkeleton;
