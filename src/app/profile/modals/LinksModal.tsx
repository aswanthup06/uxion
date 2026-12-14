"use client";

import { useMemo, useState } from "react";
import type { User } from "@supabase/supabase-js";
import {
  RiBehanceFill,
  RiDeleteBin6Fill,
  RiGithubFill,
  RiGlobalFill,
  RiLink,
  RiLinkedinBoxFill,
} from "react-icons/ri";
import toast from "react-hot-toast";
import type {
  CandidateCustomLink,
  CandidateProfile,
} from "@/context/AuthContext";
import { normalizeHttpUrl } from "@/lib/validation/url";
import Modal from "@/app/components/Modal";
import { detectLinkPlatform, LinkPlatformIcon } from "../LinkPlatformIcon";
import {
  ModalFooterActions,
  PROFILE_MODAL_INPUT_CLASS,
  saveProfilePatch,
} from "./profile-modal-helpers";

const MAX_CUSTOM_LINKS = 5;

interface LinksFormState {
  portfolioUrl: string;
  linkedinUrl: string;
  githubUrl: string;
  behanceUrl: string;
}

interface LinksModalProps {
  isOpen: boolean;
  profile: CandidateProfile | null;
  user: User;
  onClose: () => void;
  onSaved: () => Promise<void>;
}

function buildInitialLinks(
  profile: CandidateProfile | null,
  user: User
): LinksFormState {
  return {
    portfolioUrl: profile?.portfolio_url || "",
    linkedinUrl: profile?.linkedin_url || "",
    githubUrl: profile?.github_url || "",
    behanceUrl:
      profile?.behance_url ||
      (typeof user.user_metadata?.behance_url === "string"
        ? user.user_metadata.behance_url
        : ""),
  };
}

