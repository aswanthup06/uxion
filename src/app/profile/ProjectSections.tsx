"use client";

import { useState } from "react";
import Image from "next/image";
import {
  RiAddLine,
  RiArrowRightUpLine,
  RiDeleteBin6Fill,
  RiEyeFill,
  RiLayoutGridFill,
  RiPencilFill,
  RiStarLine,
} from "react-icons/ri";
import type { CandidateProject } from "@/context/AuthContext";
import Modal from "@/app/components/Modal";
import { normalizeHttpUrl } from "@/lib/validation/url";
import {
  isNextImageSupportedUrl,
  sanitizeProjectThumbnailUrl,
} from "./profile-view-helpers";

function SectionHeading({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-text-muted">
      {children}
    </h2>
  );
}

function formatProjectMeta(project: CandidateProject): string {
  return [project.category, project.role, project.year]
    .map((v) => v?.trim())
    .filter(Boolean)
    .join(" · ");
}

function getProjectLinkLabels(url: string): { short: string; action: string } {
  try {
    const host = new URL(url).hostname.toLowerCase().replace(/^www\./, "");
    if (
      host === "behance.net" ||
      host.endsWith(".behance.net") ||
      host === "dribbble.com" ||
      host === "medium.com" ||
      host.endsWith(".medium.com") ||
      host === "notion.so" ||
      host.endsWith(".notion.site")
    ) {
      return { short: "Case Study", action: "View Case Study" };
    }
    if (host === "figma.com" || host.endsWith(".figma.com")) {
      return { short: "Figma", action: "View Figma" };
    }
    if (host === "github.com" || host === "gitlab.com") {
      return { short: "Code", action: "View Code" };
    }
    if (
      host === "youtube.com" ||
      host === "youtu.be" ||
      host === "loom.com" ||
      host === "vimeo.com"
    ) {
      return { short: "Demo", action: "Watch Demo" };
    }
  } catch {
    // fallback below
  }
  return { short: "Live", action: "Live Demo" };
}

