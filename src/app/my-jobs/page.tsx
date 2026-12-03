"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import {
  BriefcaseBusiness,
  CalendarDays,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  Mail,
  MapPin,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";
import type { Job } from "@/app/types/job";
import Modal from "@/app/components/Modal";

type StatusFilter = "all" | "published" | "pending" | "archived";

function getJobDisplayStatus(job: Job): {
  key: Exclude<StatusFilter, "all">;
  label: string;
  badgeClass: string;
} {
  if (job.status === "archived") {
    return {
      key: "archived",
      label: "Archived",
      badgeClass: "bg-surface-subtle text-text-muted border border-border-default",
    };
  }
  if (job.status === "draft" || job.requiresReview) {
    return {
      key: "pending",
      label: "Pending Review",
      badgeClass: "bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20",
    };
  }
  return {
    key: "published",
    label: "Published",
    badgeClass: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20",
  };
}

function formatDate(dateStr?: string) {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function MyPostedJobsPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [unauthorized, setUnauthorized] = useState(false);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [jobToDelete, setJobToDelete] = useState<Job | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchMyJobs = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const res = await fetch("/api/jobs/my-posts", { cache: "no-store" });
      if (res.status === 401) {
        setUnauthorized(true);
        setJobs([]);
        return;
      }
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.error || "Unable to load your posted jobs.");
      }
      const data = await res.json();
      setUnauthorized(false);
      setJobs(Array.isArray(data?.jobs) ? data.jobs : []);
    } catch (err) {
      console.error(err);
      toast.error(err instanceof Error ? err.message : "Unable to load your posted jobs.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void fetchMyJobs();
  }, [fetchMyJobs]);

  const counts = useMemo(() => {
    let published = 0;
    let pending = 0;
    let archived = 0;
    for (const job of jobs) {
      const s = getJobDisplayStatus(job).key;
      if (s === "published") published++;
      else if (s === "pending") pending++;
      else archived++;
    }
    return { all: jobs.length, published, pending, archived };
  }, [jobs]);

  const filteredJobs = useMemo(() => {
    if (statusFilter === "all") return jobs;
    return jobs.filter((job) => getJobDisplayStatus(job).key === statusFilter);
  }, [jobs, statusFilter]);

  const handleConfirmDelete = async () => {
    if (!jobToDelete) return;
    setDeleting(true);
    try {
      const res = await fetch("/api/jobs/my-posts", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: jobToDelete.id }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(data?.error || "Could not delete job posting.");
        return;
      }

      setJobs((prev) => prev.filter((j) => j.id !== jobToDelete.id));
      if (selectedJob?.id === jobToDelete.id) {
        setSelectedJob(null);
      }
      toast.success("Job posting deleted.");
      setJobToDelete(null);
    } catch (err) {
      console.error(err);
      toast.error("Something went wrong while deleting the job.");
    } finally {
      setDeleting(false);
    }
  };

  if (!loading && unauthorized) {
    return (
      <div className="min-h-screen bg-surface-base text-text-primary">
        <div className="mx-auto max-w-xl px-4 py-20 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand-soft text-brand">
            <BriefcaseBusiness size={22} />
          </div>
          <h1 className="mt-4 text-xl font-bold text-text-primary">
            Sign in to view your posted jobs
          </h1>
          <p className="mt-2 text-sm text-text-secondary">
            Track moderation status, view listing details, and manage jobs you&apos;ve posted on Zenoway.
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <Link
              href="/login?next=/my-jobs"
              className="inline-flex h-10 items-center justify-center rounded-control bg-brand px-5 text-sm font-semibold text-white transition hover:bg-brand-hover"
            >
              Sign in
            </Link>
            <Link
              href="/jobs"
              className="inline-flex h-10 items-center justify-center rounded-control bg-surface-subtle px-5 text-sm font-semibold text-text-primary transition-colors hover:bg-brand-soft hover:text-brand"
            >
              Browse Jobs
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface-base text-text-primary">
      <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-10 space-y-6">
        {/* Header */}
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
              My Posted Jobs
            </h1>
            <p className="mt-1 text-sm text-text-secondary">
              Track review status, inspect details, and manage your submitted job postings.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void fetchMyJobs(true)}
              disabled={refreshing || loading}
              aria-label="Refresh posted jobs"
              className="inline-flex h-9 w-9 items-center justify-center rounded-control bg-surface-subtle text-text-primary transition-colors hover:bg-brand-soft hover:text-brand disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw size={14} className={refreshing ? "animate-spin text-brand" : ""} />
            </button>

            <Link
              href="/post-job"
              className="inline-flex h-9 items-center gap-1.5 rounded-control bg-brand px-4 text-xs font-semibold text-white transition hover:bg-brand-hover"
            >
              <Plus size={14} />
              <span>Post a Job</span>
            </Link>
          </div>
        </header>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-panel border border-border-default bg-surface-card p-4">
            <p className="text-xs font-medium text-text-muted">Total Posted</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-text-primary">
              {counts.all}
            </p>
          </div>
          <div className="rounded-panel border border-border-default bg-surface-card p-4">
            <p className="text-xs font-medium text-text-muted">Published</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
              {counts.published}
            </p>
          </div>
          <div className="rounded-panel border border-border-default bg-surface-card p-4">
            <p className="text-xs font-medium text-text-muted">Pending Review</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-amber-600 dark:text-amber-400">
              {counts.pending}
            </p>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex flex-wrap items-center gap-2 border-b border-border-default pb-3">
          {(
            [
              { key: "all", label: `All (${counts.all})` },
              { key: "published", label: `Published (${counts.published})` },
              { key: "pending", label: `Pending Review (${counts.pending})` },
              { key: "archived", label: `Archived (${counts.archived})` },
            ] as const
          ).map((tab) => {
            const active = statusFilter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                className={`rounded-control px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  active
                    ? "bg-brand text-white"
                    : "bg-surface-card border border-border-default text-text-secondary hover:text-text-primary"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Job List */}
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="animate-pulse rounded-panel bg-surface-card p-5 ring-1 ring-surface-muted"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-2.5 flex-1">
                    <div className="h-5 w-48 rounded-control bg-surface-muted" />
                    <div className="h-3.5 w-64 max-w-full rounded-control bg-surface-subtle" />
                  </div>
                  <div className="h-6 w-24 rounded-pill bg-surface-subtle" />
                </div>
                <div className="mt-4 flex gap-3">
                  <div className="h-3.5 w-20 rounded-control bg-surface-subtle" />
                  <div className="h-3.5 w-24 rounded-control bg-surface-subtle" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredJobs.length === 0 ? (
          <div className="rounded-panel border border-border-default bg-surface-card p-12 text-center">
            <BriefcaseBusiness size={28} className="mx-auto text-text-muted" />
            <h2 className="mt-3 text-base font-semibold text-text-primary">
              {jobs.length === 0 ? "No jobs posted yet" : "No jobs in this status"}
            </h2>
            <p className="mt-1 text-xs text-text-muted">
              {jobs.length === 0
                ? "Submit your first job opening and track its approval status here."
                : "Try switching to another status tab to see your other postings."}
            </p>
            {jobs.length === 0 && (
              <Link
                href="/post-job"
                className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-control bg-brand px-4 text-xs font-semibold text-white transition hover:bg-brand-hover"
              >
                <Plus size={14} />
                <span>Post a Job</span>
              </Link>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {filteredJobs.map((job) => {
              const statusInfo = getJobDisplayStatus(job);
              return (
                <div
                  key={job.id}
                  className="rounded-panel border border-border-default bg-surface-card p-5 transition hover:border-border-strong"
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-bold text-text-primary truncate">
                          {job.title}
                        </h2>
                        <span
                          className={`inline-flex items-center gap-1 rounded-pill px-2.5 py-0.5 text-3xs font-bold uppercase tracking-wider ${statusInfo.badgeClass}`}
                        >
                          {statusInfo.key === "published" ? (
                            <CheckCircle2 size={11} />
                          ) : (
                            <Clock size={11} />
                          )}
                          {statusInfo.label}
                        </span>
                      </div>

                      <p className="text-xs font-medium text-text-secondary">
                        {job.company}
                      </p>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-text-muted">
                        <span className="inline-flex items-center gap-1">
                          <MapPin size={13} />
                          {job.location || "—"}
                        </span>
                        {job.workMode && (
                          <span>• {job.workMode}</span>
                        )}
                        {job.salary && (
                          <span>• {job.salary}</span>
                        )}
                        <span className="inline-flex items-center gap-1">
                          <CalendarDays size={13} />
                          Posted {formatDate(job.postedDate)}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Eye size={13} />
                          {(job.views || 0).toLocaleString()} views
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setSelectedJob(job)}
                        className="inline-flex h-8 items-center gap-1.5 rounded-control bg-surface-subtle px-3 text-xs font-semibold text-text-primary transition-colors hover:bg-brand-soft hover:text-brand cursor-pointer"
                      >
                        Details
                      </button>

                      {statusInfo.key === "published" && (
                        <Link
                          href={`/jobs/${job.id}`}
                          target="_blank"
                          className="inline-flex h-8 items-center gap-1 rounded-control bg-surface-subtle px-3 text-xs font-semibold text-text-primary transition-colors hover:bg-brand-soft hover:text-brand"
                        >
                          <span>View Live</span>
                          <ExternalLink size={12} />
                        </Link>
                      )}

                      <button
                        type="button"
                        onClick={() => setJobToDelete(job)}
                        aria-label={`Delete ${job.title}`}
                        className="inline-flex h-8 items-center gap-1 rounded-control border border-rose-500/20 bg-rose-500/5 px-3 text-xs font-semibold text-rose-600 transition hover:bg-rose-500/10 dark:text-rose-400 cursor-pointer"
                      >
                        <Trash2 size={13} />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Job Details Modal */}
      <Modal
        isOpen={Boolean(selectedJob)}
        onClose={() => setSelectedJob(null)}
        title={selectedJob ? selectedJob.title : "Job Details"}
        maxWidth="lg"
      >
        {selectedJob && (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-3">
              <div>
                <p className="font-semibold text-text-primary">{selectedJob.company}</p>
                <p className="text-xs text-text-muted">
                  {selectedJob.location} {selectedJob.workMode ? `• ${selectedJob.workMode}` : ""}
                </p>
              </div>
              <span
                className={`inline-flex items-center gap-1 rounded-pill px-2.5 py-0.5 text-3xs font-bold uppercase tracking-wider ${
                  getJobDisplayStatus(selectedJob).badgeClass
                }`}
              >
                {getJobDisplayStatus(selectedJob).label}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
              <div className="rounded-control border border-border-subtle bg-surface-subtle p-3">
                <p className="text-text-muted">Experience</p>
                <p className="mt-0.5 font-semibold text-text-primary">
                  {selectedJob.experience || "Not specified"}
                </p>
              </div>
              <div className="rounded-control border border-border-subtle bg-surface-subtle p-3">
                <p className="text-text-muted">Salary</p>
                <p className="mt-0.5 font-semibold text-text-primary">
                  {selectedJob.salary || "Not Disclosed"}
                </p>
              </div>
              <div className="rounded-control border border-border-subtle bg-surface-subtle p-3">
                <p className="text-text-muted">Application Email</p>
                <p className="mt-0.5 font-semibold text-text-primary inline-flex items-center gap-1.5">
                  <Mail size={12} className="text-text-muted" />
                  {selectedJob.mail || "—"}
                </p>
              </div>
              <div className="rounded-control border border-border-subtle bg-surface-subtle p-3">
                <p className="text-text-muted">Posted Date</p>
                <p className="mt-0.5 font-semibold text-text-primary">
                  {formatDate(selectedJob.postedDate)}
                </p>
              </div>
            </div>

            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-text-muted mb-1.5">
                Description
              </p>
              <div className="max-h-72 overflow-y-auto rounded-control border border-border-subtle bg-surface-subtle p-3 text-xs leading-relaxed text-text-secondary whitespace-pre-wrap">
                {selectedJob.description}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-border-subtle pt-3">
              <button
                type="button"
                onClick={() => {
                  const target = selectedJob;
                  setSelectedJob(null);
                  setJobToDelete(target);
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-control border border-rose-500/20 bg-rose-500/5 px-3.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-500/10 cursor-pointer"
              >
                <Trash2 size={13} />
                <span>Delete Job</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedJob(null)}
                className="inline-flex h-9 items-center rounded-control bg-brand px-4 text-xs font-semibold text-white transition hover:bg-brand-hover cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={Boolean(jobToDelete)}
        onClose={() => {
          if (!deleting) setJobToDelete(null);
        }}
        title="Delete Job Posting"
        maxWidth="sm"
      >
        <div className="space-y-4">
          <p className="text-sm text-text-secondary">
            Are you sure you want to permanently delete{" "}
            <span className="font-semibold text-text-primary">
              {jobToDelete?.title}
            </span>
            ? This action cannot be undone.
          </p>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              disabled={deleting}
              onClick={() => setJobToDelete(null)}
              className="inline-flex h-9 items-center rounded-control bg-surface-subtle px-4 text-xs font-semibold text-text-primary transition-colors hover:bg-brand-soft hover:text-brand disabled:opacity-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={() => void handleConfirmDelete()}
              className="inline-flex h-9 items-center gap-1.5 rounded-control bg-rose-600 px-4 text-xs font-semibold text-white transition hover:bg-rose-700 disabled:opacity-50 cursor-pointer"
            >
              <Trash2 size={13} />
              <span>{deleting ? "Deleting..." : "Delete"}</span>
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
