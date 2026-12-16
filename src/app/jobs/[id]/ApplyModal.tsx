"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  RiArrowRightUpLine,
  RiCheckLine,
  RiCloseLine,
  RiErrorWarningFill,
  RiFileCopyFill,
  RiFileTextFill,
  RiLoader4Line,
  RiLockFill,
  RiLockUnlockFill,
  RiLoginBoxLine,
  RiMailCheckFill,
  RiMailFill,
  RiShieldCheckFill,
  RiWhatsappFill,
} from "react-icons/ri";
import toast from "react-hot-toast";
import Modal from "@/app/components/Modal";
import { Button } from "@/app/components/Button";
import { useAuth } from "@/context/AuthContext";
import { getStoredReferralCode } from "@/components/referral/ReferralTracker";
import {
  computeProfileCompletion,
  getMissingProfileSteps,
} from "@/app/profile/profile-view-helpers";
import { getPublicProfilePath, validateUsername } from "@/lib/validation/username";

type ApplyModalProps = {
  open: boolean;
  onClose: () => void;
  email: string;
  jobId?: string;
  jobTitle?: string;
  company?: string;
  isInitialUnlocked?: boolean;
  onUnlocked?: (unmaskedEmail: string) => void;
};

async function copyText(value: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(value);
      return true;
    }
  } catch {
    // Fall back to document.execCommand
  }

  const textarea = document.createElement("textarea");
  textarea.value = value;
  textarea.style.position = "fixed";
  textarea.style.left = "-9999px";
  textarea.style.opacity = "0";

  document.body.appendChild(textarea);
  textarea.focus();
  textarea.select();

  let copied = false;
  try {
    copied = document.execCommand("copy");
  } catch {
    copied = false;
  }

  document.body.removeChild(textarea);
  return copied;
}

function loadRazorpayCheckoutScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window === "undefined") return resolve(false);
    if ((window as unknown as { Razorpay?: unknown }).Razorpay) return resolve(true);

    const existingScript = document.getElementById("razorpay-checkout-script");
    if (existingScript) {
      existingScript.addEventListener("load", () => resolve(true));
      existingScript.addEventListener("error", () => resolve(false));
      return;
    }

    const script = document.createElement("script");
    script.id = "razorpay-checkout-script";
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

function CopyAction({
  copied,
  onClick,
  ariaLabel,
}: {
  copied: boolean;
  onClick: () => void;
  ariaLabel: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-control text-xs font-semibold text-brand transition-opacity hover:opacity-75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
    >
      {copied ? (
        <>
          <RiCheckLine size={14} />
          <span>Copied</span>
        </>
      ) : (
        <RiFileCopyFill size={15} />
      )}
    </button>
  );
}

