"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import type { CandidateProfile } from "@/context/AuthContext";
import Modal from "@/app/components/Modal";
import {
  ModalFooterActions,
  PROFILE_MODAL_INPUT_CLASS,
  saveProfilePatch,
} from "./profile-modal-helpers";

interface BioModalProps {
  isOpen: boolean;
  profile: CandidateProfile | null;
  onClose: () => void;
  onSaved: () => Promise<void>;
}

function BioModalForm({
  profile,
  isSaving,
  onSavingChange,
  onClose,
  onSaved,
}: Omit<BioModalProps, "isOpen"> & {
  isSaving: boolean;
  onSavingChange: (saving: boolean) => void;
}) {
  const initialSummary = profile?.summary || "";
  const [summary, setSummary] = useState(initialSummary);

  const hasBioChanged = summary.trim() !== initialSummary.trim();
  const isBioValid =
    initialSummary.trim().length > 0 ? true : summary.trim().length > 0;
  const canSave = hasBioChanged && isBioValid && !isSaving;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSave) return;

    onSavingChange(true);
    try {
      await saveProfilePatch({ summary: summary.trim() || null });
      await onSaved();
      toast.success("Profile updated successfully!");
      onClose();
    } catch (err: unknown) {
      console.error("Bio save error:", err);
      toast.error(
        err instanceof Error ? err.message : "Failed to update profile"
      );
    } finally {
      onSavingChange(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col">
      <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-3 max-h-[70vh]">
        <div>
          <label className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
            Professional Bio / Summary
          </label>
          <textarea
            rows={6}
            maxLength={500}
            placeholder="Describe your design craft, leadership, key milestones, and what roles you are targeting..."
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            className={`${PROFILE_MODAL_INPUT_CLASS} min-h-[132px] resize-none leading-relaxed`}
          />
          <div className="mt-1.5 flex items-center justify-between gap-2 text-2xs text-text-muted">
            <p>
              Tip: 2–4 sentences focusing on your craft strengths, industries you know well, and the impact you deliver.
            </p>
            <span className="shrink-0 tabular-nums">
              {summary.length} / 500
            </span>
          </div>
        </div>
      </div>

      <ModalFooterActions
        isSaving={isSaving}
        canSubmit={canSave}
        submitLabel="Save Bio"
        onCancel={onClose}
      />
    </form>
  );
}

export default function BioModal(props: BioModalProps) {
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
      title="Edit About & Bio"
      description="Highlight your background, design principles, and role focus."
    >
      <BioModalForm
        profile={props.profile}
        isSaving={isSaving}
        onSavingChange={setIsSaving}
        onClose={props.onClose}
        onSaved={props.onSaved}
      />
    </Modal>
  );
}
