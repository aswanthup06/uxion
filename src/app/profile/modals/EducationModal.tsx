"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import type { CandidateEducation } from "@/context/AuthContext";
import { PROFILE_LIMITS } from "@/lib/validation/profile";
import Checkbox from "@/app/components/Checkbox";
import Modal from "@/app/components/Modal";
import {
  ModalFooterActions,
  PROFILE_MODAL_INPUT_CLASS,
  saveProfilePatch,
} from "./profile-modal-helpers";

interface EducationModalProps {
  isOpen: boolean;
  editingEducation: CandidateEducation | null;
  educations: CandidateEducation[];
  onClose: () => void;
  onSaved: () => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

interface EducationFormState {
  id: string | null;
  degree: string;
  institution: string;
  fieldOfStudy: string;
  startYear: string;
  endYear: string;
  isCurrent: boolean;
  grade: string;
}

function buildInitialEduForm(
  edu: CandidateEducation | null
): EducationFormState {
  if (edu) {
    return {
      id: edu.id,
      degree: edu.degree,
      institution: edu.institution,
      fieldOfStudy: edu.field_of_study || "",
      startYear: edu.start_year || "",
      endYear: edu.end_year || "",
      isCurrent: Boolean(edu.is_current),
      grade: edu.grade || "",
    };
  }
  return {
    id: null,
    degree: "",
    institution: "",
    fieldOfStudy: "",
    startYear: "",
    endYear: "",
    isCurrent: false,
    grade: "",
  };
}

function EducationModalForm({
  editingEducation,
  educations,
  isSaving,
  onSavingChange,
  onClose,
  onSaved,
  onDelete,
}: Omit<EducationModalProps, "isOpen"> & {
  isSaving: boolean;
  onSavingChange: (saving: boolean) => void;
}) {
  const [eduForm, setEduForm] = useState<EducationFormState>(() =>
    buildInitialEduForm(editingEducation)
  );

  const canSubmit =
    !isSaving &&
    Boolean(eduForm.degree.trim()) &&
    Boolean(eduForm.institution.trim()) &&
    Boolean(eduForm.startYear.trim()) &&
    (eduForm.isCurrent || Boolean(eduForm.endYear.trim()));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!eduForm.id && educations.length >= PROFILE_LIMITS.educationsMaxCount) {
      toast.error(
        `You can add up to ${PROFILE_LIMITS.educationsMaxCount} education entries`
      );
      return;
    }
    if (
      !eduForm.degree.trim() ||
      !eduForm.institution.trim() ||
      !eduForm.startYear.trim()
    ) {
      toast.error("Please fill in degree, institution, and start year.");
      return;
    }
    if (!eduForm.isCurrent && !eduForm.endYear.trim()) {
      toast.error(
        "Please enter an end year or check 'Currently studying here'."
      );
      return;
    }
    const startY = Number(eduForm.startYear.trim());
    if (
      !/^\d{4}$/.test(eduForm.startYear.trim()) ||
      startY < 1950 ||
      startY > 2035
    ) {
      toast.error(
        "Start year must be a valid 4-digit year between 1950 and 2035."
      );
      return;
    }
    if (!eduForm.isCurrent) {
      const endY = Number(eduForm.endYear.trim());
      if (
        !/^\d{4}$/.test(eduForm.endYear.trim()) ||
        endY < 1950 ||
        endY > 2035
      ) {
        toast.error(
          "End year must be a valid 4-digit year between 1950 and 2035."
        );
        return;
      }
      if (endY < startY) {
        toast.error("End year cannot be earlier than start year.");
        return;
      }
    }

    const entry: CandidateEducation = {
      id:
        eduForm.id ||
        (typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `edu_${Date.now()}`),
      degree: eduForm.degree.trim(),
      institution: eduForm.institution.trim(),
      field_of_study: eduForm.fieldOfStudy.trim() || null,
      start_year: eduForm.startYear.trim(),
      end_year: eduForm.isCurrent ? null : eduForm.endYear.trim(),
      is_current: eduForm.isCurrent,
      grade: eduForm.grade.trim() || null,
    };

    const updatedList = eduForm.id
      ? educations.map((item) => (item.id === eduForm.id ? entry : item))
      : [...educations, entry];
    const sorted = [...updatedList].sort((a, b) =>
      (b.start_year || "").localeCompare(a.start_year || "")
    );

