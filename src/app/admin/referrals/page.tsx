// src/app/admin/referrals/page.tsx
"use client";

import { useState, useCallback } from "react";
import Link from "next/link";
import useSWR from "swr";
import { ADMIN_SWR_KEYS } from "@/lib/admin/swr";
import toast from "react-hot-toast";
import {
  RiCheckboxCircleFill,
  RiCheckLine,
  RiErrorWarningFill,
  RiExternalLinkLine,
  RiFileCopyFill,
  RiGroupFill,
  RiLoader4Line,
  RiMoneyRupeeCircleFill,
  RiRefreshLine,
  RiTimeFill,
} from "react-icons/ri";
import ReferralsSkeleton from "@/app/components/ReferralsSkeleton";
import SharedModal from "@/app/components/Modal";
import type { DbReferralPayout, DbReferralPartner } from "@/lib/supabase/types";

type AdminPayout = DbReferralPayout & {
  referral_partners?: { referral_code: string } | null;
  candidate?: {
    id: string;
    full_name: string | null;
    email: string | null;
  } | null;
};

type AdminPartner = DbReferralPartner & {
  candidate?: {
    id: string;
    full_name: string | null;
    email: string | null;
  } | null;
};

type AdminReferralsResponse = {
  payouts: AdminPayout[];
  partners: AdminPartner[];
  totalConversions: number;
};

function PayoutStatusText({ status }: { status: AdminPayout["status"] }) {
  const colorClass =
    status === "paid"
      ? "text-brand"
      : status === "rejected"
        ? "text-status-error"
        : "text-status-warning";
  return (
    <span className={`text-2xs font-semibold uppercase tracking-wider ${colorClass}`}>
      {status}
    </span>
  );
}

