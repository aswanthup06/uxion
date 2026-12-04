import type { Metadata } from "next";
import Link from "next/link";
import {
  RiArrowRightLine,
  RiCheckboxCircleFill,
  RiCheckLine,
  RiFileTextFill,
  RiFlashlightFill,
  RiMailFill,
  RiMapPin2Fill,
  RiShieldCheckFill,
  RiSparklingFill,
  RiTimeFill,
} from "react-icons/ri";
import { HeroVisual } from "@/app/admin/comp/job-wizard/HeroVisual";
import SiteFooter from "@/app/components/home/SiteFooter";

export const metadata: Metadata = {
  title: "Posting Guide | Hire Top Tech Talent on Zenoway",
  description:
    "Learn how job posting works on Zenoway. Official hiring email is mandatory for direct candidate applications, reviewed and approved within 24 hours.",
  alternates: {
    canonical: "https://www.zenoway.online/posting-guide",
  },
};

const WIZARD_STEPS = [
  {
    step: "01",
    title: "Role & Company",
    desc: "Enter job title, company name, website, category, and experience level — or paste a JD into AI Auto-Fill.",
  },
  {
    step: "02",
    title: "Location & Work Mode",
    desc: "Choose Onsite, Hybrid, or Remote (India or Worldwide) with structured city and state details.",
  },
  {
    step: "03",
    title: "Salary & Description",
    desc: "Add transparent LPA or monthly compensation (or Not Disclosed) and a clear role description.",
  },
  {
    step: "04",
    title: "Hiring Email & Submit",
    desc: "Provide your mandatory application email (verified via MX check) and submit for 24-hour review.",
  },
];

const APPROVAL_GUIDELINES = [
  "Include a valid, active hiring email address (mandatory for all jobs)",
  "Write a clear role title, responsibilities, and required skills",
  "Specify accurate work mode (Onsite / Hybrid / Remote) and location",
  "Avoid duplicate spam posts, misleading salaries, or external ad links",
];

