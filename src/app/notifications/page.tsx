"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import useSWR from "swr";
import toast from "react-hot-toast";
import {
  RiArrowRightUpLine,
  RiBuilding2Fill,
  RiCheckboxCircleFill,
  RiCheckLine,
  RiDownloadLine,
  RiEyeFill,
  RiFileTextFill,
  RiLoader4Line,
  RiLockFill,
  RiMailFill,
  RiMapPin2Fill,
  RiNotification3Fill,
  RiPhoneFill,
  RiShieldCheckFill,
  RiUpload2Line,
} from "react-icons/ri";
import Modal from "@/app/components/Modal";
import { useAuth } from "@/context/AuthContext";
import { createClient } from "@/lib/supabase/client";
import {
  USER_SWR_KEYS,
  USER_SWR_OPTIONS,
  revalidateUserNotifications,
  userFetcher,
} from "@/lib/swr/user";
import type {
  LiveNotificationItem,
  NotificationActorSummary,
} from "@/lib/supabase/candidate-requests";

interface NotificationsApiResponse {
  notifications: LiveNotificationItem[];
  unreadCount: number;
  migrationPending?: boolean;
}

const NOTICE_PERIOD_OPTIONS = [
  "Immediate",
  "15 days",
  "30 days",
  "60 days",
  "90 days",
];

function formatRelativeTime(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return "Recently";
  const diffSec = Math.max(0, Math.floor((Date.now() - parsed.getTime()) / 1000));
  if (diffSec < 60) return "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays <= 7) return `${diffDays}d ago`;
  return parsed.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  });
}

