"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import type { WorkExperience } from "@/context/AuthContext";
import { PROFILE_LIMITS } from "@/lib/validation/profile";
import { normalizeHttpUrl } from "@/lib/validation/url";
import Checkbox from "@/app/components/Checkbox";
import Modal from "@/app/components/Modal";
import {
  ModalFooterActions,
  PROFILE_MODAL_INPUT_CLASS,
  saveProfilePatch,
} from "./profile-modal-helpers";

interface ExperienceModalProps {
  isOpen: boolean;
  editingExperience: WorkExperience | null;
  experiences: WorkExperience[];
  savedExperienceYears: number | null;
  onClose: () => void;
  onSaved: () => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

interface ExperienceFormState {
  id: string | null;
  role: string;
  company: string;
  companyUrl: string;
  employmentType: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  description: string;
  experienceYears: string;
}

function buildInitialExpForm(
  exp: WorkExperience | null,
  savedExperienceYears: number | null
): ExperienceFormState {
  const currentExpYears =
    savedExperienceYears !== null ? String(savedExperienceYears) : "";
  if (exp) {
    return {
      id: exp.id,
      role: exp.role,
      company: exp.company,
      companyUrl: exp.company_url || "",
      employmentType: exp.employment_type || "Full-time",
      startDate: exp.start_date || "",
      endDate: exp.end_date || "",
      isCurrent: Boolean(exp.is_current),
      description: exp.description || "",
      experienceYears: currentExpYears,
    };
  }
  return {
    id: null,
    role: "",
    company: "",
    companyUrl: "",
    employmentType: "Full-time",
    startDate: "",
    endDate: "",
    isCurrent: false,
    description: "",
    experienceYears: currentExpYears,
  };
}

function ExperienceModalForm({
  editingExperience,
  experiences,
  savedExperienceYears,
  isSaving,
  onSavingChange,
  onClose,
  onSaved,
  onDelete,
}: Omit<ExperienceModalProps, "isOpen"> & {
  isSaving: boolean;
  onSavingChange: (saving: boolean) => void;
}) {
  const [expForm, setExpForm] = useState<ExperienceFormState>(() =>
    buildInitialExpForm(editingExperience, savedExperienceYears)
  );

  const canSubmit =
    !isSaving &&
    Boolean(expForm.role.trim()) &&
    Boolean(expForm.company.trim()) &&
    Boolean(expForm.startDate.trim()) &&
    (expForm.isCurrent || Boolean(expForm.endDate.trim()));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!expForm.id && experiences.length >= PROFILE_LIMITS.experiencesMaxCount) {
      toast.error(
        `You can add up to ${PROFILE_LIMITS.experiencesMaxCount} experiences`
      );
      return;
    }
    if (!expForm.role.trim() || !expForm.company.trim() || !expForm.startDate.trim()) {
      toast.error("Please fill in role, company, and start date.");
      return;
    }
    if (!expForm.isCurrent && !expForm.endDate.trim()) {
      toast.error("Please select an end date or check 'Currently working here'.");
      return;
    }

    const rawUrl = expForm.companyUrl.trim();
    const normalizedCompanyUrl = rawUrl ? normalizeHttpUrl(rawUrl, 300) : null;
    if (rawUrl && !normalizedCompanyUrl) {
      toast.error(
        "Please enter a valid company website URL (e.g. https://company.com)."
      );
      return;
    }

    const entry: WorkExperience = {
      id:
        expForm.id ||
        (typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `${Date.now()}`),
      role: expForm.role.trim(),
      company: expForm.company.trim(),
      company_url: normalizedCompanyUrl,
      employment_type: expForm.employmentType || null,
      start_date: expForm.startDate.trim(),
      end_date: expForm.isCurrent ? null : expForm.endDate.trim(),
      is_current: expForm.isCurrent,
      description: expForm.description.trim() || null,
    };

    const updatedList = expForm.id
      ? experiences.map((item) => (item.id === expForm.id ? entry : item))
      : [...experiences, entry];
    const sorted = [...updatedList].sort((a, b) =>
      (b.start_date || "").localeCompare(a.start_date || "")
    );

    const expYearsValue =
      expForm.experienceYears.trim() === ""
        ? null
        : Number(expForm.experienceYears);

