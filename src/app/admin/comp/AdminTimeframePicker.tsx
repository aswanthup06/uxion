"use client";

import { useEffect, useRef, useState } from "react";
import { RiArrowDownSLine, RiCalendar2Fill, RiCheckLine } from "react-icons/ri";

export type AdminTimeframe =
  | "today"
  | "yesterday"
  | "7days"
  | "30days"
  | "this_month"
  | "all";

export const ADMIN_TIMEFRAME_OPTIONS: ReadonlyArray<{
  value: AdminTimeframe;
  label: string;
}> = [
  { value: "today", label: "Today" },
  { value: "yesterday", label: "Yesterday" },
  { value: "7days", label: "Last 7 days" },
  { value: "30days", label: "Last 30 days" },
  { value: "this_month", label: "This month" },
  { value: "all", label: "All time" },
];

export function parseAdminDate(value?: string): Date | null {
  if (!value) return null;

  const input = value.trim();

  // Support DD/MM/YYYY and DD-MM-YYYY.
  const dmy = input.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (dmy) {
    const day = Number(dmy[1]);
    const month = Number(dmy[2]);
    const year = Number(dmy[3]);
    const date = new Date(year, month - 1, day);
    if (
      date.getFullYear() !== year ||
      date.getMonth() !== month - 1 ||
      date.getDate() !== day
    ) {
      return null;
    }
    return date;
  }

  // Parse date-only ISO values locally to avoid timezone shifts.
  const iso = input.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (iso) {
    const year = Number(iso[1]);
    const month = Number(iso[2]);
    const day = Number(iso[3]);
    const date = new Date(year, month - 1, day);
    if (
      date.getFullYear() !== year ||
      date.getMonth() !== month - 1 ||
      date.getDate() !== day
    ) {
      return null;
    }
    return date;
  }

  const date = new Date(input);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function isDateInAdminTimeframe(
  value: string | undefined,
  timeframe: AdminTimeframe,
  now: Date = new Date(),
): boolean {
  if (timeframe === "all") return true;

  const date = parseAdminDate(value);
  if (!date) return false;

  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  );
  const startOfYesterday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() - 1,
  );
  const itemDay = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
  );

  const diffDays = Math.round(
    (startOfToday.getTime() - itemDay.getTime()) / (24 * 60 * 60 * 1000),
  );

  switch (timeframe) {
    case "today":
      return itemDay.getTime() === startOfToday.getTime();
    case "yesterday":
      return itemDay.getTime() === startOfYesterday.getTime();
    case "7days":
      return diffDays >= 0 && diffDays < 7;
    case "30days":
      return diffDays >= 0 && diffDays < 30;
    case "this_month":
      return (
        date.getFullYear() === now.getFullYear() &&
        date.getMonth() === now.getMonth()
      );
    default:
      return true;
  }
}

export function countByAdminTimeframe<T>(
  items: readonly T[],
  getDate: (item: T) => string | undefined,
): Record<AdminTimeframe, number> {
  const now = new Date();
  const counts: Record<AdminTimeframe, number> = {
    today: 0,
    yesterday: 0,
    "7days": 0,
    "30days": 0,
    this_month: 0,
    all: items.length,
  };

  for (const item of items) {
    const dateValue = getDate(item);
    if (isDateInAdminTimeframe(dateValue, "today", now)) counts.today++;
    if (isDateInAdminTimeframe(dateValue, "yesterday", now)) counts.yesterday++;
    if (isDateInAdminTimeframe(dateValue, "7days", now)) counts["7days"]++;
    if (isDateInAdminTimeframe(dateValue, "30days", now)) counts["30days"]++;
    if (isDateInAdminTimeframe(dateValue, "this_month", now)) counts.this_month++;
  }

  return counts;
}

export interface AdminTimeframePickerProps {
  value: AdminTimeframe;
  onChange: (value: AdminTimeframe) => void;
  counts: Record<AdminTimeframe, number>;
  heading?: string;
  ariaLabel?: string;
}

/**
 * Shared dashboard-style period range selector for top-level admin pages.
 */
export default function AdminTimeframePicker({
  value,
  onChange,
  counts,
  heading = "Filter Activity",
  ariaLabel = "Select time period",
}: AdminTimeframePickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("keydown", handleKeyDown);
      return () => {
        document.removeEventListener("mousedown", handleClickOutside);
        document.removeEventListener("keydown", handleKeyDown);
      };
    }
  }, [isOpen]);

  const activeLabel =
    ADMIN_TIMEFRAME_OPTIONS.find((opt) => opt.value === value)?.label ||
    "Today";

  return (
    <div
      className="relative inline-block self-start text-left sm:self-auto"
      ref={dropdownRef}
    >
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        className={`inline-flex h-9 cursor-pointer items-center gap-2 rounded-control px-3.5 text-xs font-semibold transition ${
          isOpen
            ? "bg-brand-soft text-brand"
            : "bg-surface-card text-text-secondary hover:bg-surface-subtle hover:text-text-primary"
        }`}
      >
        <RiCalendar2Fill size={14} className="shrink-0 text-brand" />
        <span className="font-normal text-text-muted">Range:</span>
        <span className="font-semibold text-text-primary">{activeLabel}</span>
        <span className="text-2xs font-medium text-text-muted tabular-nums">
          ({counts[value]})
        </span>
        <RiArrowDownSLine
          size={14}
          className={`text-text-muted transition-transform duration-200 ${
            isOpen ? "rotate-180 text-brand" : ""
          }`}
        />
      </button>

      {isOpen && (
        <div
          role="listbox"
          aria-label={ariaLabel}
          className="absolute right-0 top-full z-40 mt-1.5 w-52 rounded-panel bg-surface-card p-1.5 shadow-modal"
        >
          <div className="px-2.5 py-1.5 text-3xs font-bold uppercase tracking-wider text-text-muted">
            {heading}
          </div>
          <div className="space-y-0.5">
            {ADMIN_TIMEFRAME_OPTIONS.map((opt) => {
              const isSelected = value === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    onChange(opt.value);
                    setIsOpen(false);
                  }}
                  className={`flex w-full cursor-pointer items-center justify-between rounded-control px-2.5 py-2 text-xs transition ${
                    isSelected
                      ? "bg-brand-soft font-semibold text-brand"
                      : "text-text-secondary hover:bg-surface-subtle hover:text-text-primary"
                  }`}
                >
                  <span className="flex items-center gap-1.5">
                    <span>{opt.label}</span>
                    <span className="text-2xs text-text-muted">
                      ({counts[opt.value]})
                    </span>
                  </span>
                  {isSelected && (
                    <RiCheckLine size={14} className="shrink-0 text-brand" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
