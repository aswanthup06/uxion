"use client";

import { useState } from "react";
import Link from "next/link";
import {
  RiArrowDownSLine,
  RiArrowRightUpLine,
  RiBuilding2Fill,
  RiCheckboxCircleFill,
  RiCheckLine,
  RiCloseCircleFill,
  RiCloseLine,
  RiCoinsFill,
  RiDownloadLine,
  RiExternalLinkLine,
  RiEyeFill,
  RiFileTextFill,
  RiGithubFill,
  RiGlobalFill,
  RiInformationFill,
  RiLinkedinBoxFill,
  RiLockFill,
  RiLockUnlockFill,
  RiMailFill,
  RiMapPin2Fill,
  RiNotification3Fill,
  RiPhoneFill,
  RiRestartLine,
  RiShieldCheckFill,
  RiSparklingFill,
  RiTimeFill,
  RiTwitterXFill,
  RiUser3Fill,
  RiWallet3Fill,
} from "react-icons/ri";
import toast from "react-hot-toast";
import Modal from "@/app/components/Modal";

// --- CANDIDATE DATA ---
const CANDIDATE = {
  name: "Aarav Sharma",
  avatarUrl:
    "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=80",
  initials: "AS",
  headline: "Lead Product Designer & Design Engineer",
  summary:
    "Lead Product Designer and Design Engineer with 6+ years of experience building scalable design systems and shipping category-defining B2B SaaS products across global markets. Focused on blending rigorous UX research, accessible high-craft visual design, and production-ready React & Next.js frontend architecture.",
  location: "Bengaluru, India",
  email: "aarav.sharma.design@gmail.com",
  phone: "+91 98765 43210",
  currentRole: "Lead Product Designer & Design Engineer @ KiteScale",
  expectedSalary: "₹34,00,000 – ₹42,00,000 / yr",
  noticePeriod: "15 days (immediate)",
  links: [
    { label: "Portfolio", href: "https://aaravsharma.design" },
    { label: "LinkedIn", href: "https://linkedin.com/in/aarav-sharma-ux" },
    { label: "GitHub", href: "https://github.com/aaravsharma-dev" },
    { label: "Dribbble", href: "https://dribbble.com/aaravdesign" },
    { label: "X / Twitter", href: "https://x.com/aarav_craft" },
  ],
  resumeName: "Aarav_Sharma_Lead_Product_Designer_2026.pdf",
  resumeUrl: "/resume.pdf",

  projects: [
    {
      title: "Chroma Design System 2.0",
      category: "Multi-brand UI & token system",
      role: "Lead Design Engineer",
      year: "2025",
      thumbnailUrl: "/projects/chroma-design-system.svg",
      description:
        "A scalable design system spanning 85+ accessible React components, automatic Figma-to-code token synchronization via GitHub Actions, and multi-brand dark/light themes.",
      impact: "Used by 60+ engineers · 42% faster sprint delivery · 0 regression bugs",
      tags: ["Figma Tokens", "Tailwind CSS v4", "Next.js", "Storybook", "Radix UI"],
      demoUrl: "https://chroma.design-system.preview",
    },
    {
      title: "PulseAnalytics Enterprise Suite",
      category: "Real-time B2B financial dashboard",
      role: "Lead Product Designer",
      year: "2024",
      thumbnailUrl: "/projects/pulse-analytics.svg",
      description:
        "Redesigned real-time financial transaction monitoring and anomaly detection interface, reducing cognitive visual load for fintech compliance analysts.",
      impact: "38% faster anomaly resolution · $1.8M ARR expansion · 4.8/5 CSAT",
      tags: ["Data Visualization", "Complex UX", "TypeScript", "D3.js", "Fintech"],
      demoUrl: "https://pulse.analytics.preview",
    },
    {
      title: "SwiftPay Merchant POS & QR Flow",
      category: "Frictionless mobile payment UX",
      role: "Senior UI/UX Designer",
      year: "2023",
      thumbnailUrl: "/projects/swiftpay-pos.svg",
      description:
        "Reimagined mobile settlement, instant soundbox notifications, and QR payment reconciliation for 120,000+ small retail shop owners across India.",
      impact: "65% faster payment reconciliation · 4.9 App Store rating",
      tags: ["Mobile UX", "iOS / Android", "Micro-interactions", "User Research"],
      demoUrl: "https://swiftpay.preview",
    },
  ],
  experience: [
    {
      role: "Lead Product Designer & Design Engineer",
      company: "KiteScale Technologies",
      type: "Full-time · Hybrid (Bengaluru)",
      period: "2023 – Present · 2 yrs 2 mos",
      description:
        "Leading the core design system and UX architecture for KiteScale's enterprise B2B analytics suite, used daily by 45,000+ businesses worldwide.",
      highlights: [
        "Architected and maintained 'Chroma', an open-standard tokenized design system spanning 85+ components in Figma and Next.js / Tailwind.",
        "Decreased UI delivery cycle times by 42% across 5 multi-disciplinary engineering pods.",
        "Redesigned the multi-tenant onboarding flow, resulting in a +34% lift in Day-7 activation and an estimated $1.2M ARR increase.",
        "Introduced weekly design crits, usability testing cadence, and mentored 4 junior designers.",
      ],
      tags: ["Figma Tokens", "Next.js", "TypeScript", "Tailwind CSS", "Storybook", "User Research"],
    },
    {
      role: "Senior UI/UX Designer",
      company: "ZetaFlow Commerce",
      type: "Full-time · Remote",
      period: "2021 – 2023 · 2 yrs 2 mos",
      description:
        "Spearheaded product design for ZetaFlow's multi-vendor checkout, inventory forecasting dashboard, and mobile merchant app across Indian Tier 1 & 2 cities.",
      highlights: [
        "Conducted 50+ in-depth merchant interviews and translated friction points into a simplified 2-tap payment & order fulfillment flow.",
        "Collaborated with mobile engineers to build 60fps micro-interactions using Framer Motion and React Native.",
        "Boosted mobile merchant daily engagement by 27% and maintained a 4.8/5 CSAT rating.",
      ],
      tags: ["Mobile UX", "Figma", "User Testing", "Prototyping", "Design Strategy"],
    },
    {
      role: "Frontend Developer & UI Designer",
      company: "PixelCraft Studio",
      type: "Full-time · Onsite (Bengaluru)",
      period: "2019 – 2020 · 1 yr 6 mos",
      description:
        "Designed and implemented high-performance digital products, web platforms, and interactive brand sites for high-growth tech startups.",
      highlights: [
        "Delivered 14 bespoke responsive web apps from scratch with 98+ Google Lighthouse scores across performance and accessibility.",
        "Bridged client brand identity guidelines into living component libraries and design tokens.",
      ],
      tags: ["React", "JavaScript", "HTML5/CSS3", "Responsive Web", "Web Performance"],
    },
  ],
  skills: [
    {
      category: "Product & UI/UX Design",
      items:
        "Design Systems Architecture · Design Tokens (Figma Variables) · User Journey Mapping · Interactive Prototyping · Usability Testing (RITE) · Information Architecture · WCAG 2.2 Accessibility (AAA) · Micro-copy & Content Design",
    },
    {
      category: "Frontend & Design Engineering",
      items:
        "React 19 & Next.js 15 (App Router) · TypeScript · Tailwind CSS v4 · Framer Motion · Radix UI · Web Vitals (LCP / INP / CLS) · Component-Driven Architecture",
    },
    {
      category: "Tools & Ecosystem",
      items:
        "Figma (Variables & Auto-layout) · FigJam & Miro · Linear & Jira · Git & GitHub Workflows · VS Code · Vercel & Supabase",
    },
  ],
  education: [
    {
      degree: "Bachelor of Design (B.Des), Interaction Design",
      institution: "National Institute of Design (NID)",
      period: "2015 – 2019 · Ahmedabad, India",
    },
  ],
  certifications: [
    {
      name: "NN/g UX Master Certified (UXMC)",
      issuer: "Nielsen Norman Group",
      year: "2023 · ID: #UXM-88219",
    },
    {
      name: "Meta Front-End Developer Professional",
      issuer: "Meta / Coursera",
      year: "2022",
    },
  ],
};