export default function AdminReferralsPage() {
  const [refreshing, setRefreshing] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState<string | null>(null);

  // Settlement modal state
  const [selectedPayout, setSelectedPayout] = useState<AdminPayout | null>(null);
  const [transactionRef, setTransactionRef] = useState("");
  const [adminNotes, setAdminNotes] = useState("");
  const [isSettling, setIsSettling] = useState(false);

  const {
    data,
    error: fetchError,
    isLoading,
    mutate: mutateReferrals,
  } = useSWR<AdminReferralsResponse>(ADMIN_SWR_KEYS.referrals);

  const loading = isLoading && data === undefined;
  const error = fetchError
    ? "Failed to load referral data. Please try again."
    : null;

  const loadData = useCallback(async () => {
    setRefreshing(true);
    try {
      await mutateReferrals();
    } catch (err) {
      console.error(err);
      toast.error("Failed to load referral data.");
    } finally {
      setRefreshing(false);
    }
  }, [mutateReferrals]);

  const copyUpi = async (upi: string) => {
    try {
      await navigator.clipboard.writeText(upi);
      setCopiedUpi(upi);
      toast.success("UPI ID copied!");
      setTimeout(() => setCopiedUpi(null), 2000);
    } catch {
      toast.error("Could not copy UPI.");
    }
  };

  const handleSettlePayout = async (status: "paid" | "rejected") => {
    if (!selectedPayout) return;
    setIsSettling(true);

    try {
      const res = await fetch(`/api/admin/referrals/payouts/${selectedPayout.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          transactionRef: transactionRef.trim() || undefined,
          adminNotes: adminNotes.trim() || undefined,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to update payout.");
      }

      toast.success(
        status === "paid" ? "Payout marked as Paid!" : "Payout marked as Rejected.",
      );
      setSelectedPayout(null);
      setTransactionRef("");
      setAdminNotes("");
      void loadData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error updating payout.";
      toast.error(msg);
    } finally {
      setIsSettling(false);
    }
  };

  if (error && !data) {
    return (
      <div className="min-h-screen bg-surface-base px-4 py-12 text-text-primary">
        <div className="mx-auto max-w-md rounded-card border border-status-error-border bg-status-error-bg p-6 text-center">
          <RiErrorWarningFill className="mx-auto mb-2 text-status-error" size={24} />
          <p className="text-sm font-semibold">{error}</p>
          <button
            type="button"
            onClick={() => void loadData()}
            className="mt-4 inline-flex items-center gap-1.5 rounded-control bg-brand px-4 py-2 text-xs font-semibold text-text-inverse hover:bg-brand-hover"
          >
            <RiRefreshLine size={14} /> Retry
          </button>
        </div>
      </div>
    );
  }

  if (loading) {
    return <ReferralsSkeleton />;
  }

  const payouts = data?.payouts || [];
  const partners = data?.partners || [];
  const pendingPayouts = payouts.filter(
    (p) => p.status === "pending" || p.status === "processing",
  );
  const pendingAmount = pendingPayouts.reduce(
    (acc, p) => acc + p.amount_paise / 100,
    0,
  );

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
              <span className="text-xs text-text-muted">Referrals</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
              Referral Program &amp; Payouts
            </h1>
            <p className="mt-1 text-sm text-text-secondary">
              Monthly reconciliation and UPI settlement for Zenoway referral partners.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadData()}
            disabled={refreshing}
            className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 self-start rounded-control bg-surface-subtle px-3.5 text-xs font-semibold text-text-primary transition-colors duration-150 hover:bg-brand-soft hover:text-brand active:scale-[0.98] disabled:opacity-50 sm:self-auto"
          >
            <RiRefreshLine
              size={14}
              className={refreshing ? "animate-spin text-brand" : ""}
            />
            <span>{refreshing ? "Refreshing..." : "Refresh"}</span>
          </button>
        </header>

        {error && !data ? (
          <div className="rounded-panel bg-surface-card p-10 text-center ring-1 ring-surface-muted">
            <RiErrorWarningFill className="mx-auto mb-2 h-6 w-6 text-status-error" />
            <p className="text-sm font-semibold text-status-error">{error}</p>
            <button
              type="button"
              onClick={() => void loadData()}
              className="mt-4 inline-flex h-9 cursor-pointer items-center rounded-control bg-brand px-4 text-xs font-semibold text-text-inverse transition hover:bg-brand-hover"
            >
              Try Again
            </button>
          </div>
        ) : (
          <>
            {/* Overview Cards */}
            <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-panel bg-surface-card p-4 ring-1 ring-surface-muted transition-all duration-150 hover:ring-brand/30 hover:shadow-card">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
                    Pending Payouts
                  </span>
                  <RiTimeFill size={14} className="text-status-warning" />
                </div>
                <p className="mt-2 text-2xl font-bold tabular-nums text-text-primary">
                  ₹{pendingAmount.toLocaleString("en-IN")}
                </p>
                <p className="mt-1 text-3xs text-text-muted">
                  {pendingPayouts.length} request(s) awaiting UPI settlement
                </p>
              </div>

              <div className="rounded-panel bg-surface-card p-4 ring-1 ring-surface-muted transition-all duration-150 hover:ring-brand/30 hover:shadow-card">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
                    Active Partners
                  </span>
                  <RiGroupFill size={14} className="text-brand" />
                </div>
                <p className="mt-2 text-2xl font-bold tabular-nums text-brand">
                  {partners.length.toLocaleString("en-IN")}
                </p>
                <p className="mt-1 text-3xs text-text-muted">
                  Registered creators and promoters
                </p>
              </div>

              <div className="rounded-panel bg-surface-card p-4 ring-1 ring-surface-muted transition-all duration-150 hover:ring-brand/30 hover:shadow-card">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
                    Attributed Unlocks
                  </span>
                  <RiMoneyRupeeCircleFill size={14} className="text-brand" />
                </div>
                <p className="mt-2 text-2xl font-bold tabular-nums text-text-primary">
                  {(data?.totalConversions || 0).toLocaleString("en-IN")}
                </p>
                <p className="mt-1 text-3xs text-text-muted">
                  Verified employer contact unlocks via referral links
                </p>
              </div>
            </section>

            {/* Payout Requests Section */}
            <section className="overflow-hidden rounded-panel bg-surface-card ring-1 ring-surface-muted">
              <div className="border-b border-surface-muted p-4 sm:p-5">
                <h2 className="text-base font-semibold text-text-primary">
                  Payout Requests (Monthly Settlement)
                </h2>
                <p className="mt-0.5 text-xs text-text-muted">
                  Minimum threshold: ₹200. Transfer via GPay/PhonePe, then enter the UTR to mark as Paid.
                </p>
              </div>

              {payouts.length === 0 ? (
                <div className="p-12 text-center text-xs text-text-muted">
                  No payout requests recorded yet.
                </div>
              ) : (
                <>
                  {/* Desktop Table */}
                  <div className="hidden overflow-x-auto md:block">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-surface-muted bg-surface-subtle/60 text-2xs font-semibold uppercase tracking-wider text-text-muted">
                        <tr>
                          <th className="py-3.5 pl-6 pr-4">Date / Month</th>
                          <th className="px-4 py-3.5">Partner / Candidate</th>
                          <th className="px-4 py-3.5">Amount</th>
                          <th className="px-4 py-3.5">Destination UPI</th>
                          <th className="px-4 py-3.5">Status</th>
                          <th className="py-3.5 pl-4 pr-6 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-surface-muted/70">
                        {payouts.map((p) => {
                          const refCode =
                            p.referral_partners?.referral_code ||
                            p.partner_id.slice(0, 8);
                          const isPending =
                            p.status === "pending" || p.status === "processing";

                          return (
                            <tr
                              key={p.id}
                              className="admin-table-row group"
                            >
                              <td className="py-3.5 pl-6 pr-4 font-medium">
                                <span>
                                  {new Date(p.created_at).toLocaleDateString(
                                    "en-GB",
                                    {
                                      day: "numeric",
                                      month: "short",
                                      year: "numeric",
                                    },
                                  )}
                                </span>
                                <span className="block text-3xs text-text-muted">
                                  Month: {p.payout_month}
                                </span>
                              </td>
                              <td className="px-4 py-3.5">
                                <Link
                                  href={`/admin/candidates/${p.partner_id}`}
                                  className="group inline-flex items-center gap-1 font-semibold text-text-primary hover:text-brand hover:underline"
                                  title="View Candidate Profile"
                                >
                                  <span>
                                    {p.candidate?.full_name || refCode}
                                  </span>
                                  <RiExternalLinkLine
                                    size={11}
                                    className="text-brand opacity-0 transition-opacity group-hover:opacity-100"
                                  />
                                </Link>
                                <div className="mt-0.5 flex items-center gap-1.5 text-3xs text-text-muted">
                                  <span className="font-mono font-medium text-brand">
                                    {refCode}
                                  </span>
                                  {p.candidate?.email && (
                                    <>
                                      <span>·</span>
                                      <span className="max-w-[160px] truncate">
                                        {p.candidate.email}
                                      </span>
                                    </>
                                  )}
                                </div>
                              </td>
                              <td className="px-4 py-3.5 font-bold tabular-nums text-brand">
                                ₹{(p.amount_paise / 100).toLocaleString("en-IN")}
                              </td>
                              <td className="px-4 py-3.5 font-mono text-xs">
                                <div className="flex items-center gap-1.5">
                                  <span>{p.upi_id}</span>
                                  <button
                                    type="button"
                                    onClick={() => void copyUpi(p.upi_id)}
                                    className="cursor-pointer rounded p-1 text-text-muted hover:text-text-primary"
                                    title="Copy UPI ID"
                                  >
                                    {copiedUpi === p.upi_id ? (
                                      <RiCheckLine size={12} className="text-brand" />
                                    ) : (
                                      <RiFileCopyFill size={12} />
                                    )}
                                  </button>
                                </div>
                              </td>
                              <td className="px-4 py-3.5">
                                <PayoutStatusText status={p.status} />
                                {p.transaction_ref && (
                                  <span className="mt-0.5 block font-mono text-3xs text-text-muted">
                                    Ref: {p.transaction_ref}
                                  </span>
                                )}
                              </td>
                              <td className="py-3.5 pl-4 pr-6 text-right">
                                {isPending ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedPayout(p);
                                      setTransactionRef("");
                                      setAdminNotes("");
                                    }}
                                    className="inline-flex h-7 cursor-pointer items-center rounded-control bg-brand px-2.5 text-2xs font-semibold text-text-inverse hover:bg-brand-hover"
                                  >
                                    Settle / Review
                                  </button>
                                ) : (
                                  <span className="text-2xs text-text-muted">
                                    Settled
                                  </span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile Card View */}
                  <div className="divide-y divide-surface-muted/70 md:hidden">
                    {payouts.map((p) => {
                      const refCode =
                        p.referral_partners?.referral_code ||
                        p.partner_id.slice(0, 8);
                      const isPending =
                        p.status === "pending" || p.status === "processing";

                      return (
                        <div key={p.id} className="space-y-2.5 p-4">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <Link
                                href={`/admin/candidates/${p.partner_id}`}
                                className="block truncate text-sm font-semibold text-text-primary hover:text-brand"
                              >
                                {p.candidate?.full_name || refCode}
                              </Link>
                              <p className="text-3xs text-text-muted">
                                {p.payout_month} ·{" "}
                                <span className="font-mono text-brand">
                                  {refCode}
                                </span>
                              </p>
                            </div>
                            <span className="shrink-0 text-sm font-bold tabular-nums text-brand">
                              ₹{(p.amount_paise / 100).toLocaleString("en-IN")}
                            </span>
                          </div>

                          <div className="flex items-center justify-between gap-2 text-xs">
                            <div className="flex items-center gap-1.5 font-mono text-text-secondary">
                              <span>{p.upi_id}</span>
                              <button
                                type="button"
                                onClick={() => void copyUpi(p.upi_id)}
                                className="cursor-pointer p-0.5 text-text-muted"
                                title="Copy UPI ID"
                              >
                                {copiedUpi === p.upi_id ? (
                                  <RiCheckLine size={12} className="text-brand" />
                                ) : (
                                  <RiFileCopyFill size={12} />
                                )}
                              </button>
                            </div>
                            <PayoutStatusText status={p.status} />
                          </div>

                          {isPending && (
                            <div className="pt-1 text-right">
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedPayout(p);
                                  setTransactionRef("");
                                  setAdminNotes("");
                                }}
                                className="inline-flex h-8 cursor-pointer items-center rounded-control bg-brand px-3 text-xs font-semibold text-text-inverse"
                              >
                                Settle / Review
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </section>
          </>
        )}
      </div>

      {/* Settlement Modal */}
      {selectedPayout && (
        <SharedModal
          isOpen={Boolean(selectedPayout)}
          onClose={() => !isSettling && setSelectedPayout(null)}
          labelledBy="settle-payout-title"
          maxWidth="md"
          bodyClassName="p-4 sm:p-5"
        >
          <div>
            {/* Header */}
            <div className="flex items-center gap-2.5 border-b border-surface-muted pb-3 pr-8">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand">
                <RiMoneyRupeeCircleFill size={16} />
              </div>
              <div className="min-w-0 flex-1">
                <h3
                  id="settle-payout-title"
                  className="text-sm font-semibold text-text-primary"
                >
                  Settle Referral Payout
                </h3>
                <p className="text-2xs text-text-muted">
                  Candidate:{" "}
                  <Link
                    href={`/admin/candidates/${selectedPayout.partner_id}`}
                    target="_blank"
                    className="inline-flex items-center gap-1 font-semibold text-text-primary hover:text-brand hover:underline"
                    title="Open Candidate Profile"
                  >
                    <span>
                      {selectedPayout.candidate?.full_name ||
                        selectedPayout.partner_id.slice(0, 8)}
                    </span>
                    <RiExternalLinkLine size={10} className="text-brand" />
                  </Link>
                  {selectedPayout.candidate?.email && (
                    <span className="text-text-muted">
                      {" "}
                      ({selectedPayout.candidate.email})
                    </span>
                  )}{" "}
                  · Code:{" "}
                  <span className="font-mono font-medium text-brand">
                    {selectedPayout.referral_partners?.referral_code ||
                      selectedPayout.partner_id.slice(0, 8)}
                  </span>{" "}
                  · Cycle: {selectedPayout.payout_month}
                </p>
              </div>
            </div>

            {/* Transfer Summary Card */}
            <div className="mt-3 rounded-panel border border-brand/20 bg-brand-soft/40 p-3">
              <div className="flex items-baseline justify-between">
                <span className="text-xs font-medium text-text-secondary">
                  Amount to Transfer
                </span>
                <span className="text-xl font-bold tracking-tight text-brand">
                  ₹{(selectedPayout.amount_paise / 100).toLocaleString("en-IN")}
                </span>
              </div>

              <div className="mt-2.5 border-t border-brand/15 pt-2">
                <span className="block text-3xs font-semibold uppercase tracking-wider text-text-muted">
                  Destination UPI ID
                </span>
                <div className="mt-1 flex items-center justify-between gap-2 rounded-control bg-surface-card px-2.5 py-1.5 ring-1 ring-surface-muted">
                  <span className="select-all font-mono text-xs font-bold text-text-primary">
                    {selectedPayout.upi_id}
                  </span>
                  <button
                    type="button"
                    onClick={() => void copyUpi(selectedPayout.upi_id)}
                    className="inline-flex h-6 cursor-pointer items-center gap-1 rounded-control bg-surface-subtle px-2 text-3xs font-medium text-text-secondary transition-colors hover:bg-brand-soft hover:text-brand"
                  >
                    {copiedUpi === selectedPayout.upi_id ? (
                      <>
                        <RiCheckLine size={11} className="stroke-[2.5] text-brand" />
                        <span className="font-semibold text-brand">Copied</span>
                      </>
                    ) : (
                      <>
                        <RiFileCopyFill size={11} />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Inputs */}
            <div className="mt-3 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-text-primary">
                  Transaction Reference / UTR
                </label>
                <input
                  type="text"
                  placeholder="e.g. 432109876543 or UTR123456"
                  value={transactionRef}
                  onChange={(e) => setTransactionRef(e.target.value)}
                  disabled={isSettling}
                  className="mt-1 w-full rounded-control bg-surface-card px-3 py-2 text-xs text-text-primary outline-none ring-1 ring-surface-muted transition placeholder:text-text-muted focus:ring-2 focus:ring-brand/40"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-text-primary">
                  Admin Note{" "}
                  <span className="font-normal text-text-muted">(Optional)</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. Paid via official GPay business account"
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  disabled={isSettling}
                  className="mt-1 w-full rounded-control bg-surface-card px-3 py-2 text-xs text-text-primary outline-none ring-1 ring-surface-muted transition placeholder:text-text-muted focus:ring-2 focus:ring-brand/40"
                />
              </div>
            </div>

            {/* Actions */}
            <div className="mt-4 flex items-center justify-between gap-3 border-t border-surface-muted pt-3">
              <button
                type="button"
                disabled={isSettling}
                onClick={() => void handleSettlePayout("rejected")}
                className="cursor-pointer text-xs font-semibold text-status-error transition-colors hover:underline disabled:opacity-50"
              >
                Reject Request
              </button>

              <button
                type="button"
                disabled={isSettling}
                onClick={() => void handleSettlePayout("paid")}
                className="inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-control bg-brand px-4 text-xs font-semibold text-text-inverse shadow-subtle transition-colors hover:bg-brand-hover disabled:opacity-50"
              >
                {isSettling ? (
                  <RiLoader4Line size={14} className="animate-spin" />
                ) : (
                  <RiCheckboxCircleFill size={13} />
                )}
                <span>{isSettling ? "Settling..." : "Confirm as Paid"}</span>
              </button>
            </div>
          </div>
        </SharedModal>
      )}
    </div>
  );
}
