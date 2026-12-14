"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { RiCheckLine, RiLoader4Line } from "react-icons/ri";
import toast from "react-hot-toast";
import type { CandidateProfile } from "@/context/AuthContext";
import { createClient } from "@/lib/supabase/client";
import {
  normalizeUsername,
  suggestUsernameFromName,
  validateUsername,
} from "@/lib/validation/username";
import Modal from "@/app/components/Modal";
import { ModalFooterActions } from "./profile-modal-helpers";

interface UsernameModalProps {
  isOpen: boolean;
  profile: CandidateProfile | null;
  user: User;
  onClose: () => void;
  onSaved: () => Promise<void>;
}

function UsernameModalForm({
  profile,
  user,
  isSaving,
  onSavingChange,
  onClose,
  onSaved,
}: Omit<UsernameModalProps, "isOpen"> & {
  isSaving: boolean;
  onSavingChange: (saving: boolean) => void;
}) {
  const router = useRouter();
  const [usernameInput, setUsernameInput] = useState(() => {
    const currentCheck = validateUsername(profile?.username);
    return currentCheck.valid
      ? currentCheck.normalized
      : suggestUsernameFromName(
          profile?.full_name ||
            (user.user_metadata?.full_name as string | undefined) ||
            (user.user_metadata?.name as string | undefined),
          user.email
        );
  });
  const [remoteUsernameCheck, setRemoteUsernameCheck] = useState<{
    slug: string;
    available: boolean;
    reason?: string;
  } | null>(null);

  const usernameValidation = useMemo(
    () => validateUsername(usernameInput),
    [usernameInput]
  );

  const currentProfileUsername = useMemo(() => {
    const check = validateUsername(profile?.username);
    return check.valid ? check.normalized : null;
  }, [profile?.username]);

  const isOwnCurrentUsername =
    currentProfileUsername !== null &&
    usernameValidation.valid &&
    usernameValidation.normalized === currentProfileUsername;

  const { usernameStatus, usernameHint } = useMemo(() => {
    if (!usernameValidation.valid) {
      return {
        usernameStatus: "unavailable" as const,
        usernameHint: usernameValidation.error || "Invalid username.",
      };
    }
    if (isOwnCurrentUsername) {
      return {
        usernameStatus: "available" as const,
        usernameHint: "This is your current profile URL.",
      };
    }
    if (remoteUsernameCheck?.slug === usernameValidation.normalized) {
      return remoteUsernameCheck.available
        ? {
            usernameStatus: "available" as const,
            usernameHint: `zenoway.online/in/${remoteUsernameCheck.slug} is available!`,
          }
        : {
            usernameStatus: "unavailable" as const,
            usernameHint:
              remoteUsernameCheck.reason || "This username is unavailable.",
          };
    }
    return {
      usernameStatus: "checking" as const,
      usernameHint: "Checking availability...",
    };
  }, [usernameValidation, isOwnCurrentUsername, remoteUsernameCheck]);

  useEffect(() => {
    if (!usernameValidation.valid || isOwnCurrentUsername) {
      return;
    }

    const slug = usernameValidation.normalized;
    let cancelled = false;

    const timer = setTimeout(async () => {
      try {
        const supabase = createClient();
        const {
          data: { session },
        } = await supabase.auth.getSession();

        const res = await fetch(
          `/api/profile/username?username=${encodeURIComponent(slug)}`,
          {
            headers: session?.access_token
              ? { Authorization: `Bearer ${session.access_token}` }
              : undefined,
          }
        );
        const data = await res.json().catch(() => null);
        if (cancelled) return;

        setRemoteUsernameCheck({
          slug,
          available: Boolean(res.ok && data?.available),
          reason: data?.reason || "This username is unavailable.",
        });
      } catch {
        if (!cancelled) {
          setRemoteUsernameCheck(null);
        }
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [usernameValidation, isOwnCurrentUsername]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;

    const validation = validateUsername(usernameInput);
    if (!validation.valid) {
      toast.error(validation.error || "Please enter a valid username.");
      return;
    }

    onSavingChange(true);
    try {
      const supabase = createClient();
      const {
        data: { session },
      } = await supabase.auth.getSession();

      const res = await fetch("/api/profile/username", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(session?.access_token
            ? { Authorization: `Bearer ${session.access_token}` }
            : {}),
        },
        body: JSON.stringify({ username: validation.normalized }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "Unable to save custom URL.");
      }

      await onSaved();
      toast.success(`Profile URL saved: /in/${validation.normalized}`);
      onClose();
      router.replace(`/in/${validation.normalized}`);
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Failed to save custom URL."
      );
    } finally {
      onSavingChange(false);
    }
  };

  const canSubmit =
    !isSaving &&
    usernameStatus !== "checking" &&
    usernameStatus !== "unavailable" &&
    usernameValidation.valid;

  return (
    <form onSubmit={handleSubmit} className="flex flex-col">
      <div className="p-5 sm:p-6 space-y-4">
        <div>
          <label
            htmlFor="custom-username-input"
            className="block text-2xs font-semibold uppercase tracking-wider text-text-muted mb-1.5"
          >
            Profile Handle
          </label>
          <div className="flex h-9 items-center overflow-hidden rounded-control bg-surface-base focus-within:border-brand transition">
            <span className="shrink-0 border-r border-border-subtle bg-surface-subtle px-2.5 py-2 text-xs font-medium text-text-muted select-none">
              zenoway.online/in/
            </span>
            <input
              id="custom-username-input"
              type="text"
              autoFocus
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              maxLength={30}
              placeholder="your-name"
              value={usernameInput}
              onChange={(e) =>
                setUsernameInput(normalizeUsername(e.target.value))
              }
              className="h-full min-w-0 flex-1 bg-transparent px-2.5 text-xs font-medium text-text-primary placeholder:text-text-muted focus:outline-none"
            />
          </div>

          {usernameHint && (
            <p
              className={`mt-1.5 flex items-center gap-1.5 text-2xs font-medium ${
                usernameStatus === "available"
                  ? "text-status-success"
                  : usernameStatus === "unavailable"
                    ? "text-status-error"
                    : "text-text-muted"
              }`}
            >
              {usernameStatus === "checking" && (
                <RiLoader4Line size={12} className="animate-spin shrink-0" />
              )}
              {usernameStatus === "available" && (
                <RiCheckLine size={12} className="shrink-0" />
              )}
              <span>{usernameHint}</span>
            </p>
          )}

          <p className="mt-2 text-2xs leading-relaxed text-text-muted">
            Use 3–30 lowercase letters, numbers, or single hyphens. Changing your handle updates your share link immediately.
          </p>
        </div>
      </div>

      <ModalFooterActions
        isSaving={isSaving}
        canSubmit={canSubmit}
        submitLabel="Save URL"
        onCancel={onClose}
      />
    </form>
  );
}

export default function UsernameModal(props: UsernameModalProps) {
  const [isSaving, setIsSaving] = useState(false);

  return (
    <Modal
      isOpen={props.isOpen}
      onClose={() => {
        if (!isSaving) props.onClose();
      }}
      maxWidth="sm"
      variant="auto"
      headerClassName="px-5 py-4 border-b border-border-subtle"
      bodyClassName="p-0 overflow-hidden"
      title="Custom Profile URL"
      description="Choose a clean, memorable LinkedIn-style handle for your Zenoway profile."
    >
      <UsernameModalForm
        profile={props.profile}
        user={props.user}
        isSaving={isSaving}
        onSavingChange={setIsSaving}
        onClose={props.onClose}
        onSaved={props.onSaved}
      />
    </Modal>
  );
}