    onSavingChange(true);
    try {
      await saveProfilePatch(
        { experiences: sorted, experience_years: expYearsValue },
        "Failed to save experience"
      );
      await onSaved();
      toast.success(expForm.id ? "Experience updated!" : "Experience added!");
      onClose();
    } catch (err: unknown) {
      console.error("Experience save error:", err);
      toast.error(
        err instanceof Error ? err.message : "Failed to save experience"
      );
    } finally {
      onSavingChange(false);
    }
  };

  const handleDeleteClick = async () => {
    if (!expForm.id || isSaving) return;
    onSavingChange(true);
    try {
      await onDelete(expForm.id);
      onClose();
    } finally {
      onSavingChange(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col">
      <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4 max-h-[70vh]">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
              Role / Job Title <span className="text-status-error">*</span>
            </label>
            <input
              type="text"
              required
              maxLength={120}
              placeholder="e.g. UI Developer"
              value={expForm.role}
              onChange={(e) => setExpForm({ ...expForm, role: e.target.value })}
              className={PROFILE_MODAL_INPUT_CLASS}
            />
          </div>

          <div>
            <label className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
              Company Name <span className="text-status-error">*</span>
            </label>
            <input
              type="text"
              required
              maxLength={120}
              placeholder="e.g. Uxion Studio"
              value={expForm.company}
              onChange={(e) =>
                setExpForm({ ...expForm, company: e.target.value })
              }
              className={PROFILE_MODAL_INPUT_CLASS}
            />
          </div>
        </div>

        <div>
          <label className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
            Work Type <span className="text-status-error">*</span>
          </label>
          <div className="mt-2 flex flex-wrap gap-2">
            {[
              "Full-time",
              "Part-time",
              "Contract",
              "Freelance",
              "Internship",
            ].map((type) => {
              const active = expForm.employmentType === type;
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() =>
                    setExpForm({ ...expForm, employmentType: type })
                  }
                  className={`cursor-pointer rounded-control px-3 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? "bg-brand text-text-inverse font-semibold shadow-subtle"
                      : "bg-surface-subtle text-text-secondary hover:bg-surface-muted hover:text-text-primary"
                  }`}
                >
                  {type}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
            Company Website{" "}
            <span className="font-normal normal-case">(Optional)</span>
          </label>
          <input
            type="url"
            maxLength={300}
            placeholder="https://company.com"
            value={expForm.companyUrl}
            onChange={(e) =>
              setExpForm({ ...expForm, companyUrl: e.target.value })
            }
            className={PROFILE_MODAL_INPUT_CLASS}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
              Start Date <span className="text-status-error">*</span>
            </label>
            <input
              type="month"
              required
              value={expForm.startDate}
              onChange={(e) =>
                setExpForm({ ...expForm, startDate: e.target.value })
              }
              className={PROFILE_MODAL_INPUT_CLASS}
            />
          </div>

          <div>
            <label className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
              End Date{" "}
              {!expForm.isCurrent && (
                <span className="text-status-error">*</span>
              )}
            </label>
            <input
              type="month"
              required={!expForm.isCurrent}
              disabled={expForm.isCurrent}
              value={expForm.isCurrent ? "" : expForm.endDate}
              onChange={(e) =>
                setExpForm({ ...expForm, endDate: e.target.value })
              }
              className={`${PROFILE_MODAL_INPUT_CLASS} disabled:opacity-50 disabled:cursor-not-allowed`}
            />
          </div>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2.5 text-xs font-medium text-text-primary select-none">
          <Checkbox
            checked={expForm.isCurrent}
            onChange={(e) =>
              setExpForm({
                ...expForm,
                isCurrent: e.target.checked,
                endDate: e.target.checked ? "" : expForm.endDate,
              })
            }
          />
          <span>I currently work here</span>
        </label>

        <div>
          <label className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
            Description & Key Impact
          </label>
          <textarea
            rows={4}
            maxLength={500}
            placeholder="Briefly describe your responsibilities, projects shipped, or measurable impact..."
            value={expForm.description}
            onChange={(e) =>
              setExpForm({ ...expForm, description: e.target.value })
            }
            className={`${PROFILE_MODAL_INPUT_CLASS} min-h-[96px] resize-none leading-relaxed`}
          />
          <div className="mt-1 text-right text-2xs tabular-nums text-text-muted">
            {expForm.description.length} / 500
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between gap-2">
            <label className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
              Total Years of Experience
            </label>
            <button
              type="button"
              onClick={() =>
                setExpForm({
                  ...expForm,
                  experienceYears:
                    expForm.experienceYears.trim() === "0" ? "" : "0",
                })
              }
              className={`cursor-pointer rounded-pill px-2.5 py-1 text-3xs font-semibold transition ${
                expForm.experienceYears.trim() === "0"
                  ? "bg-brand text-text-inverse"
                  : "bg-surface-subtle text-text-secondary hover:bg-brand-soft hover:text-brand"
              }`}
            >
              Fresher (0 yrs)
            </button>
          </div>
          <input
            type="number"
            min={0}
            max={50}
            step="0.1"
            placeholder="e.g. 0 for fresher, or 2.5"
            value={expForm.experienceYears}
            onChange={(e) =>
              setExpForm({ ...expForm, experienceYears: e.target.value })
            }
            className={`${PROFILE_MODAL_INPUT_CLASS} [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none`}
          />
          <p className="mt-1 text-2xs text-text-muted">
            Shown on your profile. Leave blank to auto-calculate from your work history.
          </p>
        </div>
      </div>

      <ModalFooterActions
        isSaving={isSaving}
        canSubmit={canSubmit}
        submitLabel={expForm.id ? "Update Experience" : "Save Experience"}
        onCancel={onClose}
        onDelete={expForm.id ? handleDeleteClick : undefined}
      />
    </form>
  );
}

export default function ExperienceModal(props: ExperienceModalProps) {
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
      title={props.editingExperience ? "Edit Experience" : "Add Work Experience"}
      description="Add full-time roles, internships, or freelance projects to your work timeline."
    >
      <ExperienceModalForm
        editingExperience={props.editingExperience}
        experiences={props.experiences}
        savedExperienceYears={props.savedExperienceYears}
        isSaving={isSaving}
        onSavingChange={setIsSaving}
        onClose={props.onClose}
        onSaved={props.onSaved}
        onDelete={props.onDelete}
      />
    </Modal>
  );
}