function ProjectThumbnail({
  project,
  size = "md",
  onPreview,
}: {
  project: CandidateProject;
  size?: "lg" | "md";
  onPreview: (project: CandidateProject) => void;
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const safeThumb = sanitizeProjectThumbnailUrl(project.thumbnail_url);
  const imgError = Boolean(safeThumb && failedUrl === safeThumb);

  return (
    <button
      type="button"
      onClick={() => onPreview(project)}
      className="relative aspect-[16/10] w-full cursor-pointer overflow-hidden rounded-control bg-surface-subtle text-left ring-1 ring-black/[0.08] dark:ring-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
      aria-label={`Preview ${project.title}`}
    >
      {safeThumb && !imgError ? (
        isNextImageSupportedUrl(safeThumb) ? (
          <Image
            src={safeThumb}
            alt={`${project.title} thumbnail`}
            fill
            sizes="(max-width: 640px) 100vw, 400px"
            unoptimized
            onError={() => setFailedUrl(safeThumb)}
            className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={safeThumb}
            alt={`${project.title} thumbnail`}
            onError={() => setFailedUrl(safeThumb)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        )
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-brand-soft/60 via-surface-card to-surface-subtle p-4 text-center">
          <span
            className={`grid place-items-center rounded-control bg-surface-base/80 text-brand shadow-subtle ${
              size === "lg" ? "h-10 w-10" : "h-8 w-8"
            }`}
          >
            <RiLayoutGridFill size={size === "lg" ? 18 : 15} />
          </span>
          <span className="line-clamp-1 max-w-[90%] text-2xs font-semibold text-text-secondary">
            {project.category || project.title}
          </span>
        </div>
      )}

      <span className="pointer-events-none absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-pill bg-black/75 px-2 py-0.5 text-3xs font-semibold text-white opacity-90 backdrop-blur-sm transition-opacity sm:opacity-0 sm:group-hover:opacity-100">
        <RiEyeFill size={10} />
        Preview
      </span>
    </button>
  );
}

interface FeaturedProjectSectionProps {
  project: CandidateProject;
  onPreview: (project: CandidateProject) => void;
  editable?: boolean;
  isSaving?: boolean;
  onEdit?: (project: CandidateProject) => void;
  onDelete?: (id: string) => void;
  onAddNew?: () => void;
}

export function FeaturedProjectSection({
  project,
  onPreview,
  editable = false,
  isSaving = false,
  onEdit,
  onDelete,
  onAddNew,
}: FeaturedProjectSectionProps) {
  const safeDemoUrl = normalizeHttpUrl(project.demo_url);
  const metaLine = formatProjectMeta(project);

  return (
    <section className="space-y-3.5 pb-8 pt-2 sm:pb-10">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <SectionHeading>Featured project</SectionHeading>

        {editable && (
          <div className="flex items-center gap-2">
            {onAddNew && (
              <button
                type="button"
                onClick={onAddNew}
                className="text-xs font-semibold text-brand hover:underline cursor-pointer"
              >
                + Add project
              </button>
            )}
            {onEdit && (
              <button
                type="button"
                onClick={() => onEdit(project)}
                className="p-1 text-text-muted hover:text-brand cursor-pointer transition-colors"
                title="Edit featured project"
                aria-label={`Edit ${project.title}`}
              >
                <RiPencilFill size={13} />
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                disabled={isSaving}
                onClick={() => onDelete(project.id)}
                className="p-1 text-text-muted hover:text-status-error cursor-pointer transition-colors disabled:opacity-40"
                title="Delete featured project"
                aria-label={`Delete ${project.title}`}
              >
                <RiDeleteBin6Fill size={13} />
              </button>
            )}
          </div>
        )}
      </div>

      <article className="group grid gap-4 sm:grid-cols-[17rem_1fr] sm:items-start lg:gap-14">
        <ProjectThumbnail project={project} size="lg" onPreview={onPreview} />

        <div className="min-w-0 space-y-2.5">
          <div className="space-y-0.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="min-w-0 text-lg font-semibold leading-snug text-text-primary">
                <button
                  type="button"
                  onClick={() => onPreview(project)}
                  className="cursor-pointer text-left transition hover:text-brand"
                >
                  {project.title}
                </button>
              </h3>

              <div className="flex shrink-0 items-center gap-3.5">
                {safeDemoUrl && (
                  <a
                    href={safeDemoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-brand transition hover:text-brand-hover"
                  >
                    <span>{getProjectLinkLabels(safeDemoUrl).short}</span>
                    <RiArrowRightUpLine size={12} />
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => onPreview(project)}
                  className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-brand transition hover:text-brand-hover"
                >
                  <RiEyeFill size={12} />
                  <span>Details</span>
                </button>
              </div>
            </div>

            {metaLine && (
              <p className="text-xs text-text-muted">{metaLine}</p>
            )}
          </div>

          {project.description && (
            <p className="text-sm leading-relaxed text-text-secondary whitespace-pre-line">
              {project.description}
            </p>
          )}

          {project.impact && (
            <p className="text-xs font-semibold text-brand">{project.impact}</p>
          )}

          {project.tags && project.tags.length > 0 && (
            <p className="text-xs text-text-muted">{project.tags.join(" · ")}</p>
          )}
        </div>
      </article>
    </section>
  );
}

interface MoreProjectsSectionProps {
  totalProjectsCount: number;
  otherProjects: CandidateProject[];
  onPreview: (project: CandidateProject) => void;
  editable?: boolean;
  isSaving?: boolean;
  onAddNew?: () => void;
  onEdit?: (project: CandidateProject) => void;
  onDelete?: (id: string) => void;
  onSetFeatured?: (id: string) => void;
}

export function MoreProjectsSection({
  totalProjectsCount,
  otherProjects,
  onPreview,
  editable = false,
  isSaving = false,
  onAddNew,
  onEdit,
  onDelete,
  onSetFeatured,
}: MoreProjectsSectionProps) {
  // In read-only views, hide completely if there are no additional projects
  if (!editable && otherProjects.length === 0) {
    return null;
  }

  // Empty state when user has 0 projects in editor
  if (editable && totalProjectsCount === 0) {
    return (
      <section className="space-y-4">
        <SectionHeading>Projects</SectionHeading>

        <div className="rounded-control bg-surface-card p-5 text-center">
          <p className="text-xs text-text-muted">
            Showcase case studies, shipped products, or side projects. Your featured project appears right under your profile header.
          </p>
          {onAddNew && (
            <button
              type="button"
              onClick={onAddNew}
              className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-control bg-brand px-4 py-1.5 text-xs font-semibold text-text-inverse hover:bg-brand-hover"
            >
              <RiAddLine size={13} />
              <span>Add Project</span>
            </button>
          )}
        </div>
      </section>
    );
  }

  // User has 1 project (currently featured above) and wants to add more
  if (editable && otherProjects.length === 0) {
    return (
      <section className="space-y-3">
        <SectionHeading>More projects</SectionHeading>
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-control bg-surface-card px-4 py-3 text-xs">
          <span className="text-text-muted">
            Add more projects to list below and switch which one is featured at the top.
          </span>
          {onAddNew && (
            <button
              type="button"
              onClick={onAddNew}
              className="inline-flex cursor-pointer items-center gap-1 font-semibold text-brand hover:underline"
            >
              <RiAddLine size={13} />
              <span>Add another</span>
            </button>
          )}
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-6">
      <div className="flex items-baseline justify-between gap-2">
        <div className="flex items-baseline gap-2.5">
          <SectionHeading>More projects</SectionHeading>
          <span className="text-xs font-medium text-text-muted">
            {otherProjects.length} more
          </span>
        </div>

        {editable && onAddNew && (
          <button
            type="button"
            onClick={onAddNew}
            className="text-xs font-semibold text-brand hover:underline cursor-pointer"
          >
            + Add project
          </button>
        )}
      </div>

      <div className="space-y-8">
        {otherProjects.map((p) => {
          const safeDemoUrl = normalizeHttpUrl(p.demo_url);
          const metaLine = formatProjectMeta(p);

          return (
            <article key={p.id} className="group space-y-3">
              <div className="grid gap-4 sm:grid-cols-[12rem_1fr] sm:items-start">
                <ProjectThumbnail project={p} size="md" onPreview={onPreview} />

                <div className="min-w-0 space-y-2">
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="min-w-0 font-semibold text-text-primary">
                        <button
                          type="button"
                          onClick={() => onPreview(p)}
                          className="cursor-pointer text-left transition hover:text-brand"
                        >
                          {p.title}
                        </button>
                      </h3>

                      <div className="flex shrink-0 items-center gap-2.5">
                        {safeDemoUrl && (
                          <a
                            href={safeDemoUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex shrink-0 items-center gap-0.5 text-xs font-medium text-brand transition hover:text-brand-hover"
                          >
                            {getProjectLinkLabels(safeDemoUrl).short} <RiArrowRightUpLine size={12} />
                          </a>
                        )}

                        {editable && onSetFeatured && (
                          <button
                            type="button"
                            disabled={isSaving}
                            onClick={() => onSetFeatured(p.id)}
                            title="Set as featured project at top of profile"
                            className="inline-flex cursor-pointer items-center gap-1 rounded-pill bg-brand-soft px-2 py-0.5 text-2xs font-semibold text-brand transition-colors hover:bg-brand-soft-hover disabled:opacity-40"
                          >
                            <RiStarLine size={11} />
                            <span>Feature</span>
                          </button>
                        )}

                        {editable && onEdit && (
                          <button
                            type="button"
                            onClick={() => onEdit(p)}
                            className="p-1 text-text-muted hover:text-brand cursor-pointer transition-colors"
                            title="Edit project"
                            aria-label={`Edit ${p.title}`}
                          >
                            <RiPencilFill size={13} />
                          </button>
                        )}

                        {editable && onDelete && (
                          <button
                            type="button"
                            disabled={isSaving}
                            onClick={() => onDelete(p.id)}
                            className="p-1 text-text-muted hover:text-status-error cursor-pointer transition-colors disabled:opacity-40"
                            title="Delete project"
                            aria-label={`Delete ${p.title}`}
                          >
                            <RiDeleteBin6Fill size={13} />
                          </button>
                        )}
                      </div>
                    </div>

                    {metaLine && (
                      <p className="text-xs text-text-muted">{metaLine}</p>
                    )}
                  </div>

                  {p.impact && (
                    <p className="text-xs font-semibold text-brand">{p.impact}</p>
                  )}

                  {p.tags && p.tags.length > 0 && (
                    <p className="text-xs text-text-muted">{p.tags.join(" · ")}</p>
                  )}
                </div>
              </div>

              {p.description && (
                <p className="text-sm leading-relaxed text-text-secondary whitespace-pre-line">
                  {p.description}
                </p>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}

interface ProjectPreviewModalProps {
  project: CandidateProject | null;
  onClose: () => void;
  isFeatured?: boolean;
  onSetFeatured?: (id: string) => void;
  isSaving?: boolean;
}

export function ProjectPreviewModal({
  project,
  onClose,
  isFeatured = false,
  onSetFeatured,
  isSaving = false,
}: ProjectPreviewModalProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const safeThumb = project ? sanitizeProjectThumbnailUrl(project.thumbnail_url) : null;
  const imgError = Boolean(safeThumb && failedUrl === safeThumb);
  const safeDemoUrl = project ? normalizeHttpUrl(project.demo_url) : null;
  const metaLine = project ? formatProjectMeta(project) : undefined;

  return (
    <Modal
      isOpen={Boolean(project)}
      onClose={onClose}
      maxWidth="2xl"
      variant="auto"
      headerClassName="px-5 py-3.5 sm:px-6 sm:py-4"
      bodyClassName="px-5 pb-5 pt-3.5 sm:px-6 sm:pb-6 sm:pt-4"
      title={project?.title ?? ""}
      description={metaLine || undefined}
    >
      {project && (
        <div className="space-y-4">
          <div className="relative aspect-[16/10] w-full overflow-hidden rounded-card bg-surface-subtle ring-1 ring-black/[0.08] dark:ring-white/10">
            {safeThumb && !imgError ? (
              isNextImageSupportedUrl(safeThumb) ? (
                <Image
                  src={safeThumb}
                  alt={`${project.title} preview`}
                  fill
                  sizes="(max-width: 768px) 100vw, 640px"
                  unoptimized
                  onError={() => setFailedUrl(safeThumb)}
                  className="object-cover"
                />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={safeThumb}
                  alt={`${project.title} preview`}
                  onError={() => setFailedUrl(safeThumb)}
                  className="h-full w-full object-cover"
                />
              )
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-brand-soft/60 via-surface-card to-surface-subtle p-6 text-center">
                <span className="grid h-12 w-12 place-items-center rounded-control bg-surface-base/80 text-brand shadow-subtle">
                  <RiLayoutGridFill size={22} />
                </span>
                <p className="text-xs font-semibold text-text-secondary">
                  {project.category || project.title}
                </p>
              </div>
            )}
          </div>

          {project.description && (
            <p className="text-sm leading-relaxed text-text-secondary whitespace-pre-line">
              {project.description}
            </p>
          )}

          {project.impact && (
            <p className="text-xs font-semibold text-brand">{project.impact}</p>
          )}

          {project.tags && project.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {project.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-pill bg-surface-subtle px-2.5 py-1 text-2xs font-medium text-text-secondary"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle pt-4">
            <div>
              {onSetFeatured && !isFeatured && (
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => onSetFeatured(project.id)}
                  className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-control bg-brand-soft px-3.5 text-xs font-semibold text-brand transition hover:bg-brand-soft/80 disabled:opacity-50"
                >
                  <RiStarLine size={13} />
                  <span>Set as Featured</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="inline-flex h-9 cursor-pointer items-center justify-center rounded-control bg-surface-base px-4 text-xs font-semibold text-text-secondary transition hover:bg-surface-subtle"
              >
                Close
              </button>
              {safeDemoUrl && (
                <a
                  href={safeDemoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-control bg-brand px-4 text-xs font-semibold text-text-inverse transition hover:bg-brand-hover"
                >
                  <span>{getProjectLinkLabels(safeDemoUrl).action}</span>
                  <RiArrowRightUpLine size={13} />
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