export default function PostingGuidePage() {
  return (
    <div className="flex min-h-full flex-col justify-between bg-surface-base text-text-primary">
      <div className="mx-auto w-full max-w-7xl space-y-16 px-5 pb-20 pt-4 sm:px-8 sm:pt-6 lg:px-10">
        {/* Hero Section */}
        <section className="overflow-hidden pb-4">
          <div className="grid items-center gap-8 lg:min-h-[510px] lg:grid-cols-[1.08fr_0.92fr] lg:gap-6">
            <div className="relative z-10 py-5 lg:py-8">
              <div className="mb-6 flex items-center gap-2.5">
                <span className="h-2 w-2 rounded-pill bg-brand" />
                <span className="text-xs font-medium uppercase tracking-[0.12em] text-text-muted">
                  Zenoway for Employers
                </span>
              </div>

              <h1 className="max-w-[590px] text-[40px] font-medium leading-[1.12] tracking-[-0.045em] sm:text-[48px] lg:text-[54px] text-text-primary">
                Hire India&apos;s best tech &amp; design talent.{" "}
                <br className="hidden sm:inline" />
                <span className="text-brand">Without the middlemen.</span>
              </h1>

              <p className="mt-5 max-w-[480px] text-base-compact leading-7 text-text-secondary sm:text-base">
                Publish openings to verified engineers, designers and tech leads. Candidates
                apply straight to your official HR email. No agency fees, no delays.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-4">
                <Link
                  href="/post-job"
                  className="group inline-flex h-10 items-center gap-2.5 rounded-control bg-brand px-6 text-xs font-semibold text-text-inverse shadow-subtle transition-colors hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                >
                  <span>Start Posting</span>
                  <RiArrowRightLine
                    size={15}
                    className="transition-transform group-hover:translate-x-0.5"
                  />
                </Link>
                <span className="text-xs text-text-muted">
                  100% free · Approved within 24 hours
                </span>
              </div>

              <div className="mt-6 flex flex-wrap gap-x-5 gap-y-3">
                {["Reach creative talent", "Direct email applications", "Zero brokerage"].map((item) => (
                  <span
                    key={item}
                    className="flex items-center gap-1.5 text-xs text-text-secondary"
                  >
                    <RiCheckLine size={13} className="text-brand" />
                    {item}
                  </span>
                ))}
              </div>
            </div>

            <HeroVisual />
          </div>

          {/* Feature row */}
          <dl className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 sm:gap-4 lg:gap-0 lg:divide-x lg:divide-border-default/40 border-t border-border-default/40 pt-8">
            {[
              {
                icon: RiMailFill,
                title: "Direct applications",
                body: "Resumes land directly in your official HR email.",
              },
              {
                icon: RiSparklingFill,
                title: "AI auto-fill",
                body: "Paste a draft JD and Gemini fills every step.",
              },
              {
                icon: RiMapPin2Fill,
                title: "Pan-India & remote",
                body: "Target Bengaluru, NCR, Kochi, or go remote.",
              },
              {
                icon: RiFlashlightFill,
                title: "Approved within 24 hours",
                body: "Every submission is reviewed and published within 24 hours.",
              },
            ].map(({ icon: Icon, title, body }) => (
              <div
                key={title}
                className="rounded-card border border-border-default/60 bg-surface-card/60 p-4 sm:p-5 lg:rounded-none lg:border-none lg:bg-transparent lg:p-0 lg:px-6 lg:first:pl-0 lg:last:pr-0"
              >
                <dt className="flex items-center gap-2 text-xs font-semibold text-text-primary sm:text-sm sm:font-medium">
                  <Icon size={15} className="shrink-0 text-brand" />
                  {title}
                </dt>
                <dd className="mt-1.5 text-xs leading-relaxed text-text-muted">{body}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* Mandatory Email Callout */}
        <section className="rounded-panel border border-brand/25 bg-brand-soft/40 p-6 sm:p-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl space-y-2.5">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand">
                <RiMailFill size={14} />
                <span>Mandatory Requirement</span>
              </div>
              <h2 className="text-xl font-bold tracking-tight text-text-primary sm:text-2xl">
                An active application email is required for every job
              </h2>
              <p className="text-sm leading-relaxed text-text-secondary">
                Zenoway is built for <strong>direct email applications</strong> — we do not redirect candidates to external portals or collect middleman fees. Every job submission must include a valid hiring email (verified automatically for domain &amp; MX records) so candidates can send their resumes straight to your inbox.
              </p>
            </div>

            <div className="grid shrink-0 grid-cols-1 gap-2.5 sm:grid-cols-2 lg:w-[340px] lg:grid-cols-1">
              <div className="flex items-center gap-2.5 rounded-control border border-border-default bg-surface-card px-3.5 py-2.5 text-xs font-medium text-text-primary">
                <RiShieldCheckFill size={14} className="shrink-0 text-brand" />
                <span>Domain &amp; MX records checked on submit</span>
              </div>
              <div className="flex items-center gap-2.5 rounded-control border border-border-default bg-surface-card px-3.5 py-2.5 text-xs font-medium text-text-primary">
                <RiMailFill size={14} className="shrink-0 text-brand" />
                <span>Use official HR / careers email when possible</span>
              </div>
            </div>
          </div>
        </section>

        {/* 4-Step Wizard Breakdown */}
        <section className="space-y-6">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-wider text-brand">
              How It Works
            </p>
            <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-text-primary">
              What you&apos;ll fill out in the 4-step form
            </h2>
            <p className="mt-1.5 text-sm text-text-secondary">
              You can fill everything manually or paste a raw job description to auto-fill all 4 steps in seconds.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {WIZARD_STEPS.map((item) => (
              <div
                key={item.step}
                className="rounded-panel border border-border-default bg-surface-card p-5 space-y-3"
              >
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-control bg-brand-soft font-mono text-xs font-bold text-brand">
                  {item.step}
                </span>
                <h3 className="text-sm font-bold text-text-primary">{item.title}</h3>
                <p className="text-xs leading-relaxed text-text-muted">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Review & Management */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-panel border border-border-default bg-surface-card p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-control bg-brand-soft text-brand">
                <RiCheckboxCircleFill size={16} />
              </div>
              <div>
                <h2 className="text-base font-bold text-text-primary">
                  Approval &amp; Quality Checklist
                </h2>
                <p className="text-xs text-text-muted">
                  Reviewed and published within 24 hours
                </p>
              </div>
            </div>

            <ul className="space-y-2.5 pt-1">
              {APPROVAL_GUIDELINES.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2.5 text-xs leading-relaxed text-text-secondary"
                >
                  <RiCheckLine size={14} className="mt-0.5 shrink-0 text-brand" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-panel border border-border-default bg-surface-card p-6 flex flex-col justify-between space-y-5">
            <div className="space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-control bg-brand-soft text-brand">
                  <RiFileTextFill size={16} />
                </div>
                <div>
                  <h2 className="text-base font-bold text-text-primary">
                    Track &amp; Manage Your Posts
                  </h2>
                  <p className="text-xs text-text-muted">
                    Full visibility after you submit
                  </p>
                </div>
              </div>
              <p className="text-xs leading-relaxed text-text-secondary">
                Once submitted, your opening enters <strong>Pending Review</strong>. Sign in to view all your postings in <strong>My Posted Jobs</strong>, check live view counts, inspect full details, or delete a listing anytime once the role is filled.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 border-t border-border-subtle pt-4">
              <Link
                href="/post-job"
                className="inline-flex h-9 items-center gap-2 rounded-control bg-brand px-5 text-xs font-semibold text-text-inverse transition hover:bg-brand-hover"
              >
                <span>Start Posting</span>
                <RiArrowRightLine size={14} />
              </Link>
              <Link
                href="/my-jobs"
                className="inline-flex h-9 items-center gap-1.5 rounded-control bg-surface-subtle px-4 text-xs font-semibold text-text-primary transition-colors hover:bg-brand-soft hover:text-brand"
              >
                <RiTimeFill size={13} />
                <span>My Posted Jobs</span>
              </Link>
            </div>
          </div>
        </section>
      </div>
      <SiteFooter />
    </div>
  );
}
