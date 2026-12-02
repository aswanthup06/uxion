"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import {
  AlertCircle,
  CheckCircle2,
  XCircle,
  Pencil,
  RefreshCw,
  Clock,
  Building2,
  MapPin,
  Mail,
  Globe,
  ChevronDown,
  ChevronUp,
  Inbox,
} from "lucide-react";
import type { Job } from "@/app/types/job";
import { Button } from "@/app/components/Button";
import TableSkeleton from "@/app/components/TableSkeleton";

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
  const [submissions, setSubmissions] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [actionInProgress, setActionInProgress] = useState<string | null>(null);
  const [pendingRejectJob, setPendingRejectJob] = useState<Job | null>(null);

  const loadSubmissions = useCallback(async () => {
    setRefreshing(true);
    setError(null);

    try {
      const res = await fetch("/api/jobs?status=pending", {
        cache: "no-store",
      });

      if (!res.ok) {
        throw new Error("Failed to load pending submissions");
      }

      const data: Job[] = await res.json();
      setSubmissions(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error(err);
      setError("Failed to load pending submissions. Please try again.");
      toast.error("Failed to load pending submissions.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let ignore = false;
    async function fetchSubmissions() {
      try {
        const res = await fetch("/api/jobs?status=pending", {
          cache: "no-store",
        });
        if (!res.ok) throw new Error("Failed to load pending submissions");
        const data: Job[] = await res.json();
        if (!ignore) setSubmissions(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error(err);
        if (!ignore) {
          setError("Failed to load pending submissions. Please try again.");
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    }
    void fetchSubmissions();
    return () => {
      ignore = true;
    };
  }, []);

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

      setSubmissions((prev) => prev.filter((j) => j.id !== id));
      toast.success(`"${title}" approved and published live!`);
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

      setSubmissions((prev) => prev.filter((j) => j.id !== id));
      setPendingRejectJob(null);
      toast.success(`Submission "${title}" rejected.`);
    } catch (err) {
      const msg = errorMessage(err, "Error rejecting job");
      toast.error(msg);
    } finally {
      setActionInProgress(null);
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
              className="inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-control bg-surface-card px-3.5 text-xs font-semibold text-text-secondary ring-1 ring-surface-muted transition-all duration-150 hover:bg-surface-subtle/60 hover:text-brand hover:ring-brand/40 active:scale-[0.98] disabled:opacity-50"
            >
              <RefreshCw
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
            <div className="overflow-hidden rounded-panel bg-surface-card ring-1 ring-surface-muted">
              <TableSkeleton rows={5} showHeader />
            </div>
          ) : error ? (
            <div className="rounded-panel bg-surface-card p-10 text-center ring-1 ring-surface-muted">
              <AlertCircle className="mx-auto mb-2 h-6 w-6 text-status-error" />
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
            <div className="rounded-panel bg-surface-card py-16 text-center ring-1 ring-surface-muted">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-control bg-brand-soft text-brand">
                <Inbox size={22} strokeWidth={1.8} />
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
                    className="overflow-hidden rounded-panel bg-surface-card ring-1 ring-surface-muted transition-all duration-150 hover:ring-brand/35 hover:shadow-card"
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
                              <Building2 size={13} className="text-text-muted" />
                              {job.company}
                            </span>
                            <span className="flex items-center gap-1">
                              <MapPin size={13} className="text-text-muted" />
                              {job.location}
                            </span>
                            <span className="flex items-center gap-1">
                              <Clock size={13} className="text-text-muted" />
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
                              !isBusy ? <CheckCircle2 size={14} /> : undefined
                            }
                            onClick={() => void handleApprove(job.id, job.title)}
                          >
                            {isBusy ? "Approving..." : "Approve & Publish"}
                          </Button>

                          <Button
                            href={`/admin/jobs/${job.id}/edit`}
                            variant="secondary"
                            size="sm"
                            leftIcon={<Pencil size={13} />}
                          >
                            Edit
                          </Button>

                          <Button
                            type="button"
                            variant="danger"
                            size="sm"
                            disabled={isBusy}
                            leftIcon={<XCircle size={13} />}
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
                              <Mail size={12} className="shrink-0" />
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
                              <Globe size={12} className="shrink-0" />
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
                            <ChevronUp size={13} />
                          ) : (
                            <ChevronDown size={13} />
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
          <div className="w-full max-w-md rounded-modal bg-surface-card p-6 shadow-modal ring-1 ring-surface-muted">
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
                className="inline-flex h-9 cursor-pointer items-center rounded-control bg-surface-subtle px-3.5 text-xs font-semibold text-text-secondary transition hover:text-text-primary disabled:opacity-50"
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
