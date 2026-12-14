"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import type { CandidateProject } from "@/context/AuthContext";
import { PROFILE_LIMITS } from "@/lib/validation/profile";
import { normalizeHttpUrl } from "@/lib/validation/url";
import Checkbox from "@/app/components/Checkbox";
import Modal from "@/app/components/Modal";
import { sanitizeProjectThumbnailUrl } from "../profile-view-helpers";
import {
  ModalFooterActions,
  PROFILE_MODAL_INPUT_CLASS,
  saveProfilePatch,
} from "./profile-modal-helpers";
import ProjectCoverUpload from "./ProjectCoverUpload";
import ProjectTagsField, {
  buildInitialProjectForm,
  type ProjectFormState,
} from "./ProjectTagsField";

interface ProjectModalProps {
  isOpen: boolean;
  editingProject: CandidateProject | null;
  projects: CandidateProject[];
  featuredProjectId: string | null;
  onClose: () => void;
  onSaved: () => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

function ProjectModalForm({
  editingProject,
  projects,
  featuredProjectId,
  isSaving,
  isUploadingThumb,
  onSavingChange,
  onUploadingThumbChange,
  onClose,
  onSaved,
  onDelete,
}: Omit<ProjectModalProps, "isOpen"> & {
  isSaving: boolean;
  isUploadingThumb: boolean;
  onSavingChange: (saving: boolean) => void;
  onUploadingThumbChange: (uploading: boolean) => void;
}) {
  const [failedThumbPreviewUrl, setFailedThumbPreviewUrl] = useState<
    string | null
  >(null);
  const [projectForm, setProjectForm] = useState<ProjectFormState>(() =>
    buildInitialProjectForm(editingProject, projects.length, featuredProjectId)
  );

  const addProjectTag = (val: string) => {
    const trimmed = val.replace(/,/g, "").trim();
    if (!trimmed) return;
    setProjectForm((prev) => {
      if (prev.tags.some((t) => t.toLowerCase() === trimmed.toLowerCase())) {
        return { ...prev, newTagInput: "" };
      }
      if (prev.tags.length >= 8) {
        toast.error("You can add up to 8 tags per project");
        return prev;
      }
      return { ...prev, tags: [...prev.tags, trimmed], newTagInput: "" };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectForm.id && projects.length >= PROFILE_LIMITS.projectsMaxCount) {
      toast.error(
        `You can add up to ${PROFILE_LIMITS.projectsMaxCount} projects`
      );
      return;
    }
    if (!projectForm.title.trim() || !projectForm.description.trim()) {
      toast.error("Please enter a project title and description.");
      return;
    }

    const rawDemo = projectForm.demoUrl.trim();
    const normalizedDemo = rawDemo ? normalizeHttpUrl(rawDemo) : null;
    if (rawDemo && !normalizedDemo) {
      toast.error(
        "Please enter a valid live / prototype URL (e.g. https://...)."
      );
      return;
    }

    const rawThumb = projectForm.thumbnailUrl.trim();
    const normalizedThumb = rawThumb
      ? sanitizeProjectThumbnailUrl(rawThumb)
      : null;
    if (!normalizedThumb) {
      toast.error("Please upload a 16:10 cover image for your project.");
      return;
    }
    if (failedThumbPreviewUrl === rawThumb) {
      toast.error(
        "The existing cover image failed to load. Please upload a valid cover image."
      );
      return;
    }

    const pendingTag = projectForm.newTagInput.replace(/,/g, "").trim();
    const finalTags =
      pendingTag &&
      !projectForm.tags.some(
        (t) => t.toLowerCase() === pendingTag.toLowerCase()
      ) &&
      projectForm.tags.length < 8
        ? [...projectForm.tags, pendingTag]
        : projectForm.tags;

    const entryId =
      projectForm.id ||
      projectForm.draftId ||
      (typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : "project");

    const entry: CandidateProject = {
      id: entryId,
      title: projectForm.title.trim(),
      category: projectForm.category.trim(),
      role: projectForm.role.trim(),
      year: projectForm.year.trim(),
      thumbnail_url: normalizedThumb,
      description: projectForm.description.trim(),
      impact: projectForm.impact.trim() || null,
      tags: finalTags,
      demo_url: normalizedDemo,
      is_featured: projectForm.isFeatured,
    };

    const baseList = projectForm.id
      ? projects.map((item) => (item.id === projectForm.id ? entry : item))
      : [...projects, entry];

    const updatedList = entry.is_featured
      ? baseList.map((item) => ({ ...item, is_featured: item.id === entry.id }))
      : baseList;

    onSavingChange(true);
    try {
      await saveProfilePatch({ projects: updatedList }, "Failed to save project");
      await onSaved();
      toast.success(projectForm.id ? "Project updated!" : "Project added!");
      onClose();
    } catch (err: unknown) {
      console.error("Project save error:", err);
      toast.error(
        err instanceof Error ? err.message : "Failed to save project"
      );
    } finally {
      onSavingChange(false);
    }
  };

  const handleDeleteClick = async () => {
    if (!projectForm.id || isSaving || isUploadingThumb) return;
    onSavingChange(true);
    try {
      await onDelete(projectForm.id);
      onClose();
    } finally {
      onSavingChange(false);
    }
  };

  const canSubmit =
    !isSaving &&
    !isUploadingThumb &&
    Boolean(projectForm.title.trim()) &&
    Boolean(projectForm.description.trim());

  return (
    <form onSubmit={handleSubmit} className="flex flex-col">
      <div className="flex-1 overflow-y-auto px-5 pb-5 pt-3.5 sm:px-6 sm:pb-6 sm:pt-4 space-y-4 max-h-[70vh]">
        <ProjectCoverUpload
          draftId={projectForm.draftId}
          thumbnailUrl={projectForm.thumbnailUrl}
          failedThumbPreviewUrl={failedThumbPreviewUrl}
          isUploading={isUploadingThumb}
          onUploadingChange={onUploadingThumbChange}
          onUploaded={(url) => {
            setFailedThumbPreviewUrl(null);
            setProjectForm((prev) => ({ ...prev, thumbnailUrl: url }));
          }}
          onRemove={() => {
            setFailedThumbPreviewUrl(null);
            setProjectForm((prev) => ({ ...prev, thumbnailUrl: "" }));
          }}
          onPreviewError={setFailedThumbPreviewUrl}
        />

        <div>
          <label className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
            Project / Case Study Link{" "}
            <span className="font-normal normal-case">(Optional)</span>
          </label>
          <input
            type="url"
            maxLength={300}
            placeholder="https://behance.net/... or https://yourproject.com"
            value={projectForm.demoUrl}
            onChange={(e) =>
              setProjectForm({ ...projectForm, demoUrl: e.target.value })
            }
            className={PROFILE_MODAL_INPUT_CLASS}
          />
        </div>

        <div>
          <label className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
            Project Title <span className="text-status-error">*</span>
          </label>
          <input
            type="text"
            required
            maxLength={140}
            placeholder="e.g. Chroma Design System 2.0"
            value={projectForm.title}
            onChange={(e) =>
              setProjectForm({ ...projectForm, title: e.target.value })
            }
            className={PROFILE_MODAL_INPUT_CLASS}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="sm:col-span-1">
            <label className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
              Category
            </label>
            <input
              type="text"
              maxLength={80}
              placeholder="e.g. B2B SaaS"
              value={projectForm.category}
              onChange={(e) =>
                setProjectForm({ ...projectForm, category: e.target.value })
              }
              className={PROFILE_MODAL_INPUT_CLASS}
            />
          </div>

          <div className="sm:col-span-1">
            <label className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
              Your Role
            </label>
            <input
              type="text"
              maxLength={100}
              placeholder="e.g. Lead Designer"
              value={projectForm.role}
              onChange={(e) =>
                setProjectForm({ ...projectForm, role: e.target.value })
              }
              className={PROFILE_MODAL_INPUT_CLASS}
            />
          </div>

          <div className="sm:col-span-1">
            <label className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
              Year
            </label>
            <input
              type="text"
              maxLength={10}
              placeholder="e.g. 2025"
              value={projectForm.year}
              onChange={(e) =>
                setProjectForm({ ...projectForm, year: e.target.value })
              }
              className={PROFILE_MODAL_INPUT_CLASS}
            />
          </div>
        </div>

        <div>
          <label className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
            Description <span className="text-status-error">*</span>
          </label>
          <textarea
            rows={3}
            required
            maxLength={500}
            placeholder="What problem did you solve, how was it built, and what made it stand out?"
            value={projectForm.description}
            onChange={(e) =>
              setProjectForm({ ...projectForm, description: e.target.value })
            }
            className={`${PROFILE_MODAL_INPUT_CLASS} min-h-[80px] resize-none leading-relaxed`}
          />
          <div className="mt-1 text-right text-2xs tabular-nums text-text-muted">
            {projectForm.description.length} / 500
          </div>
        </div>

        <div>
          <label className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
            Measurable Impact{" "}
            <span className="font-normal normal-case">(Optional)</span>
          </label>
          <input
            type="text"
            maxLength={200}
            placeholder="e.g. Used by 60+ engineers · 42% faster sprint delivery"
            value={projectForm.impact}
            onChange={(e) =>
              setProjectForm({ ...projectForm, impact: e.target.value })
            }
            className={PROFILE_MODAL_INPUT_CLASS}
          />
        </div>

        <ProjectTagsField
          tags={projectForm.tags}
          newTagInput={projectForm.newTagInput}
          onNewTagInputChange={(val) =>
            setProjectForm({ ...projectForm, newTagInput: val })
          }
          onAddTag={addProjectTag}
          onRemoveTag={(tag) =>
            setProjectForm((prev) => ({
              ...prev,
              tags: prev.tags.filter((t) => t !== tag),
            }))
          }
        />

        <label className="inline-flex cursor-pointer items-center gap-2.5 pt-1 text-xs font-medium text-text-primary select-none">
          <Checkbox
            checked={projectForm.isFeatured}
            onChange={(e) =>
              setProjectForm({ ...projectForm, isFeatured: e.target.checked })
            }
          />
          <span>Feature this project at the top of my profile</span>
        </label>
      </div>

      <ModalFooterActions
        isSaving={isSaving || isUploadingThumb}
        canSubmit={canSubmit}
        submitLabel={projectForm.id ? "Update Project" : "Save Project"}
        onCancel={onClose}
        onDelete={projectForm.id ? handleDeleteClick : undefined}
      />
    </form>
  );
}

export default function ProjectModal(props: ProjectModalProps) {
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingThumb, setIsUploadingThumb] = useState(false);

  return (
    <Modal
      isOpen={props.isOpen}
      onClose={() => {
        if (!isSaving && !isUploadingThumb) props.onClose();
      }}
      maxWidth="lg"
      variant="auto"
      headerClassName="px-5 py-3.5 border-b border-border-subtle"
      bodyClassName="p-0 overflow-hidden"
      title={props.editingProject ? "Edit Project" : "Add Project"}
      description="Showcase a product, case study, or design engineering build with impact and links."
    >
      <ProjectModalForm
        editingProject={props.editingProject}
        projects={props.projects}
        featuredProjectId={props.featuredProjectId}
        isSaving={isSaving}
        isUploadingThumb={isUploadingThumb}
        onSavingChange={setIsSaving}
        onUploadingThumbChange={setIsUploadingThumb}
        onClose={props.onClose}
        onSaved={props.onSaved}
        onDelete={props.onDelete}
      />
    </Modal>
  );
}
