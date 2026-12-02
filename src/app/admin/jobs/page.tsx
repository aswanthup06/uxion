"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import JobTable from "../comp/JobTable";
import TableSkeleton from "@/app/components/TableSkeleton";
import JobPosterModal from "../comp/JobPosterModal";
import { isJobArchived, isJobPending } from "../comp/jobTableHelpers";
import { Job } from "../../types/job";
import toast from "react-hot-toast";
import {
  AlertCircle,
  ArrowUpRight,
  BriefcaseBusiness,
  CheckCircle2,
  Clock3,
  ImageDown,
  Plus,
  RefreshCw,
} from "lucide-react";

type UnlockMap = Record<string, { count: number; earningsInr: number }>;

export default function JobListPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [unlocksByJob, setUnlocksByJob] = useState<UnlockMap>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [posterJob, setPosterJob] = useState<Job | null>(null);
  const [pendingDeleteJob, setPendingDeleteJob] = useState<Job | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [approvingId, setApprovingId] = useState<string | null>(null);

  const loadJobs = useCallback(async () => {
    setRefreshing(true);
    setError(null);

    try {
      const [res, unlocksRes] = await Promise.all([
        fetch("/api/jobs?status=all", { cache: "no-store" }),
        fetch("/api/admin/unlocks", { cache: "no-store" }).catch(() => null),
      ]);
      if (!res.ok) throw new Error("Failed to fetch jobs");

      const data: Job[] = await res.json();
      setJobs(Array.isArray(data) ? data : []);
      if (unlocksRes && unlocksRes.ok) {
        const uData = await unlocksRes.json().catch(() => ({}));
        if (uData?.unlocksByJob) setUnlocksByJob(uData.unlocksByJob);
      }
    } catch (err) {
      console.error(err);
      setError("Failed to load job listings. Please try again.");
      toast.error("Failed to load jobs.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let ignore = false;
    async function fetchJobs() {
      try {
        const [res, unlocksRes] = await Promise.all([
          fetch("/api/jobs?status=all", { cache: "no-store" }),
          fetch("/api/admin/unlocks", { cache: "no-store" }).catch(() => null),
        ]);
        if (!res.ok) throw new Error("Failed to fetch jobs");

        const data: Job[] = await res.json();
        if (!ignore) {
          setJobs(Array.isArray(data) ? data : []);
          setError(null);
        }
        if (!ignore && unlocksRes && unlocksRes.ok) {
          const uData = await unlocksRes.json().catch(() => ({}));
          if (uData?.unlocksByJob) setUnlocksByJob(uData.unlocksByJob);
        }
      } catch (err) {
        console.error(err);
        if (!ignore) {
          setError("Failed to load job listings. Please try again.");
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    }
    void fetchJobs();
    return () => {
      ignore = true;
    };
  }, []);

  const kpi = useMemo(() => {
    let published = 0;
    let pending = 0;
    let totalViews = 0;
    let totalUnlocks = 0;

    for (const job of jobs) {
      if (isJobPending(job)) pending++;
      else if (!isJobArchived(job)) published++;
      totalViews += typeof job.views === "number" ? job.views : 0;
      totalUnlocks += unlocksByJob[job.id]?.count ?? 0;
    }

    return {
      total: jobs.length,
      published,
      pending,
      totalViews,
      totalUnlocks,
    };
  }, [jobs, unlocksByJob]);

  const handleConfirmDelete = async () => {
    if (!pendingDeleteJob) return;
    setDeleting(true);

    try {
      const res = await fetch("/api/jobs", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: pendingDeleteJob.id }),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => null);
        toast.error(
          `Delete failed: ${errorData?.message || errorData?.error || "Unknown error"}`,
        );
        return;
      }

      setJobs((previous) =>
        previous.filter((job) => String(job.id) !== String(pendingDeleteJob.id)),
      );
      setPendingDeleteJob(null);
      toast.success("Job deleted successfully.");
    } catch (err) {
      console.error(err);
      toast.error("Something went wrong while deleting the job.");
    } finally {
      setDeleting(false);
    }
  };

  const handleApprove = async (job: Job) => {
    setApprovingId(job.id);
    try {
      const res = await fetch("/api/jobs", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: job.id, action: "approve" }),
      });
      if (!res.ok) {
        const errorData = await res.json().catch(() => null);
        toast.error(
          errorData?.message || errorData?.error || "Failed to approve job.",
        );
        return;
      }

      const data = await res.json().catch(() => null);
      const updatedJob = data?.job as Job | undefined;
      setJobs((prev) =>
        prev.map((item) =>
          item.id === job.id
            ? {
                ...item,
                ...(updatedJob || {}),
                status: "published",
                requiresReview: false,
              }
            : item,
        ),
      );
      toast.success(`"${job.title}" approved and published.`);
    } catch (err) {
      console.error(err);
      toast.error("Something went wrong while approving the job.");
    } finally {
      setApprovingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-surface-base text-text-primary">
      <div className="mx-auto w-full max-w-[1360px] space-y-6 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        {/* Header */}
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2">
              <span className="flex h-2 w-2 rounded-full bg-brand animate-pulse" />
              <span className="text-2xs font-bold uppercase tracking-wider text-brand">
                Admin Console
              </span>
              <span className="text-text-muted">•</span>
              <span className="text-xs text-text-muted">Job Management</span>
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
              Manage Jobs
            </h1>

            <p className="mt-1 text-sm text-text-secondary">
              Review submissions, monitor performance, and manage job listings.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void loadJobs()}
              disabled={refreshing || loading}
              aria-label="Refresh job listings"
              className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-control bg-surface-card px-3.5 text-xs font-semibold text-text-secondary ring-1 ring-surface-muted transition-all duration-150 hover:bg-surface-subtle/60 hover:text-brand hover:ring-brand/40 active:scale-[0.98] disabled:opacity-50"
            >
              <RefreshCw
                size={14}
                className={refreshing ? "animate-spin text-brand" : ""}
              />
              <span>{refreshing ? "Refreshing..." : "Refresh"}</span>
            </button>

            <a
              href="/job-posters"
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex h-9 items-center justify-center gap-1.5 rounded-control bg-surface-card px-3.5 text-xs font-semibold text-text-primary ring-1 ring-surface-muted transition-all duration-150 hover:bg-surface-subtle/60 hover:text-brand hover:ring-brand/40 active:scale-[0.98]"
            >
              <ImageDown size={14} className="text-brand" />
              <span>Job Posters</span>
              <ArrowUpRight size={13} className="text-text-muted transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-brand" />
            </a>

            <Link
              href="/admin/jobs/add"
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-control bg-brand px-4 text-xs font-semibold text-text-inverse transition-all duration-150 hover:bg-brand-hover hover:shadow-card-hover active:scale-[0.98]"
            >
              <Plus size={14} />
              <span>Add Job</span>
            </Link>
          </div>
        </header>

        {/* KPI Summary Strip */}
        <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-panel bg-surface-card p-4 ring-1 ring-surface-muted transition-all duration-150 hover:ring-brand/30 hover:shadow-card">
            <div className="flex items-center justify-between gap-2">
              <span className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
                Total Jobs
              </span>
              <BriefcaseBusiness size={15} className="text-brand" />
            </div>
            <p className="mt-2 text-2xl font-bold tabular-nums text-text-primary">
              {loading ? "—" : kpi.total.toLocaleString("en-IN")}
            </p>
          </div>

          <div className="rounded-panel bg-surface-card p-4 ring-1 ring-surface-muted transition-all duration-150 hover:ring-brand/30 hover:shadow-card">
            <div className="flex items-center justify-between gap-2">
              <span className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
                Published
              </span>
              <CheckCircle2 size={15} className="text-brand" />
            </div>
            <p className="mt-2 text-2xl font-bold tabular-nums text-brand">
              {loading ? "—" : kpi.published.toLocaleString("en-IN")}
            </p>
          </div>

          <div className="rounded-panel bg-surface-card p-4 ring-1 ring-surface-muted transition-all duration-150 hover:ring-brand/30 hover:shadow-card">
            <div className="flex items-center justify-between gap-2">
              <span className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
                Pending Review
              </span>
              <Clock3 size={15} className="text-status-warning" />
            </div>
            <p className="mt-2 text-2xl font-bold tabular-nums text-text-primary">
              {loading ? "—" : kpi.pending.toLocaleString("en-IN")}
            </p>
          </div>

          <Link
            href="/admin/unlocks"
            className="group rounded-panel bg-surface-card p-4 ring-1 ring-surface-muted transition-all duration-150 hover:-translate-y-0.5 hover:ring-brand/45 hover:shadow-card-hover"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
                Total Unlocks
              </span>
              <ArrowUpRight
                size={15}
                className="text-text-muted transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-brand"
              />
            </div>
            <div className="mt-2 flex items-baseline justify-between gap-2">
              <p className="text-2xl font-bold tabular-nums text-text-primary">
                {loading ? "—" : kpi.totalUnlocks.toLocaleString("en-IN")}
              </p>
              {!loading && (
                <span className="text-3xs text-text-muted tabular-nums">
                  {kpi.totalViews.toLocaleString("en-IN")} views
                </span>
              )}
            </div>
          </Link>
        </section>

        {/* Job table / states */}
        <section>
          {loading ? (
            <div className="overflow-hidden rounded-panel bg-surface-card ring-1 ring-surface-muted">
              <TableSkeleton rows={6} showHeader />
            </div>
          ) : error ? (
            <div className="rounded-panel bg-surface-card p-10 text-center ring-1 ring-surface-muted">
              <AlertCircle className="mx-auto mb-2 h-6 w-6 text-status-error" />
              <p className="text-sm font-semibold text-status-error">{error}</p>
              <button
                type="button"
                onClick={() => void loadJobs()}
                className="mt-4 inline-flex h-9 cursor-pointer items-center rounded-control bg-brand px-4 text-xs font-semibold text-text-inverse transition hover:bg-brand-hover"
              >
                Try Again
              </button>
            </div>
          ) : jobs.length > 0 ? (
            <JobTable
              jobs={jobs}
              onDelete={(job) => setPendingDeleteJob(job)}
              onApprove={handleApprove}
              approvingId={approvingId}
              onViewPoster={(job) => setPosterJob(job)}
              unlocksByJob={unlocksByJob}
            />
          ) : (
            <div className="rounded-panel bg-surface-card py-16 text-center ring-1 ring-surface-muted">
              <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-control bg-brand-soft text-brand">
                <BriefcaseBusiness size={20} strokeWidth={1.7} />
              </span>

              <h2 className="mt-4 text-base font-semibold text-text-primary">
                No job listings yet
              </h2>

              <p className="mx-auto mt-2 max-w-sm text-xs leading-5 text-text-muted">
                Your job postings will appear here once you add your first
                listing.
              </p>

              <Link
                href="/admin/jobs/add"
                className="mt-5 inline-flex h-9 items-center gap-1.5 rounded-control bg-brand px-4 text-xs font-semibold text-text-inverse transition hover:bg-brand-hover"
              >
                <Plus size={14} />
                <span>Add your first job</span>
              </Link>
            </div>
          )}
        </section>
      </div>

      {/* Delete Confirmation Modal */}
      {pendingDeleteJob && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-job-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
        >
          <div className="w-full max-w-md rounded-modal bg-surface-card p-6 shadow-modal ring-1 ring-surface-muted">
            <h2
              id="delete-job-title"
              className="text-base font-semibold text-text-primary"
            >
              Delete job listing?
            </h2>
            <p className="mt-2 text-xs leading-5 text-text-secondary">
              This will permanently remove{" "}
              <span className="font-semibold text-text-primary">
                {pendingDeleteJob.title}
              </span>
              {pendingDeleteJob.company ? ` at ${pendingDeleteJob.company}` : ""}.
              This action cannot be undone.
            </p>
            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setPendingDeleteJob(null)}
                className="inline-flex h-9 cursor-pointer items-center rounded-control bg-surface-subtle px-3.5 text-xs font-semibold text-text-secondary transition hover:text-text-primary disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleConfirmDelete()}
                className="inline-flex h-9 cursor-pointer items-center rounded-control bg-status-error px-4 text-xs font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
              >
                {deleting ? "Deleting..." : "Delete Job"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Admin Job Poster Modal */}
      <JobPosterModal
        job={posterJob}
        isOpen={Boolean(posterJob)}
        onClose={() => setPosterJob(null)}
      />
    </div>
  );
}
