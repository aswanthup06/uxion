"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  BriefcaseBusiness,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronRight,
  Eye,
  ImageDown,
  MapPin,
  Pencil,
  Plus,
  Search,
  AlertCircle,
  Unlock,
  Users,
  ExternalLink,
} from "lucide-react";
import TableSkeleton from "@/app/components/TableSkeleton";
import RowActionMenu from "./comp/RowActionMenu";

type Job = {
  id: string;
  title: string;
  company: string;
  location: string;
  postedDate: string;
  views?: number;
  emailCopyCount?: number;
};

type Candidate = {
  id: string;
  email?: string;
  full_name?: string | null;
  created_at?: string;
};

type AdminUnlockItem = {
  id?: string;
  userId?: string;
  userName?: string | null;
  userEmail?: string | null;
  jobId: string;
  jobTitle?: string;
  jobCompany?: string;
  amountInr: number;
  unlockType: "paid" | "free" | "referral_balance";
  createdAt: string;
};

type UnlocksByJob = Record<string, { count: number; earningsInr: number }>;

function parseDate(value?: string): Date | null {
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

function formatDate(value?: string) {
  const date = parseDate(value);

  if (!date) return "Date unavailable";

  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

type Timeframe =
  | "today"
  | "yesterday"
  | "7days"
  | "30days"
  | "this_month"
  | "all";

const TIMEFRAME_OPTIONS: { value: Timeframe; label: string; shortLabel: string }[] = [
  { value: "today", label: "Today", shortLabel: "Today" },
  { value: "yesterday", label: "Yesterday", shortLabel: "Yest" },
  { value: "7days", label: "Last 7 days", shortLabel: "7D" },
  { value: "30days", label: "Last 30 days", shortLabel: "30D" },
  { value: "this_month", label: "This month", shortLabel: "Month" },
  { value: "all", label: "All time", shortLabel: "All" },
];

function isDateInTimeframe(
  value: string | undefined,
  timeframe: Timeframe,
  now: Date = new Date()
): boolean {
  if (timeframe === "all") return true;

  const date = parseDate(value);
  if (!date) return false;

  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  );
  const startOfYesterday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() - 1
  );
  const jobDay = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate()
  );

  const diffDays = Math.round(
    (startOfToday.getTime() - jobDay.getTime()) / (24 * 60 * 60 * 1000)
  );

  switch (timeframe) {
    case "today":
      return jobDay.getTime() === startOfToday.getTime();
    case "yesterday":
      return jobDay.getTime() === startOfYesterday.getTime();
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

function isJob(value: unknown): value is Job {
  if (!value || typeof value !== "object") return false;

  const job = value as Record<string, unknown>;

  return (
    typeof job.id === "string" &&
    typeof job.title === "string" &&
    typeof job.company === "string" &&
    typeof job.location === "string" &&
    typeof job.postedDate === "string"
  );
}

function formatDateTimeShort(value?: string) {
  const date = parseDate(value);
  if (!date) return "—";
  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function StatCard({
  label,
  value,
  subtext,
  icon: Icon,
  loading,
  href,
}: {
  label: string;
  value: number | string;
  subtext: React.ReactNode;
  icon: React.ComponentType<{ size?: number; className?: string; strokeWidth?: number }>;
  loading: boolean;
  href?: string;
}) {
  const content = (
    <div
      className={`group relative flex h-full flex-col justify-between rounded-panel bg-surface-card p-5 ring-1 ring-surface-muted transition-all duration-150 ${
        href
          ? "hover:-translate-y-0.5 hover:ring-brand/45 hover:shadow-card-hover"
          : "hover:ring-brand/30 hover:shadow-card"
      }`}
    >
      <div>
        <div className="flex items-center justify-between gap-3">
          <span className="text-2xs font-semibold uppercase tracking-wider text-text-secondary">
            {label}
          </span>
          <Icon
            size={16}
            strokeWidth={1.8}
            className="shrink-0 text-brand"
          />
        </div>

        {loading ? (
          <div className="mt-4 h-8 w-24 animate-pulse rounded-control bg-surface-subtle" />
        ) : (
          <div className="mt-2.5 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold tracking-tight text-text-primary tabular-nums">
              {typeof value === "number" ? value.toLocaleString("en-IN") : value}
            </span>
          </div>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-surface-muted pt-3 text-xs text-text-muted">
        <div className="truncate">{subtext}</div>
        {href && (
          <ChevronRight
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

export default function AdminDashboard() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [unlocks, setUnlocks] = useState<AdminUnlockItem[]>([]);
  const [unlocksByJob, setUnlocksByJob] = useState<UnlocksByJob>({});
  const [pendingCount, setPendingCount] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [retryKey, setRetryKey] = useState(0);
  const [timeframe, setTimeframe] = useState<Timeframe>("today");
  const [showAllPeriodJobs, setShowAllPeriodJobs] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsDropdownOpen(false);
      }
    }
    if (isDropdownOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("keydown", handleKeyDown);
      return () => {
        document.removeEventListener("mousedown", handleClickOutside);
        document.removeEventListener("keydown", handleKeyDown);
      };
    }
  }, [isDropdownOpen]);

  useEffect(() => {
    const controller = new AbortController();
    async function fetchDashboardData() {
      try {
        const [response, pendingResponse, candidatesResponse, unlocksResponse] = await Promise.all([
          fetch("/api/jobs", { cache: "no-store", signal: controller.signal }),
          fetch("/api/jobs?status=pending", { cache: "no-store", signal: controller.signal }).catch(() => null),
          fetch("/api/admin/candidates", { cache: "no-store", signal: controller.signal }).catch(() => null),
          fetch("/api/admin/unlocks", { cache: "no-store", signal: controller.signal }).catch(() => null),
        ]);

        if (!response.ok) {
          throw new Error("Unable to load jobs. Please try again.");
        }

        const data: unknown = await response.json();

        if (!Array.isArray(data)) {
          throw new Error("The jobs API returned an unexpected response.");
        }

        if (pendingResponse && pendingResponse.ok) {
          const pendingData = await pendingResponse.json().catch(() => []);
          setPendingCount(Array.isArray(pendingData) ? pendingData.length : 0);
        }

        if (candidatesResponse && candidatesResponse.ok) {
          const cData = await candidatesResponse.json().catch(() => ({}));
          if (Array.isArray(cData?.candidates)) {
            setCandidates(cData.candidates);
          }
        }

        if (unlocksResponse && unlocksResponse.ok) {
          const uData = await unlocksResponse.json().catch(() => ({}));
          if (Array.isArray(uData?.unlocks)) {
            setUnlocks(uData.unlocks);
          }
          if (uData?.unlocksByJob && typeof uData.unlocksByJob === "object") {
            setUnlocksByJob(uData.unlocksByJob);
          }
        }

        const validJobs = data.filter(isJob);

        validJobs.sort((a, b) => {
          const dateA = parseDate(a.postedDate)?.getTime() ?? 0;
          const dateB = parseDate(b.postedDate)?.getTime() ?? 0;
          return dateB - dateA;
        });

        setJobs(validJobs);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;

        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong while loading dashboard data."
        );
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void fetchDashboardData();
    return () => controller.abort();
  }, [retryKey]);

  const periodData = useMemo(() => {
    const periodJobs =
      timeframe === "all"
        ? jobs
        : jobs.filter((job) => isDateInTimeframe(job.postedDate, timeframe));
    const periodCandidates =
      timeframe === "all"
        ? candidates
        : candidates.filter((c) => isDateInTimeframe(c.created_at, timeframe));
    const periodUnlocks =
      timeframe === "all"
        ? unlocks
        : unlocks.filter((u) => isDateInTimeframe(u.createdAt, timeframe));

    const totalViews = jobs.reduce(
      (sum, j) => sum + (typeof j.views === "number" ? j.views : 0),
      0
    );
    const periodViews = periodJobs.reduce(
      (sum, j) => sum + (typeof j.views === "number" ? j.views : 0),
      0
    );

    const totalEarningsInr = unlocks.reduce(
      (sum, u) => sum + (typeof u.amountInr === "number" ? u.amountInr : 0),
      0
    );
    const periodEarningsInr = periodUnlocks.reduce(
      (sum, u) => sum + (typeof u.amountInr === "number" ? u.amountInr : 0),
      0
    );

    return {
      periodJobs,
      periodCandidates,
      periodUnlocks,
      periodJobsCount: periodJobs.length,
      totalJobsCount: jobs.length,
      periodCandidatesCount: periodCandidates.length,
      totalCandidatesCount: candidates.length,
      periodViews,
      totalViews,
      periodUnlocksCount: periodUnlocks.length,
      totalUnlocksCount: unlocks.length,
      periodEarningsInr,
      totalEarningsInr,
    };
  }, [jobs, candidates, unlocks, timeframe]);

  const timeframeCounts = useMemo<Record<Timeframe, number>>(() => {
    const now = new Date();
    const counts: Record<Timeframe, number> = {
      today: 0,
      yesterday: 0,
      "7days": 0,
      "30days": 0,
      this_month: 0,
      all: jobs.length,
    };

    const startOfToday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate()
    );
    const startOfYesterday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() - 1
    );

    for (const job of jobs) {
      const date = parseDate(job.postedDate);
      if (!date) continue;

      const jobDay = new Date(
        date.getFullYear(),
        date.getMonth(),
        date.getDate()
      );
      const diffDays = Math.round(
        (startOfToday.getTime() - jobDay.getTime()) / (24 * 60 * 60 * 1000)
      );

      if (jobDay.getTime() === startOfToday.getTime()) {
        counts.today++;
      }
      if (jobDay.getTime() === startOfYesterday.getTime()) {
        counts.yesterday++;
      }
      if (diffDays >= 0 && diffDays < 7) {
        counts["7days"]++;
      }
      if (diffDays >= 0 && diffDays < 30) {
        counts["30days"]++;
      }
      if (
        date.getFullYear() === now.getFullYear() &&
        date.getMonth() === now.getMonth()
      ) {
        counts.this_month++;
      }
    }

    return counts;
  }, [jobs]);

  const filteredJobs = useMemo(() => {
    let result = periodData.periodJobs;

    const query = search.trim().toLowerCase();
    if (query) {
      result = result.filter((job) =>
        [job.title, job.company, job.location].some((value) =>
          value.toLowerCase().includes(query)
        )
      );
    }

    return result;
  }, [periodData.periodJobs, search]);

  const activeTimeframeLabel =
    TIMEFRAME_OPTIONS.find((o) => o.value === timeframe)?.label || "Today";
  const visibleJobs = showAllPeriodJobs
    ? filteredJobs
    : filteredJobs.slice(0, 10);

  return (
    <div className="min-h-screen bg-surface-base text-text-primary">
      <div className="mx-auto w-full max-w-[1360px] space-y-6 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        {/* Top Header + Common Period Selector */}
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2">
              <span className="flex h-2 w-2 rounded-full bg-brand animate-pulse" />
              <span className="text-2xs font-bold uppercase tracking-wider text-brand">
                Admin Console
              </span>
              <span className="text-text-muted">•</span>
              <span className="text-xs text-text-muted">Overview</span>
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
              Dashboard Overview
            </h1>

            <p className="mt-1 text-sm text-text-secondary">
              Monitor jobs, candidate signups, impressions, and unlocks across your selected period.
            </p>
          </div>

          {/* Common Range Picker controlling the entire overview */}
          <div className="relative inline-block self-start text-left sm:self-auto" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setIsDropdownOpen((prev) => !prev)}
              aria-expanded={isDropdownOpen}
              aria-haspopup="listbox"
              className={`inline-flex h-9 cursor-pointer items-center gap-2 rounded-control bg-surface-card px-3.5 text-xs font-semibold ring-1 transition ${
                isDropdownOpen
                  ? "ring-2 ring-brand/45 text-text-primary"
                  : "ring-surface-muted text-text-secondary hover:text-text-primary"
              }`}
            >
              <CalendarDays size={14} className="shrink-0 text-brand" />
              <span className="font-normal text-text-muted">Range:</span>
              <span className="font-semibold text-text-primary">
                {activeTimeframeLabel}
              </span>
              <span className="rounded-control bg-surface-subtle px-1.5 py-0.5 text-3xs font-semibold text-text-muted">
                {timeframeCounts[timeframe]}
              </span>
              <ChevronDown
                size={14}
                className={`text-text-muted transition-transform duration-200 ${
                  isDropdownOpen ? "rotate-180 text-brand" : ""
                }`}
              />
            </button>

            {isDropdownOpen && (
              <div
                role="listbox"
                aria-label="Select dashboard period"
                className="absolute right-0 top-full z-40 mt-1.5 w-52 rounded-panel bg-surface-card p-1.5 shadow-modal ring-1 ring-surface-muted"
              >
                <div className="px-2.5 py-1.5 text-3xs font-bold uppercase tracking-wider text-text-muted">
                  Filter All Activity
                </div>
                <div className="space-y-0.5">
                  {TIMEFRAME_OPTIONS.map((opt) => {
                    const isSelected = timeframe === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => {
                          setTimeframe(opt.value);
                          setShowAllPeriodJobs(false);
                          setIsDropdownOpen(false);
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
                            ({timeframeCounts[opt.value]})
                          </span>
                        </span>
                        {isSelected && <Check size={14} className="shrink-0 text-brand" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </header>

        {/* Error state */}
        {error && (
          <div
            role="alert"
            className="flex flex-col gap-3 rounded-card border border-status-error-border bg-status-error-bg p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-3">
              <AlertCircle
                size={19}
                className="mt-0.5 shrink-0 text-status-error"
              />
              <div>
                <p className="text-sm font-semibold text-text-primary">
                  Could not load dashboard data
                </p>
                <p className="mt-0.5 text-xs text-status-error">{error}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setRetryKey((key) => key + 1)}
              className="self-start text-xs font-bold text-status-error underline underline-offset-4"
            >
              Retry
            </button>
          </div>
        )}

        {/* Pending Submissions Alert Banner */}
        {pendingCount > 0 && (
          <div className="flex flex-col items-start justify-between gap-3 rounded-card border border-status-warning-border bg-status-warning-bg p-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-control bg-status-warning/15 text-status-warning">
                <AlertCircle size={17} />
              </span>
              <div>
                <p className="text-sm font-semibold text-text-primary">
                  {pendingCount === 1
                    ? "1 public job listing requires admin review"
                    : `${pendingCount} public job listings require admin review`}
                </p>
                <p className="text-xs text-text-secondary">
                  Public postings submitted via the portal must be approved before appearing live.
                </p>
              </div>
            </div>
            <Link
              href="/admin/submissions"
              className="inline-flex h-8 items-center gap-1.5 rounded-control bg-amber-600 px-3.5 text-xs font-semibold text-white shadow-2xs hover:bg-amber-700 transition"
            >
              <span>Review now</span>
              <ArrowUpRight size={13} />
            </Link>
          </div>
        )}

        {/* Key Metrics Section */}
        <section aria-label="Key metrics">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {/* 1. Jobs */}
            <StatCard
              label="Jobs"
              value={timeframe === "all" ? periodData.totalJobsCount : periodData.periodJobsCount}
              subtext={
                timeframe === "all"
                  ? "All published listings"
                  : `All-time: ${periodData.totalJobsCount.toLocaleString("en-IN")}`
              }
              icon={BriefcaseBusiness}
              loading={loading}
              href="/admin/jobs"
            />

            {/* 2. Candidates */}
            <StatCard
              label="Candidates"
              value={
                timeframe === "all"
                  ? periodData.totalCandidatesCount
                  : periodData.periodCandidatesCount
              }
              subtext={
                timeframe === "all"
                  ? "Registered candidate profiles"
                  : `All-time: ${periodData.totalCandidatesCount.toLocaleString("en-IN")}`
              }
              icon={Users}
              loading={loading}
              href="/admin/candidates"
            />

            {/* 3. Views */}
            <StatCard
              label="Job Views"
              value={timeframe === "all" ? periodData.totalViews : periodData.periodViews}
              subtext={
                timeframe === "all"
                  ? "Cumulative impressions"
                  : `All-time: ${periodData.totalViews.toLocaleString("en-IN")}`
              }
              icon={Eye}
              loading={loading}
            />

            {/* 4. Unlocks & Earnings */}
            <StatCard
              label="Unlocks"
              value={
                timeframe === "all"
                  ? periodData.totalUnlocksCount
                  : periodData.periodUnlocksCount
              }
              subtext={
                <span>
                  Net:{" "}
                  <strong className="font-semibold text-text-primary">
                    ₹
                    {(timeframe === "all"
                      ? periodData.totalEarningsInr
                      : periodData.periodEarningsInr
                    ).toLocaleString("en-IN")}
                  </strong>
                  {timeframe !== "all" &&
                    ` · All: ${periodData.totalUnlocksCount.toLocaleString("en-IN")}`}
                </span>
              }
              icon={Unlock}
              loading={loading}
              href="/admin/unlocks"
            />
          </div>
        </section>

        {/* Main Job Listings Card */}
        <section
          id="job-listings-section"
          className="overflow-hidden rounded-panel bg-surface-card ring-1 ring-surface-muted"
        >
          {/* Card Top Toolbar */}
          <div className="flex flex-col justify-between gap-4 border-b border-surface-muted bg-surface-card p-5 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-control bg-brand-soft font-semibold text-brand">
                <BriefcaseBusiness size={17} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-semibold text-text-primary">
                    Job Listings
                  </h3>
                  <span className="text-xs font-medium text-text-muted">
                    · {filteredJobs.length} {filteredJobs.length === 1 ? "job" : "jobs"}
                    {timeframe !== "all" ? ` · ${activeTimeframeLabel}` : ""}
                  </span>
                </div>
                <p className="text-xs text-text-muted">
                  {timeframe === "all"
                    ? "Search, inspect performance, and update published listings."
                    : `Showing listings published ${activeTimeframeLabel.toLowerCase()}.`}
                </p>
              </div>
            </div>

            {/* Search & Full view */}
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative min-w-[220px] flex-1 sm:flex-none">
                <Search
                  size={15}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted"
                />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search role, company, city..."
                  className="h-9 w-full rounded-control bg-surface-subtle pl-9 pr-3 text-xs text-text-primary placeholder:text-text-muted outline-none ring-1 ring-surface-muted transition focus:bg-surface-card focus:ring-2 focus:ring-brand/40"
                />
              </div>

              <Link
                href="/admin/jobs"
                className="group inline-flex h-9 items-center gap-1.5 rounded-control bg-surface-card px-3 text-xs font-semibold text-text-secondary ring-1 ring-surface-muted transition-all duration-150 hover:bg-surface-subtle/60 hover:text-brand hover:ring-brand/40 active:scale-[0.98]"
              >
                <span>Full view</span>
                <ArrowUpRight size={13} className="transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </Link>
            </div>
          </div>

          {/* Table / Content */}
          <div>
            {loading ? (
              <TableSkeleton rows={5} />
            ) : error ? (
              <div className="py-12 text-center text-sm text-text-muted">
                Job listings are unavailable until the request succeeds.
              </div>
            ) : filteredJobs.length === 0 ? (
              <div className="py-14 text-center">
                <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-control bg-brand-soft text-brand">
                  {search ? <Search size={20} /> : <BriefcaseBusiness size={20} />}
                </div>

                <h3 className="mt-4 text-sm font-semibold text-text-primary">
                  {search
                    ? "No matching jobs found"
                    : timeframe === "all"
                      ? "No jobs posted yet"
                      : `No jobs published ${activeTimeframeLabel.toLowerCase()}`}
                </h3>

                <p className="mx-auto mt-1 max-w-sm text-xs leading-5 text-text-muted">
                  {search
                    ? "Try adjusting your search keywords or changing the range above."
                    : timeframe === "all"
                      ? "Your job listings will appear here when you add your first job."
                      : "Switch the range above to All time to view older published listings."}
                </p>

                {timeframe !== "all" && !search && (
                  <button
                    type="button"
                    onClick={() => setTimeframe("all")}
                    className="mt-3 inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-brand hover:underline"
                  >
                    Show all-time listings
                  </button>
                )}

                {!search && timeframe === "all" && (
                  <Link
                    href="/admin/jobs/add"
                    className="mt-4 inline-flex items-center gap-1.5 rounded-control bg-brand px-3.5 py-2 text-xs font-semibold text-text-inverse hover:bg-brand-hover"
                  >
                    <Plus size={14} />
                    <span>Add your first job</span>
                  </Link>
                )}
              </div>
            ) : (
              <>
                {/* Desktop Table */}
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full text-left">
                    <thead className="border-b border-surface-muted bg-surface-subtle/60 text-2xs font-semibold uppercase tracking-wider text-text-muted">
                      <tr>
                        <th className="py-3.5 pl-6 pr-4">Role &amp; Company</th>
                        <th className="px-4 py-3.5">Location</th>
                        <th className="px-4 py-3.5">Date Posted</th>
                        <th className="px-4 py-3.5 text-center">Views</th>
                        <th className="px-4 py-3.5 text-center">Unlocks</th>
                        <th className="py-3.5 pl-4 pr-6 text-right">Actions</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-surface-muted/70">
                      {visibleJobs.map((job, idx) => {
                        const unlockCount = unlocksByJob[job.id]?.count || 0;
                        const unlockEarningsInr = unlocksByJob[job.id]?.earningsInr || 0;

                        return (
                          <tr
                            key={job.id}
                            className="admin-table-row group"
                          >
                            {/* Role & Company */}
                            <td className="py-4 pl-6 pr-4">
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <Link
                                    href={`/admin/jobs/${job.id}`}
                                    className="max-w-[320px] lg:max-w-md truncate text-sm font-semibold text-text-primary transition-colors duration-150 group-hover:text-brand"
                                  >
                                    {job.title}
                                  </Link>
                                  {idx === 0 && !search && (
                                    <span className="shrink-0 text-3xs font-semibold uppercase tracking-wider text-brand">
                                      Latest
                                    </span>
                                  )}
                                </div>
                                <p className="mt-0.5 truncate text-xs text-text-muted">
                                  {job.company}
                                </p>
                              </div>
                            </td>

                            {/* Location */}
                            <td className="whitespace-nowrap px-4 py-4 text-xs text-text-secondary">
                              <span className="inline-flex items-center gap-1.5">
                                <MapPin size={13} className="shrink-0 text-text-muted" />
                                <span className="max-w-[160px] truncate">
                                  {job.location || "—"}
                                </span>
                              </span>
                            </td>

                            {/* Date Posted */}
                            <td className="whitespace-nowrap px-4 py-4 text-xs text-text-secondary">
                              <span className="inline-flex items-center gap-1.5">
                                <CalendarDays size={13} className="shrink-0 text-text-muted" />
                                {formatDate(job.postedDate)}
                              </span>
                            </td>

                            {/* Views */}
                            <td className="whitespace-nowrap px-4 py-4 text-center">
                              <span
                                title="Page views"
                                className="inline-flex items-center justify-center gap-1 text-xs font-medium tabular-nums text-text-secondary"
                              >
                                <Eye size={12} className="text-text-muted" />
                                {(job.views || 0).toLocaleString()}
                              </span>
                            </td>

                            {/* Unlocks */}
                            <td className="whitespace-nowrap px-4 py-4 text-center">
                              <span
                                title={`Contact unlocks (₹${unlockEarningsInr.toLocaleString("en-IN")})`}
                                className={`text-xs tabular-nums ${
                                  unlockCount > 0
                                    ? "font-semibold text-text-primary"
                                    : "text-text-muted"
                                }`}
                              >
                                {unlockCount.toLocaleString()}
                              </span>
                            </td>

                            {/* Actions */}
                            <td className="whitespace-nowrap py-4 pl-4 pr-6 text-right">
                              <RowActionMenu
                                menuLabel={`Actions for ${job.title}`}
                                primary={{
                                  label: "Edit",
                                  href: `/admin/jobs/${job.id}/edit`,
                                  icon: <Pencil size={12} />,
                                  ariaLabel: `Edit ${job.title}`,
                                }}
                                items={[
                                  {
                                    label: "View details",
                                    href: `/admin/jobs/${job.id}`,
                                    icon: <ExternalLink size={13} />,
                                  },
                                  {
                                    label: "Job Poster",
                                    href: `/job-posters?jobId=${encodeURIComponent(job.id)}`,
                                    external: true,
                                    icon: <ImageDown size={13} className="text-brand" />,
                                  },
                                ]}
                              />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Mobile List View */}
                <div className="divide-y divide-surface-muted/70 md:hidden">
                  {visibleJobs.map((job) => {
                    const unlockCount = unlocksByJob[job.id]?.count || 0;

                    return (
                      <div key={job.id} className="space-y-2.5 p-4">
                        <div>
                          <Link
                            href={`/admin/jobs/${job.id}`}
                            className="break-words text-sm font-semibold text-text-primary transition hover:text-brand"
                          >
                            {job.title}
                          </Link>
                          <p className="mt-0.5 text-xs text-text-muted">
                            {job.company}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-3xs text-text-muted">
                          <span className="inline-flex items-center gap-1">
                            <MapPin size={11} />
                            {job.location || "—"}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <CalendarDays size={11} />
                            {formatDate(job.postedDate)}
                          </span>
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <Eye size={11} /> {(job.views || 0).toLocaleString()} views
                          </span>
                          <span className="tabular-nums">
                            {unlockCount.toLocaleString()} unlocks
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-2 border-t border-surface-muted/60 pt-2.5 text-2xs">
                          <div className="flex items-center gap-3">
                            <a
                              href={`/job-posters?jobId=${encodeURIComponent(job.id)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 font-medium text-text-secondary hover:text-brand"
                            >
                              <ImageDown size={12} className="text-brand" />
                              Poster
                            </a>

                            <Link
                              href={`/admin/jobs/${job.id}/edit`}
                              className="inline-flex items-center gap-1 font-medium text-text-secondary hover:text-brand"
                            >
                              <Pencil size={12} />
                              Edit
                            </Link>
                          </div>

                          <Link
                            href={`/admin/jobs/${job.id}`}
                            className="inline-flex items-center gap-1 font-semibold text-text-primary hover:text-brand"
                          >
                            View <ExternalLink size={11} />
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Card Footer */}
                <div className="flex flex-col gap-2 border-t border-surface-muted bg-surface-card px-6 py-4 text-xs text-text-muted sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-wrap items-center gap-2">
                    <span>
                      Showing {visibleJobs.length} of {filteredJobs.length} matching jobs
                    </span>
                    {filteredJobs.length > 10 && (
                      <button
                        type="button"
                        onClick={() => setShowAllPeriodJobs((prev) => !prev)}
                        className="cursor-pointer font-semibold text-brand hover:underline"
                      >
                        {showAllPeriodJobs ? "Show less" : `Show all ${filteredJobs.length}`}
                      </button>
                    )}
                  </div>

                  <Link
                    href="/admin/jobs"
                    className="inline-flex items-center gap-1 font-semibold text-brand hover:text-brand-hover"
                  >
                    <span>Manage all listings in full view</span>
                    <ChevronRight size={14} />
                  </Link>
                </div>
              </>
            )}
          </div>
        </section>

        {/* Period Activity Breakdown: Candidate Signups & Unlocks */}
        <section
          aria-label="Period activity"
          className="grid grid-cols-1 gap-4 lg:grid-cols-2"
        >
          {/* Candidate Signups in Selected Range */}
          <div className="overflow-hidden rounded-panel bg-surface-card ring-1 ring-surface-muted">
            <div className="flex items-center justify-between border-b border-surface-muted px-5 py-4">
              <div className="flex items-center gap-2.5">
                <span className="grid h-8 w-8 place-items-center rounded-control bg-brand-soft text-brand">
                  <Users size={15} />
                </span>
                <div>
                  <h3 className="text-sm font-semibold text-text-primary">
                    Candidate Signups
                  </h3>
                  <p className="text-2xs text-text-muted">
                    {periodData.periodCandidates.length}{" "}
                    {periodData.periodCandidates.length === 1 ? "signup" : "signups"} ·{" "}
                    {activeTimeframeLabel}
                  </p>
                </div>
              </div>
              <Link
                href="/admin/candidates"
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
              >
                <span>All candidates</span>
                <ArrowUpRight size={13} />
              </Link>
            </div>

            {loading ? (
              <div className="p-5">
                <TableSkeleton rows={3} />
              </div>
            ) : periodData.periodCandidates.length === 0 ? (
              <div className="px-5 py-10 text-center text-xs text-text-muted">
                No candidate signups recorded for {activeTimeframeLabel.toLowerCase()}.
              </div>
            ) : (
              <div className="divide-y divide-surface-muted/70">
                {periodData.periodCandidates.slice(0, 6).map((candidate) => (
                  <Link
                    key={candidate.id}
                    href={`/admin/candidates/${candidate.id}`}
                    className="group flex items-center justify-between gap-3 px-5 py-3 transition-colors duration-150 hover:bg-brand-soft/65"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-text-primary transition-colors group-hover:text-brand">
                        {candidate.full_name?.trim() ||
                          candidate.email ||
                          `Candidate ${candidate.id.slice(0, 8)}`}
                      </p>
                      {candidate.email && candidate.full_name && (
                        <p className="truncate text-3xs text-text-muted">
                          {candidate.email}
                        </p>
                      )}
                    </div>
                    <span className="shrink-0 text-3xs text-text-muted">
                      {formatDateTimeShort(candidate.created_at)}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Unlocks in Selected Range */}
          <div className="overflow-hidden rounded-panel bg-surface-card ring-1 ring-surface-muted">
            <div className="flex items-center justify-between border-b border-surface-muted px-5 py-4">
              <div className="flex items-center gap-2.5">
                <span className="grid h-8 w-8 place-items-center rounded-control bg-brand-soft text-brand">
                  <Unlock size={15} />
                </span>
                <div>
                  <h3 className="text-sm font-semibold text-text-primary">
                    Contact Unlocks
                  </h3>
                  <p className="text-2xs text-text-muted">
                    {periodData.periodUnlocks.length}{" "}
                    {periodData.periodUnlocks.length === 1 ? "unlock" : "unlocks"} ·{" "}
                    {activeTimeframeLabel}
                  </p>
                </div>
              </div>
              <Link
                href="/admin/unlocks"
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
              >
                <span>All unlocks</span>
                <ArrowUpRight size={13} />
              </Link>
            </div>

            {loading ? (
              <div className="p-5">
                <TableSkeleton rows={3} />
              </div>
            ) : periodData.periodUnlocks.length === 0 ? (
              <div className="px-5 py-10 text-center text-xs text-text-muted">
                No contact unlocks recorded for {activeTimeframeLabel.toLowerCase()}.
              </div>
            ) : (
              <div className="divide-y divide-surface-muted/70">
                {periodData.periodUnlocks.slice(0, 6).map((unlock, idx) => (
                  <Link
                    key={unlock.id || `${unlock.jobId}-${unlock.createdAt}-${idx}`}
                    href={`/admin/jobs/${unlock.jobId}`}
                    className="group flex items-center justify-between gap-3 px-5 py-3 transition-colors duration-150 hover:bg-brand-soft/65"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-text-primary transition-colors group-hover:text-brand">
                        {unlock.jobTitle || "Job Listing"}
                      </p>
                      <p className="truncate text-3xs text-text-muted">
                        {unlock.userName || unlock.userEmail || "Candidate"} ·{" "}
                        {unlock.unlockType === "paid"
                          ? `₹${unlock.amountInr}`
                          : unlock.unlockType === "referral_balance"
                            ? "Referral balance"
                            : "Free"}
                      </p>
                    </div>
                    <span className="shrink-0 text-3xs text-text-muted">
                      {formatDateTimeShort(unlock.createdAt)}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Footer */}
        <footer className="pt-2 pb-6 text-center text-xs text-text-muted">
          Zenoway Admin Console • Internal Management Workbench
        </footer>
      </div>
    </div>
  );
}
