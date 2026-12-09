"use client";

import { useState, useCallback, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import toast from "react-hot-toast";
import useSWR from "swr";
import {
  ADMIN_SWR_KEYS,
  AdminFetchError,
  revalidateAdminCandidates,
} from "@/lib/admin/swr";
import { normalizeHttpUrl } from "@/lib/validation/url";
import { getPublicProfilePath } from "@/lib/validation/username";
import {
  RiAlertFill,
  RiArrowLeftLine,
  RiArrowRightUpLine,
  RiBankCardFill,
  RiBillFill,
  RiBriefcase2Fill,
  RiBriefcase4Fill,
  RiBuilding2Fill,
  RiCalendarFill,
  RiCheckboxCircleFill,
  RiCheckLine,
  RiCoinsFill,
  RiComputerFill,
  RiDeleteBin6Fill,
  RiExternalLinkLine,
  RiEyeFill,
  RiFileCopyFill,
  RiFileTextFill,
  RiGiftFill,
  RiGithubFill,
  RiGlobalFill,
  RiLayoutGridFill,
  RiLinkedinBoxFill,
  RiLockUnlockFill,
  RiMailFill,
  RiMapPin2Fill,
  RiMoneyRupeeCircleFill,
  RiPhoneFill,
  RiSearchLine,
  RiShieldCheckFill,
  RiStarFill,
  RiTimeFill,
  RiUser3Fill,
} from "react-icons/ri";
import type { CandidateProfile, CandidateProject } from "@/context/AuthContext";
import AdminCandidateDetailSkeleton from "@/app/components/AdminCandidateDetailSkeleton";
import Modal from "@/app/components/Modal";
import {
  computeProfileCompletion,
  sanitizeProjectThumbnailUrl,
  splitFeaturedProject,
} from "@/app/profile/profile-view-helpers";
import { ProjectPreviewModal } from "@/app/profile/ProjectSections";

type AuthMeta = {
  provider: string;
  last_sign_in_at: string | null;
  created_at: string | null;
  email_confirmed_at: string | null;
};

type CandidateReferralData = {
  isPartner: boolean;
  partnerCode?: string;
  status?: string;
  upiId?: string | null;
  createdAt?: string;
  totalEarned?: number;
  available?: number;
  totalPaidOut?: number;
  totalUnlocks?: number;
  payouts?: Array<{
    id: string;
    amount: number;
    upiId: string;
    status: string;
    payoutMonth: string;
    transactionRef: string | null;
    adminNotes: string | null;
    createdAt: string;
    processedAt: string | null;
  }>;
};

type UnlockItem = {
  id: string;
  jobId: string;
  jobTitle: string;
  jobCompany: string;
  jobLocation: string;
  amountInr: number;
  unlockType: "paid" | "free" | "referral_balance";
  razorpayOrderId: string;
  razorpayPaymentId: string | null;
  status: string;
  createdAt: string;
};

type UnlockActivity = {
  total: number;
  paidCount: number;
  paidTotalInr: number;
  freeCount: number;
  referralBalanceCount: number;
  history: UnlockItem[];
};

function formatDate(dateString?: string | null) {
  if (!dateString) return "—";
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function formatDateTime(dateString?: string | null) {
  if (!dateString) return "—";
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function formatExperienceMonth(ym?: string | null): string {
  if (!ym) return "";
  const [year, month] = ym.split("-");
  if (!year || !month) return ym;
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const mIdx = parseInt(month, 10) - 1;
  return `${months[mIdx] || month} ${year}`;
}

export default function AdminCandidateDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const candidateId = params?.id;

  const [activeTab, setActiveTab] = useState<"overview" | "activity" | "posted_jobs" | "referral">("overview");
  const [activityFilter, setActivityFilter] = useState<"all" | "paid" | "free" | "referral_balance">("all");
  const [activitySearch, setActivitySearch] = useState("");

  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [copiedPaymentId, setCopiedPaymentId] = useState<string | null>(null);
  const [avatarError, setAvatarError] = useState(false);
  const [copiedId, setCopiedId] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [selectedProject, setSelectedProject] = useState<CandidateProject | null>(null);

  const {
    data: detailData,
    error: detailError,
    isLoading: detailLoading,
    mutate: mutateCandidateDetail,
  } = useSWR<{
    candidate: CandidateProfile | null;
    authMeta?: AuthMeta | null;
    referralData?: CandidateReferralData | null;
    unlockActivity?: UnlockActivity | null;
    postedJobs?: Array<{
      id: string;
      title: string;
      company: string;
      location: string;
      status: string;
      requiresReview: boolean;
      postedDate: string;
      views: number;
    }>;
  }>(candidateId ? ADMIN_SWR_KEYS.candidateDetail(candidateId) : null);

  const candidate = detailData?.candidate ?? null;
  const authMeta = detailData?.authMeta ?? null;
  const referralData = detailData?.referralData ?? null;
  const unlockActivity = detailData?.unlockActivity ?? null;
  const postedJobs = useMemo(
    () => (Array.isArray(detailData?.postedJobs) ? detailData.postedJobs : []),
    [detailData],
  );
  const loading = detailLoading && detailData === undefined;
  const error = detailError
    ? detailError instanceof AdminFetchError && detailError.status === 404
      ? "Candidate profile not found."
      : detailError instanceof Error
        ? detailError.message
        : "Failed to load candidate details."
    : null;

  const fetchCandidate = useCallback(async () => {
    if (!candidateId) return;
    await mutateCandidateDetail();
  }, [candidateId, mutateCandidateDetail]);

  const handleCopyId = async () => {
    if (!candidate?.id) return;
    try {
      await navigator.clipboard.writeText(candidate.id);
      setCopiedId(true);
      toast.success("User ID copied to clipboard");
      setTimeout(() => setCopiedId(false), 2000);
    } catch {
      toast.error("Failed to copy ID");
    }
  };

  const handleCopyPaymentId = async (idToCopy: string) => {
    try {
      await navigator.clipboard.writeText(idToCopy);
      setCopiedPaymentId(idToCopy);
      toast.success("Payment ID copied!");
      setTimeout(() => setCopiedPaymentId(null), 2000);
    } catch {
      toast.error("Failed to copy ID");
    }
  };

  const handleDelete = async () => {
    if (!candidateId) return;
    setDeleting(true);

    try {
      const res = await fetch(`/api/admin/candidates/${candidateId}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        throw new Error("Failed to delete candidate");
      }

      toast.success("Candidate deleted successfully");
      setIsDeleteModalOpen(false);
      void revalidateAdminCandidates();
      router.replace("/admin/candidates");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error deleting candidate";
      toast.error(msg);
      setDeleting(false);
    }
  };

  // Filtered unlock activity history
  const filteredUnlocks = useMemo(() => {
    if (!unlockActivity?.history) return [];

    return unlockActivity.history.filter((u) => {
      // Type filter
      if (activityFilter !== "all" && u.unlockType !== activityFilter) {
        return false;
      }

      // Search filter
      if (activitySearch.trim()) {
        const query = activitySearch.toLowerCase().trim();
        const matchesJob = u.jobTitle.toLowerCase().includes(query);
        const matchesCompany = u.jobCompany.toLowerCase().includes(query);
        const matchesOrder = u.razorpayOrderId.toLowerCase().includes(query);
        const matchesPayment = (u.razorpayPaymentId || "").toLowerCase().includes(query);

        if (!matchesJob && !matchesCompany && !matchesOrder && !matchesPayment) {
          return false;
        }
      }

      return true;
    });
  }, [unlockActivity, activityFilter, activitySearch]);

  if (loading) {
    return <AdminCandidateDetailSkeleton />;
  }

  if (error || !candidate) {
    return (
      <div className="min-h-screen bg-surface-base px-4 py-12">
        <div className="mx-auto max-w-xl text-center">
          <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-full bg-status-error-bg text-status-error">
            <RiAlertFill size={24} />
          </div>
          <h2 className="text-lg font-bold text-text-primary">
            {error || "Candidate not found"}
          </h2>
          <p className="mt-1 text-xs text-text-muted">
            The requested candidate profile may have been deleted or does not exist.
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <Link
              href="/admin/candidates"
              className="inline-flex h-9 items-center gap-1.5 rounded-control bg-surface-subtle px-4 text-xs font-semibold text-text-primary transition-colors hover:bg-brand-soft hover:text-brand"
            >
              <RiArrowLeftLine size={14} /> Back to Candidates
            </Link>
            <button
              onClick={() => fetchCandidate()}
              className="inline-flex h-9 items-center rounded-control bg-brand px-4 text-xs font-semibold text-text-inverse transition hover:bg-brand-hover"
            >
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  const name = candidate.full_name || "Unnamed Candidate";
  const projects = Array.isArray(candidate.projects) ? candidate.projects : [];
  const { featuredProject, otherProjects } = splitFeaturedProject(projects);
  const profileCompletion = computeProfileCompletion(candidate);
  const isPublishedOnTalents =
    typeof candidate.is_public === "boolean" ? candidate.is_public : true;
  const initials =
    name
      .split(" ")
      .map((n: string) => n[0])
      .filter(Boolean)
      .slice(0, 2)
      .join("")
      .toUpperCase() || "C";

  return (
    <div className="min-h-screen bg-surface-base text-text-primary antialiased">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
        {/* HERO CARD */}
        <div className="rounded-panel bg-surface-card p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5 sm:gap-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 sm:gap-6 min-w-0 flex-1">
              {/* Fully rounded avatar */}
              <div className="relative shrink-0">
                {candidate.avatar_url && !avatarError ? (
                  <Image
                    src={candidate.avatar_url}
                    alt={name}
                    width={80}
                    height={80}
                    unoptimized
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarError(true)}
                    className="h-20 w-20 rounded-full object-cover shadow-xs"
                  />
                ) : (
                  <div className="grid h-20 w-20 place-items-center rounded-full bg-brand-soft text-2xl font-bold text-brand shadow-xs">
                    {initials}
                  </div>
                )}
                <span
                  className="absolute -bottom-1 -right-1 grid h-6 w-6 place-items-center rounded-full bg-brand text-text-inverse shadow-xs"
                  title="Google verified candidate"
                >
                  <RiCheckboxCircleFill size={14} />
                </span>
              </div>

              {/* Candidate Identity */}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-xl sm:text-2xl font-bold text-text-primary tracking-tight">
                    {name}
                  </h1>
                  <span className="inline-flex items-center gap-1 rounded-pill bg-brand-soft px-2.5 py-0.5 text-3xs font-bold uppercase tracking-wider text-brand">
                    <RiShieldCheckFill size={11} /> Google Verified
                  </span>
                  <span className="rounded-pill bg-surface-subtle px-2 py-0.5 text-3xs font-semibold text-text-muted capitalize">
                    {candidate.role || "Candidate"}
                  </span>
                  <span
                    className={`rounded-pill px-2 py-0.5 text-3xs font-semibold ${
                      isPublishedOnTalents
                        ? "bg-brand-soft text-brand"
                        : "bg-surface-subtle text-text-muted"
                    }`}
                  >
                    {isPublishedOnTalents ? "Public on Talents" : "Private"}
                  </span>
                  {candidate.email?.toLowerCase().endsWith("@zenoway.local") && (
                    <span className="rounded-pill bg-amber-500/15 px-2 py-0.5 text-3xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                      Dummy
                    </span>
                  )}
                  {referralData?.isPartner && (
                    <span className="inline-flex items-center gap-1 rounded-pill bg-brand px-2 py-0.5 text-3xs font-bold uppercase tracking-wider text-text-inverse">
                      <RiMoneyRupeeCircleFill size={10} /> Partner
                    </span>
                  )}
                  {unlockActivity && unlockActivity.total > 0 && (
                    <span className="rounded-pill bg-surface-subtle px-2.5 py-0.5 text-3xs font-semibold text-text-secondary">
                      {unlockActivity.total} {unlockActivity.total === 1 ? "Unlock" : "Unlocks"}
                    </span>
                  )}
                </div>

                {candidate.headline && (
                  <p className="mt-1 text-sm font-medium text-text-secondary">
                    {candidate.headline}
                  </p>
                )}

                {candidate.summary && (
                  <p className="mt-2.5 max-w-3xl text-xs sm:text-sm leading-relaxed text-text-secondary whitespace-pre-line">
                    {candidate.summary}
                  </p>
                )}

                {/* Meta row */}
                <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-text-secondary">
                  <a
                    href={`mailto:${candidate.email}`}
                    className="inline-flex items-center gap-1.5 hover:text-brand hover:underline font-medium"
                  >
                    <RiMailFill size={13} className="text-text-secondary" />
                    {candidate.email}
                  </a>

                  {candidate.location && (
                    <span className="inline-flex items-center gap-1.5">
                      <RiMapPin2Fill size={13} className="text-text-secondary" />
                      {candidate.location}
                    </span>
                  )}

                  {candidate.phone && (
                    <a
                      href={`tel:${candidate.phone}`}
                      className="inline-flex items-center gap-1.5 hover:text-brand hover:underline"
                    >
                      <RiPhoneFill size={13} className="text-text-secondary" />
                      {candidate.phone}
                    </a>
                  )}
                </div>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2 sm:self-start">
              <button
                type="button"
                onClick={() => setIsDeleteModalOpen(true)}
                className="inline-flex h-8.5 items-center gap-1.5 rounded-control bg-status-error-bg/40 px-3 text-xs font-semibold text-status-error transition hover:bg-status-error-bg/70 cursor-pointer"
              >
                <RiDeleteBin6Fill size={13} />
                <span>Delete</span>
              </button>
            </div>
          </div>
        </div>

        {/* NAVIGATION TABS */}
        <div className="inline-flex flex-wrap items-center gap-1 rounded-control bg-surface-subtle p-1">
          <button
            type="button"
            onClick={() => setActiveTab("overview")}
            className={`inline-flex items-center gap-2 rounded-control px-3 py-1.5 text-xs font-semibold transition-all duration-150 cursor-pointer ${
              activeTab === "overview"
                ? "bg-surface-card text-brand shadow-subtle"
                : "text-text-secondary hover:bg-surface-card/60 hover:text-text-primary"
            }`}
          >
            <RiUser3Fill size={14} />
            <span>Profile Overview</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("activity")}
            className={`inline-flex items-center gap-2 rounded-control px-3 py-1.5 text-xs font-semibold transition-all duration-150 cursor-pointer ${
              activeTab === "activity"
                ? "bg-surface-card text-brand shadow-subtle"
                : "text-text-secondary hover:bg-surface-card/60 hover:text-text-primary"
            }`}
          >
            <RiLockUnlockFill size={14} />
            <span>Contact Unlocks &amp; Activity</span>
            {unlockActivity && (
              <span
                className={`rounded-pill px-2 py-0.2 text-3xs font-bold ${
                  activeTab === "activity"
                    ? "bg-brand text-text-inverse"
                    : "bg-surface-muted text-text-muted"
                }`}
              >
                {unlockActivity.total}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("posted_jobs")}
            className={`inline-flex items-center gap-2 rounded-control px-3 py-1.5 text-xs font-semibold transition-all duration-150 cursor-pointer ${
              activeTab === "posted_jobs"
                ? "bg-surface-card text-brand shadow-subtle"
                : "text-text-secondary hover:bg-surface-card/60 hover:text-text-primary"
            }`}
          >
            <RiBriefcase2Fill size={14} />
            <span>Posted Jobs</span>
            <span
              className={`rounded-pill px-2 py-0.2 text-3xs font-bold ${
                activeTab === "posted_jobs"
                  ? "bg-brand text-text-inverse"
                  : "bg-surface-muted text-text-muted"
              }`}
            >
              {postedJobs.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("referral")}
            className={`inline-flex items-center gap-2 rounded-control px-3 py-1.5 text-xs font-semibold transition-all duration-150 cursor-pointer ${
              activeTab === "referral"
                ? "bg-surface-card text-brand shadow-subtle"
                : "text-text-secondary hover:bg-surface-card/60 hover:text-text-primary"
            }`}
          >
            <RiMoneyRupeeCircleFill size={14} />
            <span>Referral Partner</span>
            {referralData?.isPartner && (
              <span className="h-1.5 w-1.5 rounded-full bg-status-success animate-pulse" />
            )}
          </button>
        </div>

        {/* TAB 1: PROFILE OVERVIEW */}
        {activeTab === "overview" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* LEFT 2 COLUMNS: Projects, Experience, Skills, Resume, Socials */}
            <div className="lg:col-span-2 space-y-6">
              {/* Projects & Featured Work */}
              <div className="rounded-panel bg-surface-card p-6">
                <div className="flex items-center justify-between gap-2 mb-4">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-text-muted">
                    Projects &amp; Featured Work
                  </h2>
                  {projects.length > 0 && (
                    <span className="text-2xs font-medium text-text-muted">
                      {projects.length} {projects.length === 1 ? "project" : "projects"}
                    </span>
                  )}
                </div>

                {featuredProject ? (
                  <div className="space-y-4">
                    {[featuredProject, ...otherProjects].map((proj) => {
                      const isFeatured = proj.id === featuredProject.id;
                      const safeThumb = sanitizeProjectThumbnailUrl(proj.thumbnail_url);
                      const safeDemo = normalizeHttpUrl(proj.demo_url);
                      const metaLine = [proj.category, proj.role, proj.year]
                        .map((v) => v?.trim())
                        .filter(Boolean)
                        .join(" · ");

                      return (
                        <div
                          key={proj.id}
                          className={`rounded-card p-4 transition ${
                            isFeatured
                              ? "bg-brand-soft/30"
                              : "bg-surface-subtle/50"
                          }`}
                        >
                          <div className="grid gap-4 sm:grid-cols-[11rem_1fr] sm:items-start">
                            <button
                              type="button"
                              onClick={() => setSelectedProject(proj)}
                              className="group relative aspect-[16/10] w-full cursor-pointer overflow-hidden rounded-control bg-surface-subtle text-left"
                              aria-label={`Preview ${proj.title}`}
                            >
                              {safeThumb ? (
                                /* eslint-disable-next-line @next/next/no-img-element */
                                <img
                                  src={safeThumb}
                                  alt={`${proj.title} thumbnail`}
                                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                                />
                              ) : (
                                <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 bg-surface-subtle p-3 text-center">
                                  <RiLayoutGridFill size={16} className="text-brand" />
                                  <span className="line-clamp-1 text-3xs font-medium text-text-muted">
                                    {proj.category || proj.title}
                                  </span>
                                </div>
                              )}
                              <span className="pointer-events-none absolute bottom-1.5 right-1.5 inline-flex items-center gap-1 rounded-pill bg-black/75 px-2 py-0.5 text-3xs font-semibold text-white">
                                <RiEyeFill size={10} /> Preview
                              </span>
                            </button>

                            <div className="min-w-0 space-y-1.5">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-2 min-w-0">
                                  <button
                                    type="button"
                                    onClick={() => setSelectedProject(proj)}
                                    className="cursor-pointer text-left text-sm font-semibold text-text-primary transition hover:text-brand"
                                  >
                                    {proj.title}
                                  </button>
                                  {isFeatured && (
                                    <span className="inline-flex items-center gap-1 rounded-pill bg-brand-soft px-2 py-0.5 text-3xs font-semibold text-brand">
                                      <RiStarFill size={9} /> Featured
                                    </span>
                                  )}
                                </div>

                                {safeDemo && (
                                  <a
                                    href={safeDemo}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex shrink-0 items-center gap-0.5 text-xs font-medium text-brand hover:underline"
                                  >
                                    <span>Live</span>
                                    <RiArrowRightUpLine size={11} />
                                  </a>
                                )}
                              </div>

                              {metaLine && (
                                <p className="text-2xs text-text-muted">{metaLine}</p>
                              )}

                              {proj.description && (
                                <p className="text-xs leading-relaxed text-text-secondary whitespace-pre-line">
                                  {proj.description}
                                </p>
                              )}

                              {proj.impact && (
                                <p className="text-2xs font-semibold text-brand">
                                  {proj.impact}
                                </p>
                              )}

                              {proj.tags && proj.tags.length > 0 && (
                                <p className="text-2xs text-text-muted">
                                  {proj.tags.join(" · ")}
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-text-muted italic">
                    No projects added by candidate yet.
                  </p>
                )}
              </div>

              {/* Work Experience */}
              <div className="rounded-panel bg-surface-card p-6">
                <h2 className="text-xs font-bold uppercase tracking-wider text-text-muted mb-3">
                  Work Experience
                </h2>
                {candidate.experiences && candidate.experiences.length > 0 ? (
                  <div className="space-y-4">
                    {candidate.experiences.map((exp) => (
                      <div key={exp.id} className="space-y-1">
                        <h3 className="text-xs sm:text-sm font-semibold text-text-primary">
                          {exp.role}
                        </h3>
                        <p className="text-xs font-medium text-text-secondary">
                          {exp.company_url && /^https?:\/\//i.test(exp.company_url) ? (
                            <a
                              href={exp.company_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-0.5 transition hover:text-brand hover:underline"
                            >
                              <span>{exp.company}</span>
                              <RiArrowRightUpLine size={11} />
                            </a>
                          ) : (
                            exp.company
                          )}
                          <span className="mx-1.5 text-text-muted">·</span>
                          <span className="text-text-muted font-normal">
                            {formatExperienceMonth(exp.start_date)} –{" "}
                            {exp.is_current ? "Present" : formatExperienceMonth(exp.end_date)}
                          </span>
                        </p>
                        {exp.description && (
                          <p className="text-xs text-text-secondary leading-relaxed whitespace-pre-line pt-0.5">
                            {exp.description}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-text-muted italic">
                    No work experience added yet.
                  </p>
                )}
              </div>

              {/* Education */}
              <div className="rounded-panel bg-surface-card p-6">
                <h2 className="text-xs font-bold uppercase tracking-wider text-text-muted mb-3">
                  Education
                </h2>
                {candidate.educations && candidate.educations.length > 0 ? (
                  <div className="space-y-3.5">
                    {candidate.educations.map((edu) => (
                      <div key={edu.id} className="space-y-0.5">
                        <h3 className="text-xs sm:text-sm font-semibold text-text-primary">
                          {edu.degree}
                          {edu.field_of_study ? ` · ${edu.field_of_study}` : ""}
                        </h3>
                        <p className="text-xs font-medium text-text-secondary">
                          <span>{edu.institution}</span>
                          <span className="mx-1.5 text-text-muted">·</span>
                          <span className="text-text-muted font-normal">
                            {edu.start_year} –{" "}
                            {edu.is_current ? "Present" : edu.end_year || ""}
                          </span>
                          {edu.grade && (
                            <>
                              <span className="mx-1.5 text-text-muted">·</span>
                              <span className="text-brand font-medium">
                                {edu.grade}
                              </span>
                            </>
                          )}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-text-muted italic">
                    No education added yet.
                  </p>
                )}
              </div>

              {/* Skills & Technologies */}
              <div className="rounded-panel bg-surface-card p-6">
                <h2 className="text-xs font-bold uppercase tracking-wider text-text-muted mb-3">
                  Skills &amp; Expertise
                </h2>
                {candidate.skills && candidate.skills.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {candidate.skills.map((skill) => (
                      <span
                        key={skill}
                        className="inline-flex items-center rounded-control bg-surface-subtle px-3 py-1.5 text-xs font-medium text-text-primary"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-text-muted italic">
                    No skills listed.
                  </p>
                )}
              </div>

              {/* Resume / Document */}
              <div className="rounded-panel bg-surface-card p-6">
                <h2 className="text-xs font-bold uppercase tracking-wider text-text-muted mb-3">
                  Resume / CV Document
                </h2>
                {candidate.resume_url ? (
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 rounded-card bg-surface-subtle/60 p-4">
                    <div className="flex items-center gap-3">
                      <div className="grid h-10 w-10 shrink-0 place-items-center rounded-control bg-brand-soft text-brand">
                        <RiFileTextFill size={18} />
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-text-primary">
                          {candidate.resume_name || `${name.replace(/\s+/g, "_")}_Resume.pdf`}
                        </p>
                        <span className="text-2xs text-text-muted">PDF Document</span>
                      </div>
                    </div>

                    <a
                      href={`/api/profile/resume?userId=${encodeURIComponent(candidate.id)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-9 items-center gap-1.5 rounded-control bg-brand px-4 text-xs font-semibold text-text-inverse shadow-2xs transition hover:bg-brand-hover"
                    >
                      <RiFileTextFill size={13} />
                      <span>View Resume PDF</span>
                      <RiExternalLinkLine size={12} />
                    </a>
                  </div>
                ) : (
                  <p className="text-xs text-text-muted italic">
                    Candidate has not uploaded a resume yet.
                  </p>
                )}
              </div>

              {/* Social & Professional Links */}
              <div className="rounded-panel bg-surface-card p-6">
                <h2 className="text-xs font-bold uppercase tracking-wider text-text-muted mb-3">
                  Portfolio &amp; External Links
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {normalizeHttpUrl(candidate.portfolio_url) ? (
                    <a
                      href={normalizeHttpUrl(candidate.portfolio_url)!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between rounded-card bg-surface-subtle/60 p-3 text-xs font-medium text-text-primary hover:bg-brand-soft hover:text-brand transition-colors"
                    >
                      <span className="inline-flex items-center gap-2">
                        <RiGlobalFill size={14} className="text-text-secondary" /> Portfolio
                      </span>
                      <RiExternalLinkLine size={12} className="text-text-muted" />
                    </a>
                  ) : (
                    <div className="rounded-card bg-surface-subtle/40 p-3 text-2xs text-text-muted text-center">
                      No Portfolio Link
                    </div>
                  )}

                  {normalizeHttpUrl(candidate.linkedin_url) ? (
                    <a
                      href={normalizeHttpUrl(candidate.linkedin_url)!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between rounded-card bg-surface-subtle/60 p-3 text-xs font-medium text-text-primary hover:bg-brand-soft hover:text-brand transition-colors"
                    >
                      <span className="inline-flex items-center gap-2">
                        <RiLinkedinBoxFill size={14} className="text-text-secondary" /> LinkedIn
                      </span>
                      <RiExternalLinkLine size={12} className="text-text-muted" />
                    </a>
                  ) : (
                    <div className="rounded-card bg-surface-subtle/40 p-3 text-2xs text-text-muted text-center">
                      No LinkedIn Link
                    </div>
                  )}

                  {normalizeHttpUrl(candidate.github_url) ? (
                    <a
                      href={normalizeHttpUrl(candidate.github_url)!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between rounded-card bg-surface-subtle/60 p-3 text-xs font-medium text-text-primary hover:bg-brand-soft hover:text-brand transition-colors"
                    >
                      <span className="inline-flex items-center gap-2">
                        <RiGithubFill size={14} className="text-text-secondary" /> GitHub
                      </span>
                      <RiExternalLinkLine size={12} className="text-text-muted" />
                    </a>
                  ) : (
                    <div className="rounded-card bg-surface-subtle/40 p-3 text-2xs text-text-muted text-center">
                      No GitHub Link
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: Job Preferences, Account & Auth Sidebar */}
            <div className="space-y-6">
              {/* Job Preferences Box */}
              <div className="rounded-panel bg-surface-card p-6 space-y-4">
                <h2 className="text-xs font-bold uppercase tracking-wider text-text-muted">
                  Job Preferences
                </h2>

                {(candidate.categories && candidate.categories.length > 0) ||
                (candidate.target_roles && candidate.target_roles.length > 0) ||
                (candidate.target_locations && candidate.target_locations.length > 0) ||
                (candidate.work_modes && candidate.work_modes.length > 0) ? (
                  <div className="space-y-4 text-xs">
                    {candidate.categories && candidate.categories.length > 0 && (
                      <div>
                        <span className="text-2xs font-semibold uppercase tracking-wider text-text-muted flex items-center gap-1.5 mb-1.5">
                          <RiBriefcase2Fill size={12} className="text-brand" />
                          Categories
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {candidate.categories.map((cat) => (
                            <span
                              key={cat}
                              className="inline-flex items-center rounded-pill bg-surface-subtle px-2.5 py-0.5 text-2xs font-medium text-text-primary"
                            >
                              {cat}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {candidate.target_roles && candidate.target_roles.length > 0 && (
                      <div>
                        <span className="text-2xs font-semibold uppercase tracking-wider text-text-muted flex items-center gap-1.5 mb-1.5">
                          <RiBriefcase4Fill size={12} className="text-brand" />
                          Target Roles
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {candidate.target_roles.map((role) => (
                            <span
                              key={role}
                              className="inline-flex items-center rounded-pill bg-brand-soft px-2.5 py-0.5 text-2xs font-medium text-brand"
                            >
                              {role}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {candidate.target_locations && candidate.target_locations.length > 0 && (
                      <div>
                        <span className="text-2xs font-semibold uppercase tracking-wider text-text-muted flex items-center gap-1.5 mb-1.5">
                          <RiMapPin2Fill size={12} className="text-brand" />
                          Target Locations
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {candidate.target_locations.map((loc) => {
                            const isRemote = loc.toLowerCase().includes("remote");
                            return (
                              <span
                                key={loc}
                                className={`inline-flex items-center gap-1 rounded-pill px-2.5 py-0.5 text-2xs font-medium ${
                                  isRemote
                                    ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300"
                                    : "bg-surface-subtle text-text-secondary"
                                }`}
                              >
                                {isRemote && <RiComputerFill size={10} />}
                                <span>{loc}</span>
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {candidate.work_modes && candidate.work_modes.length > 0 && (
                      <div>
                        <span className="text-2xs font-semibold uppercase tracking-wider text-text-muted flex items-center gap-1.5 mb-1.5">
                          <RiBuilding2Fill size={12} className="text-brand" />
                          Work Modes
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {candidate.work_modes.map((mode) => (
                            <span
                              key={mode}
                              className="inline-flex items-center rounded-control bg-surface-subtle px-2 py-0.5 text-2xs font-medium text-text-secondary"
                            >
                              {mode}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-text-muted italic">
                    No job preferences set by candidate yet.
                  </p>
                )}
              </div>

              {/* Account & Auth Box */}
              <div className="rounded-panel bg-surface-card p-6 space-y-4">
                <h2 className="text-xs font-bold uppercase tracking-wider text-text-muted">
                  Account &amp; Auth Details
                </h2>

                <div className="space-y-3.5 text-xs">
                  {/* User ID */}
                  <div>
                    <span className="text-2xs text-text-muted block">Supabase User ID</span>
                    <div className="mt-1 flex items-center justify-between gap-2 rounded-control bg-surface-subtle px-2.5 py-1.5">
                      <span className="font-mono text-3xs text-text-secondary truncate">
                        {candidate.id}
                      </span>
                      <button
                        type="button"
                        onClick={handleCopyId}
                        className="shrink-0 text-text-muted hover:text-brand transition cursor-pointer"
                        title="Copy User ID"
                      >
                        {copiedId ? (
                          <RiCheckLine size={13} className="text-status-success" />
                        ) : (
                          <RiFileCopyFill size={13} />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Auth Provider */}
                  <div>
                    <span className="text-2xs text-text-muted block">Authentication Provider</span>
                    <span className="mt-0.5 inline-flex items-center gap-1.5 font-semibold text-text-primary capitalize">
                      <RiShieldCheckFill size={13} className="text-brand" />
                      {authMeta?.provider || "Google"}
                    </span>
                  </div>

                  {/* Joined Date */}
                  <div>
                    <span className="text-2xs text-text-muted block">Registered On</span>
                    <span className="mt-0.5 inline-flex items-center gap-1.5 text-text-primary">
                      <RiCalendarFill size={13} className="text-text-secondary" />
                      {formatDate(authMeta?.created_at || candidate.created_at)}
                    </span>
                  </div>

                  {/* Last Active */}
                  <div>
                    <span className="text-2xs text-text-muted block">Last Sign-in</span>
                    <span className="mt-0.5 inline-flex items-center gap-1.5 text-text-primary">
                      <RiTimeFill size={13} className="text-text-secondary" />
                      {formatDateTime(authMeta?.last_sign_in_at)}
                    </span>
                  </div>

                  {/* Status */}
                  <div>
                    <span className="text-2xs text-text-muted block">Status</span>
                    <span className="mt-0.5 inline-flex items-center gap-1.5 font-semibold text-brand">
                      <span className="h-1.5 w-1.5 rounded-full bg-brand" />
                      Active &amp; Verified
                    </span>
                  </div>
                </div>
              </div>

              {/* Quick Actions Box */}
              <div className="rounded-panel bg-surface-card p-6 space-y-3">
                <h2 className="text-xs font-bold uppercase tracking-wider text-text-muted">
                  Admin Actions
                </h2>

                <a
                  href={`mailto:${candidate.email}`}
                  className="flex h-9 w-full items-center justify-center gap-2 rounded-control bg-brand px-4 text-xs font-semibold text-text-inverse shadow-2xs transition hover:bg-brand-hover"
                >
                  <RiMailFill size={13} /> Send Direct Email
                </a>

                <Link
                  href={getPublicProfilePath(candidate)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-9 w-full items-center justify-center gap-2 rounded-control bg-surface-subtle px-4 text-xs font-semibold text-text-primary transition-colors hover:bg-brand-soft hover:text-brand"
                >
                  <RiExternalLinkLine size={13} /> Preview Public Page
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: CANDIDATE UNLOCK ACTIVITY */}
        {activeTab === "activity" && (
          <div className="space-y-6">
            {/* 4 SUMMARY STAT CARDS */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Total Unlocks */}
              <div className="rounded-panel bg-surface-card p-5">
                <div className="flex items-center justify-between">
                  <span className="text-2xs font-bold uppercase tracking-wider text-text-muted">
                    Total Unlocks
                  </span>
                  <div className="grid h-8 w-8 place-items-center rounded-control bg-brand-soft text-brand">
                    <RiLockUnlockFill size={14} />
                  </div>
                </div>
                <p className="mt-3 text-2xl font-bold text-text-primary">
                  {unlockActivity?.total || 0}
                </p>
                <p className="mt-1 text-2xs text-text-muted">
                  Total recruiter contacts unlocked
                </p>
              </div>

              {/* Paid via Razorpay */}
              <div className="rounded-panel bg-surface-card p-5">
                <div className="flex items-center justify-between">
                  <span className="text-2xs font-bold uppercase tracking-wider text-text-muted">
                    Paid (Razorpay)
                  </span>
                  <div className="grid h-8 w-8 place-items-center rounded-control bg-status-success/10 text-status-success">
                    <RiBankCardFill size={14} />
                  </div>
                </div>
                <p className="mt-3 text-2xl font-bold text-text-primary">
                  ₹{unlockActivity?.paidTotalInr || 0}
                </p>
                <p className="mt-1 text-2xs text-status-success font-medium">
                  {unlockActivity?.paidCount || 0} paid {unlockActivity?.paidCount === 1 ? "unlock" : "unlocks"} (₹5 each)
                </p>
              </div>

              {/* Free Launch Mode */}
              <div className="rounded-panel bg-surface-card p-5">
                <div className="flex items-center justify-between">
                  <span className="text-2xs font-bold uppercase tracking-wider text-text-muted">
                    Free Promo Unlocks
                  </span>
                  <div className="grid h-8 w-8 place-items-center rounded-control bg-sky-500/10 text-sky-600">
                    <RiGiftFill size={14} />
                  </div>
                </div>
                <p className="mt-3 text-2xl font-bold text-text-primary">
                  {unlockActivity?.freeCount || 0}
                </p>
                <p className="mt-1 text-2xs text-text-muted">
                  Free launch promotional unlocks
                </p>
              </div>

              {/* Referral Balance Redemptions */}
              <div className="rounded-panel bg-surface-card p-5">
                <div className="flex items-center justify-between">
                  <span className="text-2xs font-bold uppercase tracking-wider text-text-muted">
                    Referral Credits
                  </span>
                  <div className="grid h-8 w-8 place-items-center rounded-control bg-purple-500/10 text-purple-600">
                    <RiCoinsFill size={14} />
                  </div>
                </div>
                <p className="mt-3 text-2xl font-bold text-text-primary">
                  {unlockActivity?.referralBalanceCount || 0}
                </p>
                <p className="mt-1 text-2xs text-text-muted">
                  Redeemed from referral balance
                </p>
              </div>
            </div>

            {/* UNLOCK HISTORY TABLE */}
            <div className="rounded-panel bg-surface-card p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-base font-bold text-text-primary">
                    Employer Contact Unlock History
                  </h2>
                  <p className="text-xs text-text-muted">
                    Complete audit trail of all recruiter emails unlocked by this candidate.
                  </p>
                </div>

                {/* Search */}
                <div className="relative w-full sm:w-64">
                  <RiSearchLine
                    size={14}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted"
                  />
                  <input
                    type="text"
                    value={activitySearch}
                    onChange={(e) => setActivitySearch(e.target.value)}
                    placeholder="Search job, company, ID..."
                    className="h-9 w-full rounded-control bg-surface-subtle pl-9 pr-3 text-xs text-text-primary placeholder:text-text-muted outline-none focus:ring-2 focus:ring-brand/40"
                  />
                </div>
              </div>

              {/* FILTER PILLS */}
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setActivityFilter("all")}
                  className={`rounded-pill px-3 py-1 font-semibold transition cursor-pointer ${
                    activityFilter === "all"
                      ? "bg-brand text-text-inverse"
                      : "bg-surface-subtle text-text-secondary hover:text-text-primary"
                  }`}
                >
                  All ({unlockActivity?.total || 0})
                </button>

                <button
                  type="button"
                  onClick={() => setActivityFilter("paid")}
                  className={`rounded-pill px-3 py-1 font-semibold transition cursor-pointer ${
                    activityFilter === "paid"
                      ? "bg-status-success text-text-inverse"
                      : "bg-surface-subtle text-text-secondary hover:text-text-primary"
                  }`}
                >
                  Paid via Razorpay ({unlockActivity?.paidCount || 0})
                </button>

                <button
                  type="button"
                  onClick={() => setActivityFilter("free")}
                  className={`rounded-pill px-3 py-1 font-semibold transition cursor-pointer ${
                    activityFilter === "free"
                      ? "bg-sky-600 text-white"
                      : "bg-surface-subtle text-text-secondary hover:text-text-primary"
                  }`}
                >
                  Free Promo ({unlockActivity?.freeCount || 0})
                </button>

                <button
                  type="button"
                  onClick={() => setActivityFilter("referral_balance")}
                  className={`rounded-pill px-3 py-1 font-semibold transition cursor-pointer ${
                    activityFilter === "referral_balance"
                      ? "bg-purple-600 text-white"
                      : "bg-surface-subtle text-text-secondary hover:text-text-primary"
                  }`}
                >
                  Referral Credits ({unlockActivity?.referralBalanceCount || 0})
                </button>
              </div>

              {/* TABLE */}
              {filteredUnlocks.length === 0 ? (
                <div className="rounded-card bg-surface-subtle/50 p-10 text-center">
                  <div className="mx-auto mb-2 grid h-10 w-10 place-items-center rounded-full bg-surface-subtle text-text-muted">
                    <RiBillFill size={16} />
                  </div>
                  <h3 className="text-sm font-semibold text-text-primary">
                    No unlock activity found
                  </h3>
                  <p className="mt-1 text-xs text-text-muted">
                    {activitySearch || activityFilter !== "all"
                      ? "No records match your search or filter."
                      : "This candidate has not unlocked any recruiter contacts yet."}
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-border-subtle bg-surface-subtle/50 text-2xs font-semibold uppercase tracking-wider text-text-muted">
                      <tr>
                        <th className="px-4 py-3">Job &amp; Company</th>
                        <th className="px-4 py-3">Type</th>
                        <th className="px-4 py-3">Amount</th>
                        <th className="px-4 py-3">Payment / Order Ref</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3 text-right">Date &amp; Time</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-subtle">
                      {filteredUnlocks.map((u) => (
                        <tr key={u.id} className="transition hover:bg-surface-subtle/40">
                          {/* Job & Company */}
                          <td className="px-4 py-3.5">
                            <div className="flex items-center gap-2">
                              <div className="grid h-7 w-7 shrink-0 place-items-center rounded-control bg-brand-soft text-brand">
                                <RiBriefcase2Fill size={14} />
                              </div>
                              <div className="min-w-0">
                                <Link
                                  href={`/jobs/${u.jobId}`}
                                  target="_blank"
                                  className="font-semibold text-text-primary hover:text-brand hover:underline inline-flex items-center gap-1 truncate max-w-xs"
                                >
                                  {u.jobTitle}
                                  <RiExternalLinkLine size={10} className="shrink-0 text-text-muted" />
                                </Link>
                                <p className="text-2xs text-text-muted truncate">
                                  {u.jobCompany} • {u.jobLocation}
                                </p>
                              </div>
                            </div>
                          </td>

                          {/* Unlock Type */}
                          <td className="px-4 py-3.5">
                            {u.unlockType === "paid" ? (
                              <span className="inline-flex items-center gap-1 rounded-pill bg-status-success/10 px-2 py-0.5 text-3xs font-bold uppercase tracking-wider text-status-success">
                                <RiBankCardFill size={10} /> Paid Unlock
                              </span>
                            ) : u.unlockType === "referral_balance" ? (
                              <span className="inline-flex items-center gap-1 rounded-pill bg-purple-500/10 px-2 py-0.5 text-3xs font-bold uppercase tracking-wider text-purple-600">
                                <RiCoinsFill size={10} /> Referral Balance
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-pill bg-sky-500/10 px-2 py-0.5 text-3xs font-bold uppercase tracking-wider text-sky-600">
                                <RiGiftFill size={10} /> Free Promo
                              </span>
                            )}
                          </td>

                          {/* Amount */}
                          <td className="px-4 py-3.5">
                            <span className="font-semibold tabular-nums text-text-primary">
                              ₹{u.amountInr}
                            </span>
                          </td>

                          {/* Reference ID */}
                          <td className="px-4 py-3.5">
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono text-3xs text-text-secondary truncate max-w-[140px]" title={u.razorpayPaymentId || u.razorpayOrderId}>
                                {u.razorpayPaymentId || u.razorpayOrderId}
                              </span>
                              {(u.razorpayPaymentId || u.razorpayOrderId) && (
                                <button
                                  type="button"
                                  onClick={() => handleCopyPaymentId(u.razorpayPaymentId || u.razorpayOrderId)}
                                  className="text-text-muted hover:text-brand transition cursor-pointer"
                                  title="Copy reference ID"
                                >
                                  {copiedPaymentId === (u.razorpayPaymentId || u.razorpayOrderId) ? (
                                    <RiCheckLine size={12} className="text-status-success" />
                                  ) : (
                                    <RiFileCopyFill size={12} />
                                  )}
                                </button>
                              )}
                            </div>
                          </td>

                          {/* Status */}
                          <td className="px-4 py-3.5">
                            <span className="inline-flex items-center gap-1 text-3xs font-semibold capitalize text-status-success">
                              <RiCheckboxCircleFill size={11} /> {u.status}
                            </span>
                          </td>

                          {/* Date */}
                          <td className="px-4 py-3.5 text-right text-2xs text-text-muted whitespace-nowrap">
                            {formatDateTime(u.createdAt)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2B: POSTED JOBS */}
        {activeTab === "posted_jobs" && (
          <div className="rounded-panel bg-surface-card p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-text-primary">
                  Jobs Posted by User
                </h2>
                <p className="text-xs text-text-muted">
                  All job listings submitted by this user across published, pending, and archived states
                </p>
              </div>
              <span className="text-xs font-semibold text-text-secondary">
                {postedJobs.length} {postedJobs.length === 1 ? "job" : "jobs"}
              </span>
            </div>

            {postedJobs.length === 0 ? (
              <div className="py-10 text-center">
                <RiBriefcase2Fill size={24} className="mx-auto text-text-secondary mb-2" />
                <p className="text-xs font-semibold text-text-primary">No posted jobs yet</p>
                <p className="text-2xs text-text-muted mt-0.5">
                  This user has not submitted any job postings.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-border-subtle bg-surface-subtle text-3xs font-bold uppercase tracking-wider text-text-muted">
                    <tr>
                      <th className="px-4 py-3">Role &amp; Company</th>
                      <th className="px-4 py-3">Location</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Views</th>
                      <th className="px-4 py-3 text-right">Posted Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle">
                    {postedJobs.map((job) => (
                      <tr key={job.id} className="transition hover:bg-surface-subtle/40">
                        <td className="px-4 py-3.5">
                          <Link
                            href={`/admin/jobs/${job.id}`}
                            className="font-semibold text-text-primary hover:text-brand hover:underline inline-flex items-center gap-1"
                          >
                            {job.title}
                          </Link>
                          <p className="text-2xs text-text-muted">{job.company}</p>
                        </td>
                        <td className="px-4 py-3.5 text-text-secondary">{job.location}</td>
                        <td className="px-4 py-3.5">
                          {job.status === "published" && !job.requiresReview ? (
                            <span className="inline-flex items-center rounded-pill bg-status-success/10 px-2 py-0.5 text-3xs font-bold uppercase tracking-wider text-status-success">
                              Published
                            </span>
                          ) : job.status === "draft" || job.requiresReview ? (
                            <span className="inline-flex items-center rounded-pill bg-amber-500/10 px-2 py-0.5 text-3xs font-bold uppercase tracking-wider text-amber-600">
                              Pending Review
                            </span>
                          ) : (
                            <span className="inline-flex items-center rounded-pill bg-surface-subtle px-2 py-0.5 text-3xs font-bold uppercase tracking-wider text-text-muted">
                              {job.status}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3.5 tabular-nums text-text-secondary">
                          {job.views.toLocaleString()}
                        </td>
                        <td className="px-4 py-3.5 text-right text-2xs text-text-muted whitespace-nowrap">
                          {formatDate(job.postedDate)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: REFERRAL PROGRAM */}
        {activeTab === "referral" && (
          <div className="space-y-6">
            <div className="rounded-panel bg-surface-card p-6 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand">
                    <RiMoneyRupeeCircleFill size={18} />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-text-primary">
                      Referral Partner Details
                    </h2>
                    <p className="text-xs text-text-muted">
                      Affiliate program metrics, verified unlock earnings, and UPI settlements
                    </p>
                  </div>
                </div>

                {referralData?.isPartner ? (
                  <span className="inline-flex items-center gap-1.5 rounded-pill bg-brand-soft px-3 py-1 text-xs font-bold text-brand">
                    <RiCheckboxCircleFill size={13} /> Active Affiliate Partner
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-pill bg-surface-subtle px-3 py-1 text-xs font-medium text-text-muted">
                    Not Enrolled in Referral Program
                  </span>
                )}
              </div>

              {referralData?.isPartner ? (
                <>
                  {/* Financial KPI Cards */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="rounded-card bg-surface-subtle/60 p-4">
                      <span className="text-2xs text-text-muted uppercase font-semibold">Total Earned</span>
                      <p className="mt-1 text-xl font-bold text-text-primary">
                        ₹{referralData.totalEarned ?? 0}
                      </p>
                      <span className="text-3xs text-text-muted">All-time commissions</span>
                    </div>

                    <div className="rounded-card bg-surface-subtle/60 p-4">
                      <span className="text-2xs text-text-muted uppercase font-semibold">Available Balance</span>
                      <p className="mt-1 text-xl font-bold text-status-success">
                        ₹{referralData.available ?? 0}
                      </p>
                      <span className="text-3xs text-text-muted">Eligible for next payout</span>
                    </div>

                    <div className="rounded-card bg-surface-subtle/60 p-4">
                      <span className="text-2xs text-text-muted uppercase font-semibold">Total Paid Out</span>
                      <p className="mt-1 text-xl font-bold text-text-primary">
                        ₹{referralData.totalPaidOut ?? 0}
                      </p>
                      <span className="text-3xs text-text-muted">Settled via UPI</span>
                    </div>

                    <div className="rounded-card bg-surface-subtle/60 p-4">
                      <span className="text-2xs text-text-muted uppercase font-semibold">Attributed Unlocks</span>
                      <p className="mt-1 text-xl font-bold text-brand">
                        {referralData.totalUnlocks ?? 0}
                      </p>
                      <span className="text-3xs text-text-muted">Verified contact unlocks</span>
                    </div>
                  </div>

                  {/* Partner Credentials */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                    <div className="rounded-card bg-surface-subtle/50 p-3.5 space-y-1">
                      <span className="text-2xs font-semibold text-text-muted uppercase">Referral Code</span>
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-bold text-brand">
                          {referralData.partnerCode}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            if (referralData.partnerCode) {
                              navigator.clipboard.writeText(referralData.partnerCode);
                              setCopiedCode(true);
                              toast.success("Referral code copied!");
                              setTimeout(() => setCopiedCode(false), 2000);
                            }
                          }}
                          className="text-text-muted hover:text-brand transition cursor-pointer"
                        >
                          {copiedCode ? <RiCheckLine size={14} className="text-status-success" /> : <RiFileCopyFill size={14} />}
                        </button>
                      </div>
                    </div>

                    <div className="rounded-card bg-surface-subtle/50 p-3.5 space-y-1">
                      <span className="text-2xs font-semibold text-text-muted uppercase">UPI Payout ID</span>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-text-primary">
                          {referralData.upiId || "Not set yet"}
                        </span>
                        {referralData.upiId && (
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard.writeText(referralData.upiId!);
                              setCopiedUpi(true);
                              toast.success("UPI ID copied!");
                              setTimeout(() => setCopiedUpi(false), 2000);
                            }}
                            className="text-text-muted hover:text-brand transition cursor-pointer"
                          >
                            {copiedUpi ? <RiCheckLine size={14} className="text-status-success" /> : <RiFileCopyFill size={14} />}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <div className="rounded-card bg-surface-subtle/50 p-8 text-center text-xs text-text-muted">
                  This candidate has not generated a referral link or enrolled in the affiliate program yet.
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* DELETE CONFIRMATION MODAL */}
      <Modal
        isOpen={isDeleteModalOpen}
        onClose={() => !deleting && setIsDeleteModalOpen(false)}
        title="Delete Candidate Account"
        maxWidth="md"
      >
        <div className="space-y-4">
          <p className="text-xs sm:text-sm text-text-secondary leading-relaxed">
            Are you sure you want to permanently delete{" "}
            <strong className="text-text-primary">{name}</strong> ({candidate.email})?
            This will remove their profile, resume links, unlock records, and Supabase auth account. This action cannot be undone.
          </p>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              disabled={deleting}
              onClick={() => setIsDeleteModalOpen(false)}
              className="inline-flex h-9 items-center rounded-control bg-surface-subtle px-4 text-xs font-semibold text-text-primary transition-colors hover:bg-brand-soft hover:text-brand disabled:opacity-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={handleDelete}
              className="inline-flex h-9 items-center gap-1.5 rounded-control bg-status-error px-4 text-xs font-semibold text-white shadow-2xs transition hover:bg-status-error/90 disabled:opacity-50 cursor-pointer"
            >
              {deleting ? "Deleting..." : "Permanently Delete"}
            </button>
          </div>
        </div>
      </Modal>

      <ProjectPreviewModal
        project={selectedProject}
        onClose={() => setSelectedProject(null)}
      />
    </div>
  );
}
