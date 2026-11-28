"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BriefcaseBusiness,
  Coins,
  CreditCard,
  ExternalLink,
  Gift,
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

export default function AdminUnlocksPage() {
  const [unlocks, setUnlocks] = useState<UnlockItem[]>([]);
  const [totalEarningsInr, setTotalEarningsInr] = useState(0);
  const [totalGrossInr, setTotalGrossInr] = useState(0);
  const [totalReferralCutInr, setTotalReferralCutInr] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "paid" | "free" | "referral_balance">("all");

  const loadUnlocks = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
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
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    void loadUnlocks();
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
      <div className="mx-auto w-full max-w-[1360px] px-4 py-8 sm:px-6 sm:py-10 lg:px-8 space-y-6">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-text-muted hover:text-text-primary transition mb-3"
            >
              <ArrowLeft size={14} />
              Back to Dashboard
            </Link>
            <h1 className="text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
              Contact Unlocks
            </h1>
            <p className="mt-1 text-sm text-text-secondary">
              All verified recruiter contact unlocks across candidates and job listings.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void loadUnlocks(true)}
            disabled={refreshing || loading}
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-control border border-border-default bg-surface-card px-3.5 text-xs font-semibold text-text-secondary shadow-2xs transition hover:border-border-strong hover:text-text-primary disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw size={14} className={refreshing ? "animate-spin text-brand" : ""} />
            <span>Refresh</span>
          </button>
        </header>

        {/* Summary Cards */}
        <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-card border border-border-subtle bg-surface-card p-5 shadow-2xs">
            <span className="text-xs font-medium text-text-muted">Total Unlocks</span>
            <p className="mt-2 text-2xl font-bold text-text-primary">{counts.total}</p>
          </div>
          <div className="rounded-card border border-border-subtle bg-surface-card p-5 shadow-2xs">
            <span className="text-xs font-medium text-text-muted">Net Earnings</span>
            <p className="mt-2 text-2xl font-bold text-status-success">
              ₹{totalEarningsInr.toLocaleString("en-IN")}
            </p>
            <p className="mt-1 text-2xs text-text-muted">
              Gross ₹{totalGrossInr.toLocaleString("en-IN")} − Referral ₹{totalReferralCutInr.toLocaleString("en-IN")}
            </p>
          </div>
          <div className="rounded-card border border-border-subtle bg-surface-card p-5 shadow-2xs">
            <span className="text-xs font-medium text-text-muted">Paid (Razorpay)</span>
            <p className="mt-2 text-2xl font-bold text-text-primary">{counts.paid}</p>
          </div>
          <div className="rounded-card border border-border-subtle bg-surface-card p-5 shadow-2xs">
            <span className="text-xs font-medium text-text-muted">Free / Referral</span>
            <p className="mt-2 text-2xl font-bold text-text-primary">
              {counts.free + counts.referral}
            </p>
          </div>
        </section>

        {/* Table Card */}
        <section className="rounded-card border border-border-subtle bg-surface-card shadow-2xs overflow-hidden">
          <div className="flex flex-col gap-4 border-b border-border-subtle p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <button
                type="button"
                onClick={() => setFilter("all")}
                className={`rounded-pill px-3 py-1 font-semibold transition cursor-pointer ${
                  filter === "all"
                    ? "bg-brand text-white"
                    : "bg-surface-subtle text-text-secondary hover:text-text-primary"
                }`}
              >
                All ({counts.total})
              </button>
              <button
                type="button"
                onClick={() => setFilter("paid")}
                className={`rounded-pill px-3 py-1 font-semibold transition cursor-pointer ${
                  filter === "paid"
                    ? "bg-status-success text-white"
                    : "bg-surface-subtle text-text-secondary hover:text-text-primary"
                }`}
              >
                Paid ({counts.paid})
              </button>
              <button
                type="button"
                onClick={() => setFilter("free")}
                className={`rounded-pill px-3 py-1 font-semibold transition cursor-pointer ${
                  filter === "free"
                    ? "bg-sky-600 text-white"
                    : "bg-surface-subtle text-text-secondary hover:text-text-primary"
                }`}
              >
                Free Promo ({counts.free})
              </button>
              <button
                type="button"
                onClick={() => setFilter("referral_balance")}
                className={`rounded-pill px-3 py-1 font-semibold transition cursor-pointer ${
                  filter === "referral_balance"
                    ? "bg-purple-600 text-white"
                    : "bg-surface-subtle text-text-secondary hover:text-text-primary"
                }`}
              >
                Referral Credits ({counts.referral})
              </button>
            </div>

            <div className="relative w-full sm:w-72">
              <Search
                size={14}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search candidate, email, job, ref..."
                className="h-9 w-full rounded-control border border-border-default bg-surface-subtle pl-9 pr-3 text-xs text-text-primary placeholder:text-text-muted outline-none focus:border-brand"
              />
            </div>
          </div>

          {loading ? (
            <TableSkeleton rows={6} showHeader />
          ) : filtered.length === 0 ? (
            <div className="py-16 text-center">
              <Unlock size={24} className="mx-auto text-text-muted mb-2" />
              <p className="text-sm font-semibold text-text-primary">No unlocks found</p>
              <p className="mt-1 text-xs text-text-muted">
                {search || filter !== "all"
                  ? "Try clearing your search or filter."
                  : "No recruiter contacts have been unlocked yet."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-border-subtle bg-surface-subtle/50 text-2xs font-semibold uppercase tracking-wider text-text-muted">
                  <tr>
                    <th className="py-3.5 pl-6 pr-4">Candidate</th>
                    <th className="px-4 py-3.5">Job Listing</th>
                    <th className="px-4 py-3.5">Type</th>
                    <th className="px-4 py-3.5">Amount</th>
                    <th className="px-4 py-3.5">Payment Ref</th>
                    <th className="py-3.5 pl-4 pr-6 text-right">Date &amp; Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {filtered.map((u) => (
                    <tr key={u.id} className="transition hover:bg-surface-subtle/40">
                      <td className="py-3.5 pl-6 pr-4">
                        <Link
                          href={`/admin/candidates/${u.userId}`}
                          className="group inline-flex items-center gap-2.5"
                        >
                          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brand-soft text-brand">
                            <User size={13} />
                          </span>
                          <div className="min-w-0">
                            <p className="font-semibold text-text-primary group-hover:text-brand group-hover:underline truncate">
                              {u.userName || u.userEmail || "Candidate"}
                            </p>
                            {u.userEmail && (
                              <p className="text-2xs text-text-muted truncate">{u.userEmail}</p>
                            )}
                          </div>
                        </Link>
                      </td>

                      <td className="px-4 py-3.5">
                        <Link
                          href={`/admin/jobs/${u.jobId}`}
                          className="group inline-flex items-center gap-1.5 font-medium text-text-primary hover:text-brand hover:underline"
                        >
                          <BriefcaseBusiness size={13} className="shrink-0 text-text-muted" />
                          <span className="truncate max-w-[220px]">{u.jobTitle}</span>
                          <ExternalLink size={10} className="shrink-0 text-text-muted" />
                        </Link>
                        <p className="text-2xs text-text-muted truncate pl-5">{u.jobCompany}</p>
                      </td>

                      <td className="px-4 py-3.5">
                        {u.unlockType === "paid" ? (
                          <span className="inline-flex items-center gap-1 rounded-pill bg-status-success/10 px-2 py-0.5 text-3xs font-bold uppercase tracking-wider text-status-success">
                            <CreditCard size={10} /> Paid
                          </span>
                        ) : u.unlockType === "referral_balance" ? (
                          <span className="inline-flex items-center gap-1 rounded-pill bg-purple-500/10 px-2 py-0.5 text-3xs font-bold uppercase tracking-wider text-purple-600">
                            <Coins size={10} /> Referral
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-pill bg-sky-500/10 px-2 py-0.5 text-3xs font-bold uppercase tracking-wider text-sky-600">
                            <Gift size={10} /> Free
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3.5 font-semibold tabular-nums text-text-primary">
                        <span>₹{u.amountInr}</span>
                        {(u.referralCutInr ?? 0) > 0 && (
                          <span className="block text-3xs font-normal text-text-muted">
                            ₹{u.grossInr} − ₹{u.referralCutInr} ref
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3.5">
                        <span
                          className="font-mono text-3xs text-text-secondary truncate block max-w-[150px]"
                          title={u.razorpayPaymentId || u.razorpayOrderId}
                        >
                          {u.razorpayPaymentId || u.razorpayOrderId || "—"}
                        </span>
                      </td>

                      <td className="py-3.5 pl-4 pr-6 text-right text-2xs text-text-muted whitespace-nowrap">
                        {formatDateTime(u.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