function LinksModalForm({
  profile,
  user,
  isSaving,
  onSavingChange,
  onClose,
  onSaved,
}: Omit<LinksModalProps, "isOpen"> & {
  isSaving: boolean;
  onSavingChange: (saving: boolean) => void;
}) {
  const [initialForm] = useState<LinksFormState>(() =>
    buildInitialLinks(profile, user)
  );
  const [form, setForm] = useState<LinksFormState>(initialForm);

  const [initialCustomLinks] = useState<CandidateCustomLink[]>(() =>
    Array.isArray(profile?.custom_links) && profile.custom_links.length > 0
      ? profile.custom_links
      : Array.isArray(user.user_metadata?.custom_links)
        ? (user.user_metadata.custom_links as CandidateCustomLink[])
        : []
  );
  const [customLinksList, setCustomLinksList] =
    useState<CandidateCustomLink[]>(initialCustomLinks);

  const hasCustomLinksChanged = useMemo(() => {
    if (customLinksList.length !== initialCustomLinks.length) return true;
    return customLinksList.some(
      (item, idx) =>
        item.label.trim() !== (initialCustomLinks[idx]?.label || "").trim() ||
        item.url.trim() !== (initialCustomLinks[idx]?.url || "").trim()
    );
  }, [customLinksList, initialCustomLinks]);

  const hasLinksChanged =
    form.portfolioUrl.trim() !== initialForm.portfolioUrl.trim() ||
    form.linkedinUrl.trim() !== initialForm.linkedinUrl.trim() ||
    form.githubUrl.trim() !== initialForm.githubUrl.trim() ||
    form.behanceUrl.trim() !== initialForm.behanceUrl.trim() ||
    hasCustomLinksChanged;

  const isLinksValid =
    initialForm.portfolioUrl.trim().length > 0 ||
    initialForm.linkedinUrl.trim().length > 0 ||
    initialForm.githubUrl.trim().length > 0 ||
    initialForm.behanceUrl.trim().length > 0 ||
    initialCustomLinks.length > 0
      ? true
      : form.portfolioUrl.trim().length > 0 ||
        form.linkedinUrl.trim().length > 0 ||
        form.githubUrl.trim().length > 0 ||
        form.behanceUrl.trim().length > 0 ||
        customLinksList.some((l) => l.url.trim().length > 0);

  const canSave = hasLinksChanged && isLinksValid && !isSaving;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSave) return;

    const checks: Array<[string, string]> = [
      [form.portfolioUrl, "Portfolio"],
      [form.linkedinUrl, "LinkedIn"],
      [form.githubUrl, "GitHub"],
      [form.behanceUrl, "Behance"],
    ];
    const normalized: Array<string | null> = [];
    for (const [raw, label] of checks) {
      const trimmed = raw.trim();
      const safe = trimmed ? normalizeHttpUrl(trimmed) : null;
      if (trimmed && !safe) {
        toast.error(`Please enter a valid http/https ${label} URL.`);
        return;
      }
      normalized.push(safe);
    }

    const sanitizedCustomLinks: CandidateCustomLink[] = [];
    for (let i = 0; i < customLinksList.length; i++) {
      const item = customLinksList[i];
      const rawUrl = item.url.trim();
      const rawLabel = item.label.trim();
      if (!rawUrl && !rawLabel) continue;
      const safeUrl = normalizeHttpUrl(rawUrl, 300);
      if (!safeUrl) {
        toast.error(
          `Please enter a valid http/https URL for custom link #${i + 1}.`
        );
        return;
      }
      const detected = detectLinkPlatform(safeUrl);
      sanitizedCustomLinks.push({
        id: item.id || `link_${i}_${Date.now()}`,
        label: (rawLabel || detected.defaultLabel).slice(0, 40),
        url: safeUrl,
      });
    }

    onSavingChange(true);
    try {
      await saveProfilePatch({
        portfolio_url: normalized[0],
        linkedin_url: normalized[1],
        github_url: normalized[2],
        behance_url: normalized[3],
        custom_links: sanitizedCustomLinks,
      });
      await onSaved();
      toast.success("Profile updated successfully!");
      onClose();
    } catch (err: unknown) {
      console.error("Links save error:", err);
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
          <label className="flex items-center gap-1.5 text-2xs font-semibold uppercase tracking-wider text-text-muted">
            <RiGlobalFill size={12} />
            <span>Portfolio Website</span>
          </label>
          <input
            type="url"
            maxLength={300}
            placeholder="https://yourportfolio.design"
            value={form.portfolioUrl}
            onChange={(e) => setForm({ ...form, portfolioUrl: e.target.value })}
            className={PROFILE_MODAL_INPUT_CLASS}
          />
        </div>

        <div>
          <label className="flex items-center gap-1.5 text-2xs font-semibold uppercase tracking-wider text-text-muted">
            <RiLinkedinBoxFill size={12} />
            <span>LinkedIn Profile</span>
          </label>
          <input
            type="url"
            maxLength={300}
            placeholder="https://linkedin.com/in/username"
            value={form.linkedinUrl}
            onChange={(e) => setForm({ ...form, linkedinUrl: e.target.value })}
            className={PROFILE_MODAL_INPUT_CLASS}
          />
        </div>

        <div>
          <label className="flex items-center gap-1.5 text-2xs font-semibold uppercase tracking-wider text-text-muted">
            <RiGithubFill size={12} />
            <span>GitHub Profile</span>
          </label>
          <input
            type="url"
            maxLength={300}
            placeholder="https://github.com/username"
            value={form.githubUrl}
            onChange={(e) => setForm({ ...form, githubUrl: e.target.value })}
            className={PROFILE_MODAL_INPUT_CLASS}
          />
        </div>

        <div>
          <label className="flex items-center gap-1.5 text-2xs font-semibold uppercase tracking-wider text-text-muted">
            <RiBehanceFill size={12} />
            <span>Behance Profile</span>
          </label>
          <input
            type="url"
            maxLength={300}
            placeholder="https://behance.net/username"
            value={form.behanceUrl}
            onChange={(e) => setForm({ ...form, behanceUrl: e.target.value })}
            className={PROFILE_MODAL_INPUT_CLASS}
          />
        </div>

        <div className="space-y-2.5 border-t border-border-subtle pt-4">
          <div className="flex items-center justify-between gap-2">
            <label className="text-2xs font-semibold uppercase tracking-wider text-text-muted">
              Other Links (Behance, Dribbble, X, etc.)
            </label>
            {customLinksList.length < MAX_CUSTOM_LINKS && (
              <button
                type="button"
                onClick={() =>
                  setCustomLinksList((prev) => [
                    ...prev,
                    {
                      id: `link_${Date.now()}_${prev.length}`,
                      label: "",
                      url: "",
                    },
                  ])
                }
                className="inline-flex cursor-pointer items-center gap-1 text-2xs font-semibold text-brand hover:underline"
              >
                <RiLink size={12} />
                <span>Add link</span>
              </button>
            )}
          </div>

          {customLinksList.length === 0 ? (
            <p className="text-2xs text-text-muted">
              Add up to {MAX_CUSTOM_LINKS} extra links — platform icons are detected automatically from the URL.
            </p>
          ) : (
            <div className="space-y-2.5">
              {customLinksList.map((item, idx) => (
                <div key={item.id || idx} className="flex items-center gap-2">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-control bg-surface-subtle text-brand">
                    <LinkPlatformIcon url={item.url} size={14} />
                  </span>
                  <input
                    type="url"
                    maxLength={300}
                    placeholder="https://dribbble.com/username"
                    value={item.url}
                    onChange={(e) => {
                      const nextUrl = e.target.value;
                      setCustomLinksList((prev) =>
                        prev.map((row, rIdx) => {
                          if (rIdx !== idx) return row;
                          const prevAuto = row.url.trim()
                            ? detectLinkPlatform(row.url).defaultLabel
                            : "";
                          const isAutoOrEmpty =
                            !row.label.trim() ||
                            row.label.trim() === prevAuto;
                          const nextLabel = nextUrl.trim()
                            ? isAutoOrEmpty
                              ? detectLinkPlatform(nextUrl).defaultLabel
                              : row.label
                            : isAutoOrEmpty
                              ? ""
                              : row.label;
                          return { ...row, url: nextUrl, label: nextLabel };
                        })
                      );
                    }}
                    className="h-9 min-w-0 flex-1 rounded-control bg-surface-base px-3 text-xs text-text-primary placeholder:text-text-muted focus:border-brand focus:outline-none transition"
                  />
                  <input
                    type="text"
                    maxLength={40}
                    placeholder="Label (auto)"
                    value={item.label}
                    onChange={(e) =>
                      setCustomLinksList((prev) =>
                        prev.map((row, rIdx) =>
                          rIdx === idx
                            ? { ...row, label: e.target.value }
                            : row
                        )
                      )
                    }
                    className="h-9 w-28 shrink-0 rounded-control bg-surface-base px-2.5 text-xs text-text-primary placeholder:text-text-muted focus:border-brand focus:outline-none transition"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setCustomLinksList((prev) =>
                        prev.filter((_, rIdx) => rIdx !== idx)
                      )
                    }
                    aria-label={`Remove link ${idx + 1}`}
                    className="flex h-9 w-8 shrink-0 cursor-pointer items-center justify-center rounded-control text-text-muted transition hover:bg-status-error/10 hover:text-status-error"
                  >
                    <RiDeleteBin6Fill size={13} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <ModalFooterActions
        isSaving={isSaving}
        canSubmit={canSave}
        submitLabel="Save Links"
        onCancel={onClose}
      />
    </form>
  );
}

export default function LinksModal(props: LinksModalProps) {
  const [isSaving, setIsSaving] = useState(false);

  return (
    <Modal
      isOpen={props.isOpen}
      onClose={() => {
        if (!isSaving) props.onClose();
      }}
      maxWidth="md"
      variant="auto"
      headerClassName="px-5 py-4 border-b border-border-subtle"
      bodyClassName="p-0 overflow-hidden"
      title="Online Links & Portfolios"
      description="Connect your public portfolio, GitHub, and professional profiles."
    >
      <LinksModalForm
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
