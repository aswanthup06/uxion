"use client";

import { useState } from "react";
import type { User } from "@supabase/supabase-js";
import toast from "react-hot-toast";
import { RiAddLine, RiCloseLine } from "react-icons/ri";
import type { CandidateProfile } from "@/context/AuthContext";
import { getCategoryForRole } from "@/data/roles";
import { PROFILE_LIMITS, parseExperienceYears } from "@/lib/validation/profile";
import Modal from "@/app/components/Modal";
import LocationInput from "../LocationInput";
import RoleInput from "../RoleInput";
import { ModalFooterActions, saveProfilePatch } from "./profile-modal-helpers";

const WORK_MODE_OPTIONS = ["Remote", "Hybrid", "On-site"] as const;

const QUICK_SKILL_SUGGESTIONS = [
  "Figma",
  "React",
  "Next.js",
  "TypeScript",
  "Tailwind CSS",
  "UX Research",
  "Design Systems",
  "Node.js",
  "Python",
  "Product Design",
];

const EXPERIENCE_PRESETS = [
  { label: "Fresher (0 yr)", value: "0" },
  { label: "1 yr", value: "1" },
  { label: "2 yrs", value: "2" },
  { label: "3 yrs", value: "3" },
  { label: "5+ yrs", value: "5" },
];

const FIELD_LABEL_CLASS =
  "block text-2xs font-semibold uppercase tracking-wider text-text-muted mb-1.5";

const FIELD_INPUT_CLASS =
  "h-9 w-full rounded-control bg-surface-base px-3 text-xs text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-brand/40 transition";

interface QuickProfileSetupModalProps {
  isOpen: boolean;
  profile: CandidateProfile | null;
  user: User;
  onClose: () => void;
  onSaved: () => Promise<void>;
}

