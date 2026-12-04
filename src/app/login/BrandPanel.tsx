"use client";

import Link from "next/link";
import { RiArrowRightUpLine, RiCompass3Fill, RiLeafFill } from "react-icons/ri";

export default function BrandPanel() {
  return (
    <aside className="relative hidden min-h-0 overflow-hidden border-r border-text-primary/[0.06] bg-surface-subtle p-8 text-text-primary dark:border-white/[0.06] lg:flex lg:flex-col lg:justify-between lg:p-10 xl:p-12">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-28 top-1/4 h-80 w-80 rounded-full border border-text-primary/[0.08] dark:border-white/[0.08]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-12 top-[30%] h-48 w-48 rounded-full border border-brand/20"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-[-8rem] left-[-6rem] h-72 w-72 rounded-full bg-brand-soft"
      />

      <Link
        href="/"
        aria-label="Zenoway home"
        className="relative z-10 inline-flex w-fit items-center gap-2.5 text-xl font-semibold tracking-tight text-text-primary"
      >
        <span className="flex h-9 w-9 items-center justify-center rounded-control bg-surface-card text-brand shadow-subtle ring-1 ring-text-primary/[0.08] dark:ring-white/[0.08]">
          <RiLeafFill size={19} />
        </span>
        zenoway
      </Link>

      <div className="relative z-10 my-10 max-w-lg">
        <p className="mb-5 inline-flex items-center gap-2 text-2xs font-semibold uppercase tracking-[0.22em] text-brand">
          <span className="h-px w-6 bg-brand" />
          Your next chapter
        </p>
        <h2 className="max-w-lg text-4xl font-semibold leading-[1.08] tracking-[-0.055em] text-text-primary xl:text-5xl">
          Find work that
          <br />
          fits your life.
        </h2>
        <p className="mt-5 max-w-sm text-base-compact leading-7 text-text-secondary">
          Discover meaningful opportunities and take the next step in your
          career, on your terms.
        </p>

        <div className="mt-9 inline-flex items-center gap-3 border-t border-text-primary/[0.08] pt-5 text-sm font-medium text-text-primary dark:border-white/[0.08]">
          <span className="flex h-10 w-10 items-center justify-center rounded-control bg-surface-card text-brand shadow-subtle ring-1 ring-text-primary/[0.08] dark:ring-white/[0.08]">
            <RiCompass3Fill size={19} />
          </span>
          A clearer path to your next opportunity
          <RiArrowRightUpLine size={16} className="text-brand" />
        </div>
      </div>

      <p className="relative z-10 text-xs text-text-muted">
        Make your next move count.
      </p>
    </aside>
  );
}
