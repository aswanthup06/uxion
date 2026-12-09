"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import useSWR from "swr";
import {
  RiAlertFill,
  RiArrowDownSLine,
  RiCheckLine,
  RiComputerFill,
  RiDeleteBin6Fill,
  RiEyeFill,
  RiEyeOffFill,
  RiLoader4Line,
  RiMoonFill,
  RiPaletteFill,
  RiShieldCheckFill,
  RiSunFill,
  RiWallet3Fill,
} from "react-icons/ri";
import toast from "react-hot-toast";
import {
  resolveProfileVisibility,
  useAuth,
  type ProfileVisibilityMode,
} from "@/context/AuthContext";
import Modal from "@/app/components/Modal";
import { Button } from "@/app/components/Button";
import SiteFooter from "@/app/components/home/SiteFooter";
import { createClient } from "@/lib/supabase/client";
import { getPublicProfilePath } from "@/lib/validation/username";
import {
  USER_SWR_KEYS,
  USER_SWR_OPTIONS,
  clearUserSwrCache,
  revalidateUserReferral,
  userFetcher,
} from "@/lib/swr/user";

export default function SettingsPage() {
  const router = useRouter();
  const { user, profile, isLoading: authLoading, signOut, refreshProfile } = useAuth();
  const { theme, setTheme } = useTheme();

  // Settings states
  const [mounted, setMounted] = useState(false);
  const [upiId, setUpiId] = useState("");
  const [isSavingUpi, setIsSavingUpi] = useState(false);
  const [isTogglingVisibility, setIsTogglingVisibility] = useState(false);

  // Account deletion modal state
  const [isDangerZoneExpanded, setIsDangerZoneExpanded] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleteConfirmationInput, setDeleteConfirmationInput] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  const swrKey = !authLoading && user ? USER_SWR_KEYS.settings(user.id) : null;
  const {
    data: settingsData,
    isLoading: settingsLoading,
    mutate: mutateSettings,
  } = useSWR<{ settings?: { upiId?: string | null } }>(
    swrKey,
    userFetcher,
    USER_SWR_OPTIONS,
  );

  const savedUpiId = settingsData?.settings?.upiId || "";
  const isFetchingSettings =
    authLoading || (Boolean(user) && settingsLoading && settingsData === undefined);
  const prevSyncedUpiRef = useRef<{ value: string; initialized: boolean }>({
    value: "",
    initialized: false,
  });

  useEffect(() => {
    setMounted(true);
  }, []);

  // Redirect if not signed in
  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login?redirect=/settings");
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    if (settingsData === undefined) return;
    const prev = prevSyncedUpiRef.current;
    setUpiId((current) =>
      !prev.initialized || current === prev.value ? savedUpiId : current,
    );
    prevSyncedUpiRef.current = {
      value: savedUpiId,
      initialized: true,
    };
  }, [settingsData, savedUpiId]);

  const currentVisibility: ProfileVisibilityMode = resolveProfileVisibility(
    profile?.visibility,
    profile?.is_public
  );

  // Update 3-state profile visibility
  const handleSelectVisibility = async (nextVisibility: ProfileVisibilityMode) => {
    if (!user || isTogglingVisibility || nextVisibility === currentVisibility) return;

    setIsTogglingVisibility(true);
    try {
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

      await refreshProfile();
      toast.success(
        nextVisibility === "public"
          ? "Your profile is now public on Talents!"
          : nextVisibility === "unlisted"
            ? "Profile set to Unlisted (resume links still work)."
            : "Your profile is now locked to Private."
      );
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to update visibility.";
      toast.error(msg);
    } finally {
      setIsTogglingVisibility(false);
    }
  };

  // Save UPI ID for Partner settlements
  const handleSaveUpi = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = upiId.trim();

    if (trimmed.length > 0 && !trimmed.includes("@")) {
      toast.error("Please enter a valid UPI ID (e.g. name@okhdfcbank or 9876543210@paytm)");
      return;
    }

    setIsSavingUpi(true);
    try {
      const res = await fetch("/api/user/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ upiId: trimmed }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to update UPI ID.");
      }

      prevSyncedUpiRef.current = { value: trimmed, initialized: true };
      setUpiId(trimmed);
      await mutateSettings(
        { settings: { upiId: trimmed } },
        { revalidate: true },
      );
      if (user?.id) {
        void revalidateUserReferral(user.id);
      }
      toast.success(trimmed ? "Payout UPI ID saved successfully!" : "UPI ID cleared.");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error saving UPI ID.";
      toast.error(msg);
    } finally {
      setIsSavingUpi(false);
    }
  };

  // Account deletion
  const handleDeleteAccount = async () => {
    if (deleteConfirmationInput.trim().toUpperCase() !== "DELETE") {
      toast.error('Please type "DELETE" to confirm.');
      return;
    }

    setIsDeleting(true);
    try {
      const res = await fetch("/api/auth/delete-account", {
        method: "DELETE",
      });

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.error || "Failed to delete account");
      }

      toast.success("Your account has been deleted.");
      await clearUserSwrCache(user?.id);
      const supabase = createClient();
      await supabase.auth.signOut().catch(() => {});

      setTimeout(() => {
        window.location.href = "/";
      }, 600);
    } catch (err: unknown) {
      console.error("Account deletion error:", err);
      const msg = err instanceof Error ? err.message : "Error deleting account";
      toast.error(msg);
      setIsDeleting(false);
    }
  };

  if (authLoading || (isFetchingSettings && !user)) {
    return (
      <div className="flex min-h-[60dvh] items-center justify-center bg-surface-base">
        <div className="flex items-center gap-2.5 text-xs text-text-muted">
          <RiLoader4Line size={16} className="animate-spin text-brand" />
          <span>Loading settings...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-dvh bg-surface-page text-text-primary">
      <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
        {/* Top Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
            Account Settings
          </h1>
          <p className="mt-1.5 text-xs text-text-secondary sm:text-sm">
            Manage your visual appearance, candidate privacy, payout bank details, and account security.
          </p>
        </div>

        <div className="space-y-6">
          {/* SECTION 1: THEME MODE */}
          <section
            aria-labelledby="theme-heading"
            className="rounded-panel border border-border-default bg-surface-card p-5 shadow-subtle sm:p-6"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="theme-heading" className="text-sm font-semibold text-text-primary flex items-center gap-2">
                  <RiPaletteFill size={14} className="text-brand" />
                  Theme &amp; Appearance
                </h2>
                <p className="mt-1 text-xs text-text-muted">
                  Choose how Zenoway looks to you. Select light mode, dark mode, or follow your operating system.
                </p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2.5 sm:gap-3">
              {[
                { key: "light", label: "Light", icon: RiSunFill },
                { key: "dark", label: "Dark", icon: RiMoonFill },
                { key: "system", label: "System", icon: RiComputerFill },
              ].map(({ key, label, icon: Icon }) => {
                const isActive = mounted && theme === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setTheme(key)}
                    className={`flex flex-col items-center justify-center gap-2 rounded-control p-3 text-xs font-semibold transition cursor-pointer ${
                      isActive
                        ? "bg-brand-soft text-brand shadow-subtle"
                        : "bg-surface-subtle text-text-secondary hover:bg-brand-soft/60 hover:text-text-primary"
                    }`}
                  >
                    <Icon size={18} className={isActive ? "text-brand" : "text-text-muted"} />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* SECTION 2: PUBLIC VISIBILITY */}
          <section
            aria-labelledby="visibility-heading"
            className="rounded-panel border border-border-default bg-surface-card p-5 shadow-subtle sm:p-6"
          >
            <div className="flex flex-col gap-4">
              <div className="max-w-xl">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 id="visibility-heading" className="text-sm font-semibold text-text-primary">
                    Profile Visibility
                  </h2>
                  <span
                    className={`inline-flex items-center gap-1 rounded-pill px-2 py-0.5 text-3xs font-semibold ${
                      currentVisibility === "public"
                        ? "bg-brand-soft text-brand"
                        : "bg-surface-subtle text-text-muted border border-border-default"
                    }`}
                  >
                    {currentVisibility === "public" ? (
                      <>
                        <RiEyeFill size={11} /> Public on Talents
                      </>
                    ) : currentVisibility === "unlisted" ? (
                      <>
                        <RiEyeOffFill size={11} /> Unlisted (Link Only)
                      </>
                    ) : (
                      <>
                        <RiEyeOffFill size={11} /> Private (Owner Only)
                      </>
                    )}
                  </span>
                </div>
                <p className="mt-1 text-xs text-text-muted leading-relaxed">
                  {currentVisibility === "public"
                    ? "Your profile is listed in the Talents directory. Direct links work, and your email, phone, and resume PDF remain private."
                    : currentVisibility === "unlisted"
                      ? "Hidden from the Talents directory and search engines, but anyone with your direct link (e.g. on your resume) can still view your profile."
                      : "Completely locked. Only you can view your profile—direct links return Not Found for everyone else."}
                </p>
                {user && (
                  <div className="mt-2 flex flex-wrap items-center gap-3">
                    <Link
                      href="/profile/preview"
                      className="inline-block text-xs font-semibold text-brand hover:underline"
                    >
                      Open Recruiter Preview →
                    </Link>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          const path = getPublicProfilePath({
                            id: user.id,
                            username: profile?.username,
                          });
                          await navigator.clipboard.writeText(
                            `${window.location.origin}${path}`
                          );
                          toast.success("Public profile link copied!");
                        } catch {
                          toast.error("Failed to copy link");
                        }
                      }}
                      className="cursor-pointer text-xs font-semibold text-text-secondary hover:text-brand hover:underline"
                    >
                      Copy Profile Link ({getPublicProfilePath({ id: user.id, username: profile?.username })})
                    </button>
                  </div>
                )}
              </div>

              {/* 3-State Visibility Selector */}
              <div
                role="group"
                aria-label="Profile visibility mode"
                className="grid grid-cols-1 gap-2.5 sm:grid-cols-3"
              >
                {(
                  [
                    {
                      mode: "public",
                      title: "Public",
                      desc: "Listed in Talents directory & accessible via link",
                    },
                    {
                      mode: "unlisted",
                      title: "Unlisted",
                      desc: "Hidden from Talents; resume link still works",
                    },
                    {
                      mode: "private",
                      title: "Private",
                      desc: "Locked — only visible to you",
                    },
                  ] as const
                ).map(({ mode, title, desc }) => {
                  const active = currentVisibility === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      disabled={isTogglingVisibility}
                      aria-pressed={active}
                      onClick={() => handleSelectVisibility(mode)}
                      className={`cursor-pointer rounded-card border p-3 text-left transition-colors disabled:opacity-50 ${
                        active
                          ? "border-brand bg-brand-soft/40"
                          : "border-border-default bg-surface-base hover:border-brand/50"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-text-primary">{title}</span>
                        {active && <RiCheckLine size={14} className="text-brand" />}
                      </div>
                      <p className="mt-1 text-2xs leading-snug text-text-muted">{desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* SECTION 3: PARTNER PAYOUT UPI ID */}
          <section
            aria-labelledby="upi-heading"
            className="rounded-panel border border-border-default bg-surface-card p-5 shadow-subtle sm:p-6"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="upi-heading" className="text-sm font-semibold text-text-primary flex items-center gap-2">
                  <RiWallet3Fill size={14} className="text-brand" />
                  Partner Payout UPI ID
                </h2>
                <p className="mt-1 text-xs text-text-muted leading-relaxed">
                  Provide your Indian UPI ID to receive monthly disbursements for your Partner Program revenue and verified unlock commissions directly to your bank account.
                </p>
              </div>

              {savedUpiId && (
                <span className="hidden sm:inline-flex items-center gap-1 rounded-pill bg-brand-soft px-2.5 py-0.5 text-2xs font-semibold text-brand shrink-0">
                  <RiShieldCheckFill size={12} /> Active Payout Method
                </span>
              )}
            </div>

            <form onSubmit={handleSaveUpi} className="mt-4 flex flex-col gap-2.5 sm:flex-row">
              <div className="relative flex-1">
                <input
                  type="text"
                  maxLength={100}
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="e.g. aswanth@okhdfcbank or 9876543210@paytm"
                  className="w-full rounded-control border border-border-default bg-surface-base px-3.5 py-2 text-xs font-medium text-text-primary placeholder:text-text-muted focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand"
                />
              </div>

              <Button
                type="submit"
                variant="primary"
                size="sm"
                disabled={isSavingUpi || upiId.trim() === savedUpiId}
                leftIcon={
                  isSavingUpi ? (
                    <RiLoader4Line size={14} className="animate-spin" />
                  ) : savedUpiId && upiId.trim() === savedUpiId ? (
                    <RiCheckLine size={14} />
                  ) : undefined
                }
              >
                {isSavingUpi ? "Saving..." : savedUpiId && upiId.trim() === savedUpiId ? "Saved" : "Save UPI ID"}
              </Button>
            </form>

            <p className="mt-2 text-3xs text-text-muted">
              Supported providers: Google Pay, PhonePe, Paytm, BHIM, and all standard Indian bank VPAs.
            </p>
          </section>

          {/* SECTION 4: DANGER ZONE / ACCOUNT DELETION (COLLAPSIBLE) */}
          <section
            aria-labelledby="danger-zone-heading"
            className="rounded-panel border border-border-default bg-surface-card shadow-subtle overflow-hidden transition-colors"
          >
            <button
              type="button"
              onClick={() => setIsDangerZoneExpanded(!isDangerZoneExpanded)}
              aria-expanded={isDangerZoneExpanded}
              className="w-full flex items-center justify-between p-5 sm:p-6 text-left cursor-pointer transition hover:bg-surface-subtle"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-control bg-status-error-bg text-status-error shrink-0">
                  <RiAlertFill size={14} />
                </div>
                <div>
                  <h2 id="danger-zone-heading" className="text-sm font-semibold text-text-primary">
                    Danger Zone
                  </h2>
                  <p className="mt-0.5 text-xs text-text-muted">
                    Irreversible actions including permanent account deletion
                  </p>
                </div>
              </div>

              <RiArrowDownSLine
                size={16}
                className={`text-text-muted transition-transform duration-200 shrink-0 ${
                  isDangerZoneExpanded ? "rotate-180" : ""
                }`}
              />
            </button>

            {isDangerZoneExpanded && (
              <div className="border-t border-status-error/20 bg-status-error-bg/10 p-5 sm:p-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-status-error">
                    Delete Account
                  </h3>
                  <p className="mt-1 text-xs text-text-muted leading-relaxed max-w-md">
                    Permanently delete your candidate profile, uploaded resumes, and login credentials. This action cannot be reversed.
                  </p>
                </div>

                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setDeleteConfirmationInput("");
                    setIsDeleteModalOpen(true);
                  }}
                  className="text-status-error hover:bg-status-error hover:text-white shrink-0 font-semibold"
                  leftIcon={<RiDeleteBin6Fill size={14} />}
                >
                  Delete Account
                </Button>
              </div>
            )}
          </section>
        </div>
      </div>

      <SiteFooter />

      {/* CONFIRMATION MODAL FOR ACCOUNT DELETION */}
      <Modal
        isOpen={isDeleteModalOpen}
        onClose={() => {
          if (!isDeleting) setIsDeleteModalOpen(false);
        }}
        maxWidth="sm"
        showCloseButton={false}
        bodyClassName="p-6"
        labelledBy="delete-modal-title"
        describedBy="delete-modal-desc"
      >
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-status-error-bg text-status-error ring-8 ring-status-error-bg/60">
            <RiDeleteBin6Fill className="h-5 w-5" />
          </div>

          <h3 id="delete-modal-title" className="mt-4 text-base font-bold text-text-primary">
            Permanently delete your account?
          </h3>

          <p id="delete-modal-desc" className="mt-2 text-xs leading-relaxed text-text-secondary">
            This will permanently remove your candidate profile, uploaded resumes, unlock history, and login access. This action cannot be undone.
          </p>

          <div className="mt-4 text-left">
            <label htmlFor="delete-confirm-input" className="block text-2xs font-semibold text-text-muted">
              Type <span className="font-bold text-status-error">DELETE</span> to confirm:
            </label>
            <input
              id="delete-confirm-input"
              type="text"
              value={deleteConfirmationInput}
              onChange={(e) => setDeleteConfirmationInput(e.target.value)}
              placeholder="DELETE"
              className="mt-1.5 w-full rounded-control border border-border-default bg-surface-base px-3 py-2 text-xs font-semibold text-text-primary placeholder:text-text-muted focus:border-status-error focus:outline-none focus:ring-1 focus:ring-status-error"
            />
          </div>

          <div className="mt-6 flex items-center gap-3">
            <button
              type="button"
              disabled={isDeleting}
              onClick={() => setIsDeleteModalOpen(false)}
              className="flex-1 inline-flex h-9 cursor-pointer items-center justify-center rounded-control bg-surface-subtle px-4 text-xs font-semibold text-text-primary transition-colors hover:bg-brand-soft hover:text-brand disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="button"
              disabled={isDeleting || deleteConfirmationInput.trim().toUpperCase() !== "DELETE"}
              onClick={handleDeleteAccount}
              className="flex-1 inline-flex h-9 cursor-pointer items-center justify-center gap-2 rounded-control bg-status-error px-4 text-xs font-semibold text-white shadow-subtle transition hover:bg-red-700 disabled:opacity-40 active:scale-[0.99]"
            >
              {isDeleting ? (
                <>
                  <RiLoader4Line size={13} className="animate-spin" />
                  <span>Deleting...</span>
                </>
              ) : (
                <span>Delete Account</span>
              )}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
