import * as React from "react";

export function ProfileSkeleton() {
  return (
    <div className="w-full px-4 py-8 antialiased sm:py-12 animate-pulse">
      <div className="mx-auto w-full max-w-sm space-y-6 text-center">
        {/* Avatar */}
        <div className="mx-auto h-20 w-20 rounded-full bg-surface-muted ring-2 ring-border-default" />

        {/* Name and Email */}
        <div className="space-y-2">
          <div className="mx-auto h-6 w-36 rounded-control bg-surface-muted" />
          <div className="mx-auto h-4 w-48 rounded-control bg-surface-subtle" />
        </div>

        {/* Member since badge */}
        <div className="mx-auto h-5 w-28 rounded-pill bg-surface-subtle" />

        {/* Action Card Box */}
        <div className="rounded-card border border-border-default bg-surface-card p-5 space-y-3">
          <div className="h-10 w-full rounded-control bg-surface-subtle" />
          <div className="h-10 w-full rounded-control bg-surface-subtle" />
        </div>

        {/* Secondary Card Box */}
        <div className="rounded-card border border-border-default bg-surface-card p-5 space-y-2.5">
          <div className="h-4 w-28 rounded-control bg-surface-muted" />
          <div className="h-3 w-40 rounded-control bg-surface-subtle" />
        </div>
      </div>
    </div>
  );
}

export default ProfileSkeleton;
