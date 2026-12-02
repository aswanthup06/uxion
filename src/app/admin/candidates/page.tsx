"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AlertCircle,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  ExternalLink,
  FileText,
  Mail,
  MapPin,
  RefreshCw,
  Search,
  UserCheck,
  Users,
} from "lucide-react";
import type { CandidateProfile } from "@/context/AuthContext";
import SelectMenu from "@/app/components/SelectMenu";
import TableSkeleton from "@/app/components/TableSkeleton";
import RowActionMenu, { type RowActionItem } from "../comp/RowActionMenu";

type AdminCandidate = CandidateProfile & {
  unlock_count?: number;
  unlock_spent_inr?: number;
};

type FilterTab = "all" | "active" | "signed_in_only" | "has_resume" | "has_unlocks";
type SortOption = "newest" | "most_unlocks" | "highest_progress" | "name_asc";

interface AccountProgress {
  percentage: number;
  completedSteps: number;
  totalSteps: number;
  isSignedInOnly: boolean;
}

function getAccountProgress(c: AdminCandidate): AccountProgress {
  const hasAvatar = Boolean(c.avatar_url?.trim());
  const hasHeadline = Boolean(c.headline?.trim());
  const hasLocation = Boolean(c.location?.trim());
  const hasBio = Boolean(c.summary && c.summary.trim().length >= 40);
  const hasSkills = Array.isArray(c.skills) && c.skills.length >= 3;
  const hasAnySkill = Array.isArray(c.skills) && c.skills.length > 0;
  const hasExperience = Array.isArray(c.experiences) && c.experiences.length > 0;
  const hasResume = Boolean(c.resume_url?.trim());
  const hasRoles = Array.isArray(c.target_roles) && c.target_roles.length > 0;
  const hasModes = Array.isArray(c.work_modes) && c.work_modes.length > 0;
  const hasCategories = Array.isArray(c.categories) && c.categories.length > 0;
  const hasPreferences = hasRoles && hasModes;
  const hasLinks = Boolean(
    c.linkedin_url?.trim() || c.portfolio_url?.trim() || c.github_url?.trim(),
  );
  const hasPrimaryLink = Boolean(
    c.linkedin_url?.trim() || c.portfolio_url?.trim(),
  );

  const steps = [
    hasAvatar,
    hasHeadline,
    hasLocation,
    hasBio,
    hasSkills,
    hasExperience,
    hasResume,
    hasPreferences,
    hasPrimaryLink,
  ];
  const completedSteps = steps.filter(Boolean).length;
  const totalSteps = steps.length;
  const percentage = Math.round((completedSteps / totalSteps) * 100);

  // If the user has only OAuth sign-in details (name/email/avatar) and hasn't filled any profile section
  const hasUserEnteredDetails =
    hasHeadline ||
    hasLocation ||
    Boolean(c.summary?.trim()) ||
    hasAnySkill ||
    hasExperience ||
    hasResume ||
    hasRoles ||
    hasModes ||
    hasCategories ||
    hasLinks ||
    Boolean(c.phone?.trim());

  return {
    percentage,
    completedSteps,
    totalSteps,
    isSignedInOnly: !hasUserEnteredDetails,
  };
}

