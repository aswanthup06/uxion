"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { ADMIN_SWR_KEYS } from "@/lib/admin/swr";
import {
  RiBankCardFill,
  RiBriefcase2Fill,
  RiCoinsFill,
  RiErrorWarningFill,
  RiExternalLinkLine,
  RiGiftFill,
  RiLockUnlockFill,
  RiMoneyRupeeCircleFill,
  RiSearchLine,
  RiUser3Fill,
} from "react-icons/ri";
import TableSkeleton from "@/app/components/TableSkeleton";
import AdminStatCard from "../comp/AdminStatCard";
import AdminTimeframePicker, {
  type AdminTimeframe,
  countByAdminTimeframe,
  isDateInAdminTimeframe,
} from "../comp/AdminTimeframePicker";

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
        <RiBankCardFill size={12} /> Paid
      </span>
    );
  }
  if (type === "referral_balance") {
    return (
      <span className="inline-flex items-center gap-1 text-2xs font-semibold text-brand">
        <RiCoinsFill size={12} /> Referral
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-2xs font-medium text-text-secondary">
      <RiGiftFill size={12} className="text-text-secondary" /> Free
    </span>
  );
}

export default function AdminUnlocksPage() {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<UnlockFilter>("all");
  const [timeframe, setTimeframe] = useState<AdminTimeframe>("today");

  const {
    data: unlocksData,
    error: unlocksError,
    isLoading: unlocksLoading,
    mutate: mutateUnlocks,
  } = useSWR<{
    unlocks?: UnlockItem[];
    totalEarningsInr?: number;
    totalGrossEarningsInr?: number;
    totalReferralCutInr?: number;
  }>(ADMIN_SWR_KEYS.unlocks);

  const unlocks = useMemo(
    () => (Array.isArray(unlocksData?.unlocks) ? unlocksData.unlocks : []),
    [unlocksData],
  );
  const loading = unlocksLoading && unlocksData === undefined;
  const error = unlocksError
    ? "Failed to load contact unlocks. Please try again."
    : null;

  const timeframeCounts = useMemo(
    () => countByAdminTimeframe(unlocks, (u) => u.createdAt),
    [unlocks],
  );

  const periodUnlocks = useMemo(
    () =>
      timeframe === "all"
        ? unlocks
        : unlocks.filter((u) => isDateInAdminTimeframe(u.createdAt, timeframe)),
    [unlocks, timeframe],
  );

  const periodTotals = useMemo(() => {
    if (timeframe === "all") {
      return {
        earningsInr: Number(unlocksData?.totalEarningsInr) || 0,
        grossInr: Number(unlocksData?.totalGrossEarningsInr) || 0,
        referralCutInr: Number(unlocksData?.totalReferralCutInr) || 0,
      };
    }

    let earningsInr = 0;
    let grossInr = 0;
    let referralCutInr = 0;
    for (const u of periodUnlocks) {
      earningsInr += Number(u.amountInr) || 0;
      grossInr += Number(u.grossInr ?? u.amountInr) || 0;
      referralCutInr += Number(u.referralCutInr) || 0;
    }
    return { earningsInr, grossInr, referralCutInr };
  }, [timeframe, unlocksData, periodUnlocks]);

  const counts = useMemo(() => {
    let paid = 0;
    let free = 0;
    let referral = 0;
    for (const u of periodUnlocks) {
      if (u.unlockType === "paid") paid++;
      else if (u.unlockType === "free") free++;
      else referral++;
    }
    return { total: periodUnlocks.length, paid, free, referral };
  }, [periodUnlocks]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return periodUnlocks.filter((u) => {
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
  }, [periodUnlocks, filter, search]);

  return (
    <div className="flex-1 bg-surface-base text-text-primary">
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

          <AdminTimeframePicker
            value={timeframe}
            onChange={setTimeframe}
            counts={timeframeCounts}
            heading="Filter Unlocks"
            ariaLabel="Select contact unlock period"
          />
        </header>

        {/* Summary Cards */}
        <section aria-label="Unlock metrics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <AdminStatCard
            label="Total Unlocks"
            value={counts.total}
            subtext={
              timeframe === "all"
                ? "Verified contact unlocks"
                : `All-time: ${unlocks.length.toLocaleString("en-IN")}`
            }
            icon={RiLockUnlockFill}
            loading={loading}
          />

          <AdminStatCard
            label="Net Earnings"
            value={`₹${periodTotals.earningsInr.toLocaleString("en-IN")}`}
            subtext={
              <span className="tabular-nums">
                Gross ₹{periodTotals.grossInr.toLocaleString("en-IN")} − Ref ₹
                {periodTotals.referralCutInr.toLocaleString("en-IN")}
              </span>
            }
            icon={RiMoneyRupeeCircleFill}
            loading={loading}
            valueClassName="text-brand"
          />

          <AdminStatCard
            label="Paid (Razorpay)"
            value={counts.paid}
            subtext="Direct Razorpay payments"
            icon={RiBankCardFill}
            loading={loading}
          />

          <AdminStatCard
            label="Free / Referral"
            value={counts.free + counts.referral}
            subtext={`Free: ${counts.free} · Referral: ${counts.referral}`}
            icon={RiGiftFill}
            loading={loading}
          />
        </section>

        {/* Table Card */}
        <section className="overflow-hidden rounded-panel bg-surface-card">
          <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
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
              <RiSearchLine
                size={14}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search candidate, email, job, ref..."
                className="h-9 w-full rounded-control bg-surface-subtle pl-9 pr-3 text-xs text-text-primary placeholder:text-text-muted outline-none transition focus:bg-surface-card focus:ring-2 focus:ring-brand/40"
              />
            </div>
          </div>

          {loading ? (
            <TableSkeleton rows={6} showHeader />
          ) : error ? (
            <div className="p-10 text-center">
              <RiErrorWarningFill className="mx-auto mb-2 h-6 w-6 text-status-error" />
              <p className="text-sm font-semibold text-status-error">{error}</p>
              <button
                type="button"
                onClick={() => void mutateUnlocks()}
                className="mt-4 inline-flex h-9 cursor-pointer items-center rounded-control bg-brand px-4 text-xs font-semibold text-text-inverse transition hover:bg-brand-hover"
              >
                Try Again
              </button>
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-16 text-center">
              <RiLockUnlockFill size={24} className="mx-auto mb-2 text-text-secondary" />
              <p className="text-sm font-semibold text-text-primary">
                No unlocks found
              </p>
              <p className="mt-1 text-xs text-text-muted">
                {search || filter !== "all" || timeframe !== "all"
                  ? "Try clearing your search, filter, or selected period."
                  : "No recruiter contacts have been unlocked yet."}
              </p>
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-left text-xs">
                  <thead className="bg-surface-subtle/60 text-2xs font-semibold uppercase tracking-wider text-text-muted">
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
                              <RiUser3Fill size={13} />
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
                            <RiBriefcase2Fill
                              size={13}
                              className="shrink-0 text-text-secondary"
                            />
                            <span className="max-w-[220px] truncate">
                              {u.jobTitle}
                            </span>
                            <RiExternalLinkLine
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
