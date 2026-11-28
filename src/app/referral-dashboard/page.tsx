"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import {
    ArrowRight,
    ArrowUpRight,
    BadgeCheck,
    Check,
    CheckCircle2,
    Clock,
    Copy,
    FileText,
    IndianRupee,
    Link2,
    Loader2,
    LogIn,
    MessageCircle,
    TrendingUp,
    Users,
    Wallet,
} from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "@/context/AuthContext";
import SharedModal from "@/app/components/Modal";
import type { PartnerDashboardData } from "@/lib/referral/referral-service";

const WHATSAPP_GROUP_URL =
    "https://chat.whatsapp.com/G3KSb5pZE01BHFmxKwA9oa?s=cl&p=a&mlu=4&ilr=4";
const MIN_PAYOUT = 200; // ₹200 minimum payout threshold

const fmt = (n: number) => n.toLocaleString("en-IN");

function LinkedInIcon({ size = 14 }: { size?: number }) {
    return (
        <svg aria-hidden="true" viewBox="0 0 24 24" width={size} height={size} fill="currentColor">
            <path d="M20.45 20.45h-3.56v-5.57c0-1.33-.03-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.94v5.67H9.34V9h3.42v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z" />
        </svg>
    );
}

function CountUp({ value, prefix = "" }: { value: number; prefix?: string }) {
    const reduce = useReducedMotion();
    const mv = useMotionValue(0);
    const text = useTransform(mv, (v) => `${prefix}${fmt(Math.round(v))}`);
    useEffect(() => {
        const c = animate(mv, value, { duration: reduce ? 0 : 0.9, ease: [0.22, 1, 0.36, 1] });
        return () => c.stop();
    }, [value, reduce, mv]);
    return <motion.span className="tabular-nums">{text}</motion.span>;
}

function Card({
    children,
    className = "",
    delay = 0,
}: {
    children: React.ReactNode;
    className?: string;
    delay?: number;
}) {
    const reduce = useReducedMotion();
    return (
        <motion.div
            initial={reduce ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: reduce ? 0 : delay }}
            className={`min-w-0 rounded-panel border border-border-default bg-surface-card shadow-subtle ${className}`}
        >
            {children}
        </motion.div>
    );
}

function SectionTitle({ children, hint }: { children: React.ReactNode; hint?: string }) {
    return (
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <h2 className="text-base-compact font-medium tracking-tight">{children}</h2>
            {hint && <span className="text-2xs text-text-muted">{hint}</span>}
        </div>
    );
}