export default function ApplyModal({
  open,
  onClose,
  email,
  jobId,
  jobTitle = "the role",
  company = "the hiring company",
  isInitialUnlocked = false,
  onUnlocked,
}: ApplyModalProps) {
  const { user, profile } = useAuth();
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  // Free mode with login active for launch by default. Set NEXT_PUBLIC_FREE_EMAIL_UNLOCK="false" to disable.
  const isFreeMode = process.env.NEXT_PUBLIC_FREE_EMAIL_UNLOCK !== "false";

  const [unlockedState, setUnlockedState] = useState<boolean | null>(null);
  const [unlockedEmailState, setUnlockedEmailState] = useState<string | null>(null);
  const [prevJobId, setPrevJobId] = useState(jobId);

  if (jobId !== prevJobId) {
    setPrevJobId(jobId);
    setUnlockedState(null);
    setUnlockedEmailState(null);
  }

  const isUnlocked = unlockedState !== null ? unlockedState : isInitialUnlocked;
  const activeEmail = unlockedEmailState !== null ? unlockedEmailState : email;
  const profileCompletion = user ? computeProfileCompletion(profile, user) : null;
  const missingProfileSteps = user ? getMissingProfileSteps(profile, user) : [];
  const usernameCheck = validateUsername(profile?.username);
  const publicProfilePath = user
    ? getPublicProfilePath({
        id: user.id,
        username: usernameCheck.valid ? usernameCheck.normalized : null,
      })
    : "";
  const publicProfileOrigin = (
    process.env.NEXT_PUBLIC_SITE_URL || "https://www.zenoway.online"
  ).replace(/\/+$/, "");
  const publicProfileUrl = publicProfilePath
    ? `${publicProfileOrigin}${publicProfilePath}`
    : "";
  const [emailCopied, setEmailCopied] = useState(false);
  const [subjectCopied, setSubjectCopied] = useState(false);
  const [profileLinkCopied, setProfileLinkCopied] = useState(false);
  const [isPaying, setIsPaying] = useState(false);
  const [isRazorpayOpen, setIsRazorpayOpen] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);
  const [referralBalance, setReferralBalance] = useState<number | null>(null);
  const [isUnlockingWithBalance, setIsUnlockingWithBalance] = useState(false);

  // Fetch candidate's available referral balance when modal opens
  useEffect(() => {
    if (open && user && !isUnlocked && !isFreeMode) {
      fetch("/api/referral/balance")
        .then((res) => (res.ok ? res.json() : null))
        .then((json) => {
          if (json?.available !== undefined) {
            setReferralBalance(json.available);
          }
        })
        .catch(() => {});
    }
  }, [open, user, isUnlocked, isFreeMode]);

  // Lock body & document scroll while Razorpay checkout is active
  useEffect(() => {
    if (!isRazorpayOpen || typeof document === "undefined") return;

    const widthBefore = document.documentElement.clientWidth;
    const originalBodyOverflow = document.body.style.overflow;
    const originalHtmlOverflow = document.documentElement.style.overflow;
    const originalPaddingRight = document.body.style.paddingRight;

    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    const widthDelta = document.documentElement.clientWidth - widthBefore;
    if (widthDelta > 0) {
      document.body.style.paddingRight = `${widthDelta}px`;
    }
    document.body.classList.add("razorpay-active");

    return () => {
      document.body.style.overflow = originalBodyOverflow;
      document.documentElement.style.overflow = originalHtmlOverflow;
      document.body.style.paddingRight = originalPaddingRight;
      document.body.classList.remove("razorpay-active");
    };
  }, [isRazorpayOpen]);

  const handleUnlockWithBalance = async () => {
    if (!jobId) return;
    setPayError(null);
    setIsUnlockingWithBalance(true);

    try {
      const res = await fetch("/api/payments/unlock-with-balance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobId }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to unlock using referral balance.");
      }

      setUnlockedEmailState(data.email);
      setUnlockedState(true);
      onUnlocked?.(data.email);
      toast.success("Unlocked using ₹5 of your referral balance!");
      if (typeof data.remainingBalance === "number") {
        setReferralBalance(data.remainingBalance);
      }
    } catch (err: unknown) {
      console.error("Balance unlock error:", err);
      const msg = err instanceof Error ? err.message : "Failed to unlock with balance.";
      setPayError(msg);
      toast.error(msg);
    } finally {
      setIsUnlockingWithBalance(false);
    }
  };

  const subjectText = `Application for ${jobTitle}`;

  useEffect(() => {
    if (!open) return;

    const previousFocus =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    closeButtonRef.current?.focus({ preventScroll: true });

    return () => {
      if (previousFocus && typeof previousFocus.focus === "function") {
        previousFocus.focus({ preventScroll: true });
      }
    };
  }, [open]);

  const handleCopyEmail = async () => {
    if (!activeEmail?.trim()) return;

    const copied = await copyText(activeEmail.trim());
    setEmailCopied(copied);

    if (copied) {
      if (jobId) {
        fetch("/api/jobs/copy", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: jobId }),
        }).catch(() => {});
      }
      setTimeout(() => setEmailCopied(false), 2000);
    }
  };

  const handleCopySubject = async () => {
    const copied = await copyText(subjectText);
    setSubjectCopied(copied);

    if (copied) {
      setTimeout(() => setSubjectCopied(false), 2000);
    }
  };

  const handleCopyProfileLink = async () => {
    if (!publicProfileUrl) return;
    const copied = await copyText(publicProfileUrl);
    setProfileLinkCopied(copied);

    if (copied) {
      toast.success("Profile link copied!");
      setTimeout(() => setProfileLinkCopied(false), 2000);
    }
  };

  const handleInitiateUnlock = async () => {
    if (!jobId) return;
    setPayError(null);
    setIsPaying(true);

    try {
      // 1. Request order creation (or direct free unlock if free launch mode is active)
      const orderRes = await fetch("/api/payments/razorpay/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobId }),
      });

      const orderData = await orderRes.json();

      if (!orderRes.ok) {
        throw new Error(orderData.error || "Failed to initialize unlock.");
      }

      // If already unlocked or unlocked via Free Launch Offer
      if ((orderData.alreadyUnlocked || orderData.isFree) && orderData.email) {
        setUnlockedEmailState(orderData.email);
        setUnlockedState(true);
        onUnlocked?.(orderData.email);
        toast.success(
          orderData.isFree
            ? "Recruitment email unlocked for free!"
            : "Email already unlocked!"
        );
        setIsPaying(false);
        return;
      }

      // 2. Ensure Razorpay client checkout script is loaded (only needed for paid mode)
      const scriptLoaded = await loadRazorpayCheckoutScript();
      if (!scriptLoaded) {
        throw new Error("Unable to load payment gateway. Please check your internet connection.");
      }

      // 3. Launch Razorpay Checkout Modal (uses your custom logo & branding from Razorpay Dashboard)
      const options = {
        key: orderData.keyId,
        amount: orderData.amount,
        currency: orderData.currency,
        name: "zenoway",
        description: `Unlock Recruiter Email for ${company}`,
        order_id: orderData.orderId,
        config_id: "config_U5ThtrH6NYHFaL",
        prefill: {
          name: profile?.full_name || user?.user_metadata?.full_name || user?.user_metadata?.name || "",
          email: user?.email || "",
          contact: profile?.phone || "",
          method: "upi",
        },
        theme: {
          color: "#087f50", // Zenoway brand green
        },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          try {
            // 4. Verify payment on server
            const verifyRes = await fetch("/api/payments/razorpay/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                jobId,
                orderId: response.razorpay_order_id,
                paymentId: response.razorpay_payment_id,
                signature: response.razorpay_signature,
                referralCode: getStoredReferralCode(),
              }),
            });

            const verifyData = await verifyRes.json();

            if (!verifyRes.ok || !verifyData.success) {
              throw new Error(verifyData.error || "Payment signature verification failed.");
            }

            // 5. Success: reveal unmasked email
            setUnlockedEmailState(verifyData.email);
            setUnlockedState(true);
            onUnlocked?.(verifyData.email);
            toast.success("Recruitment email unlocked successfully!");
          } catch (verifyErr: unknown) {
            console.error("Verification error:", verifyErr);
            const msg = verifyErr instanceof Error ? verifyErr.message : "Failed to confirm payment.";
            setPayError(msg);
            toast.error(msg);
          } finally {
            setIsPaying(false);
            setIsRazorpayOpen(false);
          }
        },
        modal: {
          ondismiss: () => {
            setIsPaying(false);
            setIsRazorpayOpen(false);
          },
        },
      };

      type RazorpayInstance = {
        open: () => void;
        on: (event: string, callback: (res: { error?: { description?: string } }) => void) => void;
      };
      const RazorpayConstructor = (
        window as unknown as {
          Razorpay: new (opts: unknown) => RazorpayInstance;
        }
      ).Razorpay;
      const razorpayInstance = new RazorpayConstructor(options);
      razorpayInstance.on("payment.failed", (response) => {
        setPayError(response.error?.description || "Payment was declined or cancelled.");
        setIsPaying(false);
        setIsRazorpayOpen(false);
      });

      setIsRazorpayOpen(true);
      razorpayInstance.open();
    } catch (err: unknown) {
      console.error("Payment initiation error:", err);
      const msg = err instanceof Error ? err.message : "An error occurred starting payment.";
      setPayError(msg);
      setIsPaying(false);
      setIsRazorpayOpen(false);
    }
  };

  return (
    <Modal
      isOpen={open && !isRazorpayOpen}
      onClose={onClose}
      maxWidth="md"
      showCloseButton={false}
      bodyClassName="p-4 sm:p-5 no-scrollbar"
      labelledBy="apply-modal-title"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-brand">
              Apply for this role
            </p>
            {isUnlocked ? (
              <span className="inline-flex items-center gap-1 text-2xs font-semibold text-brand">
                <RiLockUnlockFill size={11} /> Unlocked
              </span>
            ) : isFreeMode ? (
              <span className="inline-flex items-center gap-1 text-2xs font-semibold text-brand">
                <RiLockUnlockFill size={11} /> {user ? "Free Access" : "Free for Members"}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-pill bg-amber-500/10 px-2 py-0.5 text-2xs font-medium text-amber-600 dark:text-amber-400">
                <RiLockFill size={11} /> ₹5 to Unlock
              </span>
            )}
          </div>

          <h2
            id="apply-modal-title"
            className="mt-1.5 text-xl font-semibold tracking-tight text-text-primary"
          >
            Employer contact details
          </h2>

          <p className="mt-1 text-sm text-text-secondary">
            Send your resume and introduction directly to the hiring team.
          </p>
        </div>

        <button
          ref={closeButtonRef}
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-control text-text-muted transition-colors hover:bg-surface-subtle hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        >
          <RiCloseLine size={18} />
        </button>
      </div>

      {payError && (
        <div className="mt-4 flex items-start gap-2.5 rounded-card bg-rose-500/10 p-3 text-xs text-rose-600 dark:text-rose-400">
          <RiErrorWarningFill size={14} className="shrink-0 mt-0.5" />
          <span>{payError}</span>
        </div>
      )}

      <div className="mt-4 space-y-3">
        {/* Email, Subject & Profile Link Card */}
        <div className="rounded-card bg-surface-subtle p-3.5 space-y-3.5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-text-muted">
                Employer recruitment email
              </p>
              {!isUnlocked ? (
                <span className="text-2xs font-medium text-text-muted flex items-center gap-1">
                  <RiLockFill size={12} className="text-amber-500" /> Hidden until unlocked
                </span>
              ) : (
                <CopyAction
                  copied={emailCopied}
                  onClick={handleCopyEmail}
                  ariaLabel="Copy contact email"
                />
              )}
            </div>

            <div className="mt-1.5 flex items-center gap-2">
              <RiMailFill size={14} className="shrink-0 text-brand" />
              <span
                className={`min-w-0 flex-1 text-xs-compact font-medium ${
                  isUnlocked
                    ? "select-all break-all text-text-primary"
                    : "tracking-wider text-text-muted select-none filter blur-[1.5px]"
                }`}
              >
                {activeEmail || "******************"}
              </span>
            </div>
          </div>

          {isUnlocked && (
            <>
              <div className="-mx-3.5 h-px bg-surface-card" />

              {/* Suggested subject line */}
              <div>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-medium text-text-muted">
                    Suggested subject line
                  </p>

                  <CopyAction
                    copied={subjectCopied}
                    onClick={handleCopySubject}
                    ariaLabel="Copy subject line"
                  />
                </div>

                <p className="mt-1.5 text-xs-compact font-medium text-text-primary break-words">
                  {subjectText}
                </p>
              </div>

              {user && profileCompletion && (
                <>
                  <div className="-mx-3.5 h-px bg-surface-card" />

                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-medium text-text-muted">
                        Your profile link
                      </p>

                      <CopyAction
                        copied={profileLinkCopied}
                        onClick={handleCopyProfileLink}
                        ariaLabel="Copy profile link"
                      />
                    </div>

                    <p className="text-xs-compact font-medium text-text-primary break-all select-all">
                      {publicProfileUrl}
                    </p>

                    <p className="text-2xs leading-relaxed text-text-muted">
                      {profileCompletion.isComplete ? (
                        <>
                          <span className="font-semibold text-brand">
                            Stand out to recruiters
                          </span>{" "}
                          — add this link to your application email so they can view your full profile.
                        </>
                      ) : (
                        <>
                          <span className="font-semibold text-brand">
                            Better profile, better visibility
                          </span>{" "}
                          — add this link to your application email so recruiters can view your full profile.
                        </>
                      )}
                    </p>

                    {profileCompletion.isComplete ? (
                      <div className="flex items-center gap-1.5 rounded-control bg-brand-soft/60 px-2.5 py-2 text-2xs font-medium text-brand">
                        <RiCheckLine size={14} className="shrink-0" />
                        <span>Profile 100% complete — your link is ready to share!</span>
                      </div>
                    ) : (
                      <div className="space-y-2 pt-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-2xs font-medium text-text-muted">
                            Profile strength
                          </span>
                          <span
                            className={`text-2xs font-semibold tabular-nums ${
                              profileCompletion.pct < 50
                                ? "text-rose-600 dark:text-rose-400"
                                : "text-brand"
                            }`}
                          >
                            {profileCompletion.pct}% complete
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-base">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              profileCompletion.pct < 50 ? "bg-rose-500" : "bg-brand"
                            }`}
                            style={{ width: `${Math.max(profileCompletion.pct, 6)}%` }}
                          />
                        </div>
                        {missingProfileSteps.length > 0 && (
                          <p className="text-2xs leading-relaxed text-text-secondary">
                            <span className="font-semibold text-text-primary">Missing:</span>{" "}
                            {missingProfileSteps.join(", ")}
                          </p>
                        )}
                        <p className="text-2xs leading-relaxed text-text-muted">
                          You can still apply without this link, though completing your profile first is recommended.
                        </p>
                        <Link
                          href={
                            usernameCheck.valid
                              ? `/in/${usernameCheck.normalized}?onboarding=1`
                              : "/profile?onboarding=1"
                          }
                          onClick={onClose}
                          className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-control bg-brand-soft px-3 text-xs font-semibold text-brand transition-colors hover:bg-brand hover:text-text-inverse"
                        >
                          <span>
                            {profileCompletion.pct <= 20
                              ? "Start Your Profile (60s)"
                              : "Finish Your Profile"}
                          </span>
                          <RiArrowRightUpLine size={14} />
                        </Link>
                      </div>
                    )}
                  </div>
                </>
              )}
            </>
          )}
        </div>

        {/* LOCKED STATE PROMO & UNLOCK BUTTON */}
        {!isUnlocked && (
          <div className="rounded-panel bg-brand-soft/40 p-3.5 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-text-primary flex items-center gap-1.5">
                  <RiMailCheckFill size={14} className="text-brand" />
                  Unlock Verified HR Email
                </h3>
                <p className="mt-1 text-xs text-text-secondary leading-relaxed">
                  Get direct access to send your resume directly into {company}&apos;s recruitment inbox without job board delays.
                </p>
              </div>
              <div className="text-right shrink-0">
                {isFreeMode ? (
                  <span className="text-lg font-bold text-brand">FREE</span>
                ) : (
                  <>
                    <span className="text-lg font-bold text-brand">₹5</span>
                    <span className="block text-3xs font-medium text-text-muted uppercase tracking-wider">
                      One-time
                    </span>
                  </>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-2xs text-text-muted pt-1">
              <span className="inline-flex items-center gap-1">
                <RiShieldCheckFill size={13} className="text-brand" /> Verified Email
              </span>
              <span>·</span>
              <span>{isFreeMode ? "Instant 1-click unlock" : "Instant UPI / QR payment"}</span>
            </div>

            {!user ? (
              <div className="space-y-2">
                <Link
                  href={`/login?next=/jobs/${jobId || ""}`}
                  onClick={onClose}
                  className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-control bg-brand px-4 text-xs font-semibold text-text-inverse shadow-subtle transition-colors hover:bg-brand-hover active:scale-[0.99]"
                >
                  <RiLoginBoxLine size={15} />
                  {isFreeMode ? "Sign in to Unlock Contact" : "Sign in to Unlock for ₹5"}
                </Link>
                <p className="text-center text-3xs text-text-muted leading-tight">
                  {isFreeMode
                    ? "Direct recruiter access for registered members during launch."
                    : "Nominal ₹5 anti-spam verification token to protect recruiter inboxes from automated bots."}
                </p>
              </div>
            ) : referralBalance !== null && referralBalance >= 5 && !isFreeMode ? (
              <div className="space-y-2">
                <Button
                  variant="primary"
                  size="lg"
                  onClick={handleUnlockWithBalance}
                  disabled={isUnlockingWithBalance || isPaying}
                  className="w-full font-semibold"
                  leftIcon={
                    isUnlockingWithBalance ? (
                      <RiLoader4Line size={16} className="animate-spin" />
                    ) : undefined
                  }
                >
                  {isUnlockingWithBalance ? "Unlocking..." : "Unlock with Balance"}
                </Button>
                <div className="flex items-center justify-between text-2xs text-text-muted px-1">
                  <span>Balance: ₹{referralBalance} (uses ₹5)</span>
                  <button
                    type="button"
                    onClick={handleInitiateUnlock}
                    disabled={isPaying || isUnlockingWithBalance}
                    className="hover:text-text-primary hover:underline transition-colors cursor-pointer"
                  >
                    {isPaying ? "Opening UPI..." : "Pay ₹5 via UPI"}
                  </button>
                </div>
                <p className="text-center text-3xs text-text-muted leading-tight">
                  Nominal ₹5 anti-spam verification token to protect recruiter inboxes from automated bots.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                <Button
                  variant="primary"
                  size="lg"
                  onClick={handleInitiateUnlock}
                  disabled={isPaying || isUnlockingWithBalance}
                  className="w-full font-semibold"
                  leftIcon={
                    isPaying ? (
                      <RiLoader4Line size={16} className="animate-spin" />
                    ) : undefined
                  }
                >
                  {isPaying
                    ? "Unlocking..."
                    : isFreeMode
                    ? "Unlock Recruiter Contact"
                    : "Unlock for ₹5"}
                </Button>

                <p className="text-center text-3xs text-text-muted leading-tight">
                  {isFreeMode
                    ? "Direct recruiter access for registered members during launch."
                    : "Nominal ₹5 anti-spam verification token to protect recruiter inboxes from automated bots."}
                </p>

                {user && !isFreeMode && referralBalance !== null && referralBalance > 0 && referralBalance < 5 && (
                  <p className="text-center text-2xs text-text-muted">
                    Partner balance: <span className="font-semibold text-brand">₹{referralBalance}</span>. Earn ₹{5 - referralBalance} more to unlock for free.
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Email guide recommendation */}
      <div className="mt-5 pt-4">
        <div className="flex items-center justify-between text-xs text-text-muted">
          <span className="flex items-center gap-1.5">
            <RiFileTextFill size={14} className="text-brand" />
            Need email tips?
          </span>
          <Link
            href="/email"
            onClick={onClose}
            className="font-medium text-brand hover:underline inline-flex items-center gap-1"
          >
            Read Email Guide <RiArrowRightUpLine size={12} />
          </Link>
        </div>
      </div>

      {/* Community link */}
      <div className="mt-4 pt-4">
        <Link
          href="/communities"
          onClick={onClose}
          className="inline-flex h-9 w-full cursor-pointer items-center justify-center gap-2 rounded-control bg-surface-subtle px-4 text-xs font-semibold text-text-primary transition-colors hover:bg-brand-soft hover:text-brand"
        >
          <RiWhatsappFill size={15} className="text-brand" />
          Join Zenoway Community
          <RiArrowRightUpLine size={14} />
        </Link>
      </div>
    </Modal>
  );
}