export default function NotificationsPage() {
  const { user, profile, isLoading: authLoading, refreshProfile } = useAuth();
  const [filter, setFilter] = useState<
    "all" | "opportunity" | "hiring" | "activity"
  >("all");
  const [selectedNotification, setSelectedNotification] =
    useState<LiveNotificationItem | null>(null);
  const [actingRequestId, setActingRequestId] = useState<string | null>(null);
  const [isMarkingAll, setIsMarkingAll] = useState(false);

  // Inline modal if candidate approves a request before setting Expected CTC & Notice Period in Profile Basics
  const [pendingApproveRequest, setPendingApproveRequest] = useState<{
    requestId: string;
    actorName: string;
    requestType: string;
  } | null>(null);
  const [inlineExpectedSalary, setInlineExpectedSalary] = useState("");
  const [inlineNoticePeriod, setInlineNoticePeriod] = useState("");
  const [inlinePhone, setInlinePhone] = useState("");
  const [inlineHasResume, setInlineHasResume] = useState(false);
  const [inlineResumeName, setInlineResumeName] = useState("");
  const [isUploadingInlineResume, setIsUploadingInlineResume] = useState(false);
  const [isSubmittingInlineDetails, setIsSubmittingInlineDetails] =
    useState(false);

  const swrKey =
    !authLoading && user ? USER_SWR_KEYS.notifications(user.id) : null;
  const { data, isLoading, mutate } = useSWR<NotificationsApiResponse>(
    swrKey,
    userFetcher,
    USER_SWR_OPTIONS
  );

  const notifications = data?.notifications || [];
  const unreadCount = data?.unreadCount ?? 0;

  const getBearerHeader = async (): Promise<Record<string, string>> => {
    const supabase = createClient();
    const {
      data: { session },
    } = await supabase.auth.getSession();
    return session?.access_token
      ? { Authorization: `Bearer ${session.access_token}` }
      : {};
  };

  const handleMarkRead = async (notifId: string) => {
    if (!user) return;
    try {
      await mutate(
        (prev) => {
          if (!prev) return prev;
          let decremented = false;
          const nextNotifications = prev.notifications.map((n) => {
            if (n.id === notifId && !n.read) {
              decremented = true;
              return { ...n, read: true };
            }
            return n;
          });
          return {
            ...prev,
            notifications: nextNotifications,
            unreadCount: decremented
              ? Math.max(0, prev.unreadCount - 1)
              : prev.unreadCount,
          };
        },
        { revalidate: false }
      );
      const authHeaders = await getBearerHeader();
      await fetch("/api/notifications", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          ...authHeaders,
        },
        body: JSON.stringify({ id: notifId }),
      });
      await Promise.all([mutate(), revalidateUserNotifications(user.id)]);
    } catch {
      // Ignore silent read update failure
    }
  };

  const handleMarkAllRead = async () => {
    if (!user || isMarkingAll || unreadCount === 0) return;
    setIsMarkingAll(true);
    try {
      const authHeaders = await getBearerHeader();
      const res = await fetch("/api/notifications", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          ...authHeaders,
        },
        body: JSON.stringify({ markAllRead: true }),
      });
      if (!res.ok) throw new Error("Failed to mark all as read.");
      await mutate();
      await revalidateUserNotifications(user.id);
      toast.success("All notifications marked as read.");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not update notifications."
      );
    } finally {
      setIsMarkingAll(false);
    }
  };

  const handleRespond = async (
    item: LiveNotificationItem,
    action: "approve" | "decline",
    overrideDetails?: { expectedSalary: string; noticePeriod: string }
  ) => {
    if (!user || !item.requestId || actingRequestId) return;

    setActingRequestId(item.requestId);
    try {
      const authHeaders = await getBearerHeader();
      const res = await fetch("/api/notifications/respond", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...authHeaders,
        },
        body: JSON.stringify({
          requestId: item.requestId,
          action,
          ...(overrideDetails
            ? {
                expectedSalary: overrideDetails.expectedSalary,
                noticePeriod: overrideDetails.noticePeriod,
              }
            : {}),
        }),
      });

      const payload = await res.json().catch(() => null);

      if (res.status === 422 && payload?.code === "MISSING_HIRING_DETAILS") {
        setInlineExpectedSalary(
          payload.expectedSalary || profile?.expected_salary || ""
        );
        setInlineNoticePeriod(
          payload.noticePeriod || profile?.notice_period || ""
        );
        setInlinePhone(payload.phone || profile?.phone || "");
        setInlineHasResume(Boolean(payload.hasResume ?? profile?.resume_url));
        setInlineResumeName(profile?.resume_name || "Resume.pdf");
        setPendingApproveRequest({
          requestId: item.requestId,
          actorName: item.actor.name,
          requestType: item.type,
        });
        return;
      }

      if (!res.ok) {
        throw new Error(payload?.error || "Unable to respond to request.");
      }

      await Promise.all([mutate(), revalidateUserNotifications(user.id)]);
      if (overrideDetails) {
        await refreshProfile();
      }

      if (action === "approve") {
        toast.success(`Details shared with ${item.actor.name}!`);
      } else {
        toast(`Declined request from ${item.actor.name}.`);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Request failed.");
    } finally {
      setActingRequestId(null);
    }
  };

  const handleSubmitInlineHiringDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingApproveRequest || !user || isSubmittingInlineDetails) return;

    const salary = inlineExpectedSalary.trim();
    const notice = inlineNoticePeriod.trim();
    const phone = inlinePhone.trim();
    const isContact = pendingApproveRequest.requestType === "contact_request";
    if (!salary || !notice || (isContact && (!phone || !inlineHasResume))) {
      toast.error(
        isContact
          ? "Please enter Expected CTC, Notice Period, Phone Number, and upload your Resume PDF."
          : "Please enter both Expected CTC and Notice Period."
      );
      return;
    }

    setIsSubmittingInlineDetails(true);
    try {
      const authHeaders = await getBearerHeader();
      const res = await fetch("/api/notifications/respond", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...authHeaders,
        },
        body: JSON.stringify({
          requestId: pendingApproveRequest.requestId,
          action: "approve",
          expectedSalary: salary,
          noticePeriod: notice,
          ...(isContact ? { phone } : {}),
        }),
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(payload?.error || "Failed to approve request.");
      }

      const approvedName = pendingApproveRequest.actorName;
      setPendingApproveRequest(null);
      await Promise.all([
        mutate(),
        revalidateUserNotifications(user.id),
        refreshProfile(),
      ]);
      toast.success(`Saved & shared details with ${approvedName}!`);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Unable to share details."
      );
    } finally {
      setIsSubmittingInlineDetails(false);
    }
  };

  if (authLoading) {
    return (
      <div className="flex-1 bg-surface-base">
        <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 space-y-4">
          <div className="h-8 w-44 animate-pulse rounded-control bg-surface-subtle" />
          <div className="h-28 animate-pulse rounded-card bg-surface-card" />
          <div className="h-28 animate-pulse rounded-card bg-surface-card" />
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-[65vh] items-center justify-center bg-surface-base px-4">
        <div className="w-full max-w-sm text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-surface-subtle text-text-muted">
            <RiLockFill size={18} />
          </div>
          <h1 className="mt-4 text-base font-semibold text-text-primary">
            Sign in to view notifications
          </h1>
          <p className="mt-1 text-xs text-text-muted">
            Respond to incoming recruiter requests and view unlocked candidate details here.
          </p>
          <Link
            href="/login?redirect=/notifications"
            className="mt-5 inline-flex h-9 w-full items-center justify-center rounded-control bg-brand text-xs font-semibold text-text-inverse transition hover:bg-brand-hover"
          >
            Sign In
          </Link>
        </div>
      </div>
    );
  }

  const filteredFeed = notifications.filter((item) => {
    if (filter === "all") return true;
    return item.category === filter;
  });

  const opportunityCount = notifications.filter(
    (n) => n.category === "opportunity"
  ).length;
  const hiringCount = notifications.filter(
    (n) => n.category === "hiring"
  ).length;
  const activityCount = notifications.filter(
    (n) => n.category === "activity"
  ).length;

  const selectedActor: NotificationActorSummary | null =
    selectedNotification?.actor || null;

  return (
    <div className="flex-1 bg-surface-base text-text-primary antialiased selection:bg-brand-soft selection:text-brand">
      {/* MAIN STREAM */}
      <main className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
        <h1 className="sr-only">Notifications</h1>
        {/* FILTER TABS */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle/70 pb-3">
          <div className="flex items-center gap-4 text-xs">
            <button
              type="button"
              onClick={() => setFilter("all")}
              className={`cursor-pointer font-semibold transition ${
                filter === "all"
                  ? "text-brand border-b-2 border-brand pb-3 -mb-3"
                  : "text-text-muted hover:text-text-primary"
              }`}
            >
              All ({notifications.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter("opportunity")}
              className={`cursor-pointer font-semibold transition ${
                filter === "opportunity"
                  ? "text-brand border-b-2 border-brand pb-3 -mb-3"
                  : "text-text-muted hover:text-text-primary"
              }`}
            >
              Requests to You ({opportunityCount})
            </button>
            <button
              type="button"
              onClick={() => setFilter("hiring")}
              className={`cursor-pointer font-semibold transition ${
                filter === "hiring"
                  ? "text-brand border-b-2 border-brand pb-3 -mb-3"
                  : "text-text-muted hover:text-text-primary"
              }`}
            >
              Hiring Updates ({hiringCount})
            </button>
            {activityCount > 0 && (
              <button
                type="button"
                onClick={() => setFilter("activity")}
                className={`cursor-pointer font-semibold transition ${
                  filter === "activity"
                    ? "text-brand border-b-2 border-brand pb-3 -mb-3"
                    : "text-text-muted hover:text-text-primary"
                }`}
              >
                Activity ({activityCount})
              </button>
            )}
          </div>

          {unreadCount > 0 && (
            <button
              type="button"
              disabled={isMarkingAll}
              onClick={handleMarkAllRead}
              className="cursor-pointer text-xs font-medium text-text-muted transition hover:text-brand disabled:opacity-50"
            >
              Mark all read
            </button>
          )}
        </div>

        {/* LIST */}
        <div className="space-y-3">
          {isLoading ? (
            <div className="space-y-3">
              <div className="h-28 animate-pulse rounded-card bg-surface-card" />
              <div className="h-28 animate-pulse rounded-card bg-surface-card" />
            </div>
          ) : filteredFeed.length === 0 ? (
            <div className="rounded-card bg-surface-card p-10 text-center">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-surface-subtle text-text-muted">
                <RiNotification3Fill size={18} />
              </div>
              <h2 className="mt-3 text-sm font-semibold text-text-primary">
                No notifications yet
              </h2>
              <p className="mt-1 text-xs text-text-muted">
                When recruiters request your details or candidates approve your requests, updates will appear here.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <Link
                  href="/candidates"
                  className="inline-flex h-8.5 items-center rounded-control bg-brand px-4 text-xs font-semibold text-text-inverse transition hover:bg-brand-hover"
                >
                  Explore Talents
                </Link>
                <Link
                  href="/profile"
                  className="inline-flex h-8.5 items-center rounded-control bg-surface-subtle px-4 text-xs font-semibold text-text-primary transition hover:bg-brand-soft hover:text-brand"
                >
                  Manage Profile
                </Link>
              </div>
            </div>
          ) : (
            filteredFeed.map((item) => {
              const isBusy = Boolean(
                item.requestId && actingRequestId === item.requestId
              );
              const shared = item.sharedDetails;
              const downloadCandidateId =
                shared?.candidateId || item.actor.id || null;

              return (
                <article
                  key={item.id}
                  onClick={() => {
                    if (!item.read) {
                      void handleMarkRead(item.id);
                    }
                  }}
                  className={`rounded-card p-4 transition sm:p-5 ${
                    item.read
                      ? "bg-surface-card/75"
                      : "bg-surface-card ring-1 ring-brand/25 shadow-xs"
                  }`}
                >
                  <div className="flex items-start gap-3.5 sm:gap-4">
                    {/* ACTOR AVATAR */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!item.read) {
                          void handleMarkRead(item.id);
                        }
                        setSelectedNotification(item);
                      }}
                      className="relative shrink-0 cursor-pointer transition hover:scale-105"
                      title={`View ${item.actor.name}'s info`}
                    >
                      {item.actor.avatarUrl ? (
                        <Image
                          src={item.actor.avatarUrl}
                          alt={item.actor.name}
                          width={48}
                          height={48}
                          unoptimized
                          referrerPolicy="no-referrer"
                          className="h-11 w-11 rounded-full object-cover sm:h-12 sm:w-12"
                        />
                      ) : (
                        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-brand font-bold text-text-inverse sm:h-12 sm:w-12">
                          {item.actor.initials}
                        </div>
                      )}
                    </button>

                    {/* CONTENT */}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline justify-between gap-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedNotification(item);
                            }}
                            className="cursor-pointer text-xs font-bold text-text-primary hover:text-brand hover:underline sm:text-sm"
                          >
                            {item.actor.name}
                          </button>
                          {item.actor.company && (
                            <>
                              <span className="text-2xs text-text-muted">·</span>
                              <span className="text-2xs font-medium text-text-muted">
                                {item.actor.company}
                              </span>
                            </>
                          )}
                        </div>
                        <span className="text-3xs text-text-muted">
                          {formatRelativeTime(item.createdAt)}
                        </span>
                      </div>

                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <span
                          className={`text-3xs font-bold ${
                            item.category === "hiring"
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-brand"
                          }`}
                        >
                          {item.category === "hiring"
                            ? "Hiring"
                            : item.category === "opportunity"
                              ? "Request"
                              : "Activity"}
                        </span>
                        <span className="text-3xs text-text-muted">·</span>
                        <h2 className="text-xs font-semibold text-text-primary">
                          {item.title}
                        </h2>
                      </div>

                      <p className="mt-1 text-2xs leading-relaxed text-text-secondary sm:text-xs">
                        {item.message}
                      </p>

                      {/* UNLOCKED PAYLOAD SUMMARY FOR REQUESTER */}
                      {shared && (
                        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-control bg-surface-base p-3 text-2xs">
                          {shared.expectedSalary && (
                            <span className="text-text-secondary">
                              CTC:{" "}
                              <strong className="text-text-primary">
                                {shared.expectedSalary}
                              </strong>
                            </span>
                          )}
                          {shared.noticePeriod && (
                            <span className="text-text-secondary">
                              Notice:{" "}
                              <strong className="text-text-primary">
                                {shared.noticePeriod}
                              </strong>
                            </span>
                          )}
                          {shared.email && (
                            <a
                              href={`mailto:${shared.email}`}
                              onClick={(e) => e.stopPropagation()}
                              className="inline-flex items-center gap-1 font-semibold text-brand hover:underline"
                            >
                              <RiMailFill size={12} />
                              <span>{shared.email}</span>
                            </a>
                          )}
                          {shared.phone && (
                            <a
                              href={`tel:${shared.phone}`}
                              onClick={(e) => e.stopPropagation()}
                              className="inline-flex items-center gap-1 font-semibold text-text-primary hover:text-brand hover:underline"
                            >
                              <RiPhoneFill size={12} />
                              <span>{shared.phone}</span>
                            </a>
                          )}
                        </div>
                      )}

                      {/* ACTIONS */}
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        {item.actor.profilePath ? (
                          <Link
                            href={item.actor.profilePath}
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex h-8 items-center justify-center rounded-control bg-surface-subtle px-3 text-xs font-semibold text-text-primary transition hover:bg-brand-soft hover:text-brand"
                          >
                            View Profile
                          </Link>
                        ) : (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedNotification(item);
                            }}
                            className="inline-flex h-8 cursor-pointer items-center justify-center rounded-control bg-surface-subtle px-3 text-xs font-semibold text-text-primary transition hover:bg-brand-soft hover:text-brand"
                          >
                            View Info
                          </button>
                        )}

                        {item.actionRequired && item.requestId && (
                          <>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={(e) => {
                                e.stopPropagation();
                                void handleRespond(item, "decline");
                              }}
                              className="inline-flex h-8 cursor-pointer items-center justify-center rounded-control bg-surface-subtle px-3 text-xs font-semibold text-text-secondary transition hover:bg-status-error-bg hover:text-status-error disabled:opacity-50"
                            >
                              Decline
                            </button>

                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={(e) => {
                                e.stopPropagation();
                                void handleRespond(item, "approve");
                              }}
                              className="inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-control bg-brand px-3.5 text-xs font-semibold text-text-inverse transition hover:bg-brand-hover disabled:opacity-50"
                            >
                              {isBusy ? (
                                <>
                                  <RiLoader4Line
                                    size={12}
                                    className="animate-spin"
                                  />
                                  <span>Sharing...</span>
                                </>
                              ) : (
                                <span>
                                  {item.type === "contact_request"
                                    ? "Accept & Share Details"
                                    : "Share Details"}
                                </span>
                              )}
                            </button>
                          </>
                        )}

                        {item.category === "opportunity" &&
                          item.requestStatus === "approved" && (
                            <span className="inline-flex items-center gap-1 text-2xs font-semibold text-emerald-600 dark:text-emerald-400">
                              <RiCheckLine size={13} />
                              <span>Approved &amp; shared</span>
                            </span>
                          )}

                        {item.category === "opportunity" &&
                          item.requestStatus === "declined" && (
                            <span className="text-2xs text-text-muted">
                              Declined
                            </span>
                          )}

                        {item.category === "hiring" &&
                          item.type === "contact_approved" &&
                          shared?.hasResume &&
                          downloadCandidateId && (
                            <>
                              <a
                                href={`/api/profile/resume?candidateId=${encodeURIComponent(downloadCandidateId)}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                className="inline-flex h-8 items-center justify-center gap-1.5 rounded-control bg-brand px-3 text-xs font-semibold text-text-inverse transition hover:bg-brand-hover"
                              >
                                <RiEyeFill size={12} />
                                <span>View Resume</span>
                              </a>
                              <a
                                href={`/api/profile/resume?candidateId=${encodeURIComponent(downloadCandidateId)}&download=1`}
                                download={shared.resumeName || "Resume.pdf"}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                className="inline-flex h-8 items-center justify-center gap-1.5 rounded-control bg-surface-subtle px-3 text-xs font-semibold text-text-primary transition hover:bg-brand-soft hover:text-brand"
                              >
                                <RiDownloadLine size={12} />
                                <span>Download PDF</span>
                              </a>
                            </>
                          )}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </main>

      {/* ACTOR OVERVIEW MODAL */}
      <Modal
        isOpen={Boolean(selectedNotification && selectedActor)}
        onClose={() => setSelectedNotification(null)}
        maxWidth="md"
        variant="auto"
        headerClassName="px-5 py-4 border-b border-border-subtle"
        bodyClassName="p-5 sm:p-6 space-y-4"
        title="Member Overview"
        description="Zenoway Talent Network participant"
      >
        {selectedNotification && selectedActor && (
          <div className="space-y-4 text-xs">
            <div className="flex items-start gap-3.5">
              {selectedActor.avatarUrl ? (
                <Image
                  src={selectedActor.avatarUrl}
                  alt={selectedActor.name}
                  width={56}
                  height={56}
                  unoptimized
                  referrerPolicy="no-referrer"
                  className="h-14 w-14 rounded-full object-cover"
                />
              ) : (
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-brand text-base font-bold text-text-inverse">
                  {selectedActor.initials}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <h3 className="text-sm font-bold text-text-primary">
                    {selectedActor.name}
                  </h3>
                  <RiShieldCheckFill size={13} className="text-brand" />
                </div>
                <p className="mt-0.5 font-medium text-brand">
                  {selectedActor.headline}
                </p>
                <div className="mt-1.5 flex flex-wrap items-center gap-3 text-2xs text-text-muted">
                  {selectedActor.company && (
                    <span className="inline-flex items-center gap-1">
                      <RiBuilding2Fill size={11} />
                      {selectedActor.company}
                    </span>
                  )}
                  {selectedActor.location && (
                    <span className="inline-flex items-center gap-1">
                      <RiMapPin2Fill size={11} />
                      {selectedActor.location}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-border-subtle">
              {selectedActor.profilePath ? (
                <Link
                  href={selectedActor.profilePath}
                  onClick={() => setSelectedNotification(null)}
                  className="inline-flex h-8.5 items-center gap-1 rounded-control bg-brand px-4 text-xs font-semibold text-text-inverse transition hover:bg-brand-hover"
                >
                  <span>Go to Profile</span>
                  <RiArrowRightUpLine size={13} />
                </Link>
              ) : (
                <span className="text-3xs text-text-muted">
                  Signed-in Zenoway Member
                </span>
              )}
              <button
                type="button"
                onClick={() => setSelectedNotification(null)}
                className="h-8.5 cursor-pointer rounded-control bg-surface-subtle px-4 text-xs font-semibold text-text-primary transition hover:bg-surface-muted"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* INLINE COMPLETE HIRING DETAILS MODAL WHEN APPROVING WITHOUT CTC / NOTICE SET */}
      <Modal
        isOpen={Boolean(pendingApproveRequest)}
        onClose={() => {
          if (!isSubmittingInlineDetails) setPendingApproveRequest(null);
        }}
        maxWidth="sm"
        variant="auto"
        headerClassName="px-5 py-4 border-b border-border-subtle"
        bodyClassName="p-0 overflow-hidden"
        title={
          pendingApproveRequest?.requestType === "contact_request"
            ? "Add Contact & Hiring Details"
            : "Add Hiring Expectations"
        }
        description={
          pendingApproveRequest
            ? pendingApproveRequest.requestType === "contact_request"
              ? `Save your Expected CTC, Notice Period, Phone Number & Resume PDF before sharing contact details with ${pendingApproveRequest.actorName}.`
              : `Save your Expected CTC & Notice Period before sharing details with ${pendingApproveRequest.actorName}.`
            : undefined
        }
      >
        <form onSubmit={handleSubmitInlineHiringDetails} className="flex flex-col">
          <div className="p-5 sm:p-6 space-y-4">
            {pendingApproveRequest?.requestType === "contact_request" && (
              <>
                <div>
                  <label
                    htmlFor="inline-phone"
                    className="mb-1.5 block text-2xs font-semibold uppercase tracking-wider text-text-muted"
                  >
                    Phone Number <span className="text-status-error">*</span>
                  </label>
                  <input
                    id="inline-phone"
                    type="tel"
                    required
                    placeholder="e.g. +91 98765 43210"
                    value={inlinePhone}
                    onChange={(e) => setInlinePhone(e.target.value)}
                    className="h-9 w-full rounded-control bg-surface-base px-3 text-xs text-text-primary placeholder:text-text-muted focus:bg-surface-subtle focus:outline-none transition"
                  />
                </div>

                <div>
                  <span className="mb-1.5 block text-2xs font-semibold uppercase tracking-wider text-text-muted">
                    Resume PDF <span className="text-status-error">*</span>
                  </span>
                  {inlineHasResume ? (
                    <div className="flex items-center justify-between gap-2 rounded-control bg-surface-base px-3 py-2 text-xs">
                      <span className="inline-flex min-w-0 items-center gap-1.5 font-medium text-text-primary">
                        <RiCheckboxCircleFill size={14} className="shrink-0 text-brand" />
                        <span className="truncate">{inlineResumeName || "Resume.pdf"}</span>
                      </span>
                      <span className="shrink-0 text-2xs font-semibold text-brand">
                        Attached
                      </span>
                    </div>
                  ) : (
                    <label className="flex cursor-pointer items-center justify-between gap-2 rounded-control bg-surface-base px-3 py-2.5 text-xs transition hover:bg-surface-subtle">
                      <span className="inline-flex items-center gap-2 font-medium text-text-secondary">
                        {isUploadingInlineResume ? (
                          <RiLoader4Line size={14} className="animate-spin text-brand" />
                        ) : (
                          <RiFileTextFill size={14} className="text-brand" />
                        )}
                        <span>
                          {isUploadingInlineResume
                            ? "Uploading PDF..."
                            : "Upload Resume PDF (max 1 MB)"}
                        </span>
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-pill bg-brand-soft px-2.5 py-1 text-3xs font-semibold text-brand">
                        <RiUpload2Line size={11} />
                        <span>Choose PDF</span>
                      </span>
                      <input
                        type="file"
                        accept="application/pdf,.pdf"
                        disabled={isUploadingInlineResume}
                        className="sr-only"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          e.target.value = "";
                          if (!file) return;
                          if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
                            toast.error("Please select a PDF file.");
                            return;
                          }
                          if (file.size > 1024 * 1024) {
                            toast.error("Resume PDF must be 1 MB or smaller.");
                            return;
                          }
                          setIsUploadingInlineResume(true);
                          try {
                            const formData = new FormData();
                            formData.append("file", file);
                            const authHeaders = await getBearerHeader();
                            const res = await fetch("/api/profile/resume", {
                              method: "POST",
                              headers: authHeaders,
                              body: formData,
                            });
                            const uploadPayload = await res.json().catch(() => null);
                            if (!res.ok) {
                              throw new Error(uploadPayload?.error || "Failed to upload resume.");
                            }
                            setInlineHasResume(true);
                            setInlineResumeName(file.name);
                            await refreshProfile();
                            toast.success("Resume PDF uploaded!");
                          } catch (err) {
                            toast.error(err instanceof Error ? err.message : "Error uploading resume.");
                          } finally {
                            setIsUploadingInlineResume(false);
                          }
                        }}
                      />
                    </label>
                  )}
                </div>
              </>
            )}

            <div>
              <label
                htmlFor="inline-expected-salary"
                className="mb-1.5 block text-2xs font-semibold uppercase tracking-wider text-text-muted"
              >
                Expected CTC / Salary <span className="text-status-error">*</span>
              </label>
              <input
                id="inline-expected-salary"
                type="text"
                required
                placeholder="e.g. ₹18 – 24 LPA"
                value={inlineExpectedSalary}
                onChange={(e) => setInlineExpectedSalary(e.target.value)}
                className="h-9 w-full rounded-control bg-surface-base px-3 text-xs text-text-primary placeholder:text-text-muted focus:border-brand focus:outline-none transition"
              />
            </div>

            <div>
              <label
                htmlFor="inline-notice-period"
                className="mb-1.5 block text-2xs font-semibold uppercase tracking-wider text-text-muted"
              >
                Notice Period <span className="text-status-error">*</span>
              </label>
              <input
                id="inline-notice-period"
                type="text"
                required
                placeholder="e.g. 30 days"
                value={inlineNoticePeriod}
                onChange={(e) => setInlineNoticePeriod(e.target.value)}
                className="h-9 w-full rounded-control bg-surface-base px-3 text-xs text-text-primary placeholder:text-text-muted focus:border-brand focus:outline-none transition"
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {NOTICE_PERIOD_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setInlineNoticePeriod(opt)}
                    className={`cursor-pointer rounded-pill px-2.5 py-1 text-3xs font-semibold transition ${
                      inlineNoticePeriod === opt
                        ? "bg-brand text-text-inverse"
                        : "bg-surface-subtle text-text-secondary hover:bg-brand-soft hover:text-brand"
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 bg-surface-card px-5 py-3 sm:px-6">
            <button
              type="button"
              disabled={isSubmittingInlineDetails}
              onClick={() => setPendingApproveRequest(null)}
              className="h-8.5 cursor-pointer rounded-control bg-surface-subtle px-4 text-xs font-semibold text-text-primary transition hover:bg-brand-soft hover:text-brand disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={
                isSubmittingInlineDetails ||
                isUploadingInlineResume ||
                !inlineExpectedSalary.trim() ||
                !inlineNoticePeriod.trim() ||
                (pendingApproveRequest?.requestType === "contact_request" &&
                  (!inlinePhone.trim() || !inlineHasResume))
              }
              className="inline-flex h-8.5 cursor-pointer items-center justify-center gap-1.5 rounded-control bg-brand px-4 text-xs font-semibold text-text-inverse transition hover:bg-brand-hover disabled:opacity-40"
            >
              {isSubmittingInlineDetails ? (
                <>
                  <RiLoader4Line size={12} className="animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <span>Save &amp; Share</span>
              )}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