    onSavingChange(true);
    try {
      await saveProfilePatch({ educations: sorted }, "Failed to save education");
      await onSaved();
      toast.success(eduForm.id ? "Education updated!" : "Education added!");
      onClose();
    } catch (err: unknown) {
      console.error("Education save error:", err);
      toast.error(
        err instanceof Error ? err.message : "Failed to save education"
      );
    } finally {
      onSavingChange(false);
    }
  };

  const handleDeleteClick = async () => {
    if (!eduForm.id || isSaving) return;
    onSavingChange(true);
    try {
      await onDelete(eduForm.id);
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
              Degree / Course <span className="text-status-error">*</span>
            </label>
            <input
              type="text"
              required
              maxLength={140}
              placeholder="e.g. B.Sc. Computer Science"
              value={eduForm.degree}
              onChange={(e) =>
                setEduForm({ ...eduForm, degree: e.target.value })
              }
              className={PROFILE_MODAL_INPUT_CLASS}
            />
          </div>

          <div>
            <label className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
              Institution / University{" "}
              <span className="text-status-error">*</span>
            </label>
            <input
              type="text"
              required
              maxLength={160}
              placeholder="e.g. University of Calicut"
              value={eduForm.institution}
              onChange={(e) =>
                setEduForm({ ...eduForm, institution: e.target.value })
              }
              className={PROFILE_MODAL_INPUT_CLASS}
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
              Field of Study{" "}
              <span className="font-normal normal-case">(Optional)</span>
            </label>
            <input
              type="text"
              maxLength={140}
              placeholder="e.g. Computer Science, Product Design"
              value={eduForm.fieldOfStudy}
              onChange={(e) =>
                setEduForm({ ...eduForm, fieldOfStudy: e.target.value })
              }
              className={PROFILE_MODAL_INPUT_CLASS}
            />
          </div>

          <div>
            <label className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
              Grade / CGPA{" "}
              <span className="font-normal normal-case">(Optional)</span>
            </label>
            <input
              type="text"
              maxLength={60}
              placeholder="e.g. 8.6 CGPA or 84%"
              value={eduForm.grade}
              onChange={(e) =>
                setEduForm({ ...eduForm, grade: e.target.value })
              }
              className={PROFILE_MODAL_INPUT_CLASS}
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
              Start Year <span className="text-status-error">*</span>
            </label>
            <input
              type="text"
              inputMode="numeric"
              maxLength={4}
              required
              placeholder="e.g. 2019"
              value={eduForm.startYear}
              onChange={(e) =>
                setEduForm({ ...eduForm, startYear: e.target.value })
              }
              className={PROFILE_MODAL_INPUT_CLASS}
            />
          </div>

          <div>
            <label className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
              End Year{" "}
              {!eduForm.isCurrent && (
                <span className="text-status-error">*</span>
              )}
            </label>
            <input
              type="text"
              inputMode="numeric"
              maxLength={4}
              required={!eduForm.isCurrent}
              disabled={eduForm.isCurrent}
              placeholder="e.g. 2022"
              value={eduForm.isCurrent ? "" : eduForm.endYear}
              onChange={(e) =>
                setEduForm({ ...eduForm, endYear: e.target.value })
              }
              className={`${PROFILE_MODAL_INPUT_CLASS} disabled:opacity-50 disabled:cursor-not-allowed`}
            />
          </div>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2.5 text-xs font-medium text-text-primary select-none">
          <Checkbox
            checked={eduForm.isCurrent}
            onChange={(e) =>
              setEduForm({
                ...eduForm,
                isCurrent: e.target.checked,
                endYear: e.target.checked ? "" : eduForm.endYear,
              })
            }
          />
          <span>Currently studying here</span>
        </label>
      </div>

      <ModalFooterActions
        isSaving={isSaving}
        canSubmit={canSubmit}
        submitLabel={eduForm.id ? "Update Education" : "Save Education"}
        onCancel={onClose}
        onDelete={eduForm.id ? handleDeleteClick : undefined}
      />
    </form>
  );
}

export default function EducationModal(props: EducationModalProps) {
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
      title={props.editingEducation ? "Edit Education" : "Add Education"}
      description="Add your college degree, bootcamp, diploma, or relevant coursework."
    >
      <EducationModalForm
        editingEducation={props.editingEducation}
        educations={props.educations}
        isSaving={isSaving}
        onSavingChange={setIsSaving}
        onClose={props.onClose}
        onSaved={props.onSaved}
        onDelete={props.onDelete}
      />
    </Modal>
  );
}
