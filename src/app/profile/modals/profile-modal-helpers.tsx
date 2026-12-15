"use client";

import type { ReactNode } from "react";
import { RiDeleteBin6Fill, RiLoader4Line } from "react-icons/ri";
import type { ProfileVisibilityMode } from "@/context/AuthContext";
import { createClient } from "@/lib/supabase/client";

export type ProfileModalType =
  | "quick-setup"
  | "basics"
  | "preferences"
  | "bio"
  | "experience"
  | "education"
  | "project"
  | "skills"
  | "links"
  | "resume"
  | "username"
  | null;

export const PROFILE_MODAL_INPUT_CLASS =
  "mt-1 min-h-9 w-full rounded-control bg-surface-base px-3 py-2 text-xs text-text-primary placeholder:text-text-muted focus:border-brand focus:outline-none";

export async function saveProfilePatch(
  payload: Record<string, unknown>,
  fallbackError = "Failed to update profile"
): Promise<void> {
  const res = await fetch("/api/profile", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const result = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(result.error || fallbackError);
  }
}

export async function updateProfileVisibilityApi(
  nextVisibility: ProfileVisibilityMode
): Promise<void> {
  const supabase = createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();

  const res = await fetch("/api/profile/visibility", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(session?.access_token
        ? { Authorization: `Bearer ${session.access_token}` }
        : {}),
    },
    body: JSON.stringify({ visibility: nextVisibility }),
  });

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(data?.error || "Unable to update profile visibility.");
  }
}

export async function uploadCroppedAvatarFile(file: File): Promise<void> {
  const formData = new FormData();
  formData.append("avatar", file);

  const res = await fetch("/api/profile/avatar", {
    method: "POST",
    body: formData,
  });

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(data?.error || "Failed to upload avatar");
  }
}

interface ModalFooterActionsProps {
  isSaving: boolean;
  canSubmit: boolean;
  submitLabel: string;
  onCancel: () => void;
  onDelete?: () => void;
  deleteLabel?: string;
  cancelLabel?: string;
  extraLeft?: ReactNode;
}

export function ModalFooterActions({
  isSaving,
  canSubmit,
  submitLabel,
  onCancel,
  onDelete,
  deleteLabel = "Delete",
  cancelLabel = "Cancel",
  extraLeft,
}: ModalFooterActionsProps) {
  return (
    <div
      className={`flex shrink-0 items-center ${
        onDelete || extraLeft ? "justify-between" : "justify-end"
      } gap-2.5 bg-surface-card px-5 py-3 sm:px-6`}
    >
      {(onDelete || extraLeft) && (
        <div>
          {onDelete ? (
            <button
              type="button"
              disabled={isSaving}
              onClick={onDelete}
              className="inline-flex h-8.5 cursor-pointer items-center gap-1.5 rounded-control px-3 text-xs font-semibold text-status-error transition hover:bg-status-error/10 disabled:opacity-50"
            >
              <RiDeleteBin6Fill size={13} />
              <span>{deleteLabel}</span>
            </button>
          ) : (
            extraLeft
          )}
        </div>
      )}

      <div className="flex items-center gap-2.5">
        <button
          type="button"
          disabled={isSaving}
          onClick={onCancel}
          className="h-8.5 cursor-pointer rounded-control bg-surface-subtle px-4 text-xs font-semibold text-text-primary transition-colors hover:bg-brand-soft hover:text-brand disabled:opacity-50"
        >
          {cancelLabel}
        </button>
        <button
          type="submit"
          disabled={!canSubmit || isSaving}
          className="inline-flex h-8.5 cursor-pointer items-center justify-center gap-2 rounded-control bg-brand px-5 text-xs font-semibold text-text-inverse shadow-subtle transition hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-brand"
        >
          {isSaving ? (
            <>
              <RiLoader4Line size={13} className="animate-spin" />
              <span>Saving...</span>
            </>
          ) : (
            <span>{submitLabel}</span>
          )}
        </button>
      </div>
    </div>
  );
}
