"use client";

import { useMemo } from "react";
import { RiCheckLine } from "react-icons/ri";
import { type CandidateProfile } from "@/context/AuthContext";
import { type User } from "@supabase/supabase-js";

// ─── Step Definition ────────────────────────────────────────────────────────

interface ProgressStep {
  id: string;
  label: string;
  /** Returns true when this step is complete */
  done: (profile: CandidateProfile | null, user: User | null) => boolean;
  /** Which modal to open (passed back up to parent) */
  modal:
    | "basics"
    | "bio"
    | "skills"
    | "resume"
    | "links"
    | "experience"
    | "education"
    | "project"
    | "preferences";
  /** Points weight (all steps are 1 point for now) */
  points?: number;
}

const STEPS: ProgressStep[] = [
  {
    id: "avatar",
    label: "Profile photo",
    done: (p, u) =>
      !!(p?.avatar_url || u?.user_metadata?.avatar_url || u?.user_metadata?.picture),
    modal: "basics",
  },
  {
    id: "headline",
    label: "Job title / headline",
    done: (p) => !!(p?.headline && p.headline.trim().length > 0),
    modal: "basics",
  },
  {
    id: "location",
    label: "Current location",
    done: (p) => !!(p?.location && p.location.trim().length > 0),
    modal: "basics",
  },
  {
    id: "bio",
    label: "Bio / summary",
    done: (p) => !!(p?.summary && p.summary.trim().length >= 40),
    modal: "bio",
  },
  {
    id: "skills",
    label: "At least 3 skills",
    done: (p, u) => {
      const skills =
        p?.skills && p.skills.length > 0
          ? p.skills
          : (u?.user_metadata?.skills as string[] | undefined) || [];
      return skills.length >= 3;
    },
    modal: "skills",
  },
  {
    id: "education",
    label: "Education",
    done: (p, u) => {
      const edus =
        p?.educations && p.educations.length > 0
          ? p.educations
          : (u?.user_metadata?.educations as unknown[] | undefined) || [];
      return edus.length > 0;
    },
    modal: "education",
  },
  {
    id: "experience_or_project",
    label: "Experience or project",
    done: (p, u) => {
      const exps =
        p?.experiences && p.experiences.length > 0
          ? p.experiences
          : (u?.user_metadata?.experiences as unknown[] | undefined) || [];
      const projs =
        p?.projects && p.projects.length > 0
          ? p.projects
          : (u?.user_metadata?.projects as unknown[] | undefined) || [];
      const expYears =
        typeof (p as { experience_years?: unknown })?.experience_years === "number"
          ? (p as { experience_years: number }).experience_years
          : typeof u?.user_metadata?.experience_years === "number"
            ? (u.user_metadata.experience_years as number)
            : null;
      const hasExplicitExpYears =
        expYears !== null && Number.isFinite(expYears) && expYears >= 0;
      return exps.length > 0 || projs.length > 0 || hasExplicitExpYears;
    },
    modal: "experience",
  },
  {
    id: "resume",
    label: "Resume / CV",
    done: (p, u) =>
      !!(p?.resume_url || u?.user_metadata?.resume_url),
    modal: "resume",
  },
  {
    id: "preferences",
    label: "Job preferences",
    done: (p, u) => {
      const roles =
        p?.target_roles && p.target_roles.length > 0
          ? p.target_roles
          : (u?.user_metadata?.target_roles as string[] | undefined) || [];
      const modes =
        p?.work_modes && p.work_modes.length > 0
          ? p.work_modes
          : (u?.user_metadata?.work_modes as string[] | undefined) || [];
      return roles.length > 0 && modes.length > 0;
    },
    modal: "preferences",
  },
  {
    id: "links",
    label: "LinkedIn or portfolio",
    done: (p, u) =>
      !!(
        p?.linkedin_url ||
        p?.portfolio_url ||
        u?.user_metadata?.linkedin_url ||
        u?.user_metadata?.portfolio_url
      ),
    modal: "links",
  },
];

