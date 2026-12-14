"use client";

import { useMemo, useState } from "react";
import { RiAddLine, RiCloseLine } from "react-icons/ri";
import toast from "react-hot-toast";
import type { CandidateProfile } from "@/context/AuthContext";
import { PROFILE_LIMITS } from "@/lib/validation/profile";
import Modal from "@/app/components/Modal";
import {
  ModalFooterActions,
  saveProfilePatch,
} from "./profile-modal-helpers";

const SUGGESTED_SKILLS = [
  "Figma",
  "Design Systems",
  "Next.js",
  "TypeScript",
  "React",
  "Tailwind CSS",
  "UX Research",
  "Prototyping",
  "User Testing",
  "Wireframing",
  "Interaction Design",
  "Design Tokens",
];

interface SkillsModalProps {
  isOpen: boolean;
  profile: CandidateProfile | null;
  onClose: () => void;
  onSaved: () => Promise<void>;
}

function SkillsModalForm({
  profile,
  isSaving,
  onSavingChange,
  onClose,
  onSaved,
}: Omit<SkillsModalProps, "isOpen"> & {
  isSaving: boolean;
  onSavingChange: (saving: boolean) => void;
}) {
  const initialSkills = useMemo(() => profile?.skills || [], [profile?.skills]);
  const [skillsList, setSkillsList] = useState<string[]>(initialSkills);
  const [newSkillInput, setNewSkillInput] = useState("");

  const hasSkillsChanged = useMemo(() => {
    if (skillsList.length !== initialSkills.length) return true;
    const currentArr = skillsList.map((s) => s.trim().toLowerCase());
    const initialArr = initialSkills.map((s) => s.trim().toLowerCase());
    return currentArr.some((s, idx) => s !== initialArr[idx]);
  }, [skillsList, initialSkills]);

  const canSave = hasSkillsChanged && !isSaving;

  const addSkill = (val: string) => {
    const trimmed = val.replace(/,/g, "").trim();
    if (!trimmed) return;
    if (!skillsList.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
      if (skillsList.length >= PROFILE_LIMITS.skillsMaxCount) {
        toast.error(
          `You can add up to ${PROFILE_LIMITS.skillsMaxCount} skills`
        );
        return;
      }
      setSkillsList((prev) => [...prev, trimmed]);
    }
    setNewSkillInput("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSave) return;

    onSavingChange(true);
    try {
      await saveProfilePatch({ skills: skillsList.filter(Boolean) });
      await onSaved();
      toast.success("Profile updated successfully!");
      onClose();
    } catch (err: unknown) {
      console.error("Skills save error:", err);
      toast.error(
        err instanceof Error ? err.message : "Failed to update profile"
      );
    } finally {
      onSavingChange(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col">
      <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4 max-h-[70vh]">
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
              Listed Skills ({skillsList.length})
            </label>
            {skillsList.length > 0 && (
              <button
                type="button"
                onClick={() => setSkillsList([])}
                className="text-3xs text-text-muted hover:text-status-error transition cursor-pointer"
              >
                Clear all
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-2 min-h-[50px] p-2.5 rounded-control bg-surface-subtle/30">
            {skillsList.map((skill) => (
              <span
                key={skill}
                className="inline-flex items-center gap-1.5 rounded-pill bg-surface-card px-3 py-1 text-xs font-medium text-text-primary shadow-subtle"
              >
                <span>{skill}</span>
                <button
                  type="button"
                  onClick={() =>
                    setSkillsList((prev) => prev.filter((s) => s !== skill))
                  }
                  className="text-text-muted hover:text-status-error transition cursor-pointer"
                >
                  <RiCloseLine size={12} />
                </button>
              </span>
            ))}
            {skillsList.length === 0 && (
              <p className="text-xs text-text-muted italic py-1 px-1">
                No skills added yet. Type below or pick from recommendations.
              </p>
            )}
          </div>
        </div>

        <div>
          <label className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
            Add a Skill
          </label>
          <div className="mt-1 flex gap-2">
            <input
              type="text"
              maxLength={80}
              placeholder="Type skill & press Enter (e.g. Figma, Next.js, Design Systems)"
              value={newSkillInput}
              onChange={(e) => setNewSkillInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === ",") {
                  e.preventDefault();
                  addSkill(newSkillInput);
                }
              }}
              className="flex-1 rounded-control bg-surface-base px-3 py-2 text-xs text-text-primary placeholder:text-text-muted focus:border-brand focus:outline-none"
            />
            <button
              type="button"
              disabled={!newSkillInput.trim()}
              onClick={() => addSkill(newSkillInput)}
              className="inline-flex h-9 shrink-0 items-center justify-center rounded-control bg-surface-subtle px-4 text-xs font-semibold text-text-primary transition-colors hover:bg-brand-soft hover:text-brand disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-surface-subtle disabled:hover:text-text-primary"
            >
              <RiAddLine size={13} className="mr-1" />
              Add
            </button>
          </div>
        </div>

        <div className="space-y-1.5 pt-1">
          <span className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
            Quick Suggestions (Click to add)
          </span>
          <div className="flex flex-wrap gap-1.5">
            {SUGGESTED_SKILLS.filter(
              (s) => !skillsList.some((x) => x.toLowerCase() === s.toLowerCase())
            )
              .slice(0, 10)
              .map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => addSkill(s)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-pill border border-dashed border-transparent bg-surface-base px-2.5 py-1 text-2xs text-text-secondary transition hover:border-brand hover:bg-brand-soft/20 hover:text-brand"
                >
                  <RiAddLine size={10} />
                  <span>{s}</span>
                </button>
              ))}
          </div>
        </div>
      </div>

      <ModalFooterActions
        isSaving={isSaving}
        canSubmit={canSave}
        submitLabel="Save Skills"
        onCancel={onClose}
      />
    </form>
  );
}

export default function SkillsModal(props: SkillsModalProps) {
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
      title="Edit Skills & Proficiencies"
      description="Add and manage the tools, technologies, and methodologies that represent your craft."
    >
      <SkillsModalForm
        profile={props.profile}
        isSaving={isSaving}
        onSavingChange={setIsSaving}
        onClose={props.onClose}
        onSaved={props.onSaved}
      />
    </Modal>
  );
}
