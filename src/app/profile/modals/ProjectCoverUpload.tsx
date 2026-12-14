"use client";

import { useRef } from "react";
import { RiImageAddFill, RiLoader4Line } from "react-icons/ri";
import toast from "react-hot-toast";
import { createClient } from "@/lib/supabase/client";
import {
  compressProjectThumbnail,
  isSupportedImageFile,
} from "@/lib/image-compression";

interface ProjectCoverUploadProps {
  draftId: string;
  thumbnailUrl: string;
  failedThumbPreviewUrl: string | null;
  isUploading: boolean;
  onUploadingChange: (loading: boolean) => void;
  onUploaded: (url: string) => void;
  onRemove: () => void;
  onPreviewError: (url: string) => void;
}

export default function ProjectCoverUpload({
  draftId,
  thumbnailUrl,
  failedThumbPreviewUrl,
  isUploading,
  onUploadingChange,
  onUploaded,
  onRemove,
  onPreviewError,
}: ProjectCoverUploadProps) {
  const thumbInputRef = useRef<HTMLInputElement>(null);

  const handleThumbnailSelect = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!isSupportedImageFile(file)) {
      toast.error("Please choose a valid PNG, JPG, or WebP image.");
      return;
    }

    onUploadingChange(true);
    try {
      const compressed = await compressProjectThumbnail(file);
      URL.revokeObjectURL(compressed.previewUrl);

      const supabase = createClient();
      const {
        data: { session },
      } = await supabase.auth.getSession();

      const fd = new FormData();
      fd.append("thumbnail", compressed.file);
      fd.append("projectId", draftId || `proj_${Date.now()}`);

      const res = await fetch("/api/profile/project-thumbnail", {
        method: "POST",
        headers: session?.access_token
          ? { Authorization: `Bearer ${session.access_token}` }
          : undefined,
        body: fd,
      });

      const data = await res.json();
      if (!res.ok || !data?.url) {
        throw new Error(data?.error || "Failed to upload project thumbnail");
      }

      onUploaded(data.url);
      toast.success("Cover image uploaded!");
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to upload project image";
      toast.error(msg);
    } finally {
      onUploadingChange(false);
    }
  };

  return (
    <div className="space-y-2">
      <input
        ref={thumbInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/avif"
        className="hidden"
        onChange={handleThumbnailSelect}
        disabled={isUploading}
      />

      <label className="block text-2xs font-semibold uppercase tracking-wider text-text-muted">
        Cover Image (16:10) <span className="text-status-error">*</span>
      </label>

      {thumbnailUrl ? (
        <div className="space-y-2">
          {failedThumbPreviewUrl === thumbnailUrl.trim() ? (
            <div className="rounded-control bg-status-error-bg px-3 py-2.5 text-2xs leading-relaxed text-status-error">
              The existing cover image could not be loaded. Please click{" "}
              <strong>Replace image</strong> below to upload a screenshot.
            </div>
          ) : (
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-control bg-surface-subtle ring-1 ring-black/[0.08] dark:ring-white/10">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={thumbnailUrl}
                alt="Project cover preview"
                onError={() => onPreviewError(thumbnailUrl.trim())}
                className="h-full w-full object-cover"
              />
            </div>
          )}
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              disabled={isUploading}
              onClick={() => thumbInputRef.current?.click()}
              className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-brand hover:underline disabled:opacity-50"
            >
              <RiImageAddFill size={13} />
              <span>{isUploading ? "Uploading..." : "Replace image"}</span>
            </button>
            <button
              type="button"
              disabled={isUploading}
              onClick={onRemove}
              className="text-xs font-medium text-text-muted hover:text-status-error cursor-pointer"
            >
              Remove
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          disabled={isUploading}
          onClick={() => thumbInputRef.current?.click()}
          className="flex w-full cursor-pointer flex-col items-center justify-center gap-1.5 rounded-control border border-dashed border-transparent bg-surface-base px-4 py-5 text-center transition hover:border-brand hover:bg-brand-soft/20 disabled:opacity-50"
        >
          {isUploading ? (
            <>
              <RiLoader4Line size={20} className="animate-spin text-brand" />
              <span className="text-xs font-medium text-text-secondary">
                Optimizing & uploading cover...
              </span>
            </>
          ) : (
            <>
              <RiImageAddFill size={20} className="text-brand" />
              <span className="text-xs font-semibold text-text-primary">
                Upload 16:10 cover image
              </span>
              <span className="text-2xs text-text-muted">
                PNG, JPG, or WebP · Automatically cropped & compressed
              </span>
            </>
          )}
        </button>
      )}
    </div>
  );
}
