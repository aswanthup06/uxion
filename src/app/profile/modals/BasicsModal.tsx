"use client";

import { useState } from "react";
import type { User } from "@supabase/supabase-js";
import toast from "react-hot-toast";
import type { CandidateProfile, WorkExperience } from "@/context/AuthContext";
import { computeExperienceYears } from "@/lib/validation/profile";
import { getCategoryForRole } from "@/data/roles";
import Modal from "@/app/components/Modal";
import LocationInput from "../LocationInput";
import RoleInput from "../RoleInput";
import {
  ModalFooterActions,
  saveProfilePatch,
} from "./profile-modal-helpers";

interface BasicsModalProps {
  isOpen: boolean;
  profile: CandidateProfile | null;
  user: User;
  experiences: WorkExperience[];
  savedExperienceYears: number | null;
  onClose: () => void;
  onSaved: () => Promise<void>;
}

interface BasicsFormState {
  fullName: string;
  headline: string;
  location: string;
  phone: string;
  expectedSalary: string;
  noticePeriod: string;
  experienceYears: string;
}

function buildInitialBasics(
  profile: CandidateProfile | null,
  user: User,
  savedExperienceYears: number | null
): BasicsFormState {
  return {
    fullName:
      profile?.full_name ||
      (user.user_metadata?.full_name as string | undefined) ||
      (user.user_metadata?.name as string | undefined) ||
      "",
    headline: profile?.headline || "",
    location: profile?.location || "",
    phone: profile?.phone || "",
    expectedSalary:
      profile?.expected_salary ||
      (typeof user.user_metadata?.expected_salary === "string"
        ? user.user_metadata.expected_salary
        : ""),
    noticePeriod:
      profile?.notice_period ||
      (typeof user.user_metadata?.notice_period === "string"
        ? user.user_metadata.notice_period
        : ""),
    experienceYears:
      savedExperienceYears !== null ? String(savedExperienceYears) : "",
  };
}

