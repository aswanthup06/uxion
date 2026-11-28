// src/app/admin/referrals/page.tsx
"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import {
  CheckCircle2,
  XCircle,
  Clock,
  IndianRupee,
  Users,
  Copy,
  Check,
  RefreshCw,
  ExternalLink,
  ShieldAlert,
  Loader2,
} from "lucide-react";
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

export default function AdminReferralsPage() {
  const [data, setData] = useState<AdminReferralsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState<string | null>(null);

  // Settlement modal state
  const [selectedPayout, setSelectedPayout] = useState<AdminPayout | null>(null);
  const [transactionRef, setTransactionRef] = useState("");
  const [adminNotes, setAdminNotes] = useState("");
  const [isSettling, setIsSettling] = useState(false);

  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const res = await fetch("/api/admin/referrals", { cache: "no-store" });
      if (!res.ok) {
        throw new Error("Failed to load referrals admin data.");
      }
      const json = await res.json();
      setData(json);
    } catch (err) {
      console.error(err);
      toast.error("Failed to load referral data.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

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

      toast.success(status === "paid" ? "Payout marked as Paid!" : "Payout marked as Rejected.");
      setSelectedPayout(null);
      setTransactionRef("");
      setAdminNotes("");
      loadData(true);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error updating payout.";
      toast.error(msg);
    } finally {
      setIsSettling(false);
    }
  };

  if (loading) {
    return <ReferralsSkeleton />;
  }

  const payouts = data?.payouts || [];
  const partners = data?.partners || [];
  const pendingPayouts = payouts.filter(
    (p) => p.status === "pending" || p.status === "processing"
  );
  const pendingAmount = pendingPayouts.reduce((acc, p) => acc + p.amount_paise / 100, 0);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text-primary">
            Referral Program &amp; Payouts
          </h1>
          <p className="mt-1 text-xs text-text-muted">
            Monthly reconciliation and manual UPI settlement for Zenoway referral partners.
          </p>
        </div>
        <button
          onClick={() => loadData(true)}
          disabled={refreshing}
          className="inline-flex h-9 items-center gap-1.5 rounded-control border border-border-default bg-surface-card px-3 text-xs font-semibold text-text-secondary hover:bg-surface-subtle"
        >
          <RefreshCw size={14} className={refreshing ? "animate-spin text-brand" : ""} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Overview Cards */}
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-panel border border-border-default bg-surface-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs text-text-muted">Pending Payout Requests</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-control bg-status-warning-bg text-status-warning">
              <Clock size={14} />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-text-primary">
            ₹{pendingAmount.toLocaleString("en-IN")}
          </p>
          <p className="mt-1 text-2xs text-text-muted">
            {pendingPayouts.length} request(s) waiting for UPI settlement
          </p>
        </div>

        <div className="rounded-panel border border-border-default bg-surface-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs text-text-muted">Active Partners</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-control bg-brand-soft text-brand">
              <Users size={14} />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-brand">
            {partners.length}
          </p>
          <p className="mt-1 text-2xs text-text-muted">
            Registered creators and promoters
          </p>
        </div>

        <div className="rounded-panel border border-border-default bg-surface-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs text-text-muted">Total Verified Unlocks</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-control bg-brand-soft text-brand">
              <IndianRupee size={14} />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-text-primary">
            {data?.totalConversions || 0}
          </p>
          <p className="mt-1 text-2xs text-text-muted">
            ₹5 employer contact unlocks attributed to partners
          </p>
        </div>
      </div>

      {/* Payout Requests Section */}
      <div className="mt-8">
        <h2 className="text-base font-bold text-text-primary">
          Payout Requests (Monthly Settlement)
        </h2>
        <p className="mt-0.5 text-xs text-text-muted">
          Minimum threshold: ₹200. Transfer via GPay/PhonePe, then enter the UTR to mark as Paid.
        </p>

        {payouts.length === 0 ? (
          <div className="mt-4 rounded-card border border-dashed border-border-default p-8 text-center text-xs text-text-muted">
            No payout requests recorded yet.
          </div>
        ) : (
          <div className="mt-4 overflow-hidden rounded-panel border border-border-default bg-surface-card">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border-default bg-surface-subtle text-2xs uppercase tracking-wider text-text-muted">
                <tr>
                  <th className="px-4 py-3 font-semibold">Date / Month</th>
                  <th className="px-4 py-3 font-semibold">Partner / Candidate</th>
                  <th className="px-4 py-3 font-semibold">Amount</th>
                  <th className="px-4 py-3 font-semibold">Destination UPI</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {payouts.map((p) => {
                  const refCode = p.referral_partners?.referral_code || p.partner_id.slice(0, 8);
                  const isPending = p.status === "pending" || p.status === "processing";

                  return (
                    <tr key={p.id} className="hover:bg-surface-subtle/50">
                      <td className="px-4 py-3 font-medium">
                        <div>
                          <span>
                            {new Date(p.created_at).toLocaleDateString("en-GB", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}
                          </span>
                          <span className="block text-3xs text-text-muted">Month: {p.payout_month}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div>
                          <Link
                            href={`/admin/candidates/${p.partner_id}`}
                            className="group inline-flex items-center gap-1 font-semibold text-text-primary hover:text-brand hover:underline"
                            title="View Candidate Profile"
                          >
                            <span>{p.candidate?.full_name || refCode}</span>
                            <ExternalLink size={11} className="text-brand opacity-0 transition-opacity group-hover:opacity-100" />
                          </Link>
                          <div className="mt-0.5 flex items-center gap-1.5 text-3xs text-text-muted">
                            <span className="font-mono font-medium text-brand">{refCode}</span>
                            {p.candidate?.email && (
                              <>
                                <span>·</span>
                                <span className="max-w-[160px] truncate">{p.candidate.email}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-bold text-brand">
                        ₹{(p.amount_paise / 100).toLocaleString("en-IN")}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs">
                        <div className="flex items-center gap-1.5">
                          <span>{p.upi_id}</span>
                          <button
                            type="button"
                            onClick={() => copyUpi(p.upi_id)}
                            className="rounded p-1 text-text-muted hover:bg-surface-subtle hover:text-text-primary"
                            title="Copy UPI ID"
                          >
                            {copiedUpi === p.upi_id ? <Check size={12} className="text-brand" /> : <Copy size={12} />}
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-pill px-2 py-0.5 text-3xs font-semibold uppercase tracking-wider ${
                            p.status === "paid"
                              ? "bg-brand-soft text-brand"
                              : p.status === "rejected"
                              ? "bg-status-error-bg text-status-error"
                              : "bg-status-warning-bg text-status-warning"
                          }`}
                        >
                          {p.status}
                        </span>
                        {p.transaction_ref && (
                          <span className="mt-0.5 block font-mono text-3xs text-text-muted">
                            Ref: {p.transaction_ref}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {isPending ? (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedPayout(p);
                              setTransactionRef("");
                              setAdminNotes("");
                            }}
                            className="inline-flex h-7 items-center rounded-control bg-brand px-2.5 text-2xs font-semibold text-text-inverse hover:bg-brand-hover"
                          >
                            Settle / Review
                          </button>
                        ) : (
                          <span className="text-2xs text-text-muted">Settled</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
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
            <div className="flex items-center gap-2.5 border-b border-border-subtle pb-3 pr-8">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand">
                <IndianRupee size={18} />
              </div>
              <div className="min-w-0 flex-1">
                <h3 id="settle-payout-title" className="text-sm font-semibold text-text-primary">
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
                    <span>{selectedPayout.candidate?.full_name || selectedPayout.partner_id.slice(0, 8)}</span>
                    <ExternalLink size={10} className="text-brand" />
                  </Link>
                  {selectedPayout.candidate?.email && (
                    <span className="text-text-muted"> ({selectedPayout.candidate.email})</span>
                  )}{" "}
                  · Code:{" "}
                  <span className="font-mono font-medium text-brand">
                    {selectedPayout.referral_partners?.referral_code || selectedPayout.partner_id.slice(0, 8)}
                  </span>{" "}
                  · Cycle: {selectedPayout.payout_month}
                </p>
              </div>
            </div>

            {/* Transfer Summary Card */}
            <div className="mt-3 rounded-panel border border-brand/20 bg-brand-soft/40 p-3">
              <div className="flex items-baseline justify-between">
                <span className="text-xs font-medium text-text-secondary">Amount to Transfer</span>
                <span className="text-xl font-bold tracking-tight text-brand">
                  ₹{(selectedPayout.amount_paise / 100).toLocaleString("en-IN")}
                </span>
              </div>

              <div className="mt-2.5 border-t border-brand/15 pt-2">
                <span className="block text-3xs font-semibold uppercase tracking-wider text-text-muted">
                  Destination UPI ID
                </span>
                <div className="mt-1 flex items-center justify-between gap-2 rounded-control border border-border-default bg-surface-card px-2.5 py-1.5">
                  <span className="font-mono text-xs font-bold text-text-primary select-all">
                    {selectedPayout.upi_id}
                  </span>
                  <button
                    type="button"
                    onClick={() => copyUpi(selectedPayout.upi_id)}
                    className="inline-flex h-6 items-center gap-1 rounded-control bg-surface-subtle px-2 text-3xs font-medium text-text-secondary transition-colors hover:bg-brand-soft hover:text-brand cursor-pointer"
                  >
                    {copiedUpi === selectedPayout.upi_id ? (
                      <>
                        <Check size={11} className="text-brand stroke-[2.5]" />
                        <span className="font-semibold text-brand">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy size={11} />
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
                  className="mt-1 w-full rounded-control border border-border-default bg-surface-card px-3 py-2 text-xs text-text-primary outline-none transition-colors placeholder:text-text-muted focus:border-brand focus:ring-1 focus:ring-brand"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-text-primary">
                  Admin Note <span className="font-normal text-text-muted">(Optional)</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. Paid via official GPay business account"
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  disabled={isSettling}
                  className="mt-1 w-full rounded-control border border-border-default bg-surface-card px-3 py-2 text-xs text-text-primary outline-none transition-colors placeholder:text-text-muted focus:border-brand focus:ring-1 focus:ring-brand"
                />
              </div>
            </div>

            {/* Actions: No Cancel button, clean layout */}
            <div className="mt-4 flex items-center justify-between gap-3 border-t border-border-subtle pt-3">
              <button
                type="button"
                disabled={isSettling}
                onClick={() => handleSettlePayout("rejected")}
                className="text-xs font-semibold text-status-error transition-colors hover:underline disabled:opacity-50 cursor-pointer"
              >
                Reject Request
              </button>

              <button
                type="button"
                disabled={isSettling}
                onClick={() => handleSettlePayout("paid")}
                className="inline-flex h-8 items-center justify-center gap-1.5 rounded-control bg-brand px-4 text-xs font-semibold text-text-inverse shadow-subtle transition-colors hover:bg-brand-hover disabled:opacity-50 cursor-pointer"
              >
                {isSettling ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <CheckCircle2 size={13} />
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