export default function ReferralDashboardPage() {
    const { user, isLoading: authLoading } = useAuth();
    const reduce = useReducedMotion();

    const [data, setData] = useState<PartnerDashboardData | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [copied, setCopied] = useState(false);

    // Payout modal state
    const [isPayoutModalOpen, setIsPayoutModalOpen] = useState(false);
    const [upiInput, setUpiInput] = useState("");
    const [isSubmittingPayout, setIsSubmittingPayout] = useState(false);
    const [payoutError, setPayoutError] = useState<string | null>(null);

    const fetchDashboard = useCallback(async () => {
        if (!user) return;
        try {
            setIsLoading(true);
            setError(null);
            const res = await fetch("/api/referral/me");
            const json = await res.json();
            if (!res.ok) {
                throw new Error(json.error || "Failed to load referral metrics.");
            }
            setData(json.data);
        } catch (err: unknown) {
            console.error("Referral fetch error:", err);
            const msg = err instanceof Error ? err.message : "Failed to load dashboard.";
            setError(msg);
        } finally {
            setIsLoading(false);
        }
    }, [user]);

    useEffect(() => {
        if (!authLoading && user) {
            fetchDashboard();
        } else if (!authLoading && !user) {
            setIsLoading(false);
        }
    }, [user, authLoading, fetchDashboard]);

    const copyLink = async () => {
        const link = data?.referralLink || d?.referralLink;
        if (!link) return;
        try {
            await navigator.clipboard.writeText(link);
            setCopied(true);
            toast.success("Referral link copied to clipboard!");
            setTimeout(() => setCopied(false), 2000);
        } catch {
            toast.error("Could not copy link.");
        }
    };

    const handlePayoutSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!upiInput.trim()) return;

        setIsSubmittingPayout(true);
        setPayoutError(null);

        try {
            const res = await fetch("/api/referral/payout", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ upiId: upiInput.trim() }),
            });

            const json = await res.json();
            if (!res.ok) {
                throw new Error(json.error || "Failed to request payout.");
            }

            toast.success("Payout request submitted! Monthly settlements are processed via UPI.");
            setIsPayoutModalOpen(false);
            setUpiInput("");
            fetchDashboard();
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : "Payout request failed.";
            setPayoutError(msg);
        } finally {
            setIsSubmittingPayout(false);
        }
    };

    // 1. Unauthenticated state (only once auth finishes loading and user is definitely not signed in)
    if (!authLoading && !user) {
        return (
            <main className="flex min-h-[60vh] w-full items-center justify-center bg-surface-base px-4">
                <div className="w-full max-w-md rounded-panel border border-border-default bg-surface-card p-6 text-center shadow-card sm:p-8">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand-soft text-brand">
                        <Wallet size={24} />
                    </div>
                    <h1 className="mt-4 text-xl font-bold text-text-primary">
                        Sign in to your Partner Dashboard
                    </h1>
                    <p className="mt-2 text-xs leading-relaxed text-text-secondary sm:text-sm">
                        Get your unique referral link, share genuine jobs, and track your ₹2 contact unlock earnings.
                    </p>
                    <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
                        <Link
                            href="/login?redirect=/referral-dashboard"
                            className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-control bg-brand text-xs font-semibold text-text-inverse transition hover:bg-brand-hover"
                        >
                            <LogIn size={14} />
                            Sign in to get started
                        </Link>
                        <Link
                            href="/referral"
                            className="inline-flex h-10 items-center justify-center gap-2 rounded-control border border-border-default bg-surface-base px-4 text-xs font-semibold text-text-secondary transition hover:bg-surface-subtle"
                        >
                            Program rules &amp; FAQs
                        </Link>
                    </div>
                </div>
            </main>
        );
    }

    const defaultData: PartnerDashboardData = {
        partnerName: user?.user_metadata?.full_name || "",
        referralCode: "",
        referralLink: "",
        totalEarned: 0,
        available: 0,
        underReview: 0,
        totalPaidOut: 0,
        totalUnlocks: 0,
        minPayout: MIN_PAYOUT,
        last14Days: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        jobs: [],
        payouts: [],
    };

    const d = data || defaultData;
    const available = d.available;
    const canPayout = available >= MIN_PAYOUT;
    const payoutProgress = Math.min(available / MIN_PAYOUT, 1);

    const maxDay = Math.max(...d.last14Days, 1);
    const last7 = d.last14Days.slice(-7).reduce((a, b) => a + b, 0);
    const prev7 = d.last14Days.slice(0, 7).reduce((a, b) => a + b, 0);
    const change = prev7 ? Math.round(((last7 - prev7) / prev7) * 100) : 0;

    const shareText = encodeURIComponent(`Find genuine jobs on Zenoway: ${d.referralLink}`);
    const whatsappShare = `https://wa.me/?text=${shareText}`;
    const linkedinShare = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(d.referralLink)}`;

    const stats = [
        { label: "Total earned", value: d.totalEarned, prefix: "₹", icon: IndianRupee, tone: "brand" },
        { label: "Available to withdraw", value: available, prefix: "₹", icon: Wallet, tone: "default" },
        { label: "Total withdrawn", value: d.totalPaidOut, prefix: "₹", icon: CheckCircle2, tone: "muted" },
        { label: "Total verified unlocks", value: d.totalUnlocks, prefix: "", icon: Users, tone: "default" },
    ] as const;

    return (
        <main className="w-full min-w-0 overflow-x-hidden bg-surface-base text-text-primary">
            <div className="mx-auto w-full max-w-7xl min-w-0 px-4 pb-16 pt-6 sm:px-6 sm:pt-8 md:px-10 lg:px-12">
                {/* ---------- Heading ---------- */}
                <motion.div
                    initial={reduce ? false : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                    className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
                >
                    <div className="min-w-0">
                        <div className="flex items-center gap-2.5">
                            <span className="h-2 w-2 shrink-0 rounded-pill bg-brand" />
                            <span className="text-xs font-medium uppercase tracking-[0.12em] text-text-muted">
                                Referral partner
                            </span>
                            {isLoading && !data && (
                                <span className="inline-flex items-center gap-1 text-3xs font-medium text-text-muted">
                                    <Loader2 size={12} className="animate-spin text-brand" />
                                    Syncing
                                </span>
                            )}
                        </div>
                        <h1 className="mt-4 text-[28px] font-medium leading-[1.12] tracking-[-0.04em] min-[400px]:text-[32px] sm:text-[40px]">
                            Your referral earnings
                        </h1>
                        <p className="mt-2 max-w-md text-sm leading-6 text-text-secondary">
                            Track verified unlocks, rewards and monthly payouts{d.partnerName ? `, ${d.partnerName}` : ""}.
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <Link
                            href="/referral"
                            className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-control border border-border-default bg-surface-card px-3 text-xs font-semibold text-text-secondary transition-colors hover:bg-surface-subtle hover:text-brand"
                        >
                            <span>Program rules &amp; FAQs</span>
                            <ArrowRight size={13} />
                        </Link>
                        <Link
                            href="/jobs"
                            className="group inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-control bg-brand px-4 text-xs font-semibold text-text-inverse transition-colors hover:bg-brand-hover"
                        >
                            Browse jobs to share
                            <ArrowUpRight size={14} className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                        </Link>
                    </div>
                </motion.div>

                {/* ---------- Error banner if any ---------- */}
                {error && (
                    <div className="mt-6 flex items-center justify-between rounded-control border border-status-error/30 bg-status-error-bg p-3.5 text-xs text-status-error">
                        <span>{error}</span>
                        <button
                            type="button"
                            onClick={fetchDashboard}
                            className="rounded-control bg-status-error px-3 py-1 font-semibold text-white hover:opacity-90"
                        >
                            Retry
                        </button>
                    </div>
                )}

                {/* ---------- Stat cards ---------- */}
                <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                    {stats.map(({ label, value, prefix, icon: Icon, tone }, i) => (
                        <Card key={label} delay={i * 0.06} className="p-3.5 sm:p-5">
                            <div className="flex items-start justify-between gap-2">
                                <span className="min-w-0 text-xs leading-snug text-text-muted">{label}</span>
                                <span
                                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-control ${tone === "brand" ? "bg-brand text-text-inverse" : "bg-brand-soft text-brand"
                                        }`}
                                >
                                    <Icon size={15} />
                                </span>
                            </div>
                            <p
                                className={`mt-3 truncate text-2xl font-medium leading-none tracking-[-0.03em] min-[400px]:text-[28px] sm:text-[32px] ${tone === "brand" ? "text-brand" : tone === "muted" ? "text-text-secondary" : ""
                                    }`}
                            >
                                <CountUp value={value} prefix={prefix} />
                            </p>
                        </Card>
                    ))}
                </div>

                {/* ---------- Main grid ---------- */}
                <div className="mt-4 grid min-w-0 gap-4 lg:grid-cols-[1.6fr_1fr]">
                    {/* LEFT COLUMN */}
                    <div className="min-w-0 space-y-4">
                        {/* Activity chart */}
                        <Card delay={0.2} className="p-4 sm:p-6">
                            <SectionTitle hint="Verified unlocks per day">Last 14 days</SectionTitle>
                            <div className="mt-2 flex flex-wrap items-baseline gap-x-2 gap-y-1">
                                <span className="text-2xl font-medium tracking-tight">{fmt(last7)}</span>
                                <span className="text-xs text-text-muted">unlocks this week</span>
                                <span
                                    className={`inline-flex items-center gap-1 rounded-pill px-2 py-0.5 text-2xs font-medium ${change >= 0 ? "bg-brand-soft text-brand" : "bg-status-error-bg text-status-error"
                                        }`}
                                >
                                    <TrendingUp size={11} className={change < 0 ? "rotate-180" : ""} />
                                    {change >= 0 ? "+" : ""}
                                    {change}%
                                </span>
                            </div>

                            <div className="mt-6 flex h-36 items-end gap-1 sm:gap-2" role="img" aria-label="Unlocks per day, last 14 days">
                                {d.last14Days.map((v, i) => (
                                    <div key={i} className="group relative flex h-full flex-1 min-w-0 items-end">
                                        <motion.div
                                            initial={reduce ? false : { scaleY: 0 }}
                                            animate={{ scaleY: 1 }}
                                            transition={{ duration: 0.5, delay: reduce ? 0 : 0.3 + i * 0.03, ease: [0.22, 1, 0.36, 1] }}
                                            style={{ height: `${Math.max((v / maxDay) * 100, 6)}%`, originY: 1 }}
                                            className={`w-full rounded-t-[3px] transition-colors ${i >= 7 ? "bg-brand group-hover:bg-brand-hover" : "bg-border-strong group-hover:bg-brand-accent"
                                                }`}
                                        />
                                        <span className="pointer-events-none absolute -top-6 left-1/2 -translate-x-1/2 rounded-control bg-text-primary px-1.5 py-0.5 text-3xs font-medium text-white opacity-0 transition-opacity group-hover:opacity-100">
                                            {v}
                                        </span>
                                    </div>
                                ))}
                            </div>
                            <div className="mt-2 flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-3xs text-text-muted">
                                <span>14 days ago</span>
                                <span className="flex items-center gap-3">
                                    <span className="flex items-center gap-1">
                                        <span className="h-2 w-2 rounded-[2px] bg-border-strong" /> Previous week
                                    </span>
                                    <span className="flex items-center gap-1">
                                        <span className="h-2 w-2 rounded-[2px] bg-brand" /> This week
                                    </span>
                                </span>
                                <span>Today</span>
                            </div>
                        </Card>

                        {/* Jobs table */}
                        <Card delay={0.26} className="p-4 sm:p-6">
                            <SectionTitle hint="Eligible unlocks × ₹2">Earnings by job</SectionTitle>
                            {d.jobs.length === 0 ? (
                                <div className="mt-6 rounded-card border border-dashed border-border-default p-6 text-center">
                                    <p className="text-xs text-text-muted">No unlocks yet. Share your first job listing to start earning!</p>
                                    <Link
                                        href="/jobs"
                                        className="mt-3 inline-flex h-8 items-center gap-1.5 rounded-control bg-brand px-3 text-xs font-semibold text-text-inverse hover:bg-brand-hover"
                                    >
                                        Explore jobs to share
                                    </Link>
                                </div>
                            ) : (
                                <div className="mt-4 w-full overflow-x-auto">
                                    <table className="w-full min-w-[340px] text-left text-xs sm:min-w-[480px]">
                                        <thead>
                                            <tr className="border-b border-border-subtle text-2xs uppercase tracking-[0.1em] text-text-muted">
                                                <th className="pb-3 pr-2 font-medium">Job</th>
                                                <th className="pb-3 px-2 text-right font-medium">Unlocks</th>
                                                <th className="pb-3 pl-2 text-right font-medium">Earned</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-border-subtle">
                                            {d.jobs.map((job) => (
                                                <tr key={job.id} className="transition-colors hover:bg-surface-subtle">
                                                    <td className="py-3.5 pr-2">
                                                        <div className="flex items-center justify-between gap-2">
                                                            <div className="min-w-0">
                                                                <p className="text-xs-compact font-medium leading-snug truncate">{job.title}</p>
                                                                <p className="mt-0.5 text-2xs text-text-muted truncate">
                                                                    {job.company} · {job.place}
                                                                </p>
                                                            </div>
                                                            <button
                                                                type="button"
                                                                onClick={async () => {
                                                                    const origin = typeof window !== "undefined" ? window.location.origin : "https://www.zenoway.online";
                                                                    const link = `${origin}/jobs/${job.id}?ref=${d.referralCode}`;
                                                                    try {
                                                                        await navigator.clipboard.writeText(link);
                                                                        toast.success(`Copied referral link for ${job.title}!`);
                                                                    } catch {
                                                                        toast.error("Could not copy link.");
                                                                    }
                                                                }}
                                                                title="Copy direct referral link for this job"
                                                                className="inline-flex h-6 shrink-0 cursor-pointer items-center gap-1 rounded-control border border-border-default bg-surface-card px-2 text-3xs font-semibold text-text-secondary transition-colors hover:border-brand hover:bg-brand-soft hover:text-brand"
                                                            >
                                                                <Copy size={10} />
                                                                <span>Copy</span>
                                                            </button>
                                                        </div>
                                                    </td>
                                                    <td className="py-3.5 px-2 text-right tabular-nums text-text-secondary whitespace-nowrap">
                                                        {fmt(job.applications)}
                                                    </td>
                                                    <td className="py-3.5 pl-2 text-right font-medium tabular-nums text-brand whitespace-nowrap">
                                                        ₹{fmt(job.earned)}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                        <tfoot>
                                            <tr className="border-t border-border-default text-xs-compact font-medium">
                                                <td className="pt-3.5 pr-2">Total</td>
                                                <td className="pt-3.5 px-2 text-right tabular-nums whitespace-nowrap">{fmt(d.totalUnlocks)}</td>
                                                <td className="pt-3.5 pl-2 text-right tabular-nums text-brand whitespace-nowrap">₹{fmt(d.totalEarned)}</td>
                                            </tr>
                                        </tfoot>
                                    </table>
                                </div>
                            )}
                        </Card>

                        {/* Payout history */}
                        <Card delay={0.32} className="p-4 sm:p-6">
                            <SectionTitle hint="Monthly settlements">Payout history</SectionTitle>
                            {d.payouts.length === 0 ? (
                                <p className="mt-4 text-xs text-text-muted">No payout requests yet. Minimum threshold is ₹{MIN_PAYOUT}.</p>
                            ) : (
                                <ul className="mt-4 divide-y divide-border-subtle">
                                    {d.payouts.map((p) => (
                                        <li key={p.id} className="flex items-center gap-3 py-3">
                                            <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${p.status === "Paid" ? "bg-brand-soft text-brand" : "bg-surface-subtle text-text-secondary"
                                                }`}>
                                                {p.status === "Paid" ? <Check size={14} /> : <Clock size={14} />}
                                            </span>
                                            <div className="min-w-0 flex-1">
                                                <p className="text-xs-compact font-medium">₹{fmt(p.amount)}</p>
                                                <p className="text-2xs text-text-muted">
                                                    {p.date} · {p.upiId === "internal_job_unlock" ? "Job contact unlock" : `UPI: ${p.upiId}`}
                                                    {p.transactionRef && ` · Ref: ${p.transactionRef}`}
                                                </p>
                                            </div>
                                            <span className={`shrink-0 rounded-pill px-2.5 py-1 text-2xs font-medium ${p.status === "Paid"
                                                ? "bg-brand-soft text-brand"
                                                : p.status === "Rejected"
                                                    ? "bg-status-error-bg text-status-error"
                                                    : "bg-surface-subtle text-text-secondary"
                                                }`}>
                                                {p.status}
                                            </span>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </Card>
                    </div>

                    {/* RIGHT COLUMN */}
                    <div className="min-w-0 space-y-4">
                        {/* Payout card */}
                        <Card delay={0.22} className="p-4 sm:p-6">
                            <SectionTitle>Withdraw</SectionTitle>
                            <p className="mt-3 text-2xl font-medium leading-none tracking-[-0.03em] sm:text-[32px]">₹{fmt(available)}</p>
                            <p className="mt-1.5 text-xs text-text-muted">available now</p>

                            <div className="mt-5 h-1.5 overflow-hidden rounded-pill bg-surface-muted">
                                <motion.div
                                    initial={reduce ? false : { width: 0 }}
                                    animate={{ width: `${payoutProgress * 100}%` }}
                                    transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                                    className="h-full rounded-pill bg-brand"
                                />
                            </div>
                            <p className="mt-2 text-2xs text-text-muted">
                                {canPayout
                                    ? `You've reached the ₹${MIN_PAYOUT} minimum payout threshold.`
                                    : `₹${fmt(MIN_PAYOUT - available)} more to reach the ₹${MIN_PAYOUT} minimum payout threshold.`}
                            </p>

                            <button
                                type="button"
                                disabled={!canPayout}
                                onClick={() => setIsPayoutModalOpen(true)}
                                className="mt-5 inline-flex h-9 w-full items-center justify-center gap-2 rounded-control bg-brand px-5 text-xs font-semibold text-text-inverse shadow-subtle transition-colors hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:bg-border-default disabled:text-text-muted disabled:shadow-none"
                            >
                                Request payout
                            </button>
                        </Card>

                        {/* Referral link */}
                        <Card delay={0.28} className="p-4 sm:p-6">
                            <SectionTitle>Your referral link</SectionTitle>

                            {/* Clean Link Input with Single High-Contrast Copy Button */}
                            <div className="mt-4 flex items-center gap-2 rounded-control border border-border-default bg-surface-subtle p-1.5 pl-3 transition-colors focus-within:border-brand">
                                <Link2 size={15} className="shrink-0 text-brand" />
                                <span className="min-w-0 flex-1 truncate font-mono text-xs text-text-primary select-all">
                                    {d.referralLink || (isLoading ? "Generating your referral link..." : "Link unavailable")}
                                </span>
                                <button
                                    type="button"
                                    onClick={copyLink}
                                    disabled={!d.referralLink}
                                    className={`inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-control px-3 text-xs font-semibold shadow-subtle transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-50 ${
                                        copied
                                            ? "bg-emerald-600 text-white"
                                            : "bg-brand text-text-inverse hover:bg-brand-hover"
                                    }`}
                                >
                                    {copied ? <Check size={13} className="stroke-[2.5]" /> : <Copy size={13} />}
                                    <span>{copied ? "Copied" : "Copy link"}</span>
                                </button>
                            </div>

                            <div className="mt-3 grid grid-cols-2 gap-2">
                                <a
                                    href={whatsappShare}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex h-9 items-center justify-center gap-2 rounded-control border border-border-default bg-surface-card px-3 text-xs font-semibold text-text-secondary transition-colors hover:border-brand hover:bg-brand-soft hover:text-brand"
                                >
                                    <MessageCircle size={14} className="shrink-0 text-[#25D366]" />
                                    <span className="truncate">WhatsApp</span>
                                </a>
                                <a
                                    href={linkedinShare}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex h-9 items-center justify-center gap-2 rounded-control border border-border-default bg-surface-card px-3 text-xs font-semibold text-text-secondary transition-colors hover:border-brand hover:bg-brand-soft hover:text-brand"
                                >
                                    <span className="shrink-0 text-[#0A66C2]">
                                        <LinkedInIcon />
                                    </span>
                                    <span className="truncate">LinkedIn</span>
                                </a>
                            </div>
                        </Card>

                        {/* Program details */}
                        <Card delay={0.34} className="p-4 sm:p-6">
                            <SectionTitle>Program details</SectionTitle>
                            <dl className="mt-4 divide-y divide-border-subtle text-xs">
                                {[
                                    ["Commission", "₹2 per verified unlock (permanent)"],
                                    ["Minimum payout", `₹${MIN_PAYOUT} via UPI`],
                                    ["Job contact unlocks", "Use ₹5 balance anytime (no min.)"],
                                    ["Settlement", "Monthly reconciliation via UPI"],
                                    ["Attribution", "30-day cookie window"],
                                ].map(([k, v]) => (
                                    <div key={k} className="flex items-center justify-between gap-3 py-2.5">
                                        <dt className="shrink-0 text-text-muted">{k}</dt>
                                        <dd className="min-w-0 text-right font-medium">{v}</dd>
                                    </div>
                                ))}
                            </dl>
                            <p className="mt-3 flex items-start gap-2 text-2xs leading-5 text-text-muted">
                                <BadgeCheck size={14} className="mt-0.5 shrink-0 text-brand" />
                                <span>
                                    Rewards apply strictly to verified ₹5 employer-contact unlocks. You can withdraw to UPI once you reach ₹{MIN_PAYOUT}, or use ₹5 of your balance anytime to unlock recruiter emails directly.
                                </span>
                            </p>
                        </Card>

                        {/* Support */}
                        <Card delay={0.4} className="bg-brand-soft p-4 sm:p-6">
                            <div className="flex items-start gap-3">
                                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-control bg-surface-card text-brand">
                                    <FileText size={16} />
                                </span>
                                <div className="min-w-0 flex-1">
                                    <h2 className="text-xs-compact font-medium">Questions about earnings?</h2>
                                    <p className="mt-1 text-xs leading-5 text-text-secondary">
                                        Ask in the referral WhatsApp group for updates, settlement assistance, and support.
                                    </p>
                                    <Link
                                        href={WHATSAPP_GROUP_URL}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="group mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:text-brand-hover"
                                    >
                                        Open WhatsApp group
                                        <ArrowUpRight size={13} className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                                    </Link>
                                </div>
                            </div>
                        </Card>
                    </div>
                </div>
            </div>

            {/* Payout Request Modal */}
            <SharedModal
                isOpen={isPayoutModalOpen}
                onClose={() => !isSubmittingPayout && setIsPayoutModalOpen(false)}
                labelledBy="request-payout-title"
                maxWidth="sm"
            >
                <div className="p-5 sm:p-6">
                    <h3 id="request-payout-title" className="text-base font-bold text-text-primary">
                        Request monthly payout
                    </h3>
                    <p className="mt-1 text-xs text-text-secondary">
                        Available balance: <strong className="text-brand">₹{fmt(available)}</strong>. Payouts are reconciled and transferred monthly via UPI.
                    </p>

                    <form onSubmit={handlePayoutSubmit} className="mt-4 space-y-3.5">
                        <div>
                            <label htmlFor="upi-input" className="block text-2xs font-semibold uppercase tracking-wider text-text-muted">
                                Your Indian UPI ID
                            </label>
                            <input
                                id="upi-input"
                                type="text"
                                placeholder="e.g. yourname@oksbi or phone@paytm"
                                value={upiInput}
                                onChange={(e) => setUpiInput(e.target.value)}
                                disabled={isSubmittingPayout}
                                required
                                className="mt-1.5 w-full rounded-control border border-border-default bg-surface-card px-3 py-2 text-xs text-text-primary outline-none focus:border-brand focus:ring-1 focus:ring-brand"
                            />
                            <p className="mt-1 text-3xs text-text-muted">
                                Make sure your UPI ID is active and ready to receive payments.
                            </p>
                        </div>

                        {payoutError && (
                            <p className="text-xs text-status-error">{payoutError}</p>
                        )}

                        <div className="flex items-center justify-end gap-2 pt-2">
                            <button
                                type="button"
                                disabled={isSubmittingPayout}
                                onClick={() => setIsPayoutModalOpen(false)}
                                className="inline-flex h-8 items-center justify-center rounded-control border border-border-default px-3 text-xs font-semibold text-text-secondary hover:bg-surface-subtle"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={isSubmittingPayout || !upiInput.trim()}
                                className="inline-flex h-8 items-center justify-center gap-1.5 rounded-control bg-brand px-4 text-xs font-semibold text-text-inverse hover:bg-brand-hover disabled:opacity-50"
                            >
                                {isSubmittingPayout && <Loader2 size={14} className="animate-spin" />}
                                Submit request
                            </button>
                        </div>
                    </form>
                </div>
            </SharedModal>
        </main>
    );
}
