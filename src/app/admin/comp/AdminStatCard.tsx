import type { ComponentType, ReactNode } from "react";
import Link from "next/link";
import { RiArrowRightSLine } from "react-icons/ri";

export interface AdminStatCardProps {
  label: string;
  value: number | string;
  subtext: ReactNode;
  icon: ComponentType<{ size?: number; className?: string }>;
  loading: boolean;
  href?: string;
  valueClassName?: string;
}

/**
 * Shared KPI stat card used across top-level admin console pages.
 */
export default function AdminStatCard({
  label,
  value,
  subtext,
  icon: Icon,
  loading,
  href,
  valueClassName = "text-text-primary",
}: AdminStatCardProps) {
  const content = (
    <div
      className={`group relative flex h-full flex-col justify-between rounded-panel bg-surface-card p-5 transition-all duration-150 ${
        href
          ? "hover:-translate-y-0.5 hover:bg-brand-soft/35"
          : ""
      }`}
    >
      <div>
        <div className="flex items-center justify-between gap-3">
          <span className="text-2xs font-semibold uppercase tracking-wider text-text-secondary">
            {label}
          </span>
          <Icon size={15} className="shrink-0 text-brand" />
        </div>

        {loading ? (
          <div className="mt-4 h-8 w-24 animate-pulse rounded-control bg-surface-subtle" />
        ) : (
          <div className="mt-2.5 flex items-baseline gap-2">
            <span
              className={`text-3xl font-extrabold tracking-tight tabular-nums ${valueClassName}`}
            >
              {typeof value === "number" ? value.toLocaleString("en-IN") : value}
            </span>
          </div>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 pt-2 text-xs text-text-muted">
        <div className="truncate">{subtext}</div>
        {href && (
          <RiArrowRightSLine
            size={14}
            className="shrink-0 text-text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-brand"
          />
        )}
      </div>
    </div>
  );

  if (href) {
    return (
      <Link
        href={href}
        className="block h-full rounded-panel focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
      >
        {content}
      </Link>
    );
  }

  return content;
}
