import * as React from "react";
import TableSkeleton from "@/app/components/TableSkeleton";

export function ReferralsSkeleton() {
  return (
    <div className="flex-1 bg-surface-base text-text-primary">
      <div className="mx-auto w-full max-w-[1360px] space-y-6 px-4 py-8 sm:px-6 sm:py-10 lg:px-8 animate-pulse">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2">
            <div className="h-3.5 w-36 rounded-control bg-surface-subtle" />
            <div className="h-8 w-72 max-w-full rounded-control bg-surface-muted" />
            <div className="h-4 w-96 max-w-full rounded-control bg-surface-subtle" />
          </div>
          <div className="h-9 w-24 rounded-control bg-surface-subtle" />
        </div>

        {/* 3 Overview Stat Cards */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="space-y-2.5 rounded-panel bg-surface-card p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="h-3 w-32 rounded-control bg-surface-subtle" />
                <div className="h-4 w-4 rounded-control bg-surface-subtle" />
              </div>
              <div className="h-7 w-24 rounded-control bg-surface-muted" />
              <div className="h-3 w-44 rounded-control bg-surface-subtle" />
            </div>
          ))}
        </div>

        {/* Payout Requests Section */}
        <div className="overflow-hidden rounded-panel bg-surface-card">
          <div className="space-y-1.5 p-4 sm:p-5">
            <div className="h-4 w-56 rounded-control bg-surface-muted" />
            <div className="h-3 w-80 max-w-full rounded-control bg-surface-subtle" />
          </div>
          <TableSkeleton rows={5} showHeader />
        </div>
      </div>
    </div>
  );
}

export default ReferralsSkeleton;
