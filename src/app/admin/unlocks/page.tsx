"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  BriefcaseBusiness,
  Coins,
  CreditCard,
  ExternalLink,
  Gift,
  IndianRupee,
  RefreshCw,
  Search,
  Unlock,
  User,
} from "lucide-react";
import TableSkeleton from "@/app/components/TableSkeleton";

type UnlockItem = {
  id: string;
  userId: string;
  userName: string | null;
  userEmail: string | null;
  jobId: string;
  jobTitle: string;
  jobCompany: string;
  amountInr: number;
  grossInr?: number;
  referralCutInr?: number;
  unlockType: "paid" | "free" | "referral_balance";
  razorpayOrderId: string;
  razorpayPaymentId: string | null;
  createdAt: string;
};

type UnlockFilter = "all" | "paid" | "free" | "referral_balance";

function formatDateTime(dateStr: string) {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

function UnlockTypeLabel({ type }: { type: UnlockItem["unlockType"] }) {
  if (type === "paid") {
    return (
      <span className="inline-flex items-center gap-1 text-2xs font-semibold text-status-success">
        <CreditCard size={12} /> Paid
      </span>
    );
  }
  if (type === "referral_balance") {
    return (
      <span className="inline-flex items-center gap-1 text-2xs font-semibold text-brand">
        <Coins size={12} /> Referral
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-2xs font-medium text-text-secondary">
      <Gift size={12} className="text-text-muted" /> Free
    </span>
  );
}

export default function AdminUnlocksPage() {
  const [unlocks, setUnlocks] = useState<UnlockItem[]>([]);
  const [totalEarningsInr, setTotalEarningsInr] = useState(0);
  const [totalGrossInr, setTotalGrossInr] = useState(0);
  const [totalReferralCutInr, setTotalReferralCutInr] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<UnlockFilter>("all");

  const loadUnlocks = useCallback(async () => {
    setRefreshing(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/unlocks", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to load unlocks");
      const data = await res.json();
      setUnlocks(Array.isArray(data?.unlocks) ? data.unlocks : []);
      setTotalEarningsInr(Number(data?.totalEarningsInr) || 0);
      setTotalGrossInr(Number(data?.totalGrossEarningsInr) || 0);
      setTotalReferralCutInr(Number(data?.totalReferralCutInr) || 0);
    } catch (err) {
      console.error(err);
      setError("Failed to load contact unlocks. Please try again.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let ignore = false;
    fetch("/api/admin/unlocks", { cache: "no-store" })
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load unlocks");
        return res.json();
      })
      .then((data) => {
        if (!ignore) {
          setUnlocks(Array.isArray(data?.unlocks) ? data.unlocks : []);
          setTotalEarningsInr(Number(data?.totalEarningsInr) || 0);
          setTotalGrossInr(Number(data?.totalGrossEarningsInr) || 0);
          setTotalReferralCutInr(Number(data?.totalReferralCutInr) || 0);
        }
      })
      .catch((err) => {
        console.error(err);
        if (!ignore) setError("Failed to load contact unlocks. Please try again.");
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, []);

  const counts = useMemo(() => {
    let paid = 0;
    let free = 0;
    let referral = 0;
    for (const u of unlocks) {
      if (u.unlockType === "paid") paid++;
      else if (u.unlockType === "free") free++;
      else referral++;
    }
    return { total: unlocks.length, paid, free, referral };
  }, [unlocks]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return unlocks.filter((u) => {
      if (filter !== "all" && u.unlockType !== filter) return false;
      if (!q) return true;
      return (
        (u.userName || "").toLowerCase().includes(q) ||
        (u.userEmail || "").toLowerCase().includes(q) ||
        u.userId.toLowerCase().includes(q) ||
        u.jobTitle.toLowerCase().includes(q) ||
        u.jobCompany.toLowerCase().includes(q) ||
        (u.razorpayPaymentId || "").toLowerCase().includes(q) ||
        u.razorpayOrderId.toLowerCase().includes(q)
      );
    });
  }, [unlocks, filter, search]);

  return (
    <div className="min-h-screen bg-surface-base text-text-primary">
      <div className="mx-auto w-full max-w-[1360px] space-y-6 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2">
              <span className="flex h-2 w-2 rounded-full bg-brand animate-pulse" />
              <span className="text-2xs font-bold uppercase tracking-wider text-brand">
                Admin Console
              </span>
              <span className="text-text-muted">•</span>
              <span className="text-xs text-text-muted">Contact Unlocks</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
              Contact Unlocks
            </h1>
            <p className="mt-1 text-sm text-text-secondary">
              Verified recruiter contact unlocks and revenue breakdown across jobs.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void loadUnlocks()}
            disabled={refreshing || loading}
            aria-label="Refresh contact unlocks"
            className="inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-1.5 self-start rounded-control bg-surface-card px-3.5 text-xs font-semibold text-text-secondary ring-1 ring-surface-muted transition-all duration-150 hover:bg-surface-subtle/60 hover:text-brand hover:ring-brand/40 active:scale-[0.98] disabled:opacity-50 sm:self-auto"
          >
            <RefreshCw
              size={14}
              className={refreshing ? "animate-spin text-brand" : ""}
            />
            <span>{refreshing ? "Refreshing..." : "Refresh"}</span>
          </button>
        </header>

        {/* Summary Cards */}
        <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-panel bg-surface-card p-4 ring-1 ring-surface-muted transition-all duration-150 hover:ring-brand/30 hover:shadow-card">
            <div className="flex items-center justify-between gap-2">
              <span className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
                Total Unlocks
              </span>
              <Unlock size={15} className="text-brand" />
            </div>
            <p className="mt-2 text-2xl font-bold tabular-nums text-text-primary">
              {loading ? "—" : counts.total.toLocaleString("en-IN")}
            </p>
          </div>

          <div className="rounded-panel bg-surface-card p-4 ring-1 ring-surface-muted transition-all duration-150 hover:ring-brand/30 hover:shadow-card">
            <div className="flex items-center justify-between gap-2">
              <span className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
                Net Earnings
              </span>
              <IndianRupee size={15} className="text-brand" />
            </div>
            <p className="mt-2 text-2xl font-bold tabular-nums text-brand">
              {loading ? "—" : `₹${totalEarningsInr.toLocaleString("en-IN")}`}
            </p>
            {!loading && (
              <p className="mt-1 text-3xs text-text-muted tabular-nums">
                Gross ₹{totalGrossInr.toLocaleString("en-IN")} − Ref ₹
                {totalReferralCutInr.toLocaleString("en-IN")}
              </p>
            )}
          </div>

          <div className="rounded-panel bg-surface-card p-4 ring-1 ring-surface-muted transition-all duration-150 hover:ring-brand/30 hover:shadow-card">
            <div className="flex items-center justify-between gap-2">
              <span className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
                Paid (Razorpay)
              </span>
              <CreditCard size={15} className="text-brand" />
            </div>
            <p className="mt-2 text-2xl font-bold tabular-nums text-text-primary">
              {loading ? "—" : counts.paid.toLocaleString("en-IN")}
            </p>
          </div>

          <div className="rounded-panel bg-surface-card p-4 ring-1 ring-surface-muted transition-all duration-150 hover:ring-brand/30 hover:shadow-card">
            <div className="flex items-center justify-between gap-2">
              <span className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
                Free / Referral
              </span>
              <Gift size={15} className="text-text-muted" />
            </div>
            <p className="mt-2 text-2xl font-bold tabular-nums text-text-primary">
              {loading
                ? "—"
                : (counts.free + counts.referral).toLocaleString("en-IN")}
            </p>
          </div>
        </section>

        {/* Table Card */}
        <section className="overflow-hidden rounded-panel bg-surface-card ring-1 ring-surface-muted">
          <div className="flex flex-col gap-3 border-b border-surface-muted p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div className="flex flex-wrap items-center gap-1 rounded-control bg-surface-subtle p-1">
              {(
                [
                  { id: "all", label: `All (${counts.total})` },
                  { id: "paid", label: `Paid (${counts.paid})` },
                  { id: "free", label: `Free Promo (${counts.free})` },
                  {
                    id: "referral_balance",
                    label: `Referral Credits (${counts.referral})`,
                  },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`cursor-pointer rounded-control px-2.5 py-1 text-2xs font-semibold transition-all duration-150 ${
                    filter === tab.id
                      ? "bg-surface-card text-brand shadow-subtle"
                      : "text-text-muted hover:bg-surface-card/60 hover:text-text-primary"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-72">
              <Search
                size={14}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search candidate, email, job, ref..."
                className="h-9 w-full rounded-control bg-surface-subtle pl-9 pr-3 text-xs text-text-primary placeholder:text-text-muted outline-none ring-1 ring-surface-muted transition focus:bg-surface-card focus:ring-2 focus:ring-brand/40"
              />
            </div>
          </div>

          {loading ? (
            <div className="p-4">
              <TableSkeleton rows={6} showHeader />
            </div>
          ) : error ? (
            <div className="p-10 text-center">
              <AlertCircle className="mx-auto mb-2 h-6 w-6 text-status-error" />
              <p className="text-sm font-semibold text-status-error">{error}</p>
              <button
                type="button"
                onClick={() => void loadUnlocks()}
                className="mt-4 inline-flex h-9 cursor-pointer items-center rounded-control bg-brand px-4 text-xs font-semibold text-text-inverse transition hover:bg-brand-hover"
              >
                Try Again
              </button>
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-16 text-center">
              <Unlock size={24} className="mx-auto mb-2 text-text-muted" />
              <p className="text-sm font-semibold text-text-primary">
                No unlocks found
              </p>
              <p className="mt-1 text-xs text-text-muted">
                {search || filter !== "all"
                  ? "Try clearing your search or filter."
                  : "No recruiter contacts have been unlocked yet."}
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
                      <th className="px-4 py-3.5">Job Listing</th>
                      <th className="px-4 py-3.5">Type</th>
                      <th className="px-4 py-3.5 text-center">Amount</th>
                      <th className="px-4 py-3.5">Payment Ref</th>
                      <th className="py-3.5 pl-4 pr-6 text-right">
                        Date &amp; Time
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-surface-muted/70">
                    {filtered.map((u) => (
                      <tr
                        key={u.id}
                        className="admin-table-row group"
                      >
                        <td className="py-3.5 pl-6 pr-4">
                          <Link
                            href={`/admin/candidates/${u.userId}`}
                            className="group inline-flex items-center gap-2.5"
                          >
                            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brand-soft text-brand">
                              <User size={13} />
                            </span>
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-text-primary group-hover:text-brand group-hover:underline">
                                {u.userName || u.userEmail || "Candidate"}
                              </p>
                              {u.userEmail && (
                                <p className="truncate text-2xs text-text-muted">
                                  {u.userEmail}
                                </p>
                              )}
                            </div>
                          </Link>
                        </td>

                        <td className="px-4 py-3.5">
                          <Link
                            href={`/admin/jobs/${u.jobId}`}
                            className="group inline-flex items-center gap-1.5 font-medium text-text-primary hover:text-brand hover:underline"
                          >
                            <BriefcaseBusiness
                              size={13}
                              className="shrink-0 text-text-muted"
                            />
                            <span className="max-w-[220px] truncate">
                              {u.jobTitle}
                            </span>
                            <ExternalLink
                              size={10}
                              className="shrink-0 text-text-muted"
                            />
                          </Link>
                          <p className="truncate pl-5 text-2xs text-text-muted">
                            {u.jobCompany}
                          </p>
                        </td>

                        <td className="px-4 py-3.5">
                          <UnlockTypeLabel type={u.unlockType} />
                        </td>

                        <td className="px-4 py-3.5 text-center font-semibold tabular-nums text-text-primary">
                          <span>₹{u.amountInr}</span>
                          {(u.referralCutInr ?? 0) > 0 && (
                            <span className="block text-3xs font-normal text-text-muted">
                              ₹{u.grossInr} − ₹{u.referralCutInr} ref
                            </span>
                          )}
                        </td>

                        <td className="px-4 py-3.5">
                          <span
                            className="block max-w-[150px] truncate font-mono text-3xs text-text-secondary"
                            title={u.razorpayPaymentId || u.razorpayOrderId}
                          >
                            {u.razorpayPaymentId || u.razorpayOrderId || "—"}
                          </span>
                        </td>

                        <td className="whitespace-nowrap py-3.5 pl-4 pr-6 text-right text-2xs text-text-muted">
                          {formatDateTime(u.createdAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Card View */}
              <div className="divide-y divide-surface-muted/70 md:hidden">
                {filtered.map((u) => (
                  <div key={u.id} className="space-y-2 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        href={`/admin/candidates/${u.userId}`}
                        className="min-w-0 font-semibold text-sm text-text-primary hover:text-brand"
                      >
                        {u.userName || u.userEmail || "Candidate"}
                      </Link>
                      <span className="shrink-0 text-sm font-bold tabular-nums text-text-primary">
                        ₹{u.amountInr}
                      </span>
                    </div>

                    <Link
                      href={`/admin/jobs/${u.jobId}`}
                      className="block truncate text-xs text-text-secondary hover:text-brand"
                    >
                      {u.jobTitle} · {u.jobCompany}
                    </Link>

                    <div className="flex items-center justify-between gap-2 text-3xs text-text-muted">
                      <UnlockTypeLabel type={u.unlockType} />
                      <span>{formatDateTime(u.createdAt)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
