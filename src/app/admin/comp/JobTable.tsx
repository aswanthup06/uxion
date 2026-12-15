"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Job } from "../../types/job";
import SelectMenu from "@/app/components/SelectMenu";
import JobRow from "./JobRow";
import {
  formatJobDate,
  isJobArchived,
  isJobPending,
  parseJobDate,
} from "./jobTableHelpers";
import {
  RiAddLine,
  RiArrowLeftSLine,
  RiArrowRightSLine,
  RiBriefcase2Fill,
  RiCalendar2Fill,
  RiCheckboxCircleFill,
  RiCloseLine,
  RiDeleteBin6Fill,
  RiExternalLinkLine,
  RiEyeFill,
  RiImageAddFill,
  RiMapPin2Fill,
  RiPencilFill,
  RiSearchLine,
} from "react-icons/ri";

type Props = {
  jobs: Job[];
  onDelete: (job: Job) => void;
  onApprove?: (job: Job) => void;
  approvingId?: string | null;
  onViewPoster?: (job: Job) => void;
  unlocksByJob?: Record<string, { count: number; earningsInr: number }>;
};

type StatusTab = "all" | "published" | "pending" | "archived";
type SortOption = "newest" | "most_views" | "most_unlocks" | "title_asc";

const PAGE_SIZE = 20;

