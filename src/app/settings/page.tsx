"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import {
  Sun,
  Moon,
  Monitor,
  Eye,
  EyeOff,
  Wallet,
  Check,
  AlertTriangle,
  Trash2,
  Loader2,
  ChevronDown,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "@/context/AuthContext";
import Modal from "@/app/components/Modal";
import { Button } from "@/app/components/Button";
import SiteFooter from "@/app/components/home/SiteFooter";
import { createClient } from "@/lib/supabase/client";

export default function SettingsPage() {
  const router = useRouter();
  const { user, isLoading: authLoading, signOut } = useAuth();
  const { theme, setTheme } = useTheme();

  // Settings states
  const [mounted, setMounted] = useState(false);
  const [isPublic, setIsPublic] = useState(true);
  const [upiId, setUpiId] = useState("");
  const [savedUpiId, setSavedUpiId] = useState("");
  const [isFetchingSettings, setIsFetchingSettings] = useState(true);
  const [isSavingVisibility, setIsSavingVisibility] = useState(false);
  const [isSavingUpi, setIsSavingUpi] = useState(false);

  // Account deletion modal state
  const [isDangerZoneExpanded, setIsDangerZoneExpanded] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleteConfirmationInput, setDeleteConfirmationInput] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Fetch settings once user is ready
  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      router.push("/login?redirect=/settings");
      return;
    }

    const fetchSettings = async () => {
      try {
        const res = await fetch("/api/user/settings");
        if (res.ok) {
          const data = await res.json();
          if (data?.settings) {
            setIsPublic(Boolean(data.settings.isPublic));
            setUpiId(data.settings.upiId || "");
            setSavedUpiId(data.settings.upiId || "");
          }
        }
      } catch (err) {
        console.error("Failed to load user settings:", err);
      } finally {
        setIsFetchingSettings(false);
      }
    };

    fetchSettings();
  }, [user, authLoading, router]);

  // Toggle profile public visibility
  const handleToggleVisibility = async () => {
    const nextVal = !isPublic;
    setIsPublic(nextVal);
    setIsSavingVisibility(true);

    try {
      const res = await fetch("/api/user/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isPublic: nextVal }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to update profile visibility.");
      }

      toast.success(
        nextVal
          ? "Profile is now Public to recruiters!"
          : "Profile is now Private and hidden from search."
      );
    } catch (err: unknown) {
      // Revert on error
      setIsPublic(!nextVal);
      const msg = err instanceof Error ? err.message : "Error saving visibility.";
      toast.error(msg);
    } finally {
      setIsSavingVisibility(false);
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

      setSavedUpiId(trimmed);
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
          <Loader2 size={16} className="animate-spin text-brand" />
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
                  <Sparkles size={16} className="text-brand" />
                  Theme &amp; Appearance
                </h2>
                <p className="mt-1 text-xs text-text-muted">
                  Choose how Zenoway looks to you. Select light mode, dark mode, or follow your operating system.
                </p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2.5 sm:gap-3">
              {[
                { key: "light", label: "Light", icon: Sun },
                { key: "dark", label: "Dark", icon: Moon },
                { key: "system", label: "System", icon: Monitor },
              ].map(({ key, label, icon: Icon }) => {
                const isActive = mounted && theme === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setTheme(key)}
                    className={`flex flex-col items-center justify-center gap-2 rounded-control border p-3 text-xs font-semibold transition cursor-pointer ${
                      isActive
                        ? "border-brand bg-brand-soft text-brand shadow-subtle"
                        : "border-border-default bg-surface-subtle text-text-secondary hover:border-border-strong hover:bg-surface-subtle/80 hover:text-text-primary"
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
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="max-w-md">
                <div className="flex items-center gap-2">
                  <h2 id="visibility-heading" className="text-sm font-semibold text-text-primary">
                    Public Profile Visibility
                  </h2>
                  <span
                    className={`inline-flex items-center gap-1 rounded-pill px-2 py-0.5 text-3xs font-semibold ${
                      isPublic
                        ? "bg-brand-soft text-brand"
                        : "bg-surface-subtle text-text-muted border border-border-default"
                    }`}
                  >
                    {isPublic ? (
                      <>
                        <Eye size={11} /> Public
                      </>
                    ) : (
                      <>
                        <EyeOff size={11} /> Private
                      </>
                    )}
                  </span>
                </div>
                <p className="mt-1 text-xs text-text-muted leading-relaxed">
                  When enabled, verified recruiters and tech hiring managers can discover your candidate profile and resume on Zenoway. Turn off to keep your job search completely private.
                </p>
              </div>

              {/* Toggle Switch */}
              <button
                type="button"
                role="switch"
                aria-checked={isPublic}
                disabled={isSavingVisibility}
                onClick={handleToggleVisibility}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:opacity-50 ${
                  isPublic ? "bg-brand" : "bg-surface-subtle border-border-default"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                    isPublic ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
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
                  <Wallet size={16} className="text-brand" />
                  Partner Payout UPI ID
                </h2>
                <p className="mt-1 text-xs text-text-muted leading-relaxed">
                  Provide your Indian UPI ID to receive monthly disbursements for your Partner Program revenue and verified unlock commissions directly to your bank account.
                </p>
              </div>

              {savedUpiId && (
                <span className="hidden sm:inline-flex items-center gap-1 rounded-pill bg-brand-soft px-2.5 py-0.5 text-2xs font-semibold text-brand shrink-0">
                  <ShieldCheck size={12} /> Active Payout Method
                </span>
              )}
            </div>

            <form onSubmit={handleSaveUpi} className="mt-4 flex flex-col gap-2.5 sm:flex-row">
              <div className="relative flex-1">
                <input
                  type="text"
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
                    <Loader2 size={14} className="animate-spin" />
                  ) : savedUpiId && upiId.trim() === savedUpiId ? (
                    <Check size={14} />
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
                  <AlertTriangle size={16} />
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

              <ChevronDown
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
                  className="border-status-error/40 text-status-error hover:bg-status-error hover:text-white shrink-0 font-semibold"
                  leftIcon={<Trash2 size={14} />}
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
            <Trash2 className="h-5 w-5" />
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
              className="flex-1 inline-flex h-9 cursor-pointer items-center justify-center rounded-control border border-border-default bg-surface-card px-4 text-xs font-semibold text-text-secondary shadow-subtle transition hover:bg-surface-subtle disabled:opacity-50"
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
                  <Loader2 size={13} className="animate-spin" />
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