// ─── Component ───────────────────────────────────────────────────────────────

interface ProfileProgressProps {
  profile: CandidateProfile | null;
  user: User | null;
  onOpenModal: (modal: ProgressStep["modal"]) => void;
}

export default function ProfileProgress({
  profile,
  user,
  onOpenModal,
}: ProfileProgressProps) {
  const { completed, total, pct, incomplete } = useMemo(() => {
    const done = STEPS.filter((s) => s.done(profile, user));
    const pct = Math.round((done.length / STEPS.length) * 100);
    return {
      completed: done.length,
      total: STEPS.length,
      pct,
      incomplete: STEPS.filter((s) => !s.done(profile, user)),
    };
  }, [profile, user]);

  // Color of bar based on completion
  const barColor =
    pct < 40
      ? "bg-red-500"
      : pct < 70
        ? "bg-amber-500"
        : "bg-brand";

  // All complete — show a small celebration banner
  if (pct === 100) {
    return (
      <section className="rounded-control bg-brand-soft/30 p-3.5">
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand text-text-inverse"
          >
            <RiCheckLine size={12} className="translate-y-[0.5px]" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-text-primary">Profile complete</p>
            <p className="mt-0.5 text-2xs leading-relaxed text-text-muted">
              All {total} steps done — your profile is complete and ready.
            </p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="rounded-control bg-surface-card p-3.5">
      {/* Header */}
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-text-primary">Profile strength</p>
          <p className="mt-0.5 text-2xs text-text-muted">
            {completed}/{total} steps completed
          </p>
        </div>
        <span
          className="text-lg font-bold tabular-nums"
          style={{
            color:
              pct < 40 ? "rgb(239 68 68)" : pct < 70 ? "rgb(245 158 11)" : "var(--color-brand)",
          }}
        >
          {pct}%
        </span>
      </div>

      {/* Progress bar */}
      <div className="mb-3.5 h-1.5 w-full overflow-hidden rounded-full bg-surface-subtle">
        <div
          className={`h-full rounded-full transition-all duration-700 ${barColor}`}
          style={{ width: `${pct}%` }}
        />
      </div>

      {/* Incomplete steps — clickable to open modal */}
      <ul className="space-y-1">
        {incomplete.map((step) => (
          <li key={step.id}>
            <button
              type="button"
              onClick={() => onOpenModal(step.modal)}
              className="group flex w-full items-center gap-2.5 rounded-control px-2 py-1.5 text-left text-xs text-text-muted transition hover:bg-surface-subtle hover:text-text-primary"
            >
              <span
                aria-hidden="true"
                className="grid h-4 w-4 shrink-0 place-items-center rounded-full bg-surface-subtle transition-colors group-hover:bg-brand-soft"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-text-muted/50 transition-colors group-hover:bg-brand" />
              </span>
              <span>{step.label}</span>
            </button>
          </li>
        ))}
      </ul>

      {/* Completed steps — collapsible */}
      {completed > 0 && (
        <details className="mt-3 group">
          <summary className="cursor-pointer select-none text-2xs font-semibold text-text-muted hover:text-text-primary flex items-center gap-1.5 list-none">
            <span
              aria-hidden="true"
              className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand"
            >
              <RiCheckLine size={10} className="translate-y-[0.5px]" />
            </span>
            {completed} completed
          </summary>
          <ul className="mt-2 space-y-1">
            {STEPS.filter((s) => s.done(profile, user)).map((step) => (
              <li
                key={step.id}
                className="flex items-center gap-2.5 px-2 py-1 text-xs text-text-muted"
              >
                <span
                  aria-hidden="true"
                  className="grid h-4 w-4 shrink-0 place-items-center rounded-full bg-brand-soft text-brand"
                >
                  <RiCheckLine size={10} />
                </span>
                <span className="line-through opacity-60">{step.label}</span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
