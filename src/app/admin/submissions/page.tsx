"use client";

import { useState, useCallback, useMemo } from "react";
import Link from "next/link";
import useSWR from "swr";
import { ADMIN_SWR_KEYS, revalidateAdminJobs } from "@/lib/admin/swr";
import toast from "react-hot-toast";
import {
  RiArrowDownSLine,
  RiArrowUpSLine,
  RiBuilding2Fill,
  RiCheckboxCircleFill,
  RiCloseCircleFill,
  RiErrorWarningFill,
  RiGlobalFill,
  RiInboxFill,
  RiMailFill,
  RiMapPin2Fill,
  RiPencilFill,
  RiRefreshLine,
  RiTimeFill,
} from "react-icons/ri";
import type { Job } from "@/app/types/job";
import { Button } from "@/app/components/Button";

function formatDate(iso?: string) {
  if (!iso) return "Date unavailable";
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return iso;
    return d.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}

export default function SubmissionsPage() {
  const [refreshing, setRefreshing] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [actionInProgress, setActionInProgress] = useState<string | null>(null);
  const [pendingRejectJob, setPendingRejectJob] = useState<Job | null>(null);

  const {
    data: submissionsData,
    error: submissionsError,
    isLoading: submissionsLoading,
    mutate: mutateSubmissions,
  } = useSWR<Job[]>(ADMIN_SWR_KEYS.jobsPending);

  const submissions = useMemo(
    () => (Array.isArray(submissionsData) ? submissionsData : []),
    [submissionsData],
  );
  const loading = submissionsLoading && submissionsData === undefined;
  const error = submissionsError
    ? "Failed to load pending submissions. Please try again."
    : null;

  const loadSubmissions = useCallback(async () => {
    setRefreshing(true);
    try {
      await mutateSubmissions();
    } catch (err) {
      console.error(err);
      toast.error("Failed to load pending submissions.");
    } finally {
      setRefreshing(false);
    }
  }, [mutateSubmissions]);

  const handleApprove = async (id: string, title: string) => {
    setActionInProgress(id);
    try {
      const res = await fetch("/api/jobs", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, action: "approve" }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.message || err?.error || "Approval failed");
      }

      await mutateSubmissions(
        (prev) => (prev || []).filter((j) => j.id !== id),
        { revalidate: false },
      );
      toast.success(`"${title}" approved and published live!`);
      void revalidateAdminJobs(id);
    } catch (err) {
      const msg = errorMessage(err, "Error approving job");
      toast.error(msg);
    } finally {
      setActionInProgress(null);
    }
  };

  const handleConfirmReject = async () => {
    if (!pendingRejectJob) return;
    const { id, title } = pendingRejectJob;
    setActionInProgress(id);

    try {
      const res = await fetch("/api/jobs", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, action: "reject" }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.message || err?.error || "Rejection failed");
      }

      await mutateSubmissions(
        (prev) => (prev || []).filter((j) => j.id !== id),
        { revalidate: false },
      );
      setPendingRejectJob(null);
      toast.success(`Submission "${title}" rejected.`);
      void revalidateAdminJobs(id);
    } catch (err) {
      const msg = errorMessage(err, "Error rejecting job");
      toast.error(msg);
    } finally {
      setActionInProgress(null);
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
              <span className="text-xs text-text-muted">Moderation Queue</span>
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
              Public Submissions
            </h1>

            <p className="mt-1 text-sm text-text-secondary">
              Review and approve recruiter postings before they go live.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            {!loading && !error && (
              <span className="text-xs font-medium text-text-muted">
                <span className="font-bold text-text-primary">
                  {submissions.length}
                </span>{" "}
                pending review
              </span>
            )}

            <button
              type="button"
              onClick={() => void loadSubmissions()}
              disabled={refreshing || loading}
              aria-label="Refresh submissions"
              className="inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-control bg-surface-subtle px-3.5 text-xs font-semibold text-text-primary transition-colors duration-150 hover:bg-brand-soft hover:text-brand active:scale-[0.98] disabled:opacity-50"
            >
              <RiRefreshLine
                size={14}
                className={refreshing ? "animate-spin text-brand" : ""}
              />
              <span>{refreshing ? "Refreshing..." : "Refresh"}</span>
            </button>
          </div>
        </header>

        {/* Content Section */}
        <section>
          {loading ? (
            <div className="space-y-4">
              {Array.from({ length: 4 }).map((_, index) => (
                <div
                  key={index}
                  className="animate-pulse rounded-panel bg-surface-card p-5 sm:p-6"
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex-1 space-y-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="h-3 w-28 rounded-control bg-surface-subtle" />
                        <div className="h-3 w-16 rounded-control bg-surface-subtle" />
                        <div className="h-3 w-20 rounded-control bg-surface-subtle" />
                      </div>
                      <div className="h-5 w-2/3 max-w-md rounded-control bg-surface-muted" />
                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        <div className="h-3.5 w-28 rounded-control bg-surface-subtle" />
                        <div className="h-3.5 w-24 rounded-control bg-surface-subtle" />
                        <div className="h-3.5 w-20 rounded-control bg-surface-subtle" />
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <div className="h-8 w-20 rounded-control bg-surface-subtle" />
                      <div className="h-8 w-24 rounded-control bg-surface-muted" />
                      <div className="h-8 w-20 rounded-control bg-surface-subtle" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="rounded-panel bg-surface-card p-10 text-center">
              <RiErrorWarningFill className="mx-auto mb-2 h-6 w-6 text-status-error" />
              <p className="text-sm font-semibold text-status-error">{error}</p>
              <button
                type="button"
                onClick={() => void loadSubmissions()}
                className="mt-4 inline-flex h-9 cursor-pointer items-center rounded-control bg-brand px-4 text-xs font-semibold text-text-inverse transition hover:bg-brand-hover"
              >
                Try Again
              </button>
            </div>
          ) : submissions.length === 0 ? (
            <div className="rounded-panel bg-surface-card py-16 text-center">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-control bg-brand-soft text-brand">
                <RiInboxFill size={22} />
              </span>
              <h2 className="mt-4 text-base font-semibold text-text-primary">
                No pending submissions
              </h2>
              <p className="mx-auto mt-1 max-w-sm text-xs leading-5 text-text-muted">
                All recruiter job postings have been reviewed. New submissions via /post-job will appear here for moderation.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {submissions.map((job) => {
                const isExpanded = expandedId === job.id;
                const isBusy = actionInProgress === job.id;

                return (
                  <div
                    key={job.id}
                    className="overflow-hidden rounded-panel bg-surface-card transition-all duration-150"
                  >
                    <div className="p-5 sm:p-6">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-2xs">
                            <span className="inline-flex items-center gap-1.5 font-semibold text-status-warning">
                              <span className="h-1.5 w-1.5 rounded-full bg-status-warning" />
                              Pending Approval
                            </span>
                            <span className="text-text-muted">·</span>
                            <span className="font-semibold text-brand">
                              {job.workMode || "Onsite"}
                            </span>
                            {job.employmentType && (
                              <>
                                <span className="text-text-muted">·</span>
                                <span className="font-medium text-text-secondary">
                                  {job.employmentType.replace("_", " ")}
                                </span>
                              </>
                            )}
                            <span className="text-text-muted">·</span>
                            <span className="font-medium text-text-secondary">
                              {job.userId ? "User Post" : "Admin Post"}
                            </span>
                            <span className="text-text-muted">·</span>
                            <span className="font-mono text-text-muted">
                              ID: {job.id}
                            </span>
                          </div>

                          <h2 className="mt-2 text-lg font-bold text-text-primary sm:text-xl">
                            <Link
                              href={`/admin/jobs/${job.id}`}
                              className="transition hover:text-brand hover:underline"
                            >
                              {job.title}
                            </Link>
                          </h2>

                          <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-text-secondary">
                            <span className="flex items-center gap-1 font-semibold text-text-primary">
                              <RiBuilding2Fill size={13} className="text-text-secondary" />
                              {job.company}
                            </span>
                            <span className="flex items-center gap-1">
                              <RiMapPin2Fill size={13} className="text-text-secondary" />
                              {job.location}
                            </span>
                            <span className="flex items-center gap-1">
                              <RiTimeFill size={13} className="text-text-secondary" />
                              Submitted {formatDate(job.postedDate)}
                            </span>
                          </div>
                        </div>

                        {/* Moderation Actions */}
                        <div className="flex flex-wrap items-center gap-2 pt-2 sm:pt-0">
                          <Button
                            type="button"
                            variant="primary"
                            size="sm"
                            disabled={isBusy}
                            loading={isBusy}
                            leftIcon={
                              !isBusy ? <RiCheckboxCircleFill size={14} /> : undefined
                            }
                            onClick={() => void handleApprove(job.id, job.title)}
                          >
                            {isBusy ? "Approving..." : "Approve & Publish"}
                          </Button>

                          <Button
                            href={`/admin/jobs/${job.id}/edit`}
                            variant="secondary"
                            size="sm"
                            leftIcon={<RiPencilFill size={13} />}
                          >
                            Edit
                          </Button>

                          <Button
                            type="button"
                            variant="danger"
                            size="sm"
                            disabled={isBusy}
                            leftIcon={<RiCloseCircleFill size={13} />}
                            onClick={() => setPendingRejectJob(job)}
                          >
                            Reject
                          </Button>
                        </div>
                      </div>

                      {/* Recruiter Details Row */}
                      <div className="mt-4 grid grid-cols-1 gap-3 rounded-control bg-surface-subtle/60 p-3.5 text-xs ring-1 ring-surface-muted sm:grid-cols-4">
                        <div>
                          <span className="block text-3xs font-semibold uppercase text-text-muted">
                            Salary / Budget
                          </span>
                          <span className="mt-0.5 block font-semibold text-brand">
                            {job.salary || "Not Disclosed"}
                          </span>
                        </div>

                        <div>
                          <span className="block text-3xs font-semibold uppercase text-text-muted">
                            Experience
                          </span>
                          <span className="mt-0.5 block font-medium text-text-primary">
                            {job.experience || "Fresher"}
                          </span>
                        </div>

                        <div>
                          <span className="block text-3xs font-semibold uppercase text-text-muted">
                            Recruiter Contact
                          </span>
                          {job.mail ? (
                            <a
                              href={`mailto:${job.mail}`}
                              className="mt-0.5 flex items-center gap-1 truncate font-medium text-brand hover:underline"
                            >
                              <RiMailFill size={12} className="shrink-0" />
                              <span className="truncate">{job.mail}</span>
                            </a>
                          ) : (
                            <span className="mt-0.5 block text-text-muted">
                              —
                            </span>
                          )}
                        </div>

                        <div>
                          <span className="block text-3xs font-semibold uppercase text-text-muted">
                            Company Link
                          </span>
                          {job.companyLink ? (
                            <a
                              href={
                                job.companyLink.startsWith("http")
                                  ? job.companyLink
                                  : `https://${job.companyLink}`
                              }
                              target="_blank"
                              rel="noreferrer"
                              className="mt-0.5 flex items-center gap-1 truncate font-medium text-brand hover:underline"
                            >
                              <RiGlobalFill size={12} className="shrink-0" />
                              <span className="truncate">
                                {job.companyLink}
                              </span>
                            </a>
                          ) : (
                            <span className="mt-0.5 block text-text-muted">
                              —
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Description Toggle */}
                      <div className="mt-4 border-t border-surface-muted pt-3">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedId(isExpanded ? null : job.id)
                          }
                          className="flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-text-secondary transition hover:text-text-primary"
                        >
                          <span>
                            {isExpanded
                              ? "Hide Description"
                              : "Read Full Description & Requirements"}
                          </span>
                          {isExpanded ? (
                            <RiArrowUpSLine size={13} />
                          ) : (
                            <RiArrowDownSLine size={13} />
                          )}
                        </button>

                        {isExpanded && (
                          <div className="mt-3 max-h-96 overflow-y-auto whitespace-pre-wrap rounded-control bg-surface-subtle p-4 text-xs leading-relaxed text-text-secondary ring-1 ring-surface-muted">
                            {job.description || "No description provided."}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Reject Confirmation Modal */}
      {pendingRejectJob && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="reject-submission-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
        >
          <div className="w-full max-w-md rounded-modal bg-surface-card p-6 shadow-modal">
            <h2
              id="reject-submission-title"
              className="text-base font-semibold text-text-primary"
            >
              Reject &amp; delete submission?
            </h2>
            <p className="mt-2 text-xs leading-5 text-text-secondary">
              This will permanently reject and remove{" "}
              <span className="font-semibold text-text-primary">
                {pendingRejectJob.title}
              </span>
              {pendingRejectJob.company
                ? ` at ${pendingRejectJob.company}`
                : ""}
              .
            </p>
            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={actionInProgress === pendingRejectJob.id}
                onClick={() => setPendingRejectJob(null)}
                className="inline-flex h-9 cursor-pointer items-center rounded-control bg-surface-subtle px-3.5 text-xs font-semibold text-text-primary transition-colors hover:bg-brand-soft hover:text-brand disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={actionInProgress === pendingRejectJob.id}
                onClick={() => void handleConfirmReject()}
                className="inline-flex h-9 cursor-pointer items-center rounded-control bg-status-error px-4 text-xs font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
              >
                {actionInProgress === pendingRejectJob.id
                  ? "Rejecting..."
                  : "Reject Submission"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function errorMessage(err: unknown, fallback: string) {
  return err instanceof Error ? err.message : fallback;
}
