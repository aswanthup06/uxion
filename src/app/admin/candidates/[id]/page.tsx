"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import toast from "react-hot-toast";
import {
  ArrowLeft,
  CheckCircle2,
  Mail,
  MapPin,
  Phone,
  Globe,
  Linkedin,
  Github,
  FileText,
  ExternalLink,
  Copy,
  Check,
  Calendar,
  Clock,
  ShieldCheck,
  Trash2,
  AlertTriangle,
  User,
  IndianRupee,
  Unlock,
  CreditCard,
  Gift,
  Coins,
  Search,
  Receipt,
  BriefcaseBusiness,
  Briefcase,
  Laptop,
  Building2,
  ArrowUpRight,
} from "lucide-react";
import type { CandidateProfile } from "@/context/AuthContext";
import CandidateDetailSkeleton from "@/app/components/CandidateDetailSkeleton";
import Modal from "@/app/components/Modal";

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

  const [candidate, setCandidate] = useState<CandidateProfile | null>(null);
  const [authMeta, setAuthMeta] = useState<AuthMeta | null>(null);
  const [referralData, setReferralData] = useState<CandidateReferralData | null>(null);
  const [unlockActivity, setUnlockActivity] = useState<UnlockActivity | null>(null);
  const [postedJobs, setPostedJobs] = useState<
    Array<{
      id: string;
      title: string;
      company: string;
      location: string;
      status: string;
      requiresReview: boolean;
      postedDate: string;
      views: number;
    }>
  >([]);

  const [activeTab, setActiveTab] = useState<"overview" | "activity" | "posted_jobs" | "referral">("overview");
  const [activityFilter, setActivityFilter] = useState<"all" | "paid" | "free" | "referral_balance">("all");
  const [activitySearch, setActivitySearch] = useState("");

  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [copiedPaymentId, setCopiedPaymentId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [avatarError, setAvatarError] = useState(false);
  const [copiedId, setCopiedId] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const fetchCandidate = useCallback(async () => {
    if (!candidateId) return;
    setLoading(true);
    setError(null);

    try {
      const res = await fetch(`/api/admin/candidates/${candidateId}`, {
        cache: "no-store",
      });

      if (!res.ok) {
        if (res.status === 404) {
          throw new Error("Candidate profile not found.");
        }
        throw new Error("Failed to load candidate details.");
      }

      const data = await res.json();
      setCandidate(data.candidate);
      setAuthMeta(data.authMeta || null);
      setReferralData(data.referralData || null);
      setUnlockActivity(data.unlockActivity || null);
      setPostedJobs(Array.isArray(data.postedJobs) ? data.postedJobs : []);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "An error occurred";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [candidateId]);

  useEffect(() => {
    fetchCandidate();
  }, [fetchCandidate]);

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
    return <CandidateDetailSkeleton />;
  }

  if (error || !candidate) {
    return (
      <div className="min-h-screen bg-surface-base px-4 py-12">
        <div className="mx-auto max-w-xl text-center">
          <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-full bg-status-error-bg text-status-error">
            <AlertTriangle size={24} />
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
              className="inline-flex h-9 items-center gap-1.5 rounded-control border border-border-default bg-surface-card px-4 text-xs font-semibold text-text-primary transition hover:border-brand hover:text-brand"
            >
              <ArrowLeft size={14} /> Back to Candidates
            </Link>
            <button
              onClick={() => fetchCandidate()}
              className="inline-flex h-9 items-center rounded-control bg-brand px-4 text-xs font-semibold text-white transition hover:bg-brand-hover"
            >
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  const name = candidate.full_name || "Unnamed Candidate";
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
        {/* TOP BREADCRUMB / BACK BAR */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle pb-4">
          <div className="flex items-center gap-2">
            <Link
              href="/admin/candidates"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-text-muted transition hover:text-brand"
            >
              <ArrowLeft size={14} /> Candidates
            </Link>
            <span className="text-xs text-text-muted">/</span>
            <span className="text-xs font-semibold text-text-primary truncate max-w-[200px] sm:max-w-xs">
              {name}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href={`/candidates/${candidate.id}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-8.5 items-center gap-1.5 rounded-control border border-border-default bg-surface-card px-3 text-xs font-semibold text-text-primary shadow-2xs transition hover:border-brand hover:bg-brand-soft hover:text-brand"
            >
              <span>Public Profile</span>
              <ExternalLink size={12} />
            </Link>

            <button
              type="button"
              onClick={() => setIsDeleteModalOpen(true)}
              className="inline-flex h-8.5 items-center gap-1.5 rounded-control border border-status-error/30 bg-status-error-bg/30 px-3 text-xs font-semibold text-status-error transition hover:bg-status-error-bg/60 cursor-pointer"
            >
              <Trash2 size={13} />
              <span>Delete</span>
            </button>
          </div>
        </div>

        {/* HERO CARD */}
        <div className="rounded-panel border border-border-default bg-surface-card p-6 sm:p-8 shadow-xs">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 sm:gap-6">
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
                  className="h-20 w-20 rounded-full object-cover border-2 border-border-default shadow-xs"
                />
              ) : (
                <div className="grid h-20 w-20 place-items-center rounded-full bg-brand-soft text-2xl font-bold text-brand shadow-xs">
                  {initials}
                </div>
              )}
              <span
                className="absolute -bottom-1 -right-1 grid h-6 w-6 place-items-center rounded-full bg-brand text-white shadow-xs"
                title="Google verified candidate"
              >
                <CheckCircle2 size={14} />
              </span>
            </div>

            {/* Candidate Identity */}
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-bold text-text-primary tracking-tight">
                  {name}
                </h1>
                <span className="inline-flex items-center gap-1 rounded-pill bg-brand-soft px-2.5 py-0.5 text-3xs font-bold uppercase tracking-wider text-brand">
                  <ShieldCheck size={11} /> Google Verified
                </span>
                <span className="rounded-pill bg-surface-subtle px-2 py-0.5 text-3xs font-semibold text-text-muted capitalize">
                  {candidate.role || "Candidate"}
                </span>
                {referralData?.isPartner && (
                  <span className="inline-flex items-center gap-1 rounded-pill bg-brand px-2 py-0.5 text-3xs font-bold uppercase tracking-wider text-white">
                    <IndianRupee size={10} /> Partner
                  </span>
                )}
                {unlockActivity && unlockActivity.total > 0 && (
                  <span className="rounded-pill bg-surface-subtle px-2.5 py-0.5 text-3xs font-semibold text-text-secondary border border-border-subtle">
                    {unlockActivity.total} {unlockActivity.total === 1 ? "Unlock" : "Unlocks"}
                  </span>
                )}
              </div>

              {candidate.headline && (
                <p className="mt-1 text-sm font-medium text-text-secondary">
                  {candidate.headline}
                </p>
              )}

              {/* Meta row */}
              <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-text-secondary">
                <a
                  href={`mailto:${candidate.email}`}
                  className="inline-flex items-center gap-1.5 hover:text-brand hover:underline font-medium"
                >
                  <Mail size={13} className="text-text-muted" />
                  {candidate.email}
                </a>

                {candidate.location && (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin size={13} className="text-text-muted" />
                    {candidate.location}
                  </span>
                )}

                {candidate.phone && (
                  <a
                    href={`tel:${candidate.phone}`}
                    className="inline-flex items-center gap-1.5 hover:text-brand hover:underline"
                  >
                    <Phone size={13} className="text-text-muted" />
                    {candidate.phone}
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* NAVIGATION TABS */}
        <div className="flex border-b border-border-default gap-2 sm:gap-4 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab("overview")}
            className={`inline-flex items-center gap-2 pb-3 pt-1 text-xs sm:text-sm font-semibold transition border-b-2 cursor-pointer ${
              activeTab === "overview"
                ? "border-brand text-brand"
                : "border-transparent text-text-secondary hover:text-text-primary"
            }`}
          >
            <User size={15} />
            <span>Profile Overview</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("activity")}
            className={`inline-flex items-center gap-2 pb-3 pt-1 text-xs sm:text-sm font-semibold transition border-b-2 cursor-pointer ${
              activeTab === "activity"
                ? "border-brand text-brand"
                : "border-transparent text-text-secondary hover:text-text-primary"
            }`}
          >
            <Unlock size={15} />
            <span>Contact Unlocks &amp; Activity</span>
            {unlockActivity && (
              <span
                className={`rounded-pill px-2 py-0.2 text-3xs font-bold ${
                  activeTab === "activity"
                    ? "bg-brand text-white"
                    : "bg-surface-subtle text-text-muted"
                }`}
              >
                {unlockActivity.total}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("posted_jobs")}
            className={`inline-flex items-center gap-2 pb-3 pt-1 text-xs sm:text-sm font-semibold transition border-b-2 cursor-pointer ${
              activeTab === "posted_jobs"
                ? "border-brand text-brand"
                : "border-transparent text-text-secondary hover:text-text-primary"
            }`}
          >
            <BriefcaseBusiness size={15} />
            <span>Posted Jobs</span>
            <span
              className={`rounded-pill px-2 py-0.2 text-3xs font-bold ${
                activeTab === "posted_jobs"
                  ? "bg-brand text-white"
                  : "bg-surface-subtle text-text-muted"
              }`}
            >
              {postedJobs.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("referral")}
            className={`inline-flex items-center gap-2 pb-3 pt-1 text-xs sm:text-sm font-semibold transition border-b-2 cursor-pointer ${
              activeTab === "referral"
                ? "border-brand text-brand"
                : "border-transparent text-text-secondary hover:text-text-primary"
            }`}
          >
            <IndianRupee size={15} />
            <span>Referral Partner</span>
            {referralData?.isPartner && (
              <span className="h-1.5 w-1.5 rounded-full bg-status-success animate-pulse" />
            )}
          </button>
        </div>

        {/* TAB 1: PROFILE OVERVIEW */}
        {activeTab === "overview" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* LEFT 2 COLUMNS: Bio, Skills, Resume, Socials */}
            <div className="lg:col-span-2 space-y-6">
              {/* Summary / Bio */}
              <div className="rounded-panel border border-border-default bg-surface-card p-6 shadow-xs">
                <h2 className="text-xs font-bold uppercase tracking-wider text-text-muted mb-3">
                  About / Summary
                </h2>
                {candidate.summary ? (
                  <p className="text-xs sm:text-sm text-text-secondary leading-relaxed whitespace-pre-wrap">
                    {candidate.summary}
                  </p>
                ) : (
                  <p className="text-xs text-text-muted italic">
                    No summary provided by candidate yet.
                  </p>
                )}
              </div>

              {/* Work Experience */}
              <div className="rounded-panel border border-border-default bg-surface-card p-6 shadow-xs">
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
                              <ArrowUpRight size={11} />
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

              {/* Skills & Technologies */}
              <div className="rounded-panel border border-border-default bg-surface-card p-6 shadow-xs">
                <h2 className="text-xs font-bold uppercase tracking-wider text-text-muted mb-3">
                  Skills &amp; Expertise
                </h2>
                {candidate.skills && candidate.skills.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {candidate.skills.map((skill) => (
                      <span
                        key={skill}
                        className="inline-flex items-center rounded-control bg-surface-subtle px-3 py-1.5 text-xs font-medium text-text-primary border border-border-subtle"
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
              <div className="rounded-panel border border-border-default bg-surface-card p-6 shadow-xs">
                <h2 className="text-xs font-bold uppercase tracking-wider text-text-muted mb-3">
                  Resume / CV Document
                </h2>
                {candidate.resume_url ? (
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 rounded-card border border-border-subtle bg-surface-subtle/50 p-4">
                    <div className="flex items-center gap-3">
                      <div className="grid h-10 w-10 shrink-0 place-items-center rounded-control bg-brand-soft text-brand">
                        <FileText size={20} />
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-text-primary">
                          {candidate.resume_name || `${name.replace(/\s+/g, "_")}_Resume.pdf`}
                        </p>
                        <span className="text-2xs text-text-muted">PDF Document</span>
                      </div>
                    </div>

                    <a
                      href={candidate.resume_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-9 items-center gap-1.5 rounded-control bg-brand px-4 text-xs font-semibold text-white shadow-2xs transition hover:bg-brand-hover"
                    >
                      <FileText size={13} />
                      <span>View Resume PDF</span>
                      <ExternalLink size={12} />
                    </a>
                  </div>
                ) : (
                  <p className="text-xs text-text-muted italic">
                    Candidate has not uploaded a resume yet.
                  </p>
                )}
              </div>

              {/* Social & Professional Links */}
              <div className="rounded-panel border border-border-default bg-surface-card p-6 shadow-xs">
                <h2 className="text-xs font-bold uppercase tracking-wider text-text-muted mb-3">
                  Portfolio &amp; External Links
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {candidate.portfolio_url ? (
                    <a
                      href={candidate.portfolio_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between rounded-card border border-border-subtle bg-surface-subtle/40 p-3 text-xs font-medium text-text-primary hover:border-brand hover:text-brand transition"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Globe size={14} className="text-text-muted" /> Portfolio
                      </span>
                      <ExternalLink size={12} className="text-text-muted" />
                    </a>
                  ) : (
                    <div className="rounded-card border border-dashed border-border-subtle p-3 text-2xs text-text-muted text-center">
                      No Portfolio Link
                    </div>
                  )}

                  {candidate.linkedin_url ? (
                    <a
                      href={candidate.linkedin_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between rounded-card border border-border-subtle bg-surface-subtle/40 p-3 text-xs font-medium text-text-primary hover:border-brand hover:text-brand transition"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Linkedin size={14} className="text-text-muted" /> LinkedIn
                      </span>
                      <ExternalLink size={12} className="text-text-muted" />
                    </a>
                  ) : (
                    <div className="rounded-card border border-dashed border-border-subtle p-3 text-2xs text-text-muted text-center">
                      No LinkedIn Link
                    </div>
                  )}

                  {candidate.github_url ? (
                    <a
                      href={candidate.github_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between rounded-card border border-border-subtle bg-surface-subtle/40 p-3 text-xs font-medium text-text-primary hover:border-brand hover:text-brand transition"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Github size={14} className="text-text-muted" /> GitHub
                      </span>
                      <ExternalLink size={12} className="text-text-muted" />
                    </a>
                  ) : (
                    <div className="rounded-card border border-dashed border-border-subtle p-3 text-2xs text-text-muted text-center">
                      No GitHub Link
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: Job Preferences, Account & Auth Sidebar */}
            <div className="space-y-6">
              {/* Job Preferences Box */}
              <div className="rounded-panel border border-border-default bg-surface-card p-6 shadow-xs space-y-4">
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
                          <BriefcaseBusiness size={12} className="text-brand" />
                          Categories
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {candidate.categories.map((cat) => (
                            <span
                              key={cat}
                              className="inline-flex items-center rounded-pill border border-border-default bg-surface-base px-2.5 py-0.5 text-2xs font-medium text-text-primary"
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
                          <Briefcase size={12} className="text-brand" />
                          Target Roles
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {candidate.target_roles.map((role) => (
                            <span
                              key={role}
                              className="inline-flex items-center rounded-pill border border-brand/20 bg-brand-soft/30 px-2.5 py-0.5 text-2xs font-medium text-brand"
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
                          <MapPin size={12} className="text-brand" />
                          Target Locations
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {candidate.target_locations.map((loc) => {
                            const isRemote = loc.toLowerCase().includes("remote");
                            return (
                              <span
                                key={loc}
                                className={`inline-flex items-center gap-1 rounded-pill border px-2.5 py-0.5 text-2xs font-medium ${
                                  isRemote
                                    ? "border-emerald-500/20 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-950/30 dark:text-emerald-300"
                                    : "border-border-default bg-surface-subtle text-text-secondary"
                                }`}
                              >
                                {isRemote && <Laptop size={10} />}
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
                          <Building2 size={12} className="text-brand" />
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
              <div className="rounded-panel border border-border-default bg-surface-card p-6 shadow-xs space-y-4">
                <h2 className="text-xs font-bold uppercase tracking-wider text-text-muted">
                  Account &amp; Auth Details
                </h2>

                <div className="space-y-3 divide-y divide-border-subtle text-xs">
                  {/* User ID */}
                  <div className="pt-2 first:pt-0">
                    <span className="text-2xs text-text-muted block">Supabase User ID</span>
                    <div className="mt-1 flex items-center justify-between gap-2 rounded-control bg-surface-subtle px-2.5 py-1.5 border border-border-subtle">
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
                          <Check size={13} className="text-status-success" />
                        ) : (
                          <Copy size={13} />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Auth Provider */}
                  <div className="pt-3">
                    <span className="text-2xs text-text-muted block">Authentication Provider</span>
                    <span className="mt-0.5 inline-flex items-center gap-1.5 font-semibold text-text-primary capitalize">
                      <ShieldCheck size={13} className="text-brand" />
                      {authMeta?.provider || "Google"}
                    </span>
                  </div>

                  {/* Joined Date */}
                  <div className="pt-3">
                    <span className="text-2xs text-text-muted block">Registered On</span>
                    <span className="mt-0.5 inline-flex items-center gap-1.5 text-text-primary">
                      <Calendar size={13} className="text-text-muted" />
                      {formatDate(authMeta?.created_at || candidate.created_at)}
                    </span>
                  </div>

                  {/* Last Active */}
                  <div className="pt-3">
                    <span className="text-2xs text-text-muted block">Last Sign-in</span>
                    <span className="mt-0.5 inline-flex items-center gap-1.5 text-text-primary">
                      <Clock size={13} className="text-text-muted" />
                      {formatDateTime(authMeta?.last_sign_in_at)}
                    </span>
                  </div>

                  {/* Status */}
                  <div className="pt-3">
                    <span className="text-2xs text-text-muted block">Status</span>
                    <span className="mt-0.5 inline-flex items-center gap-1.5 font-semibold text-brand">
                      <span className="h-1.5 w-1.5 rounded-full bg-brand" />
                      Active &amp; Verified
                    </span>
                  </div>
                </div>
              </div>

              {/* Quick Actions Box */}
              <div className="rounded-panel border border-border-default bg-surface-card p-6 shadow-xs space-y-3">
                <h2 className="text-xs font-bold uppercase tracking-wider text-text-muted">
                  Admin Actions
                </h2>

                <a
                  href={`mailto:${candidate.email}`}
                  className="flex h-9 w-full items-center justify-center gap-2 rounded-control bg-brand px-4 text-xs font-semibold text-white shadow-2xs transition hover:bg-brand-hover"
                >
                  <Mail size={13} /> Send Direct Email
                </a>

                <Link
                  href={`/candidates/${candidate.id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-9 w-full items-center justify-center gap-2 rounded-control border border-border-default bg-surface-card px-4 text-xs font-semibold text-text-primary shadow-2xs transition hover:border-brand hover:text-brand"
                >
                  <ExternalLink size={13} /> Preview Public Page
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
              <div className="rounded-panel border border-border-default bg-surface-card p-5 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-2xs font-bold uppercase tracking-wider text-text-muted">
                    Total Unlocks
                  </span>
                  <div className="grid h-8 w-8 place-items-center rounded-control bg-brand-soft text-brand">
                    <Unlock size={16} />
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
              <div className="rounded-panel border border-border-default bg-surface-card p-5 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-2xs font-bold uppercase tracking-wider text-text-muted">
                    Paid (Razorpay)
                  </span>
                  <div className="grid h-8 w-8 place-items-center rounded-control bg-status-success/10 text-status-success">
                    <CreditCard size={16} />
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
              <div className="rounded-panel border border-border-default bg-surface-card p-5 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-2xs font-bold uppercase tracking-wider text-text-muted">
                    Free Promo Unlocks
                  </span>
                  <div className="grid h-8 w-8 place-items-center rounded-control bg-sky-500/10 text-sky-600">
                    <Gift size={16} />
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
              <div className="rounded-panel border border-border-default bg-surface-card p-5 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-2xs font-bold uppercase tracking-wider text-text-muted">
                    Referral Credits
                  </span>
                  <div className="grid h-8 w-8 place-items-center rounded-control bg-purple-500/10 text-purple-600">
                    <Coins size={16} />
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
            <div className="rounded-panel border border-border-default bg-surface-card p-6 shadow-xs space-y-4">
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
                  <Search
                    size={14}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted"
                  />
                  <input
                    type="text"
                    value={activitySearch}
                    onChange={(e) => setActivitySearch(e.target.value)}
                    placeholder="Search job, company, ID..."
                    className="h-9 w-full rounded-control border border-border-default bg-surface-subtle pl-9 pr-3 text-xs text-text-primary placeholder:text-text-muted outline-none focus:border-brand"
                  />
                </div>
              </div>

              {/* FILTER PILLS */}
              <div className="flex flex-wrap items-center gap-2 border-b border-border-subtle pb-3 text-xs">
                <button
                  type="button"
                  onClick={() => setActivityFilter("all")}
                  className={`rounded-pill px-3 py-1 font-semibold transition cursor-pointer ${
                    activityFilter === "all"
                      ? "bg-brand text-white"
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
                      ? "bg-status-success text-white"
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
                <div className="rounded-card border border-dashed border-border-subtle p-10 text-center">
                  <div className="mx-auto mb-2 grid h-10 w-10 place-items-center rounded-full bg-surface-subtle text-text-muted">
                    <Receipt size={18} />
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
                                <BriefcaseBusiness size={14} />
                              </div>
                              <div className="min-w-0">
                                <Link
                                  href={`/jobs/${u.jobId}`}
                                  target="_blank"
                                  className="font-semibold text-text-primary hover:text-brand hover:underline inline-flex items-center gap-1 truncate max-w-xs"
                                >
                                  {u.jobTitle}
                                  <ExternalLink size={10} className="shrink-0 text-text-muted" />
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
                                <CreditCard size={10} /> Paid Unlock
                              </span>
                            ) : u.unlockType === "referral_balance" ? (
                              <span className="inline-flex items-center gap-1 rounded-pill bg-purple-500/10 px-2 py-0.5 text-3xs font-bold uppercase tracking-wider text-purple-600">
                                <Coins size={10} /> Referral Balance
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-pill bg-sky-500/10 px-2 py-0.5 text-3xs font-bold uppercase tracking-wider text-sky-600">
                                <Gift size={10} /> Free Promo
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
                                    <Check size={12} className="text-status-success" />
                                  ) : (
                                    <Copy size={12} />
                                  )}
                                </button>
                              )}
                            </div>
                          </td>

                          {/* Status */}
                          <td className="px-4 py-3.5">
                            <span className="inline-flex items-center gap-1 text-3xs font-semibold capitalize text-status-success">
                              <CheckCircle2 size={11} /> {u.status}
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
          <div className="rounded-panel border border-border-default bg-surface-card p-6 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle pb-4">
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
                <BriefcaseBusiness size={24} className="mx-auto text-text-muted mb-2" />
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
            <div className="rounded-panel border border-border-default bg-surface-card p-6 shadow-xs space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle pb-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand">
                    <IndianRupee size={20} />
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
                    <CheckCircle2 size={13} /> Active Affiliate Partner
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
                    <div className="rounded-card border border-border-subtle bg-surface-subtle/50 p-4">
                      <span className="text-2xs text-text-muted uppercase font-semibold">Total Earned</span>
                      <p className="mt-1 text-xl font-bold text-text-primary">
                        ₹{referralData.totalEarned ?? 0}
                      </p>
                      <span className="text-3xs text-text-muted">All-time commissions</span>
                    </div>

                    <div className="rounded-card border border-border-subtle bg-surface-subtle/50 p-4">
                      <span className="text-2xs text-text-muted uppercase font-semibold">Available Balance</span>
                      <p className="mt-1 text-xl font-bold text-status-success">
                        ₹{referralData.available ?? 0}
                      </p>
                      <span className="text-3xs text-text-muted">Eligible for next payout</span>
                    </div>

                    <div className="rounded-card border border-border-subtle bg-surface-subtle/50 p-4">
                      <span className="text-2xs text-text-muted uppercase font-semibold">Total Paid Out</span>
                      <p className="mt-1 text-xl font-bold text-text-primary">
                        ₹{referralData.totalPaidOut ?? 0}
                      </p>
                      <span className="text-3xs text-text-muted">Settled via UPI</span>
                    </div>

                    <div className="rounded-card border border-border-subtle bg-surface-subtle/50 p-4">
                      <span className="text-2xs text-text-muted uppercase font-semibold">Attributed Unlocks</span>
                      <p className="mt-1 text-xl font-bold text-brand">
                        {referralData.totalUnlocks ?? 0}
                      </p>
                      <span className="text-3xs text-text-muted">Verified contact unlocks</span>
                    </div>
                  </div>

                  {/* Partner Credentials */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                    <div className="rounded-card border border-border-subtle p-3.5 space-y-1">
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
                          {copiedCode ? <Check size={14} className="text-status-success" /> : <Copy size={14} />}
                        </button>
                      </div>
                    </div>

                    <div className="rounded-card border border-border-subtle p-3.5 space-y-1">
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
                            {copiedUpi ? <Check size={14} className="text-status-success" /> : <Copy size={14} />}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <div className="rounded-card border border-dashed border-border-subtle p-8 text-center text-xs text-text-muted">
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
              className="inline-flex h-9 items-center rounded-control border border-border-default px-4 text-xs font-semibold text-text-secondary transition hover:bg-surface-subtle disabled:opacity-50 cursor-pointer"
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
    </div>
  );
}
