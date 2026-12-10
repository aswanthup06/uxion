"use client";

import { useEffect } from "react";
import Link from "next/link";
import {
  RiAlertFill,
  RiArrowLeftLine,
  RiArrowRightUpLine,
  RiRestartLine,
  RiWhatsappFill,
} from "react-icons/ri";
import { SUPPORT_WHATSAPP_GROUP_URL } from "@/lib/support";

interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ErrorBoundary({ error, reset }: ErrorProps) {
  useEffect(() => {
    // Log unexpected runtime errors for observability
    console.error("Application runtime error:", error);
  }, [error]);

  return (
    <div className="flex flex-1 w-full flex-col overflow-y-auto bg-surface-base text-text-primary">
      {/* Main content */}
      <section className="relative flex min-h-0 flex-1 items-center px-6 py-10 sm:px-10">
        {/* Decorative typography background */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-[-0.05em] top-1/2 -translate-y-1/2 select-none text-[clamp(12rem,36vw,34rem)] font-semibold leading-none tracking-[-0.12em] text-surface-subtle"
        >
          5<span className="text-brand-soft">0</span>0
        </div>

        {/* Text content */}
        <div className="relative z-10 mx-auto w-full max-w-6xl">
          <div className="mb-6 flex items-center gap-3">
            <span className="h-px w-8 bg-brand" />
            <span className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.18em] text-brand">
              <RiAlertFill size={14} className="text-brand" />
              Temporary Glitch
            </span>
          </div>

          <h1 className="max-w-xl text-[clamp(2.5rem,6vw,5.5rem)] font-medium leading-[1.04] tracking-[-0.065em] text-text-primary">
            Something went
            <br />
            <span className="text-brand-accent">unexpectedly wrong.</span>
          </h1>

          <p className="mt-5 max-w-md text-sm leading-7 text-text-secondary sm:text-base">
            An unexpected error occurred while loading this page. Our team has been notified. You can try refreshing the action or explore active job listings.
          </p>

          {/* Error Digest (if available) */}
          {error?.digest && (
            <p className="mt-2 text-2xs font-mono text-text-muted">
              Reference code: {error.digest}
            </p>
          )}

          {/* Actions */}
          <div className="mt-8 flex flex-wrap items-center gap-4 sm:gap-6">
            <button
              type="button"
              onClick={() => reset()}
              className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-control bg-brand px-5 text-xs font-medium text-text-inverse transition-colors hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
            >
              <RiRestartLine size={15} />
              Try again
            </button>

            <a
              href={SUPPORT_WHATSAPP_GROUP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-control bg-brand-soft px-5 text-xs font-semibold text-brand transition-colors hover:bg-brand-soft-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
            >
              <RiWhatsappFill size={15} />
              Report issue
            </a>

            <Link
              href="/jobs"
              className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-control bg-surface-subtle px-5 text-xs font-semibold text-text-primary transition-colors hover:bg-brand-soft-hover hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
            >
              Explore jobs
              <RiArrowRightUpLine size={15} />
            </Link>

            <Link
              href="/"
              className="group inline-flex cursor-pointer items-center gap-1.5 text-sm font-medium text-text-secondary transition-colors hover:text-text-primary"
            >
              <RiArrowLeftLine
                size={16}
                className="transition-transform duration-normal group-hover:-translate-x-1"
              />
              Back to home
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