function formatJoinedDate(dateStr?: string) {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function CandidateAvatar({
  avatarUrl,
  name,
  email,
}: {
  avatarUrl?: string | null;
  name?: string | null;
  email?: string | null;
}) {
  const [hasError, setHasError] = useState(false);
  const initial = (name || email || "C").charAt(0).toUpperCase();

  if (avatarUrl && !hasError) {
    return (
      <Image
        src={avatarUrl}
        alt={name || "Avatar"}
        width={36}
        height={36}
        unoptimized
        referrerPolicy="no-referrer"
        onError={() => setHasError(true)}
        className="h-9 w-9 shrink-0 rounded-full object-cover ring-1 ring-surface-muted"
      />
    );
  }

  return (
    <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-soft text-xs font-semibold text-brand">
      {initial}
    </div>
  );
}

function ProgressBadge({ progress }: { progress: AccountProgress }) {
  if (progress.isSignedInOnly) {
    return (
      <span className="text-2xs font-medium text-text-muted">
        Signed in only
      </span>
    );
  }

  const isComplete = progress.percentage === 100;
  return (
    <div className="min-w-[116px] space-y-1">
      <div className="flex items-center justify-between gap-2 text-3xs">
        <span
          className={`font-semibold tabular-nums ${
            isComplete ? "text-brand" : "text-text-primary"
          }`}
        >
          {progress.percentage}%
        </span>
        <span className="text-text-muted">
          {progress.completedSteps}/{progress.totalSteps}
        </span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-pill bg-surface-subtle">
        <div
          className={`h-full rounded-pill transition-all ${
            progress.percentage >= 50 ? "bg-brand" : "bg-status-warning"
          }`}
          style={{ width: `${progress.percentage}%` }}
        />
      </div>
    </div>
  );
}

export default function AdminCandidatesPage() {
  const [candidates, setCandidates] = useState<AdminCandidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterTab, setFilterTab] = useState<FilterTab>("all");
  const [sortBy, setSortBy] = useState<SortOption>("newest");
  const [error, setError] = useState<string | null>(null);

  const refreshCandidates = useCallback(async () => {
    setRefreshing(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/candidates", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to load candidate profiles");
      const data = await res.json();
      setCandidates(Array.isArray(data?.candidates) ? data.candidates : []);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Unable to load candidates";
      setError(msg);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let ignore = false;
    fetch("/api/admin/candidates", { cache: "no-store" })
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load candidate profiles");
        return res.json();
      })
      .then((data) => {
        if (!ignore) {
          setCandidates(Array.isArray(data?.candidates) ? data.candidates : []);
        }
      })
      .catch((err: unknown) => {
        if (!ignore) {
          const msg =
            err instanceof Error ? err.message : "Unable to load candidates";
          setError(msg);
        }
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, []);

  const candidatesWithMeta = useMemo(
    () =>
      candidates.map((c) => ({
        candidate: c,
        progress: getAccountProgress(c),
        unlockCount: c.unlock_count ?? 0,
        unlockSpentInr: c.unlock_spent_inr ?? 0,
      })),
    [candidates],
  );

  const summary = useMemo(() => {
    let activeProfiles = 0;
    let signedInOnly = 0;
    let withResume = 0;
    let withUnlocks = 0;
    let totalUnlocks = 0;

    for (const item of candidatesWithMeta) {
      if (item.progress.isSignedInOnly) signedInOnly++;
      else activeProfiles++;
      if (item.candidate.resume_url) withResume++;
      if (item.unlockCount > 0) withUnlocks++;
      totalUnlocks += item.unlockCount;
    }

    return {
      total: candidatesWithMeta.length,
      activeProfiles,
      signedInOnly,
      withResume,
      withUnlocks,
      totalUnlocks,
    };
  }, [candidatesWithMeta]);

  const filteredAndSorted = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();

    const filtered = candidatesWithMeta.filter(({ candidate, progress, unlockCount }) => {
      if (filterTab === "active" && progress.isSignedInOnly) return false;
      if (filterTab === "signed_in_only" && !progress.isSignedInOnly) return false;
      if (filterTab === "has_resume" && !candidate.resume_url) return false;
      if (filterTab === "has_unlocks" && unlockCount === 0) return false;

      if (!q) return true;
      const haystack = [
        candidate.full_name,
        candidate.email,
        candidate.headline,
        candidate.location,
        ...(Array.isArray(candidate.skills) ? candidate.skills : []),
        ...(Array.isArray(candidate.categories) ? candidate.categories : []),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return haystack.includes(q);
    });

    return filtered.sort((a, b) => {
      if (sortBy === "most_unlocks") {
        if (b.unlockCount !== a.unlockCount) return b.unlockCount - a.unlockCount;
      } else if (sortBy === "highest_progress") {
        if (b.progress.percentage !== a.progress.percentage) {
          return b.progress.percentage - a.progress.percentage;
        }
      } else if (sortBy === "name_asc") {
        const nameA = (a.candidate.full_name || a.candidate.email || "").toLowerCase();
        const nameB = (b.candidate.full_name || b.candidate.email || "").toLowerCase();
        return nameA.localeCompare(nameB);
      }

      const timeA = a.candidate.created_at
        ? new Date(a.candidate.created_at).getTime()
        : 0;
      const timeB = b.candidate.created_at
        ? new Date(b.candidate.created_at).getTime()
        : 0;
      return timeB - timeA;
    });
  }, [candidatesWithMeta, searchQuery, filterTab, sortBy]);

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
              <span className="text-xs text-text-muted">Candidates</span>
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
              Registered Candidates
            </h1>

            <p className="mt-1 text-sm text-text-secondary">
              Track candidate profile progress, resumes, and job contact unlocks.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void refreshCandidates()}
            disabled={refreshing}
            aria-label="Refresh candidates"
            className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 self-start rounded-control bg-surface-card px-3.5 text-xs font-semibold text-text-secondary ring-1 ring-surface-muted transition-all duration-150 hover:bg-surface-subtle/60 hover:text-brand hover:ring-brand/40 active:scale-[0.98] disabled:opacity-50 sm:self-auto"
          >
            <RefreshCw
              size={14}
              className={refreshing ? "animate-spin text-brand" : ""}
            />
            <span>{refreshing ? "Refreshing..." : "Refresh"}</span>
          </button>
        </header>

        {/* Summary KPI Strip */}
        <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-panel bg-surface-card p-4 ring-1 ring-surface-muted transition-all duration-150 hover:ring-brand/30 hover:shadow-card">
            <div className="flex items-center justify-between gap-2">
              <span className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
                Total Candidates
              </span>
              <Users size={15} className="text-brand" />
            </div>
            <p className="mt-2 text-2xl font-bold tabular-nums text-text-primary">
              {loading ? "—" : summary.total.toLocaleString("en-IN")}
            </p>
          </div>

          <div className="rounded-panel bg-surface-card p-4 ring-1 ring-surface-muted transition-all duration-150 hover:ring-brand/30 hover:shadow-card">
            <div className="flex items-center justify-between gap-2">
              <span className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
                Profile Started
              </span>
              <CheckCircle2 size={15} className="text-brand" />
            </div>
            <p className="mt-2 text-2xl font-bold tabular-nums text-brand">
              {loading ? "—" : summary.activeProfiles.toLocaleString("en-IN")}
            </p>
          </div>

          <div className="rounded-panel bg-surface-card p-4 ring-1 ring-surface-muted transition-all duration-150 hover:ring-brand/30 hover:shadow-card">
            <div className="flex items-center justify-between gap-2">
              <span className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
                Signed In Only
              </span>
              <UserCheck size={15} className="text-text-muted" />
            </div>
            <p className="mt-2 text-2xl font-bold tabular-nums text-text-primary">
              {loading ? "—" : summary.signedInOnly.toLocaleString("en-IN")}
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
            <p className="mt-2 text-2xl font-bold tabular-nums text-text-primary">
              {loading ? "—" : summary.totalUnlocks.toLocaleString("en-IN")}
            </p>
          </Link>
        </section>

        {/* Main Card */}
        <section className="overflow-hidden rounded-panel bg-surface-card ring-1 ring-surface-muted">
          {/* Toolbar */}
          <div className="space-y-3 border-b border-surface-muted p-4 sm:p-5">
            <div className="grid gap-3 md:grid-cols-[1.2fr_220px]">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by name, email, role, location, or skill..."
                  className="h-9 w-full rounded-control bg-surface-subtle pl-9 pr-4 text-xs text-text-primary outline-none ring-1 ring-surface-muted transition focus:bg-surface-card focus:ring-2 focus:ring-brand/40"
                />
              </div>

              <SelectMenu
                compact
                searchable={false}
                value={sortBy}
                onChange={(val) => setSortBy(val as SortOption)}
                options={[
                  { label: "Sort: Newest first", value: "newest" },
                  { label: "Sort: Most unlocks", value: "most_unlocks" },
                  { label: "Sort: Highest progress", value: "highest_progress" },
                  { label: "Sort: Name A–Z", value: "name_asc" },
                ]}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1 rounded-control bg-surface-subtle p-1">
                {(
                  [
                    { id: "all", label: `All (${summary.total})` },
                    { id: "active", label: `Profile started (${summary.activeProfiles})` },
                    { id: "signed_in_only", label: `Signed in only (${summary.signedInOnly})` },
                    { id: "has_resume", label: `Has resume (${summary.withResume})` },
                    { id: "has_unlocks", label: `Has unlocks (${summary.withUnlocks})` },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilterTab(tab.id)}
                    className={`cursor-pointer rounded-control px-2.5 py-1 text-2xs font-semibold transition-all duration-150 ${
                      filterTab === tab.id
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
                  {filteredAndSorted.length}
                </span>{" "}
                candidates
              </p>
            </div>
          </div>

          {/* Content */}
          {loading ? (
            <div className="p-4">
              <TableSkeleton rows={6} showHeader />
            </div>
          ) : error ? (
            <div className="p-8 text-center text-status-error">
              <AlertCircle className="mx-auto mb-2 h-6 w-6" />
              <p className="text-sm font-semibold">{error}</p>
              <p className="mt-1 text-xs text-text-muted">
                Make sure the profiles table is created in Supabase.
              </p>
              <button
                type="button"
                onClick={() => void refreshCandidates()}
                className="mt-4 inline-flex h-9 cursor-pointer items-center rounded-control bg-brand px-4 text-xs font-semibold text-text-inverse transition hover:bg-brand-hover"
              >
                Try Again
              </button>
            </div>
          ) : filteredAndSorted.length === 0 ? (
            <div className="p-12 text-center">
              <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-control bg-brand-soft text-brand">
                <Users size={22} />
              </div>
              <h3 className="text-base font-semibold text-text-primary">
                No candidates found
              </h3>
              <p className="mx-auto mt-1 max-w-sm text-xs leading-5 text-text-muted">
                {searchQuery || filterTab !== "all"
                  ? "No candidates match your current search or filter."
                  : "No candidates have signed up yet."}
              </p>
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-surface-muted bg-surface-subtle/60 text-2xs font-semibold uppercase tracking-wider text-text-muted">
                    <tr>
                      <th className="py-3.5 pl-6 pr-4">Candidate</th>
                      <th className="px-4 py-3.5">Account Progress</th>
                      <th className="px-4 py-3.5">Role &amp; Location</th>
                      <th className="px-4 py-3.5">Resume</th>
                      <th className="px-4 py-3.5 text-center">Unlocks</th>
                      <th className="py-3.5 pl-4 pr-6 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-surface-muted/70">
                    {filteredAndSorted.map(
                      ({ candidate, progress, unlockCount, unlockSpentInr }) => (
                        <tr
                          key={candidate.id}
                          className="admin-table-row group"
                        >
                          <td className="py-4 pl-6 pr-4">
                            <div className="flex items-center gap-3">
                              <CandidateAvatar
                                avatarUrl={candidate.avatar_url}
                                name={candidate.full_name}
                                email={candidate.email}
                              />
                              <div className="min-w-0">
                                <Link
                                  href={`/admin/candidates/${candidate.id}`}
                                  className="block truncate font-semibold text-text-primary transition-colors duration-150 group-hover:text-brand"
                                >
                                  {candidate.full_name || "Unnamed Candidate"}
                                </Link>
                                <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-3xs text-text-muted">
                                  <a
                                    href={`mailto:${candidate.email}`}
                                    className="inline-flex items-center gap-1 truncate hover:text-brand hover:underline"
                                  >
                                    <Mail size={10} />
                                    {candidate.email}
                                  </a>
                                  <span>·</span>
                                  <span className="inline-flex items-center gap-1">
                                    <CalendarDays size={10} />
                                    {formatJoinedDate(candidate.created_at)}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </td>

                          <td className="px-4 py-4">
                            <ProgressBadge progress={progress} />
                          </td>

                          <td className="max-w-[260px] px-4 py-4 text-text-secondary">
                            <p className="truncate font-medium text-text-primary">
                              {candidate.headline || (
                                <span className="font-normal italic text-text-muted">
                                  Role not specified
                                </span>
                              )}
                            </p>
                            <p className="mt-0.5 flex items-center gap-1 truncate text-3xs text-text-muted">
                              <MapPin size={10} className="shrink-0" />
                              <span>{candidate.location || "No location"}</span>
                            </p>
                          </td>

                          <td className="whitespace-nowrap px-4 py-4">
                            {candidate.resume_url ? (
                              <a
                                href={candidate.resume_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 font-medium text-brand hover:underline"
                              >
                                <FileText size={13} />
                                <span>View PDF</span>
                              </a>
                            ) : (
                              <span className="text-2xs text-text-muted">
                                No resume
                              </span>
                            )}
                          </td>

                          <td className="whitespace-nowrap px-4 py-4 text-center">
                            {unlockCount > 0 ? (
                              <div className="inline-flex items-baseline justify-center gap-1.5 tabular-nums">
                                <span className="font-semibold text-text-primary">
                                  {unlockCount}
                                </span>
                                {unlockSpentInr > 0 && (
                                  <span className="text-3xs text-text-muted">
                                    ₹{unlockSpentInr.toLocaleString("en-IN")}
                                  </span>
                                )}
                              </div>
                            ) : (
                              <span className="text-2xs text-text-muted">0</span>
                            )}
                          </td>

                          <td className="whitespace-nowrap py-4 pl-4 pr-6 text-right">
                            <RowActionMenu
                              menuLabel={`Actions for ${candidate.full_name || candidate.email || "candidate"}`}
                              primary={{
                                label: "View",
                                href: `/admin/candidates/${candidate.id}`,
                                icon: <ExternalLink size={11} />,
                              }}
                              items={[
                                ...(candidate.resume_url
                                  ? [
                                      {
                                        label: "View Resume PDF",
                                        href: candidate.resume_url,
                                        external: true,
                                        icon: <FileText size={13} className="text-brand" />,
                                      } satisfies RowActionItem,
                                    ]
                                  : []),
                                ...(candidate.email
                                  ? [
                                      {
                                        label: "Email candidate",
                                        href: `mailto:${candidate.email}`,
                                        external: true,
                                        icon: <Mail size={13} />,
                                      } satisfies RowActionItem,
                                    ]
                                  : []),
                              ]}
                            />
                          </td>
                        </tr>
                      ),
                    )}
                  </tbody>
                </table>
              </div>

              {/* Mobile Card View */}
              <div className="divide-y divide-surface-muted/70 md:hidden">
                {filteredAndSorted.map(
                  ({ candidate, progress, unlockCount, unlockSpentInr }) => (
                    <div key={candidate.id} className="space-y-3 p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <CandidateAvatar
                            avatarUrl={candidate.avatar_url}
                            name={candidate.full_name}
                            email={candidate.email}
                          />
                          <div className="min-w-0">
                            <Link
                              href={`/admin/candidates/${candidate.id}`}
                              className="block truncate text-sm font-semibold text-text-primary hover:text-brand"
                            >
                              {candidate.full_name || "Unnamed Candidate"}
                            </Link>
                            <p className="truncate text-3xs text-text-muted">
                              {candidate.email}
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 text-3xs text-text-muted">
                          {formatJoinedDate(candidate.created_at)}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-4">
                        <ProgressBadge progress={progress} />
                        <span className="text-2xs font-semibold text-text-secondary tabular-nums">
                          {unlockCount} {unlockCount === 1 ? "unlock" : "unlocks"}
                          {unlockSpentInr > 0 &&
                            ` (₹${unlockSpentInr.toLocaleString("en-IN")})`}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-surface-muted/60 pt-2.5 text-xs">
                        {candidate.resume_url ? (
                          <a
                            href={candidate.resume_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-medium text-brand"
                          >
                            <FileText size={13} /> View PDF
                          </a>
                        ) : (
                          <span className="text-2xs text-text-muted">
                            No resume
                          </span>
                        )}

                        <Link
                          href={`/admin/candidates/${candidate.id}`}
                          className="inline-flex items-center gap-1 text-2xs font-semibold text-text-primary transition hover:text-brand"
                        >
                          View Profile <ExternalLink size={11} />
                        </Link>
                      </div>
                    </div>
                  ),
                )}
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