export default function JobTable({
  jobs,
  onDelete,
  onApprove,
  approvingId,
  onViewPoster,
  unlocksByJob,
}: Props) {
  const [search, setSearch] = useState("");
  const [statusTab, setStatusTab] = useState<StatusTab>("all");
  const [sortBy, setSortBy] = useState<SortOption>("newest");
  const [page, setPage] = useState(1);

  const statusCounts = useMemo(() => {
    let published = 0;
    let pending = 0;
    let archived = 0;
    for (const job of jobs) {
      if (isJobPending(job)) pending++;
      else if (isJobArchived(job)) archived++;
      else published++;
    }
    return {
      all: jobs.length,
      published,
      pending,
      archived,
    };
  }, [jobs]);

  const filteredJobs = useMemo(() => {
    let result = jobs.filter((job) => {
      if (statusTab === "pending" && !isJobPending(job)) return false;
      if (statusTab === "archived" && !isJobArchived(job)) return false;
      if (statusTab === "published" && (isJobPending(job) || isJobArchived(job))) {
        return false;
      }
      return true;
    });

    const query = search.trim().toLowerCase();
    if (query) {
      result = result.filter((job) =>
        [job.title, job.company, job.location, job.experience, job.uploadedBy].some(
          (val) => String(val ?? "").toLowerCase().includes(query),
        ),
      );
    }

    return [...result].sort((a, b) => {
      if (sortBy === "most_views") {
        const diff = (b.views || 0) - (a.views || 0);
        if (diff !== 0) return diff;
      } else if (sortBy === "most_unlocks") {
        const unlocksA = unlocksByJob?.[a.id]?.count ?? 0;
        const unlocksB = unlocksByJob?.[b.id]?.count ?? 0;
        if (unlocksB !== unlocksA) return unlocksB - unlocksA;
      } else if (sortBy === "title_asc") {
        return (a.title || "").localeCompare(b.title || "");
      }

      const dateA = parseJobDate(a.postedDate)?.getTime() ?? 0;
      const dateB = parseJobDate(b.postedDate)?.getTime() ?? 0;
      return dateB - dateA;
    });
  }, [jobs, search, statusTab, sortBy, unlocksByJob]);

  const totalPages = Math.max(1, Math.ceil(filteredJobs.length / PAGE_SIZE));

  const currentFilterKey = `${search}-${statusTab}-${sortBy}`;
  const [prevFilterKey, setPrevFilterKey] = useState(currentFilterKey);
  if (currentFilterKey !== prevFilterKey) {
    setPrevFilterKey(currentFilterKey);
    setPage(1);
  }

  const [prevTotalPages, setPrevTotalPages] = useState(totalPages);
  if (totalPages !== prevTotalPages) {
    setPrevTotalPages(totalPages);
    if (page > totalPages) {
      setPage(Math.max(1, totalPages));
    }
  }

  const startIndex = (page - 1) * PAGE_SIZE;
  const visibleJobs = filteredJobs.slice(startIndex, startIndex + PAGE_SIZE);
  const hasActiveFilter =
    Boolean(search.trim()) || statusTab !== "all";

  return (
    <section className="overflow-hidden rounded-panel bg-surface-card">
      {/* Toolbar */}
      <div className="space-y-3 p-4 sm:p-5">
        <div className="grid gap-3 md:grid-cols-[1.2fr_220px]">
          <div className="relative">
            <RiSearchLine
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted"
            />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search role, company, city, or uploader..."
              className="h-9 w-full rounded-control bg-surface-subtle pl-9 pr-8 text-xs text-text-primary placeholder:text-text-muted outline-none transition focus:bg-surface-card focus:ring-2 focus:ring-brand/40"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer rounded-control p-0.5 text-text-muted hover:text-text-primary"
              >
                <RiCloseLine size={13} />
              </button>
            )}
          </div>

          <SelectMenu
            compact
            searchable={false}
            value={sortBy}
            onChange={(val) => setSortBy(val as SortOption)}
            options={[
              { label: "Sort: Newest first", value: "newest" },
              { label: "Sort: Most views", value: "most_views" },
              { label: "Sort: Most unlocks", value: "most_unlocks" },
              { label: "Sort: Title A–Z", value: "title_asc" },
            ]}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 rounded-control bg-surface-subtle p-1">
            {(
              [
                { id: "all", label: `All (${statusCounts.all})` },
                { id: "published", label: `Published (${statusCounts.published})` },
                { id: "pending", label: `Pending (${statusCounts.pending})` },
                { id: "archived", label: `Archived (${statusCounts.archived})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusTab(tab.id)}
                className={`cursor-pointer rounded-control px-2.5 py-1 text-2xs font-semibold transition-all duration-150 ${
                  statusTab === tab.id
                    ? "bg-surface-card text-brand shadow-subtle"
                    : "text-text-muted hover:bg-surface-card/60 hover:text-text-primary"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <p className="text-xs text-text-muted">
            Showing{" "}
            <span className="font-semibold text-text-primary">
              {filteredJobs.length}
            </span>{" "}
            {filteredJobs.length === 1 ? "job" : "jobs"}
          </p>
        </div>
      </div>

      {/* Table Content */}
      {filteredJobs.length === 0 ? (
        <div className="py-16 text-center">
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-control bg-brand-soft text-brand">
            {search ? <RiSearchLine size={20} /> : <RiBriefcase2Fill size={18} />}
          </div>

          <h3 className="mt-4 text-sm font-semibold text-text-primary">
            {hasActiveFilter ? "No matching jobs found" : "No jobs posted yet"}
          </h3>

          <p className="mx-auto mt-1 max-w-sm text-xs leading-5 text-text-muted">
            {hasActiveFilter
              ? "Try adjusting your search keywords, status tab, or date filter."
              : "Your job listings will appear here when you add your first job."}
          </p>

          {hasActiveFilter ? (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setStatusTab("all");
              }}
              className="mt-3 inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-brand hover:underline"
            >
              Reset filters
            </button>
          ) : (
            <Link
              href="/admin/jobs/add"
              className="mt-4 inline-flex items-center gap-1.5 rounded-control bg-brand px-3.5 py-2 text-xs font-semibold text-text-inverse hover:bg-brand-hover"
            >
              <RiAddLine size={14} />
              <span>Add your first job</span>
            </Link>
          )}
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left">
              <thead className="bg-surface-subtle/60 text-2xs font-semibold uppercase tracking-wider text-text-muted">
                <tr>
                  <th className="py-3.5 pl-6 pr-4">Role &amp; Company</th>
                  <th className="px-4 py-3.5">Location</th>
                  <th className="px-4 py-3.5">Uploaded By</th>
                  <th className="px-4 py-3.5">Date Posted</th>
                  <th className="px-4 py-3.5 text-center">Views</th>
                  <th className="px-4 py-3.5 text-center">Unlocks</th>
                  <th className="py-3.5 pl-4 pr-6 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-surface-muted/70">
                {visibleJobs.map((job, idx) => (
                  <JobRow
                    key={job.id}
                    job={job}
                    onDelete={onDelete}
                    onApprove={onApprove}
                    approving={approvingId === job.id}
                    onViewPoster={onViewPoster}
                    unlockCount={unlocksByJob?.[job.id]?.count ?? 0}
                    isLatest={
                      page === 1 &&
                      idx === 0 &&
                      !hasActiveFilter &&
                      sortBy === "newest"
                    }
                  />
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Card View */}
          <div className="divide-y divide-surface-muted/70 md:hidden">
            {visibleJobs.map((job) => {
              const pending = isJobPending(job);
              const archived = isJobArchived(job);
              const unlockCount = unlocksByJob?.[job.id]?.count ?? 0;

              return (
                <div key={job.id} className="space-y-2.5 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Link
                        href={`/admin/jobs/${job.id}`}
                        className="block truncate text-sm font-semibold text-text-primary hover:text-brand"
                      >
                        {job.title}
                      </Link>
                      <p className="truncate text-xs text-text-muted">
                        {job.company}
                      </p>
                    </div>
                    {pending && (
                      <span className="shrink-0 text-3xs font-semibold uppercase tracking-wider text-status-warning">
                        Pending
                      </span>
                    )}
                    {!pending && archived && (
                      <span className="shrink-0 text-3xs font-semibold uppercase tracking-wider text-text-muted">
                        Archived
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-3xs text-text-muted">
                    <span className="inline-flex items-center gap-1">
                      <RiMapPin2Fill size={11} />
                      {job.location || "—"}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <RiCalendar2Fill size={11} />
                      {formatJobDate(job.postedDate)}
                    </span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <RiEyeFill size={11} />
                      {(job.views || 0).toLocaleString()} views
                    </span>
                    <span className="tabular-nums">
                      {unlockCount.toLocaleString()} unlocks
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 text-2xs">
                    <div className="flex items-center gap-3">
                      {pending && onApprove && (
                        <button
                          type="button"
                          disabled={approvingId === job.id}
                          onClick={() => onApprove(job)}
                          className="inline-flex cursor-pointer items-center gap-1 font-semibold text-brand disabled:opacity-50"
                        >
                          <RiCheckboxCircleFill size={12} />
                          {approvingId === job.id ? "Approving..." : "Approve"}
                        </button>
                      )}
                      {onViewPoster && (
                        <button
                          type="button"
                          onClick={() => onViewPoster(job)}
                          className="inline-flex cursor-pointer items-center gap-1 font-medium text-text-secondary hover:text-brand"
                        >
                          <RiImageAddFill size={12} />
                          Poster
                        </button>
                      )}
                      <Link
                        href={`/admin/jobs/${job.id}/edit`}
                        className="inline-flex items-center gap-1 font-medium text-text-secondary hover:text-brand"
                      >
                        <RiPencilFill size={12} />
                        Edit
                      </Link>
                    </div>

                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => onDelete(job)}
                        aria-label={`Delete ${job.title}`}
                        className="inline-flex cursor-pointer items-center gap-1 font-medium text-text-muted hover:text-status-error"
                      >
                        <RiDeleteBin6Fill size={12} />
                      </button>
                      <Link
                        href={`/admin/jobs/${job.id}`}
                        className="inline-flex items-center gap-1 font-semibold text-text-primary hover:text-brand"
                      >
                        View <RiExternalLinkLine size={11} />
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Pagination */}
          <div className="flex flex-col gap-3 bg-surface-card px-6 py-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-text-muted">
              Showing{" "}
              <span className="font-medium text-text-primary">
                {startIndex + 1}–
                {Math.min(startIndex + PAGE_SIZE, filteredJobs.length)}
              </span>{" "}
              of{" "}
              <span className="font-medium text-text-primary">
                {filteredJobs.length}
              </span>{" "}
              jobs
            </p>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page === 1}
                onClick={() => setPage((current) => current - 1)}
                className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-control bg-surface-subtle px-2.5 text-xs font-semibold text-text-primary transition-colors duration-150 hover:bg-brand-soft hover:text-brand disabled:cursor-not-allowed disabled:opacity-40"
              >
                <RiArrowLeftSLine size={14} />
                <span>Previous</span>
              </button>

              <span className="min-w-16 text-center text-xs tabular-nums text-text-secondary">
                {page} / {totalPages}
              </span>

              <button
                type="button"
                disabled={page === totalPages}
                onClick={() => setPage((current) => current + 1)}
                className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-control bg-surface-subtle px-2.5 text-xs font-semibold text-text-primary transition-colors duration-150 hover:bg-brand-soft hover:text-brand disabled:cursor-not-allowed disabled:opacity-40"
              >
                <span>Next</span>
                <RiArrowRightSLine size={14} />
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