function QuickProfileSetupForm({
  profile,
  user,
  isSaving,
  onSavingChange,
  onClose,
  onSaved,
}: Omit<QuickProfileSetupModalProps, "isOpen"> & {
  isSaving: boolean;
  onSavingChange: (saving: boolean) => void;
}) {
  const initialExp =
    parseExperienceYears(
      (profile as { experience_years?: unknown } | null)?.experience_years
    ) ?? parseExperienceYears(user.user_metadata?.experience_years);

  const [fullName, setFullName] = useState(
    profile?.full_name ||
      (user.user_metadata?.full_name as string | undefined) ||
      (user.user_metadata?.name as string | undefined) ||
      ""
  );
  const [headline, setHeadline] = useState(profile?.headline || "");
  const [location, setLocation] = useState(profile?.location || "");
  const [experienceYears, setExperienceYears] = useState(
    initialExp !== null ? String(initialExp) : ""
  );
  const [workModes, setWorkModes] = useState<string[]>(
    profile?.work_modes && profile.work_modes.length > 0
      ? profile.work_modes
      : ["Remote"]
  );
  const [skills, setSkills] = useState<string[]>(
    profile?.skills && profile.skills.length > 0 ? profile.skills : []
  );
  const [skillInput, setSkillInput] = useState("");
  const [primaryLink, setPrimaryLink] = useState(
    profile?.linkedin_url || profile?.portfolio_url || ""
  );
  const [summary, setSummary] = useState(profile?.summary || "");

  const addSkill = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    if (skills.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
      setSkillInput("");
      return;
    }
    if (skills.length >= PROFILE_LIMITS.skillsMaxCount) {
      toast.error(`You can add up to ${PROFILE_LIMITS.skillsMaxCount} skills.`);
      return;
    }
    setSkills((prev) => [...prev, trimmed]);
    setSkillInput("");
  };

  const removeSkill = (skillToRemove: string) => {
    setSkills((prev) => prev.filter((s) => s !== skillToRemove));
  };

  const toggleWorkMode = (mode: string) => {
    setWorkModes((prev) =>
      prev.includes(mode) ? prev.filter((m) => m !== mode) : [...prev, mode]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedHeadline = headline.trim();
    const trimmedLocation = location.trim();

    if (!trimmedHeadline) {
      toast.error("Please enter your target role or headline.");
      return;
    }

    onSavingChange(true);
    try {
      const parsedExp =
        experienceYears.trim() === "" ? null : Number(experienceYears);

      const existingRoles =
        profile?.target_roles && profile.target_roles.length > 0
          ? profile.target_roles
          : [trimmedHeadline];

      const inferredCategory = getCategoryForRole(trimmedHeadline);
      const existingCategories =
        profile?.categories && profile.categories.length > 0
          ? profile.categories
          : inferredCategory
            ? [inferredCategory]
            : [];

      const trimmedLink = primaryLink.trim();
      const isLinkedIn = trimmedLink.toLowerCase().includes("linkedin.com");

      const payload: Record<string, unknown> = {
        full_name: fullName.trim() || null,
        headline: trimmedHeadline,
        location: trimmedLocation || null,
        skills,
        work_modes: workModes,
        target_roles: existingRoles,
        categories: existingCategories,
        summary: summary.trim() || null,
      };

      if (parsedExp !== null && Number.isFinite(parsedExp) && parsedExp >= 0) {
        payload.experience_years = parsedExp;
      }

      if (trimmedLink) {
        if (isLinkedIn) {
          payload.linkedin_url = trimmedLink;
        } else {
          payload.portfolio_url = trimmedLink;
        }
      }

      await saveProfilePatch(payload, "Failed to save quick setup");
      await onSaved();
      toast.success("Profile updated! You're now easier for recruiters to find.");
      onClose();
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Failed to save quick setup"
      );
    } finally {
      onSavingChange(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col">
      <div className="flex-1 overflow-y-auto p-5 sm:p-6 max-h-[75vh] space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={FIELD_LABEL_CLASS}>
              Full Name <span className="text-status-error">*</span>
            </label>
            <input
              type="text"
              required
              maxLength={PROFILE_LIMITS.fullNameMax}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Aarav Sharma"
              className={FIELD_INPUT_CLASS}
            />
          </div>

          <div>
            <label className={FIELD_LABEL_CLASS}>
              Target Role / Headline <span className="text-status-error">*</span>
            </label>
            <RoleInput
              value={headline}
              onChange={setHeadline}
              placeholder="e.g. UI/UX Designer, Frontend Dev"
              className={FIELD_INPUT_CLASS}
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={FIELD_LABEL_CLASS}>
              Current City / Location
            </label>
            <LocationInput
              value={location}
              onChange={setLocation}
              placeholder="e.g. Bengaluru, Remote"
              className={FIELD_INPUT_CLASS}
            />
          </div>

          <div>
            <label className={FIELD_LABEL_CLASS}>
              LinkedIn or Portfolio Link
            </label>
            <input
              type="url"
              value={primaryLink}
              onChange={(e) => setPrimaryLink(e.target.value)}
              placeholder="https://linkedin.com/in/yourname"
              className={FIELD_INPUT_CLASS}
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={FIELD_LABEL_CLASS}>Experience</label>
            <div className="flex flex-wrap gap-1.5">
              {EXPERIENCE_PRESETS.map((preset) => {
                const active = experienceYears === preset.value;
                return (
                  <button
                    key={preset.value}
                    type="button"
                    onClick={() => setExperienceYears(preset.value)}
                    className={`cursor-pointer rounded-pill px-2.5 py-1 text-3xs font-semibold transition ${
                      active
                        ? "bg-brand text-text-inverse"
                        : "bg-surface-subtle text-text-secondary hover:bg-brand-soft hover:text-brand"
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className={FIELD_LABEL_CLASS}>Preferred Work Mode</label>
            <div className="flex flex-wrap gap-1.5">
              {WORK_MODE_OPTIONS.map((mode) => {
                const active = workModes.includes(mode);
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => toggleWorkMode(mode)}
                    className={`cursor-pointer rounded-pill px-2.5 py-1 text-3xs font-semibold transition ${
                      active
                        ? "bg-brand text-text-inverse"
                        : "bg-surface-subtle text-text-secondary hover:bg-brand-soft hover:text-brand"
                    }`}
                  >
                    {mode}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div>
          <label className={FIELD_LABEL_CLASS}>
            Top Skills ({skills.length}/3+ recommended)
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={skillInput}
              onChange={(e) => setSkillInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === ",") {
                  e.preventDefault();
                  addSkill(skillInput);
                }
              }}
              placeholder="Type a skill and press Enter"
              className={`${FIELD_INPUT_CLASS} flex-1`}
            />
            <button
              type="button"
              onClick={() => addSkill(skillInput)}
              className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1 rounded-control bg-surface-subtle px-3 text-xs font-medium text-text-primary transition hover:bg-brand-soft hover:text-brand"
            >
              <RiAddLine size={14} /> Add
            </button>
          </div>

          {skills.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {skills.map((skill) => (
                <span
                  key={skill}
                  className="inline-flex items-center gap-1 rounded-pill bg-brand-soft px-2.5 py-1 text-2xs font-medium text-brand"
                >
                  {skill}
                  <button
                    type="button"
                    onClick={() => removeSkill(skill)}
                    aria-label={`Remove ${skill}`}
                    className="cursor-pointer rounded-full p-0.5 hover:bg-brand/15"
                  >
                    <RiCloseLine size={12} />
                  </button>
                </span>
              ))}
            </div>
          )}

          <div className="mt-2 flex flex-wrap gap-1.5">
            {QUICK_SKILL_SUGGESTIONS.filter(
              (s) => !skills.some((k) => k.toLowerCase() === s.toLowerCase())
            )
              .slice(0, 6)
              .map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => addSkill(suggestion)}
                  className="cursor-pointer rounded-pill bg-surface-subtle px-2.5 py-0.5 text-3xs font-medium text-text-muted transition hover:bg-brand-soft hover:text-brand"
                >
                  + {suggestion}
                </button>
              ))}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
              Short Bio / Pitch
            </label>
            <span className="text-3xs text-text-muted tabular-nums">
              {summary.trim().length}/40+ chars
            </span>
          </div>
          <textarea
            rows={3}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="Briefly describe your strengths, tools, and the roles you're looking for..."
            className="w-full rounded-control bg-surface-base px-3 py-2 text-xs text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-brand/40 transition resize-none"
          />
        </div>
      </div>

      <ModalFooterActions
        onCancel={onClose}
        canSubmit={fullName.trim().length > 0 && headline.trim().length > 0}
        isSaving={isSaving}
        submitLabel="Save & Continue"
      />
    </form>
  );
}

export default function QuickProfileSetupModal({
  isOpen,
  profile,
  user,
  onClose,
  onSaved,
}: QuickProfileSetupModalProps) {
  const [isSaving, setIsSaving] = useState(false);

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        if (!isSaving) onClose();
      }}
      title="Quick Profile Setup (60s)"
      description="Complete your core details in one place to unlock recruiter discovery."
      maxWidth="2xl"
      variant="auto"
      headerClassName="px-5 py-4"
      bodyClassName="p-0 overflow-hidden"
    >
      <QuickProfileSetupForm
        profile={profile}
        user={user}
        isSaving={isSaving}
        onSavingChange={setIsSaving}
        onClose={onClose}
        onSaved={onSaved}
      />
    </Modal>
  );
}