const LINK_ICONS: Record<string, React.ReactNode> = {
  Portfolio: <RiGlobalFill size={13} />,
  LinkedIn: <RiLinkedinBoxFill size={13} />,
  GitHub: <RiGithubFill size={13} />,
  Dribbble: <RiArrowRightUpLine size={13} />,
  "X / Twitter": <RiTwitterXFill size={13} />,
};

// HR Profile (HR is also an employee on the platform!)
const CURRENT_HR = {
  name: "Sarah Jenkins",
  title: "Talent Acquisition Lead",
  company: "Stripe",
  email: "sarah.jenkins@stripe.com",
};

type RequestStatus = "locked" | "pending" | "approved" | "declined";

interface NotificationItem {
  id: string;
  type: "tier1" | "tier2" | "system";
  sender: string;
  title: string;
  message: string;
  time: string;
  read: boolean;
  actionRequired?: boolean;
}

function Heading({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-text-muted">
      {children}
    </h2>
  );
}

export default function ProfileDesignPage() {
  const [avatarError, setAvatarError] = useState(false);
  const [isResumeOpen, setIsResumeOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState<
    (typeof CANDIDATE.projects)[number] | null
  >(null);
  const [featuredProject, ...otherProjects] = CANDIDATE.projects;

  // --- TWO TIER STATUSES ---
  // Tier 1: Salary & Notice Period (FREE)
  const [tier1Status, setTier1Status] = useState<RequestStatus>("locked");

  // Tier 2: Direct Phone, Email, Official Resume PDF (₹5 Instant Pay or 1 Saved Credit)
  const [tier2Status, setTier2Status] = useState<RequestStatus>("locked");

  // Rollover Credits: (If a candidate didn't reply or declined, recruiter gets 1 free credit for their next candidate search)
  const [availableCredits, setAvailableCredits] = useState(0);

  // Main Access Modal: Shows the two requests and their details
  const [isAccessModalOpen, setIsAccessModalOpen] = useState(false);

  // Notification Drawer State
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [activeNotificationTab, setActiveNotificationTab] = useState<"candidate" | "hr">("candidate");

  // Candidate Notifications (Aarav)
  const [candidateNotifications, setCandidateNotifications] = useState<NotificationItem[]>([
    {
      id: "c-1",
      type: "tier1",
      sender: "Sarah Jenkins (HR @ Stripe)",
      title: "Salary & Notice Period Request",
      message: "Requested to view your expected salary and notice period.",
      time: "Just now",
      read: false,
      actionRequired: true,
    },
  ]);

  // HR Notifications (Sarah)
  const [hrNotifications, setHrNotifications] = useState<NotificationItem[]>([
    {
      id: "h-1",
      type: "system",
      sender: "Zenoway Payments",
      title: "Pay-as-you-go Active",
      message: "No prepaid wallet needed. Pay-as-you-go per candidate (₹5 via UPI). If candidate doesn't reply in 7 days, you get a rollover credit for your next search.",
      time: "1h ago",
      read: true,
    },
  ]);

  const unreadCount =
    candidateNotifications.filter((n) => !n.read).length +
    hrNotifications.filter((n) => !n.read).length;

  // --- HANDLERS ---

  // Request Tier 1
  const handleRequestTier1 = () => {
    setTier1Status("pending");
    const newNotif: NotificationItem = {
      id: Date.now().toString(),
      type: "tier1",
      sender: `${CURRENT_HR.name} (HR @ ${CURRENT_HR.company})`,
      title: "Salary & Notice Period Request",
      message: "Requested to view your expected salary and notice period.",
      time: "Just now",
      read: false,
      actionRequired: true,
    };
    setCandidateNotifications((prev) => [newNotif, ...prev]);
    toast.success("Requested salary & notice period from Aarav!");
  };

  // Candidate approves Tier 1
  const handleApproveTier1 = () => {
    setTier1Status("approved");
    setCandidateNotifications((prev) =>
      prev.map((n) => (n.type === "tier1" ? { ...n, actionRequired: false, read: true } : n))
    );
    const hrNotif: NotificationItem = {
      id: Date.now().toString(),
      type: "tier1",
      sender: "Aarav Sharma",
      title: "Hiring Expectations Shared",
      message: `Aarav approved! Expected: ${CANDIDATE.expectedSalary} · Notice: ${CANDIDATE.noticePeriod}.`,
      time: "Just now",
      read: false,
    };
    setHrNotifications((prev) => [hrNotif, ...prev]);
    toast.success("Shared hiring expectations with Sarah (HR @ Stripe)!");
  };

  // Candidate declines Tier 1
  const handleDeclineTier1 = () => {
    setTier1Status("declined");
    setCandidateNotifications((prev) =>
      prev.map((n) => (n.type === "tier1" ? { ...n, actionRequired: false, read: true } : n))
    );
    toast("Declined sharing basic details.", { icon: "👋" });
  };

  // Request Tier 2 (Instant Pay ₹5 via UPI or Use 1 Saved Rollover Credit)
  const handleRequestTier2 = () => {
    const isUsingCredit = availableCredits > 0;
    if (isUsingCredit) {
      setAvailableCredits((prev) => prev - 1);
    }
    setTier2Status("pending");

    const newNotif: NotificationItem = {
      id: Date.now().toString(),
      type: "tier2",
      sender: `${CURRENT_HR.name} (HR @ ${CURRENT_HR.company})`,
      title: "Direct Contact Request",
      message: "Requested to connect and view your direct phone, email, ATS resume PDF, and hiring expectations.",
      time: "Just now",
      read: false,
      actionRequired: true,
    };
    setCandidateNotifications((prev) => [newNotif, ...prev]);

    if (isUsingCredit) {
      toast.success("Used 1 saved credit! Request sent to Aarav.");
    } else {
      toast.success("₹5 Instant UPI Payment successful! Request sent to Aarav.");
    }
  };

  // Candidate approves Tier 2 (Directly unlocks basic details as well!)
  const handleApproveTier2 = () => {
    setTier2Status("approved");
    setTier1Status("approved"); // Unlocks basic details (Expected CTC & Notice Period) too
    setCandidateNotifications((prev) =>
      prev.map((n) =>
        n.type === "tier2" || n.type === "tier1"
          ? { ...n, actionRequired: false, read: true }
          : n
      )
    );
    const hrNotif: NotificationItem = {
      id: Date.now().toString(),
      type: "tier2",
      sender: "Aarav Sharma",
      title: "Direct Contact & Basic Details Unlocked!",
      message: `Aarav approved! Expected: ${CANDIDATE.expectedSalary} · Notice: ${CANDIDATE.noticePeriod} · Phone: ${CANDIDATE.phone} · Email: ${CANDIDATE.email}. Resume download active.`,
      time: "Just now",
      read: false,
    };
    setHrNotifications((prev) => [hrNotif, ...prev]);
    toast.success("Direct contact info, salary details, and resume shared with Sarah (HR)!");
  };

  // Candidate declines Tier 2 (Auto-adds 1 Rollover Credit for next use!)
  const handleDeclineTier2 = () => {
    setTier2Status("declined");
    setAvailableCredits((prev) => prev + 1); // 1 credit saved for next search!
    setCandidateNotifications((prev) =>
      prev.map((n) => (n.type === "tier2" ? { ...n, actionRequired: false, read: true } : n))
    );
    const hrNotif: NotificationItem = {
      id: Date.now().toString(),
      type: "system",
      sender: "Zenoway Rollover",
      title: "1 Rollover Credit Added",
      message: "Aarav was unavailable. Your ₹5 was saved as 1 Rollover Credit for your next search.",
      time: "Just now",
      read: false,
    };
    setHrNotifications((prev) => [hrNotif, ...prev]);
    toast("Aarav declined. 1 Rollover Credit saved for your next candidate search!", {
      icon: "✨",
    });
  };

  const handleReset = () => {
    setTier1Status("locked");
    setTier2Status("locked");
    setAvailableCredits(0);
    toast("Demo reset: 0 credits, locked state.");
  };

  const handleToggleCredit = () => {
    setAvailableCredits((prev) => (prev > 0 ? 0 : 1));
    toast(availableCredits > 0 ? "Credits set to 0 (shows Instant Pay ₹5)" : "Added 1 Rollover Credit (shows ₹0 Free)");
  };

  return (
    <div className="min-h-screen overflow-x-hidden bg-surface-base text-text-primary antialiased selection:bg-brand-soft selection:text-brand">
      <style>{`
        @keyframes hero-in {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .hero-in {
          opacity: 0;
          animation: hero-in 0.6s cubic-bezier(0.2, 0.7, 0.2, 1) forwards;
          animation-delay: var(--d, 0ms);
        }
        @media (prefers-reduced-motion: reduce) {
          .hero-in { opacity: 1; animation: none; }
        }
      `}</style>

      {/* TOP UTILITY BAR: Available Rollover Credits + Notification Bell */}
      <div className="border-b border-border-subtle/70 bg-surface-base/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-2 sm:px-8">
          <div className="flex items-center gap-2 text-xs text-text-muted">
            <span className="font-semibold text-text-primary">Zenoway Talent</span>
            <span>·</span>
            <span>Candidate Profile</span>
          </div>

          <div className="flex items-center gap-3">
            {/* Rollover Credit Indicator (Shows if candidate previously didn't reply) */}
            {availableCredits > 0 && (
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                <RiSparklingFill size={12} />
                <span>{availableCredits} Rollover Credit Available</span>
              </div>
            )}

            {/* Notification Bell Button (Links to Notifications Page) */}
            <Link
              href="/notifications/dummy"
              className="relative inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-control border border-border-default bg-surface-card px-2.5 text-xs font-semibold text-text-secondary transition hover:border-brand hover:text-brand"
              title="Open Notifications Page"
            >
              <RiNotification3Fill size={14} />
              <span className="hidden sm:inline">Notifications</span>
              {unreadCount > 0 && (
                <span className="text-3xs font-bold text-brand">
                  ({unreadCount})
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={handleToggleCredit}
              className="cursor-pointer text-2xs text-text-muted hover:text-brand hover:underline"
              title="Toggle credit for demo testing"
            >
              {availableCredits > 0 ? "Credit: 1" : "Credit: 0"}
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="cursor-pointer text-2xs text-text-muted hover:text-brand hover:underline"
              title="Reset Demo"
            >
              Reset
            </button>
          </div>
        </div>
      </div>

      {/* HERO: Concentric rings behind avatar */}
      <div className="relative overflow-hidden">
        <div className="relative mx-auto max-w-5xl px-4 pb-6 pt-6 sm:px-8 sm:pb-8 sm:pt-8">
          <header>
            <div
              className="hero-in relative h-24 w-24"
              style={{ "--d": "0ms" } as React.CSSProperties}
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-1/2 h-[min(56rem,90vw)] w-[min(56rem,90vw)] -translate-x-1/2 -translate-y-1/2 text-brand"
                style={{
                  WebkitMaskImage:
                    "radial-gradient(circle closest-side, black 20%, transparent 100%)",
                  maskImage:
                    "radial-gradient(circle closest-side, black 20%, transparent 100%)",
                }}
              >
                {[
                  { size: "20%", o: 0.22 },
                  { size: "34%", o: 0.17 },
                  { size: "50%", o: 0.13 },
                  { size: "70%", o: 0.09 },
                  { size: "100%", o: 0.06 },
                ].map((r) => (
                  <span
                    key={r.size}
                    className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-current"
                    style={{ width: r.size, height: r.size, opacity: r.o }}
                  />
                ))}
              </div>

              {avatarError ? (
                <div className="relative flex h-24 w-24 items-center justify-center rounded-full bg-brand text-2xl font-bold text-white ring-4 ring-surface-base">
                  {CANDIDATE.initials}
                </div>
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={CANDIDATE.avatarUrl}
                  alt={CANDIDATE.name}
                  onError={() => setAvatarError(true)}
                  className="relative h-24 w-24 rounded-full object-cover ring-4 ring-surface-base"
                />
              )}
            </div>

            <h1
              className="hero-in mt-5 text-3xl font-bold tracking-tight sm:mt-6 sm:text-5xl lg:text-6xl break-words"
              style={{ "--d": "120ms" } as React.CSSProperties}
            >
              {CANDIDATE.name}
            </h1>
            <p
              className="hero-in mt-2 text-base text-text-secondary sm:text-lg lg:text-xl leading-snug sm:leading-normal"
              style={{ "--d": "240ms" } as React.CSSProperties}
            >
              {CANDIDATE.headline}
            </p>

            <div
              className="hero-in mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs sm:mt-5 sm:gap-x-5 sm:text-sm"
              style={{ "--d": "320ms" } as React.CSSProperties}
            >
              <span className="inline-flex items-center gap-1.5 font-medium text-text-secondary">
                <RiMapPin2Fill size={14} className="text-brand" />
                {CANDIDATE.location}
              </span>
              {CANDIDATE.links.map((l) => (
                <a
                  key={l.label}
                  href={l.href}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-text-secondary transition hover:text-brand"
                >
                  {LINK_ICONS[l.label]}
                  {l.label}
                </a>
              ))}
            </div>

            {/* HERO CTAS */}
            <div
              className="hero-in mt-6 flex flex-wrap items-center gap-2.5 sm:mt-7"
              style={{ "--d": "400ms" } as React.CSSProperties}
            >
              {/* MAIN BUTTON: OPENS MODAL SHOWING THE TWO REQUEST OPTIONS */}
              {tier2Status === "locked" && (
                <button
                  type="button"
                  onClick={() => setIsAccessModalOpen(true)}
                  className="group inline-flex h-9 flex-1 cursor-pointer items-center justify-center rounded-control bg-brand px-5 text-xs font-semibold text-text-inverse shadow-subtle transition-colors hover:bg-brand-hover active:scale-[0.98] sm:flex-initial"
                >
                  Get in touch
                </button>
              )}

              {tier2Status === "pending" && (
                <button
                  type="button"
                  onClick={() => setIsAccessModalOpen(true)}
                  className="inline-flex h-9 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-control border border-amber-500/30 bg-amber-500/10 px-4 text-xs font-semibold text-amber-700 dark:text-amber-400 sm:flex-initial"
                >
                  <RiTimeFill size={13} />
                  <span>Request Pending</span>
                </button>
              )}

              {tier2Status === "approved" && (
                <a
                  href={CANDIDATE.resumeUrl}
                  download={CANDIDATE.resumeName}
                  className="inline-flex h-9 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-control bg-brand px-4 text-xs font-semibold text-text-inverse shadow-subtle transition hover:bg-brand-hover sm:flex-initial"
                >
                  <RiDownloadLine size={13} />
                  <span>Download Resume PDF</span>
                </a>
              )}

              {/* Secondary button: Preview summary */}
              <button
                type="button"
                onClick={() => setIsResumeOpen(true)}
                className="inline-flex h-9 flex-1 cursor-pointer items-center justify-center rounded-control border border-border-default bg-surface-base px-4 text-xs font-semibold text-text-primary transition hover:border-brand hover:text-brand sm:flex-initial"
              >
                Preview Summary
              </button>
            </div>
          </header>
        </div>
      </div>

      <div className="mx-auto max-w-5xl px-4 pb-16 sm:px-8 sm:pb-20">
        {/* ---------- FEATURED PROJECT: TOP SHOWCASE UNDER HEADER ---------- */}
        <section className="space-y-3.5 pb-8 pt-2 sm:pb-10">
          <Heading>Featured project</Heading>

          <article className="group grid gap-4 sm:grid-cols-[17rem_1fr] sm:items-start lg:gap-14">
            <button
              type="button"
              onClick={() => setSelectedProject(featuredProject)}
              className="relative aspect-[16/10] w-full overflow-hidden rounded-control bg-surface-subtle text-left ring-1 ring-black/[0.08] dark:ring-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              aria-label={`Preview ${featuredProject.title}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={featuredProject.thumbnailUrl}
                alt={`${featuredProject.title} thumbnail`}
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              />
              <span className="pointer-events-none absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-pill bg-black/75 px-2 py-0.5 text-3xs font-semibold text-white opacity-90 backdrop-blur-sm transition-opacity sm:opacity-0 sm:group-hover:opacity-100">
                <RiEyeFill size={10} />
                Preview
              </span>
            </button>

            <div className="min-w-0 space-y-2.5">
              <div className="space-y-0.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="min-w-0 text-lg font-semibold leading-snug text-text-primary">
                    <button
                      type="button"
                      onClick={() => setSelectedProject(featuredProject)}
                      className="text-left transition hover:text-brand"
                    >
                      {featuredProject.title}
                    </button>
                  </h2>

                  <div className="flex shrink-0 items-center gap-3.5">
                    <a
                      href={featuredProject.demoUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-brand transition hover:text-brand-hover"
                    >
                      <span>Live</span>
                      <RiArrowRightUpLine size={12} />
                    </a>
                    <button
                      type="button"
                      onClick={() => setSelectedProject(featuredProject)}
                      className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-text-secondary transition hover:text-brand"
                    >
                      <RiEyeFill size={12} />
                      <span>Details</span>
                    </button>
                  </div>
                </div>
                <p className="text-xs text-text-muted">
                  {featuredProject.category} · {featuredProject.role} · {featuredProject.year}
                </p>
              </div>

              <p className="text-sm leading-relaxed text-text-secondary">
                {featuredProject.description}
              </p>

              <p className="text-xs font-semibold text-brand">{featuredProject.impact}</p>

              <p className="text-xs text-text-muted">{featuredProject.tags.join(" · ")}</p>
            </div>
          </article>
        </section>

        <div className="grid gap-6 pt-4 sm:gap-10 sm:pt-6 lg:grid-cols-[17rem_1fr] lg:gap-14">

          {/* ---------- LEFT: at-a-glance facts ---------- */}
          <aside className="space-y-6 lg:sticky lg:top-14 lg:self-start lg:space-y-8">
            <section className="space-y-3.5">
              <Heading>At a glance</Heading>

              <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-xs sm:text-sm lg:block lg:space-y-3.5">
                <div className="min-w-0">
                  <dt className="text-2xs text-text-muted">Target role</dt>
                  <dd className="mt-0.5 text-text-secondary">
                    Staff / Lead Product Designer
                  </dd>
                </div>

                {/* CURRENT COMPANY & ROLE: ALWAYS VISIBLE AS REQUESTED */}
                <div className="min-w-0">
                  <dt className="text-2xs text-text-muted">Current role</dt>
                  <dd className="mt-0.5 text-text-secondary">
                    {CANDIDATE.currentRole}
                  </dd>
                </div>

                <div className="min-w-0">
                  <dt className="text-2xs text-text-muted">Experience</dt>
                  <dd className="mt-0.5 text-text-secondary">6.5+ years</dd>
                </div>

                <div className="min-w-0">
                  <dt className="text-2xs text-text-muted">Work mode</dt>
                  <dd className="mt-0.5 text-text-secondary">Remote / Hybrid</dd>
                </div>

                {/* UNLOCKED HIRING DETAILS: ONLY SHOWN ONCE APPROVED (CLEAN OUTSIDE PAGE) */}
                {(tier1Status === "approved" || tier2Status === "approved") && (
                  <>
                    <div className="min-w-0">
                      <dt className="text-2xs text-text-muted">Expected CTC</dt>
                      <dd className="mt-0.5 font-semibold text-brand">
                        {CANDIDATE.expectedSalary}
                      </dd>
                    </div>

                    <div className="min-w-0">
                      <dt className="text-2xs text-text-muted">Notice period</dt>
                      <dd className="mt-0.5 font-semibold text-text-primary">
                        {CANDIDATE.noticePeriod}
                      </dd>
                    </div>
                  </>
                )}
              </dl>
            </section>

            {/* ---------- UNLOCKED CONTACT INFO: ONLY SHOWN ONCE UNLOCKED ---------- */}
            {tier2Status === "approved" && (
              <section className="space-y-2.5">
                <Heading>Contact Info</Heading>
                <div className="space-y-2 text-xs">
                  <div className="inline-flex items-center gap-1 text-2xs font-semibold text-emerald-600 dark:text-emerald-400">
                    <RiCheckboxCircleFill size={13} />
                    <span>Unlocked for Sarah (HR @ Stripe)</span>
                  </div>
                  <div className="space-y-1 font-medium">
                    <a
                      href={`mailto:${CANDIDATE.email}`}
                      className="block text-brand hover:underline"
                    >
                      {CANDIDATE.email}
                    </a>
                    <a
                      href={`tel:${CANDIDATE.phone.replace(/\s/g, "")}`}
                      className="block text-text-secondary hover:text-brand"
                    >
                      {CANDIDATE.phone}
                    </a>
                  </div>
                </div>
              </section>
            )}

            {tier2Status === "pending" && (
              <div className="rounded-control border border-amber-500/20 bg-amber-500/5 p-3 text-xs">
                <p className="font-semibold text-amber-800 dark:text-amber-300">
                  Contact Request Pending
                </p>
                <p className="mt-1 text-2xs text-text-muted">
                  Waiting for Aarav to approve your contact request.
                </p>
              </div>
            )}
          </aside>

          {/* ---------- RIGHT: candidate story & work ---------- */}
          <main className="min-w-0 divide-y divide-border-subtle">
            {/* About */}
            <section className="space-y-2.5 pb-6 sm:pb-8">
              <Heading>About</Heading>
              <p className="text-sm leading-relaxed text-text-secondary sm:text-base">
                {CANDIDATE.summary}
              </p>
            </section>

            {/* Experience */}
            <section className="space-y-6 py-6 sm:py-8">
              <Heading>Experience</Heading>
              {CANDIDATE.experience.map((e) => (
                <article key={e.role + e.company} className="space-y-2">
                  <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between">
                    <h3 className="font-semibold text-text-primary">{e.role}</h3>
                    <span className="text-xs text-text-muted">{e.period}</span>
                  </div>
                  <p className="text-sm text-brand">
                    {e.company}
                    <span className="text-text-muted"> · {e.type}</span>
                  </p>
                  <p className="text-sm leading-relaxed text-text-secondary">
                    {e.description}
                  </p>
                  <ul className="list-disc space-y-1 pl-4 text-sm text-text-secondary marker:text-border-strong">
                    {e.highlights.map((h) => (
                      <li key={h}>{h}</li>
                    ))}
                  </ul>
                  <p className="text-xs text-text-muted">{e.tags.join(" · ")}</p>
                </article>
              ))}
            </section>

            {/* Projects */}
            <section className="space-y-6 py-6 sm:py-8">
              <div className="flex items-baseline justify-between gap-2">
                <Heading>More projects</Heading>
                <span className="text-xs font-medium text-text-muted">
                  {otherProjects.length} more
                </span>
              </div>

              <div className="space-y-8">
                {otherProjects.map((p) => (
                  <article key={p.title} className="group space-y-3">
                    <div className="grid gap-4 sm:grid-cols-[12rem_1fr] sm:items-start">
                      <button
                        type="button"
                        onClick={() => setSelectedProject(p)}
                        className="relative aspect-[16/10] w-full overflow-hidden rounded-control bg-surface-subtle text-left ring-1 ring-black/[0.08] dark:ring-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                        aria-label={`Preview ${p.title}`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={p.thumbnailUrl}
                          alt={`${p.title} thumbnail`}
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                        <span className="pointer-events-none absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-pill bg-black/75 px-2 py-0.5 text-3xs font-semibold text-white opacity-90 backdrop-blur-sm transition-opacity sm:opacity-0 sm:group-hover:opacity-100">
                          <RiEyeFill size={10} />
                          Preview
                        </span>
                      </button>

                      <div className="min-w-0 space-y-2">
                        <div className="space-y-0.5">
                          <div className="flex items-baseline justify-between gap-2">
                            <h3 className="min-w-0 font-semibold text-text-primary">
                              <button
                                type="button"
                                onClick={() => setSelectedProject(p)}
                                className="text-left transition hover:text-brand"
                              >
                                {p.title}
                              </button>
                            </h3>
                            <a
                              href={p.demoUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex shrink-0 items-center gap-0.5 text-xs font-medium text-text-secondary transition hover:text-brand"
                            >
                              Prototype <RiArrowRightUpLine size={12} />
                            </a>
                          </div>
                          <p className="text-xs text-text-muted">
                            {p.category} · {p.role} · {p.year}
                          </p>
                        </div>

                        <p className="text-xs font-semibold text-brand">{p.impact}</p>

                        <p className="text-xs text-text-muted">{p.tags.join(" · ")}</p>
                      </div>
                    </div>

                    <p className="text-sm leading-relaxed text-text-secondary">
                      {p.description}
                    </p>
                  </article>
                ))}
              </div>
            </section>

            {/* Skills */}
            <section className="space-y-4 py-6 sm:py-8">
              <Heading>Skills</Heading>
              {CANDIDATE.skills.map((g) => (
                <div key={g.category} className="space-y-1">
                  <p className="text-sm font-semibold text-text-primary">{g.category}</p>
                  <p className="text-sm leading-relaxed text-text-secondary">
                    {g.items}
                  </p>
                </div>
              ))}
            </section>

            {/* Education & Certifications */}
            <section className="grid gap-6 py-6 sm:grid-cols-2 sm:gap-10 sm:pt-8">
              <div className="space-y-3">
                <Heading>Education</Heading>
                {CANDIDATE.education.map((e) => (
                  <div key={e.degree} className="text-sm">
                    <p className="font-semibold text-text-primary">{e.degree}</p>
                    <p className="text-brand">{e.institution}</p>
                    <p className="text-xs text-text-muted">{e.period}</p>
                  </div>
                ))}
              </div>
              <div className="space-y-3">
                <Heading>Certifications</Heading>
                {CANDIDATE.certifications.map((c) => (
                  <div key={c.name} className="text-sm">
                    <p className="font-semibold text-text-primary">{c.name}</p>
                    <p className="text-xs text-text-muted">
                      {c.issuer} · {c.year}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          </main>
        </div>
      </div>

      {/* =========================================================================
          MAIN MODAL: OPENS FROM "Unlock Direct Contact (₹5)" & SHOWS THE TWO REQUESTS
         ========================================================================= */}
      <Modal
        isOpen={isAccessModalOpen}
        onClose={() => setIsAccessModalOpen(false)}
        maxWidth="2xl"
        variant="auto"
        bodyClassName="p-5 sm:p-6"
        title="Connect with Aarav"
        description="Choose how you would like to reach out to this candidate."
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
          {/* OPTION 1: Basic Hiring Details (FREE) */}
          <div className="flex flex-col justify-between rounded-card border border-border-default bg-surface-card p-5 text-xs transition hover:border-brand/40">
            <div>
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-text-primary">
                  Basic Details
                </h3>
                <span className="text-3xs font-semibold text-text-muted">
                  Free
                </span>
              </div>

              <p className="mt-2 text-2xs leading-relaxed text-text-muted">
                Ask Aarav to privately share his hiring expectations before deciding to reach out:
              </p>

              <ul className="mt-4 space-y-2.5 text-xs text-text-primary">
                <li className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-brand" />
                  <span>Expected CTC &amp; Salary</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-brand" />
                  <span>Notice Period &amp; Availability</span>
                </li>
              </ul>
            </div>

            <div className="mt-6 border-t border-border-subtle pt-4">
              {tier2Status === "approved" ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  <RiCheckboxCircleFill size={13} /> Unlocked with Contact
                </span>
              ) : tier1Status === "locked" ? (
                <button
                  type="button"
                  onClick={() => {
                    handleRequestTier1();
                    setIsAccessModalOpen(false);
                  }}
                  className="w-full cursor-pointer rounded-control border border-border-default bg-surface-base py-2 text-xs font-semibold text-text-primary transition hover:border-brand hover:text-brand"
                >
                  Request Details (Free)
                </button>
              ) : tier1Status === "pending" ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-600 dark:text-amber-400">
                  <RiTimeFill size={13} /> Request Sent (Waiting for Aarav)
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  <RiCheckboxCircleFill size={13} /> Unlocked on Profile
                </span>
              )}
            </div>
          </div>

          {/* OPTION 2: Direct Contact & Resume */}
          <div className="flex flex-col justify-between rounded-card border-2 border-brand/40 bg-brand-soft/10 p-5 text-xs shadow-xs">
            <div>
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-text-primary">
                  Direct Contact
                </h3>
                {availableCredits > 0 ? (
                  <span className="text-3xs font-bold text-emerald-600 dark:text-emerald-400">
                    1 Credit Available
                  </span>
                ) : (
                  <span className="text-3xs font-bold text-brand">
                    ₹5 via UPI
                  </span>
                )}
              </div>

              <p className="mt-2 text-2xs leading-relaxed text-text-muted">
                Get full direct access to connect with Aarav immediately:
              </p>

              <ul className="mt-4 space-y-2.5 text-xs text-text-primary">
                <li className="flex items-center gap-2">
                  <RiCheckLine size={13} className="text-brand shrink-0" />
                  <span>Verified Phone &amp; Personal Email</span>
                </li>
                <li className="flex items-center gap-2">
                  <RiCheckLine size={13} className="text-brand shrink-0" />
                  <span>Full ATS Resume PDF Download</span>
                </li>
                <li className="flex items-center gap-2">
                  <RiCheckLine size={13} className="text-brand shrink-0" />
                  <span>Includes Expected CTC &amp; Notice Period</span>
                </li>
              </ul>

              <p className="mt-3.5 text-3xs text-text-muted leading-relaxed">
                ⚡ If Aarav doesn&apos;t reply in 7 days or declines, your ₹5 is automatically saved as 1 credit for your next candidate search.
              </p>
            </div>

            <div className="mt-6 border-t border-border-subtle pt-4">
              {tier2Status === "locked" && (
                <button
                  type="button"
                  onClick={() => {
                    handleRequestTier2();
                    setIsAccessModalOpen(false);
                  }}
                  className="w-full inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-control bg-brand py-2 text-xs font-semibold text-text-inverse transition hover:bg-brand-hover active:scale-[0.98]"
                >
                  {availableCredits > 0 ? (
                    <>
                      <RiSparklingFill size={13} />
                      Unlock Contact (1 Credit)
                    </>
                  ) : (
                    <span>Unlock Contact (₹5)</span>
                  )}
                </button>
              )}

              {tier2Status === "pending" && (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-600 dark:text-amber-400">
                  <RiTimeFill size={13} /> Request Sent (Waiting for Aarav)
                </span>
              )}

              {tier2Status === "approved" && (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  <RiCheckboxCircleFill size={13} /> Unlocked on Profile
                </span>
              )}
            </div>
          </div>
        </div>
      </Modal>

      {/* DUMMY NOTIFICATION DRAWER / MODAL (FOR BOTH CANDIDATE & HR) */}
      <Modal
        isOpen={isNotificationOpen}
        onClose={() => setIsNotificationOpen(false)}
        maxWidth="lg"
        variant="auto"
        bodyClassName="p-5 sm:p-6"
        title="Notification Center"
        description="HR is also an employee on Zenoway. Test alerts for both roles below."
      >
        {/* Role Tabs */}
        <div className="flex border-b border-border-default">
          <button
            type="button"
            onClick={() => setActiveNotificationTab("candidate")}
            className={`flex-1 pb-2.5 text-xs font-semibold transition ${activeNotificationTab === "candidate"
              ? "border-b-2 border-brand text-brand"
              : "text-text-muted hover:text-text-primary"
              }`}
          >
            Candidate View (Aarav)
            {candidateNotifications.filter((n) => !n.read).length > 0 && (
              <span className="ml-1.5 rounded-pill bg-brand/10 px-1.5 py-0.5 text-3xs font-bold text-brand">
                {candidateNotifications.filter((n) => !n.read).length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveNotificationTab("hr")}
            className={`flex-1 pb-2.5 text-xs font-semibold transition ${activeNotificationTab === "hr"
              ? "border-b-2 border-brand text-brand"
              : "text-text-muted hover:text-text-primary"
              }`}
          >
            HR Employee View (Sarah @ Stripe)
            {hrNotifications.filter((n) => !n.read).length > 0 && (
              <span className="ml-1.5 rounded-pill bg-emerald-500/10 px-1.5 py-0.5 text-3xs font-bold text-emerald-600">
                {hrNotifications.filter((n) => !n.read).length}
              </span>
            )}
          </button>
        </div>

        {/* Tab 1: Candidate Notifications (Aarav receives requests) */}
        {activeNotificationTab === "candidate" && (
          <div className="mt-4 space-y-3">
            {candidateNotifications.length === 0 ? (
              <p className="py-6 text-center text-xs text-text-muted">No notifications yet.</p>
            ) : (
              candidateNotifications.map((notif) => (
                <div
                  key={notif.id}
                  className="rounded-card border border-border-default bg-surface-card p-3.5 text-xs"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-3xs font-semibold text-text-muted">{notif.sender}</span>
                      <h4 className="font-bold text-text-primary">{notif.title}</h4>
                    </div>
                    <span className="text-3xs text-text-muted">{notif.time}</span>
                  </div>

                  <p className="mt-1 text-2xs text-text-secondary leading-relaxed">
                    {notif.message}
                  </p>

                  {/* Actions for Tier 1 request */}
                  {notif.actionRequired && notif.type === "tier1" && (
                    <div className="mt-3 flex items-center justify-end gap-2 border-t border-border-subtle pt-2.5">
                      <button
                        type="button"
                        onClick={handleDeclineTier1}
                        className="rounded-control border border-border-default px-3 py-1.5 text-2xs font-semibold text-text-secondary hover:bg-surface-subtle"
                      >
                        Decline
                      </button>
                      <button
                        type="button"
                        onClick={handleApproveTier1}
                        className="rounded-control bg-brand px-3 py-1.5 text-2xs font-semibold text-text-inverse hover:bg-brand-hover"
                      >
                        Share Details
                      </button>
                    </div>
                  )}

                  {/* Actions for Tier 2 request */}
                  {notif.actionRequired && notif.type === "tier2" && (
                    <div className="mt-3 flex items-center justify-end gap-2 border-t border-border-subtle pt-2.5">
                      <button
                        type="button"
                        onClick={handleDeclineTier2}
                        className="rounded-control border border-border-default px-3 py-1.5 text-2xs font-semibold text-text-secondary hover:bg-surface-subtle"
                      >
                        Decline (Adds Credit for Sarah)
                      </button>
                      <button
                        type="button"
                        onClick={handleApproveTier2}
                        className="rounded-control bg-emerald-600 px-3 py-1.5 text-2xs font-semibold text-white hover:bg-emerald-700"
                      >
                        Accept &amp; Reveal All
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {/* Tab 2: HR Notifications (Sarah receives unlocked alerts & credit rollover notices) */}
        {activeNotificationTab === "hr" && (
          <div className="mt-4 space-y-3">
            <div className="rounded-control border border-border-subtle bg-surface-subtle/50 p-2.5 text-2xs text-text-muted">
              <strong>Employee Account:</strong> Sarah Jenkins · HR Lead @ Stripe · Rollover Credits:{" "}
              <strong className="text-text-primary">{availableCredits} credit{availableCredits === 1 ? "" : "s"}</strong>
            </div>

            {hrNotifications.map((notif) => (
              <div
                key={notif.id}
                className="rounded-card border border-border-default bg-surface-card p-3.5 text-xs"
              >
                <div className="flex items-start justify-between">
                  <h4 className="font-bold text-text-primary">{notif.title}</h4>
                  <span className="text-3xs text-text-muted">{notif.time}</span>
                </div>
                <p className="mt-1 text-2xs text-text-secondary leading-relaxed">
                  {notif.message}
                </p>
              </div>
            ))}
          </div>
        )}

        <div className="mt-5 flex items-center justify-between border-t border-border-subtle pt-3">
          <button
            type="button"
            onClick={handleReset}
            className="cursor-pointer text-2xs text-text-muted hover:text-brand hover:underline"
          >
            Reset Demo State
          </button>
          <button
            type="button"
            onClick={() => setIsNotificationOpen(false)}
            className="rounded-control border border-border-default px-4 py-1.5 text-xs font-semibold text-text-secondary hover:bg-surface-subtle"
          >
            Close
          </button>
        </div>
      </Modal>

      {/* RESUME SUMMARY PREVIEW MODAL */}
      <Modal
        isOpen={isResumeOpen}
        onClose={() => setIsResumeOpen(false)}
        maxWidth="2xl"
        variant="auto"
        bodyClassName="p-5 sm:p-6"
        title={CANDIDATE.resumeName}
        description="Public summary preview. Official PDF & phone/email unlock via Tier 2 (₹5)."
      >
        <div className="max-h-[60vh] space-y-4 overflow-y-auto rounded-card border border-border-default bg-white p-5 sm:p-6 text-xs text-text-primary">
          <div className="border-b border-border-default pb-4">
            <h2 className="text-lg font-bold">{CANDIDATE.name}</h2>
            <p className="font-semibold text-brand">{CANDIDATE.headline}</p>
            <p className="mt-1 text-2xs text-text-muted">
              Bengaluru, India · Public Verified Profile
            </p>
          </div>
          <div>
            <h3 className="border-b border-border-subtle pb-1 text-xs font-bold uppercase tracking-wider">
              Summary
            </h3>
            <p className="mt-1.5 leading-relaxed text-text-secondary">
              {CANDIDATE.summary}
            </p>
          </div>
          <div>
            <h3 className="border-b border-border-subtle pb-1 text-xs font-bold uppercase tracking-wider">
              Experience
            </h3>
            <div className="mt-2 space-y-3">
              {CANDIDATE.experience.map((e) => (
                <div key={e.role + e.company}>
                  <div className="flex justify-between font-bold">
                    <span>
                      {e.role} — <span className="text-brand">{e.company}</span>
                    </span>
                    <span className="text-text-muted">{e.period}</span>
                  </div>
                  <ul className="mt-1 list-disc space-y-0.5 pl-4 text-text-secondary">
                    {e.highlights.map((h) => (
                      <li key={h}>{h}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="flex items-center justify-between pt-4">
          <span className="text-2xs text-text-muted">
            Direct phone, email, and full ATS PDF are unlocked with Tier 2 (₹5).
          </span>
          <button
            type="button"
            onClick={() => {
              setIsResumeOpen(false);
              setIsAccessModalOpen(true);
            }}
            className="inline-flex h-9 cursor-pointer items-center justify-center rounded-control bg-brand px-4 text-xs font-semibold text-text-inverse hover:bg-brand-hover"
          >
            Get in touch
          </button>
        </div>
      </Modal>

      {/* PROJECT THUMBNAIL PREVIEW MODAL */}
      <Modal
        isOpen={Boolean(selectedProject)}
        onClose={() => setSelectedProject(null)}
        maxWidth="2xl"
        variant="auto"
        bodyClassName="p-5 sm:p-6"
        title={selectedProject?.title ?? ""}
        description={
          selectedProject
            ? `${selectedProject.category} · ${selectedProject.role} · ${selectedProject.year}`
            : undefined
        }
      >
        {selectedProject && (
          <div className="space-y-4">
            <div className="aspect-[16/10] w-full overflow-hidden rounded-card bg-surface-subtle ring-1 ring-black/[0.08] dark:ring-white/10">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={selectedProject.thumbnailUrl}
                alt={`${selectedProject.title} preview`}
                className="h-full w-full object-cover"
              />
            </div>

            <p className="text-sm leading-relaxed text-text-secondary">
              {selectedProject.description}
            </p>

            <p className="text-xs font-semibold text-brand">
              {selectedProject.impact}
            </p>

            <div className="flex flex-wrap gap-1.5">
              {selectedProject.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-pill bg-surface-subtle px-2.5 py-1 text-2xs font-medium text-text-secondary"
                >
                  {tag}
                </span>
              ))}
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-border-subtle pt-4">
              <button
                type="button"
                onClick={() => setSelectedProject(null)}
                className="inline-flex h-9 cursor-pointer items-center justify-center rounded-control border border-border-default bg-surface-base px-4 text-xs font-semibold text-text-secondary transition hover:bg-surface-subtle"
              >
                Close
              </button>
              <a
                href={selectedProject.demoUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-control bg-brand px-4 text-xs font-semibold text-text-inverse transition hover:bg-brand-hover"
              >
                <span>Open Prototype</span>
                <RiArrowRightUpLine size={13} />
              </a>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
