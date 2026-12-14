"use client";

import { RiCloseLine } from "react-icons/ri";
import type { CandidateProject } from "@/context/AuthContext";
import { PROFILE_MODAL_INPUT_CLASS } from "./profile-modal-helpers";

export interface ProjectFormState {
  id: string | null;
  draftId: string;
  title: string;
  category: string;
  role: string;
  year: string;
  thumbnailUrl: string;
  description: string;
  impact: string;
  tags: string[];
  newTagInput: string;
  demoUrl: string;
  isFeatured: boolean;
}

export function buildInitialProjectForm(
  proj: CandidateProject | null,
  projectsCount: number,
  featuredProjectId: string | null
): ProjectFormState {
  const draftId =
    proj?.id ||
    (typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : `proj_${Date.now()}`);

  if (proj) {
    return {
      id: proj.id,
      draftId,
      title: proj.title,
      category: proj.category || "",
      role: proj.role || "",
      year: proj.year || "",
      thumbnailUrl: proj.thumbnail_url || "",
      description: proj.description || "",
      impact: proj.impact || "",
      tags: Array.isArray(proj.tags) ? proj.tags : [],
      newTagInput: "",
      demoUrl: proj.demo_url || "",
      isFeatured: Boolean(proj.is_featured || featuredProjectId === proj.id),
    };
  }
  return {
    id: null,
    draftId,
    title: "",
    category: "",
    role: "",
    year: new Date().getFullYear().toString(),
    thumbnailUrl: "",
    description: "",
    impact: "",
    tags: [],
    newTagInput: "",
    demoUrl: "",
    isFeatured: projectsCount === 0,
  };
}

interface ProjectTagsFieldProps {
  tags: string[];
  newTagInput: string;
  onNewTagInputChange: (val: string) => void;
  onAddTag: (val: string) => void;
  onRemoveTag: (tag: string) => void;
}

export default function ProjectTagsField({
  tags,
  newTagInput,
  onNewTagInputChange,
  onAddTag,
  onRemoveTag,
}: ProjectTagsFieldProps) {
  return (
    <div className="space-y-2">
      <label className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
        Tools &amp; Tags{" "}
        <span className="font-normal normal-case">(Up to 8)</span>
      </label>
      {tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {tags.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1 rounded-pill bg-brand-soft px-2.5 py-1 text-2xs font-semibold text-brand"
            >
              <span>{tag}</span>
              <button
                type="button"
                onClick={() => onRemoveTag(tag)}
                aria-label={`Remove ${tag}`}
                className="cursor-pointer rounded-full p-0.5 hover:bg-brand/15"
              >
                <RiCloseLine size={11} />
              </button>
            </span>
          ))}
        </div>
      )}
      <div className="flex gap-2">
        <input
          type="text"
          maxLength={50}
          placeholder="Type a tag and press Enter (e.g. Figma, Next.js)"
          value={newTagInput}
          onChange={(e) => onNewTagInputChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === ",") {
              e.preventDefault();
              onAddTag(newTagInput);
            }
          }}
          className={PROFILE_MODAL_INPUT_CLASS}
        />
        <button
          type="button"
          onClick={() => onAddTag(newTagInput)}
          className="mt-1 inline-flex shrink-0 cursor-pointer items-center rounded-control bg-surface-subtle px-3 text-xs font-semibold text-text-primary transition hover:bg-brand-soft hover:text-brand"
        >
          Add
        </button>
      </div>
    </div>
  );
}
