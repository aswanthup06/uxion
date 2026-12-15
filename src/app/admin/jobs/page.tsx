"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { ADMIN_SWR_KEYS, revalidateAdminJobs } from "@/lib/admin/swr";
import JobTable from "../comp/JobTable";
import TableSkeleton from "@/app/components/TableSkeleton";
import AdminStatCard from "../comp/AdminStatCard";
import AdminTimeframePicker, {
  type AdminTimeframe,
  countByAdminTimeframe,
  isDateInAdminTimeframe,
} from "../comp/AdminTimeframePicker";
import JobPosterModal from "../comp/JobPosterModal";
import { isJobArchived, isJobPending } from "../comp/jobTableHelpers";
import { Job } from "../../types/job";
import toast from "react-hot-toast";
import {
  RiAddLine,
  RiArrowRightUpLine,
  RiBriefcase2Fill,
  RiCheckboxCircleFill,
  RiErrorWarningFill,
  RiImageAddFill,
  RiLockUnlockFill,
  RiTimeFill,
} from "react-icons/ri";

type UnlockMap = Record<string, { count: number; earningsInr: number }>;

export default function JobListPage() {
  const [timeframe, setTimeframe] = useState<AdminTimeframe>("today");
  const [posterJob, setPosterJob] = useState<Job | null>(null);
  const [pendingDeleteJob, setPendingDeleteJob] = useState<Job | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [approvingId, setApprovingId] = useState<string | null>(null);

  const {
    data: jobsData,
    error: jobsError,
    isLoading: jobsLoading,
    mutate: mutateJobs,
  } = useSWR<Job[]>(ADMIN_SWR_KEYS.jobsAll);

  const { data: unlocksData } = useSWR<{
    unlocksByJob?: UnlockMap;
  }>(ADMIN_SWR_KEYS.unlocks);

  const jobs = useMemo(
    () => (Array.isArray(jobsData) ? jobsData : []),
    [jobsData],
  );
  const unlocksByJob = useMemo(
    () => unlocksData?.unlocksByJob || {},
    [unlocksData],
  );
  const loading = jobsLoading && jobsData === undefined;
  const error = jobsError
    ? "Failed to load job listings. Please try again."
    : null;

  const timeframeCounts = useMemo(
    () => countByAdminTimeframe(jobs, (job) => job.postedDate),
    [jobs],
  );

  const periodJobs = useMemo(
    () =>
      timeframe === "all"
        ? jobs
        : jobs.filter((job) => isDateInAdminTimeframe(job.postedDate, timeframe)),
    [jobs, timeframe],
  );

  const kpi = useMemo(() => {
    let published = 0;
    let pending = 0;
    let totalViews = 0;
    let totalUnlocks = 0;

    for (const job of periodJobs) {
      if (isJobPending(job)) pending++;
      else if (!isJobArchived(job)) published++;
      totalViews += typeof job.views === "number" ? job.views : 0;
      totalUnlocks += unlocksByJob[job.id]?.count ?? 0;
    }

    return {
      total: periodJobs.length,
      published,
      pending,
      totalViews,
      totalUnlocks,
    };
  }, [periodJobs, unlocksByJob]);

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

      const deletedId = pendingDeleteJob.id;
      await mutateJobs(
        (previous) =>
          (previous || []).filter((job) => String(job.id) !== String(deletedId)),
        { revalidate: false },
      );
      setPendingDeleteJob(null);
      toast.success("Job deleted successfully.");
      void revalidateAdminJobs(deletedId);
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
      await mutateJobs(
        (prev) =>
          (prev || []).map((item) =>
            item.id === job.id
              ? {
                  ...item,
                  ...(updatedJob || {}),
                  status: "published",
                  requiresReview: false,
                }
              : item,
          ),
        { revalidate: false },
      );
      toast.success(`"${job.title}" approved and published.`);
      void revalidateAdminJobs(job.id);
    } catch (err) {
      console.error(err);
      toast.error("Something went wrong while approving the job.");
    } finally {
      setApprovingId(null);
    }
  };

  return (
    <div className="flex-1 bg-surface-base text-text-primary">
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
            <AdminTimeframePicker
              value={timeframe}
              onChange={setTimeframe}
              counts={timeframeCounts}
              heading="Filter Listings"
              ariaLabel="Select job listing period"
            />

            <a
              href="/job-posters"
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex h-9 items-center justify-center gap-1.5 rounded-control bg-surface-subtle px-3.5 text-xs font-semibold text-text-primary transition-colors duration-150 hover:bg-brand-soft hover:text-brand active:scale-[0.98]"
            >
              <RiImageAddFill size={14} className="text-brand" />
              <span>Job Posters</span>
              <RiArrowRightUpLine size={13} className="text-text-muted transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-brand" />
            </a>

            <Link
              href="/admin/jobs/add"
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-control bg-brand px-4 text-xs font-semibold text-text-inverse transition-all duration-150 hover:bg-brand-hover hover:shadow-card-hover active:scale-[0.98]"
            >
              <RiAddLine size={14} />
              <span>Add Job</span>
            </Link>
          </div>
        </header>

        {/* KPI Summary Strip */}
        <section aria-label="Job metrics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <AdminStatCard
            label="Total Jobs"
            value={kpi.total}
            subtext={
              timeframe === "all"
                ? "All listings in system"
                : `All-time: ${jobs.length.toLocaleString("en-IN")}`
            }
            icon={RiBriefcase2Fill}
            loading={loading}
          />

          <AdminStatCard
            label="Published"
            value={kpi.published}
            subtext="Live on job board"
            icon={RiCheckboxCircleFill}
            loading={loading}
            valueClassName="text-brand"
          />

          <AdminStatCard
            label="Pending Review"
            value={kpi.pending}
            subtext="Awaiting admin review"
            icon={RiTimeFill}
            loading={loading}
            href={kpi.pending > 0 ? "/admin/submissions" : undefined}
          />

          <AdminStatCard
            label="Total Unlocks"
            value={kpi.totalUnlocks}
            subtext={`Views: ${kpi.totalViews.toLocaleString("en-IN")}`}
            icon={RiLockUnlockFill}
            loading={loading}
            href="/admin/unlocks"
          />
        </section>

        {/* Job table / states */}
        <section>
          {loading ? (
            <div className="overflow-hidden rounded-panel bg-surface-card">
              <TableSkeleton rows={6} showHeader />
            </div>
          ) : error ? (
            <div className="rounded-panel bg-surface-card p-10 text-center">
              <RiErrorWarningFill className="mx-auto mb-2 h-6 w-6 text-status-error" />
              <p className="text-sm font-semibold text-status-error">{error}</p>
              <button
                type="button"
                onClick={() => void mutateJobs()}
                className="mt-4 inline-flex h-9 cursor-pointer items-center rounded-control bg-brand px-4 text-xs font-semibold text-text-inverse transition hover:bg-brand-hover"
              >
                Try Again
              </button>
            </div>
          ) : periodJobs.length > 0 ? (
            <JobTable
              jobs={periodJobs}
              onDelete={(job) => setPendingDeleteJob(job)}
              onApprove={handleApprove}
              approvingId={approvingId}
              onViewPoster={(job) => setPosterJob(job)}
              unlocksByJob={unlocksByJob}
            />
          ) : (
            <div className="rounded-panel bg-surface-card py-16 text-center">
              <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-control bg-brand-soft text-brand">
                <RiBriefcase2Fill size={18} />
              </span>

              <h2 className="mt-4 text-base font-semibold text-text-primary">
                {jobs.length > 0 ? "No jobs in selected period" : "No job listings yet"}
              </h2>

              <p className="mx-auto mt-2 max-w-sm text-xs leading-5 text-text-muted">
                {jobs.length > 0
                  ? "No job listings were posted in this time range. Try switching Range to All time or add a new listing."
                  : "Your job postings will appear here once you add your first listing."}
              </p>

              <Link
                href="/admin/jobs/add"
                className="mt-5 inline-flex h-9 items-center gap-1.5 rounded-control bg-brand px-4 text-xs font-semibold text-text-inverse transition hover:bg-brand-hover"
              >
                <RiAddLine size={14} />
                <span>{jobs.length > 0 ? "Add Job" : "Add your first job"}</span>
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
          <div className="w-full max-w-md rounded-modal bg-surface-card p-6 shadow-modal">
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
                className="inline-flex h-9 cursor-pointer items-center rounded-control bg-surface-subtle px-3.5 text-xs font-semibold text-text-primary transition-colors hover:bg-brand-soft hover:text-brand disabled:opacity-50"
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
