"use client";

import Link from "next/link";
import { RiLockFill } from "react-icons/ri";

export default function ProfileSignInPrompt() {
  return (
    <div className="flex min-h-[60vh] w-full items-center justify-center bg-surface-base px-4">
      <div className="w-full max-w-sm text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-surface-subtle text-text-muted">
          <RiLockFill size={18} />
        </div>
        <h2 className="mt-4 text-base font-semibold text-text-primary">
          Sign in to view your profile
        </h2>
        <p className="mt-1 text-xs text-text-muted">
          Manage your candidate details, resume, and preferences.
        </p>
        <Link
          href="/login?redirect=/profile"
          className="mt-5 inline-flex h-9 w-full cursor-pointer items-center justify-center rounded-control bg-brand text-xs font-semibold text-text-inverse transition hover:bg-brand-hover active:scale-[0.99]"
        >
          Sign In
        </Link>
      </div>
    </div>
  );
}