function BasicsModalForm({
  profile,
  user,
  experiences,
  savedExperienceYears,
  isSaving,
  onSavingChange,
  onClose,
  onSaved,
}: Omit<BasicsModalProps, "isOpen"> & {
  isSaving: boolean;
  onSavingChange: (saving: boolean) => void;
}) {
  const [initialForm] = useState<BasicsFormState>(() =>
    buildInitialBasics(profile, user, savedExperienceYears)
  );
  const [form, setForm] = useState<BasicsFormState>(initialForm);
  const [categoriesList, setCategoriesList] = useState<string[]>(() =>
    profile?.categories && profile.categories.length > 0
      ? profile.categories
      : (user.user_metadata?.categories as string[]) || []
  );

  const isBasicsValid = form.fullName.trim().length > 0;
  const hasBasicsChanged =
    form.fullName.trim() !== initialForm.fullName.trim() ||
    form.headline.trim() !== initialForm.headline.trim() ||
    form.location.trim() !== initialForm.location.trim() ||
    form.phone.trim() !== initialForm.phone.trim() ||
    form.expectedSalary.trim() !== initialForm.expectedSalary.trim() ||
    form.noticePeriod.trim() !== initialForm.noticePeriod.trim() ||
    form.experienceYears.trim() !== initialForm.experienceYears.trim();
  const canSave = isBasicsValid && hasBasicsChanged && !isSaving;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSave) return;

    onSavingChange(true);
    try {
      await saveProfilePatch({
        full_name: form.fullName.trim() || null,
        headline: form.headline.trim() || null,
        location: form.location.trim() || null,
        phone: form.phone.trim() || null,
        expected_salary: form.expectedSalary.trim() || null,
        notice_period: form.noticePeriod.trim() || null,
        categories: categoriesList.filter(Boolean),
        experience_years:
          form.experienceYears.trim() === ""
            ? null
            : Number(form.experienceYears),
      });
      await onSaved();
      toast.success("Profile updated successfully!");
      onClose();
    } catch (err: unknown) {
      console.error("Profile save error:", err);
      toast.error(
        err instanceof Error ? err.message : "Failed to update profile"
      );
    } finally {
      onSavingChange(false);
    }
  };

  const autoExp = computeExperienceYears(experiences);
  const autoY = Math.floor(autoExp);
  const autoM = Math.round((autoExp - autoY) * 12);
  const raw = form.experienceYears.trim();
  const parsed = raw !== "" ? Number(raw) : null;
  const yVal =
    parsed !== null && Number.isFinite(parsed)
      ? String(Math.floor(parsed))
      : "";
  const mVal =
    parsed !== null && Number.isFinite(parsed)
      ? String(Math.round((parsed - Math.floor(parsed)) * 12))
      : "";
  const isFresher = parsed === 0;

  const updateExp = (nextY: string, nextM: string) => {
    if (nextY.trim() === "" && nextM.trim() === "") {
      setForm({ ...form, experienceYears: "" });
      return;
    }
    const y = Math.max(0, Math.min(50, Math.floor(Number(nextY) || 0)));
    const m = Math.max(0, Math.min(11, Math.floor(Number(nextM) || 0)));
    const combined = Math.round((y + m / 12) * 10) / 10;
    setForm({ ...form, experienceYears: String(combined) });
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col">
      <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4 max-h-[70vh] pb-6">
        <div>
          <label className="block text-2xs font-semibold uppercase tracking-wider text-text-muted mb-1.5">
            Full Name <span className="text-status-error">*</span>
          </label>
          <input
            type="text"
            required
            maxLength={100}
            placeholder="e.g. Aarav Sharma"
            value={form.fullName}
            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            className="h-9 w-full rounded-control bg-surface-base px-3 text-xs text-text-primary placeholder:text-text-muted focus:border-brand focus:outline-none transition"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-2xs font-semibold uppercase tracking-wider text-text-muted">
              Total Experience
            </label>
            <span className="text-[11px] text-text-muted">
              Auto-calculated: {autoExp} yrs
            </span>
          </div>
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="relative">
                <input
                  type="number"
                  min={0}
                  max={50}
                  placeholder={String(autoY)}
                  value={yVal}
                  onChange={(e) => updateExp(e.target.value, mVal)}
                  className="h-9 w-full rounded-control bg-surface-base pl-3 pr-12 text-xs text-text-primary placeholder:text-text-muted focus:border-brand focus:outline-none transition [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[11px] text-text-muted">
                  yrs
                </span>
              </div>
              <div className="relative">
                <input
                  type="number"
                  min={0}
                  max={11}
                  placeholder={String(autoM)}
                  value={mVal}
                  onChange={(e) => updateExp(yVal, e.target.value)}
                  className="h-9 w-full rounded-control bg-surface-base pl-3 pr-12 text-xs text-text-primary placeholder:text-text-muted focus:border-brand focus:outline-none transition [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[11px] text-text-muted">
                  mos
                </span>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setForm({ ...form, experienceYears: isFresher ? "" : "0" })
                }
                className={`cursor-pointer rounded-pill px-2.5 py-1 text-3xs font-semibold transition ${
                  isFresher
                    ? "bg-brand text-text-inverse"
                    : "bg-surface-subtle text-text-secondary hover:bg-brand-soft hover:text-brand"
                }`}
              >
                Fresher (0 yrs)
              </button>
              {raw !== "" && (
                <button
                  type="button"
                  onClick={() => setForm({ ...form, experienceYears: "" })}
                  className="cursor-pointer rounded-pill bg-surface-subtle px-2.5 py-1 text-3xs font-semibold text-text-muted transition hover:bg-surface-muted hover:text-text-primary"
                >
                  Reset to auto
                </button>
              )}
            </div>
          </div>
        </div>

        <div>
          <label className="block text-2xs font-semibold uppercase tracking-wider text-text-muted mb-1.5">
            Role Headline
          </label>
          <RoleInput
            value={form.headline}
            maxLength={140}
            onChange={(val) => setForm({ ...form, headline: val })}
            onSelectRole={(title, category) => {
              setForm((prev) => ({ ...prev, headline: title }));
              if (
                category &&
                !categoriesList.includes(category) &&
                categoriesList.length < 3
              ) {
                setCategoriesList((prev) =>
                  prev.includes(category) || prev.length >= 3
                    ? prev
                    : [...prev, category]
                );
              }
            }}
            placeholder="e.g. Senior Product Designer · Design Systems & Prototypes"
          />
          {form.headline.trim() && (
            <p className="mt-1.5 flex items-center gap-1.5 text-2xs text-text-muted">
              <span>Category:</span>
              <span className="rounded-pill bg-surface-subtle px-2 py-0.5 font-medium text-text-primary">
                {getCategoryForRole(form.headline)}
              </span>
            </p>
          )}
        </div>

        <div>
          <label className="block text-2xs font-semibold uppercase tracking-wider text-text-muted mb-1.5">
            Location
          </label>
          <LocationInput
            value={form.location}
            onChange={(val) => setForm({ ...form, location: val })}
            placeholder="e.g. Bengaluru, Kochi, Mumbai..."
          />
        </div>

        <div>
          <label className="block text-2xs font-semibold uppercase tracking-wider text-text-muted mb-1.5">
            Phone (Private)
          </label>
          <input
            type="tel"
            maxLength={20}
            placeholder="e.g. +91 98765 43210"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className="h-9 w-full rounded-control bg-surface-base px-3 text-xs text-text-primary placeholder:text-text-muted focus:border-brand focus:outline-none transition"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-2xs font-semibold uppercase tracking-wider text-text-muted mb-1.5">
              Expected CTC (Private)
            </label>
            <input
              type="text"
              maxLength={120}
              placeholder="e.g. ₹18 – 24 LPA"
              value={form.expectedSalary}
              onChange={(e) =>
                setForm({ ...form, expectedSalary: e.target.value })
              }
              className="h-9 w-full rounded-control bg-surface-base px-3 text-xs text-text-primary placeholder:text-text-muted focus:border-brand focus:outline-none transition"
            />
          </div>

          <div>
            <label className="block text-2xs font-semibold uppercase tracking-wider text-text-muted mb-1.5">
              Notice Period (Private)
            </label>
            <input
              type="text"
              maxLength={80}
              placeholder="e.g. 30 days / Immediate"
              value={form.noticePeriod}
              onChange={(e) =>
                setForm({ ...form, noticePeriod: e.target.value })
              }
              className="h-9 w-full rounded-control bg-surface-base px-3 text-xs text-text-primary placeholder:text-text-muted focus:border-brand focus:outline-none transition"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {["Immediate", "15 days", "30 days", "60 days", "90 days"].map(
            (preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setForm({ ...form, noticePeriod: preset })}
                className={`cursor-pointer rounded-pill px-2.5 py-1 text-3xs font-semibold transition ${
                  form.noticePeriod === preset
                    ? "bg-brand text-text-inverse"
                    : "bg-surface-subtle text-text-secondary hover:bg-brand-soft hover:text-brand"
                }`}
              >
                {preset}
              </button>
            )
          )}
        </div>
      </div>

      <ModalFooterActions
        isSaving={isSaving}
        canSubmit={canSave}
        submitLabel="Save Changes"
        onCancel={onClose}
      />
    </form>
  );
}

export default function BasicsModal(props: BasicsModalProps) {
  const [isSaving, setIsSaving] = useState(false);

  return (
    <Modal
      isOpen={props.isOpen}
      onClose={() => {
        if (!isSaving) props.onClose();
      }}
      maxWidth="lg"
      variant="auto"
      headerClassName="px-5 py-4 border-b border-border-subtle"
      bodyClassName="p-0 overflow-hidden"
      title="Edit Profile Basics"
      description="Update your full name, headline, location, and contact phone."
    >
      <BasicsModalForm
        profile={props.profile}
        user={props.user}
        experiences={props.experiences}
        savedExperienceYears={props.savedExperienceYears}
        isSaving={isSaving}
        onSavingChange={setIsSaving}
        onClose={props.onClose}
        onSaved={props.onSaved}
      />
    </Modal>
  );
}
