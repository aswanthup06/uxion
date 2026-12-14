"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import Script from "next/script";
import logoImg from "../../../public/logo.png";
import { useRouter, useSearchParams } from "next/navigation";
import { FcGoogle } from "react-icons/fc";
import {
  RiArrowRightUpLine,
  RiCheckLine,
  RiErrorWarningFill,
  RiExternalLinkLine,
  RiFileCopyLine,
  RiLoader4Line,
} from "react-icons/ri";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "next-themes";
import { sanitizeRelativeRedirectPath } from "@/lib/validation/url";

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: {
            client_id: string;
            callback: (response: { credential: string }) => void;
            auto_select?: boolean;
            cancel_on_tap_outside?: boolean;
          }) => void;
          renderButton: (
            parent: HTMLElement,
            options: {
              type?: "standard" | "icon";
              theme?: "outline" | "filled_blue" | "filled_black";
              size?: "large" | "medium" | "small";
              text?: "signin_with" | "signup_with" | "continue_with" | "signin";
              shape?: "rectangular" | "pill" | "circle" | "square";
              logo_alignment?: "left" | "center";
              width?: number;
            }
          ) => void;
          cancel?: () => void;
          prompt: (notification?: (moment: unknown) => void) => void;
        };
      };
    };
  }
}

type LoginPageProps = {
  mode?: "signin" | "signup";
};

export default function LoginPage({ mode = "signin" }: LoginPageProps) {
  const isSignin = mode === "signin";
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, isLoading: authLoading } = useAuth();
  const { resolvedTheme } = useTheme();

  const rawDestination =
    searchParams.get("redirect") ||
    searchParams.get("next") ||
    "/jobs";
  const nextDestination = sanitizeRelativeRedirectPath(rawDestination, "/jobs");

  useEffect(() => {
    if (!authLoading && user) {
      router.replace(nextDestination);
    }
  }, [user, authLoading, nextDestination, router]);

  const [isLoading, setIsLoading] = useState(false);
  const errorParam = searchParams.get("error");
  const [errorMessage, setErrorMessage] = useState<string | null>(() => {
    if (!errorParam) return null;
    return errorParam === "no_code"
      ? "Authentication was cancelled or failed. Please try again."
      : decodeURIComponent(errorParam);
  });
  const [isGsiRendered, setIsGsiRendered] = useState(false);
  const [inAppInfo, setInAppInfo] = useState<{
    isInApp: boolean;
    isAndroid: boolean;
  }>({ isInApp: false, isAndroid: false });
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    if (typeof navigator === "undefined") return;
    const ua = navigator.userAgent || "";
    const isKnownInApp =
      /LinkedInApp|Instagram|FBAN|FBAV|FB_IAB|WhatsApp|Snapchat|Line\/|Twitter|MicroMessenger|BytedanceWebview|TikTok|; wv\)/i.test(
        ua
      );
    const isIosWebView =
      /(iPhone|iPod|iPad).*AppleWebKit(?!.*Safari)/i.test(ua);
    setInAppInfo({
      isInApp: isKnownInApp || isIosWebView,
      isAndroid: /Android/i.test(ua),
    });
  }, []);

  const googleButtonRef = useRef<HTMLDivElement>(null);
  const googleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
  const gsiInitializedRef = useRef(false);
  const gsiPromptedRef = useRef(false);
  const credentialHandlerRef = useRef<(response: { credential: string }) => void>(() => {});

  // Handle client-side ID Token sign in
  const handleCredentialResponse = useCallback(
    async (response: { credential: string }) => {
      if (!response.credential) return;

      setIsLoading(true);
      setErrorMessage(null);

      try {
        const supabase = createClient();
        const { data, error } = await supabase.auth.signInWithIdToken({
          provider: "google",
          token: response.credential,
        });

        if (error) {
          setErrorMessage(error.message);
          setIsLoading(false);
          return;
        }

        if (data?.user) {
          // Sync candidate profile with service role
          try {
            const headers: Record<string, string> = { "Content-Type": "application/json" };
            if (data.session?.access_token) {
              headers["Authorization"] = `Bearer ${data.session.access_token}`;
            }
            await fetch("/api/auth/sync-profile", {
              method: "POST",
              headers,
              body: JSON.stringify({
                id: data.user.id,
                email: data.user.email,
                full_name:
                  data.user.user_metadata?.full_name ||
                  data.user.user_metadata?.name ||
                  data.user.email?.split("@")[0] ||
                  "Candidate",
                avatar_url:
                  data.user.user_metadata?.avatar_url ||
                  data.user.user_metadata?.picture ||
                  "",
              }),
            });
          } catch (syncErr) {
            console.warn("Could not sync profile in background:", syncErr);
          }

          router.push(nextDestination);
          router.refresh();
        }
      } catch (err: unknown) {
        const msg =
          err instanceof Error ? err.message : "Failed to sign in with Google.";
        setErrorMessage(msg);
        setIsLoading(false);
      }
    },
    [router, nextDestination]
  );

  useEffect(() => {
    credentialHandlerRef.current = handleCredentialResponse;
  }, [handleCredentialResponse]);

  // Render the Google Sign-In button cleanly without re-initializing GSI or re-prompting One Tap
  const renderGoogleButton = useCallback(() => {
    if (
      !googleClientId ||
      typeof window === "undefined" ||
      !window.google?.accounts?.id ||
      !googleButtonRef.current
    ) {
      return;
    }

    try {
      if (!gsiInitializedRef.current) {
        window.google.accounts.id.initialize({
          client_id: googleClientId,
          callback: (res) => credentialHandlerRef.current(res),
          auto_select: false,
          cancel_on_tap_outside: true,
        });
        gsiInitializedRef.current = true;
      }

      googleButtonRef.current.innerHTML = "";

      // Google GSI button width: between 200 and 390
      const availableWidth =
        googleButtonRef.current.offsetWidth > 0
          ? googleButtonRef.current.offsetWidth
          : Math.max(200, window.innerWidth - 64);
      const buttonWidth = Math.min(
        390,
        Math.max(200, Math.floor(availableWidth))
      );

      window.google.accounts.id.renderButton(googleButtonRef.current, {
        type: "standard",
        theme: resolvedTheme === "dark" ? "filled_black" : "outline",
        size: "large",
        text: isSignin ? "signin_with" : "signup_with",
        shape: "rectangular",
        logo_alignment: "left",
        width: buttonWidth,
      });

      setIsGsiRendered(true);
    } catch (gsiErr) {
      console.warn("Could not initialize Google Identity Services:", gsiErr);
    }
  }, [googleClientId, isSignin, resolvedTheme]);

  // Ensure button renders if GSI script is already loaded on route change or theme change
  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      window.google?.accounts?.id &&
      googleButtonRef.current
    ) {
      renderGoogleButton();
    }
  }, [renderGoogleButton]);

  // Trigger One Tap at most once per mount (deferred past React Strict Mode double-mount to prevent FedCM AbortError)
  useEffect(() => {
    if (!isGsiRendered || gsiPromptedRef.current || user || inAppInfo.isInApp) return;

    const timer = window.setTimeout(() => {
      if (gsiPromptedRef.current || !window.google?.accounts?.id) return;
      gsiPromptedRef.current = true;
      try {
        window.google.accounts.id.prompt();
      } catch {
        // One Tap prompt failure is non-fatal
      }
    }, 150);

    const handleOpenExternalBrowser = () => {
    if (typeof window === "undefined") return;
    const { host, pathname, search } = window.location;
    if (inAppInfo.isAndroid) {
      window.location.href = `intent://${host}${pathname}${search}#Intent;scheme=https;action=android.intent.action.VIEW;end`;
    }
  };

  const handleCopyLoginLink = async () => {
    if (typeof window === "undefined") return;
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      // Fallback if clipboard API is restricted
      window.prompt("Copy this link and open it in Safari or Chrome:", window.location.href);
    }
  };

  return () => window.clearTimeout(timer);
  }, [isGsiRendered, user]);

  // Fallback OAuth redirect if GSI is not configured or blocked
  const handleGoogleSignInFallback = async () => {
    if (isLoading) return;
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const supabase = createClient();
      const origin =
        typeof window !== "undefined" ? window.location.origin : "";
      const redirectTo = `${origin}/auth/callback?next=${encodeURIComponent(
        nextDestination
      )}`;

      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo,
          queryParams: {
            access_type: "offline",
            prompt: "select_account",
          },
        },
      });

      if (error) {
        setErrorMessage(error.message);
        setIsLoading(false);
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to initiate Google sign in.";
      setErrorMessage(msg);
      setIsLoading(false);
    }
  };

  const handleOpenExternalBrowser = () => {
    if (typeof window === "undefined") return;
    const { host, pathname, search } = window.location;
    if (inAppInfo.isAndroid) {
      window.location.href = `intent://${host}${pathname}${search}#Intent;scheme=https;action=android.intent.action.VIEW;end`;
    }
  };

  const handleCopyLoginLink = async () => {
    if (typeof window === "undefined") return;
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      // Fallback if clipboard API is restricted
      window.prompt("Copy this link and open it in Safari or Chrome:", window.location.href);
    }
  };

  return (
    <>
      {googleClientId && (
        <Script
          src="https://accounts.google.com/gsi/client"
          strategy="afterInteractive"
          onLoad={renderGoogleButton}
        />
      )}

      <main className="fixed inset-0 h-[100dvh] w-full overflow-hidden bg-surface-page text-text-primary">
        <div className="grid h-full min-h-0 w-full grid-cols-1 overflow-hidden lg:grid-cols-[1fr_1fr]">
          <aside className="relative hidden min-h-0 overflow-hidden border-r border-text-primary/[0.06] bg-surface-subtle px-10 py-9 text-brand dark:border-white/[0.06] lg:flex lg:flex-col lg:justify-between xl:px-16 xl:py-12">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-65"
              style={{
                backgroundImage:
                  "radial-gradient(color-mix(in srgb, var(--zw-text-muted) 26%, transparent) 1px, transparent 1px)",
                backgroundSize: "24px 24px",
                maskImage: "linear-gradient(to bottom right, black, transparent 74%)",
              }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-brand-soft/60 blur-3xl"
            />

            <Link
              href="/"
              aria-label="Zenoway home"
              className="relative z-10 inline-flex w-fit cursor-pointer items-center gap-2.5"
            >
              <Image
                src={logoImg}
                alt="Zenoway"
                priority
                className="h-7 w-auto object-contain object-left"
              />
              <span className="text-[20px] font-bold tracking-[-0.8px] text-text-primary">
                zenoway
              </span>
            </Link>

            <div className="relative z-10 max-w-[460px] pb-8">
              <p className="mb-5 inline-flex items-center gap-2 text-2xs font-semibold uppercase tracking-[0.18em] text-brand">
                <span className="h-px w-6 bg-brand" />
                A better way forward
              </p>
              <h2 className="text-4xl font-medium leading-[1.12] tracking-[-0.045em] text-text-primary xl:text-[52px]">
                Your next move
                <br />
                starts here.
              </h2>
              <p className="mt-5 max-w-[350px] text-base-compact leading-7 text-text-secondary">
                Discover opportunities that move your career forward.
              </p>
              <div
                aria-hidden="true"
                className="pointer-events-none relative mt-12 h-32 max-w-[330px] overflow-hidden"
              >
                <div className="absolute left-0 top-5 h-20 w-20 rounded-full border border-text-primary/10 dark:border-white/10" />
                <div className="absolute left-8 top-0 h-24 w-24 rounded-full border border-text-primary/12 dark:border-white/12" />
                <div className="absolute left-20 top-9 h-16 w-16 rounded-full border border-brand/25" />
                <div className="absolute left-[7.25rem] top-0 h-28 w-28 rounded-full bg-brand-soft/80" />
                <div className="absolute left-[8.25rem] top-4 h-20 w-20 rounded-full border border-brand/25" />
              </div>
            </div>

            <p className="relative z-10 text-2xs tracking-wide text-text-muted">
              ZENOWAY <span className="mx-2 text-text-muted/50">/</span> CAREER OPPORTUNITIES
            </p>

            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-40 -right-32 h-[430px] w-[430px] rounded-full border border-text-primary/[0.08] dark:border-white/[0.08]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-24 -right-16 h-[290px] w-[290px] rounded-full border border-brand/20"
            />
          </aside>

          <section className="flex min-h-0 min-w-0 flex-col overflow-x-hidden overflow-y-auto overscroll-y-contain px-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-[max(1.25rem,env(safe-area-inset-top))] sm:px-10 lg:justify-center lg:px-12 lg:py-10 xl:px-20">
            <header className="mx-auto flex w-full max-w-[390px] items-center justify-between lg:absolute lg:right-10 lg:top-9 lg:mx-0 lg:w-auto xl:right-12 xl:top-10">
              <Link
                href="/"
                aria-label="Zenoway home"
                className="inline-flex w-fit cursor-pointer items-center gap-2 lg:hidden"
              >
                <Image
                  src={logoImg}
                  alt="Zenoway"
                  priority
                  className="h-6 w-auto object-contain object-left"
                />
                <span className="text-[19px] font-bold tracking-[-0.8px] text-text-primary">
                  zenoway
                </span>
              </Link>
              <Link
                href="/"
                className="ml-auto inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-text-muted transition hover:text-brand"
              >
                Home <RiArrowRightUpLine size={14} />
              </Link>
            </header>

            <div className="mx-auto flex w-full max-w-[390px] flex-1 flex-col justify-center py-8 sm:py-10 lg:flex-initial lg:py-12">
              <div className="mb-8 sm:mb-9">
                <p className="mb-3 text-2xs font-semibold uppercase tracking-[0.18em] text-brand">
                  Welcome to Zenoway
                </p>
                <h1 className="text-[32px] font-medium leading-[1.12] tracking-[-0.045em] text-text-primary sm:text-[38px]">
                  {isSignin ? "Good to have you back." : "Start your next chapter."}
                </h1>
                <p className="mt-3 max-w-[340px] text-sm leading-6 text-text-muted">
                  {isSignin
                    ? "Sign in to continue your career journey."
                    : "Continue to explore opportunities made for you."}
                </p>
              </div>

              {inAppInfo.isInApp && (
                <div className="mb-5 rounded-control border border-brand/25 bg-brand-soft/60 p-3.5 text-xs text-text-primary">
                  <p className="font-semibold text-text-primary">
                    Open in your browser to sign in with Google
                  </p>
                  <p className="mt-1 leading-relaxed text-text-secondary">
                    {inAppInfo.isAndroid
                      ? "In-app browsers block Google Sign-In. Open this page in Chrome or your default browser."
                      : "In-app browsers block Google Sign-In. Tap ••• or Share, then choose \"Open in Safari\", or copy the link below."}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {inAppInfo.isAndroid && (
                      <button
                        type="button"
                        onClick={handleOpenExternalBrowser}
                        className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-control bg-brand px-3 text-xs font-semibold text-text-inverse transition hover:bg-brand-hover"
                      >
                        <RiExternalLinkLine size={13} />
                        <span>Open in Browser</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleCopyLoginLink}
                      className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-control bg-surface-card px-3 text-xs font-semibold text-text-primary shadow-subtle transition hover:bg-surface-subtle"
                    >
                      {copiedLink ? (
                        <>
                          <RiCheckLine size={13} className="text-brand" />
                          <span>Link copied!</span>
                        </>
                      ) : (
                        <>
                          <RiFileCopyLine size={13} />
                          <span>Copy link</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}

              {errorMessage && (
                <div className="mb-5 flex items-start gap-2.5 rounded-control border border-status-error/30 bg-status-error-bg p-3 text-xs text-status-error">
                  <RiErrorWarningFill size={14} className="mt-0.5 shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {/* Native Google Sign In Button Container */}
              <div className="w-full min-w-0 max-w-full">
                <div
                  ref={googleButtonRef}
                  className={`w-full flex justify-center min-h-[44px] overflow-hidden ${
                    isGsiRendered && !isLoading ? "block" : "hidden"
                  }`}
                />

                {(!isGsiRendered || isLoading) && (
                  <button
                    type="button"
                    onClick={handleGoogleSignInFallback}
                    disabled={isLoading}
                    className="group relative flex h-9 w-full cursor-pointer items-center justify-center gap-2.5 rounded-control bg-surface-card px-4 text-xs font-semibold text-text-primary shadow-subtle transition-all duration-200 hover:bg-surface-subtle active:scale-[0.99] disabled:cursor-wait disabled:opacity-70 dark:bg-surface-muted dark:hover:bg-[#202024]"
                  >
                    {isLoading ? (
                      <>
                        <RiLoader4Line size={18} className="animate-spin text-brand" />
                        <span>Signing you in...</span>
                      </>
                    ) : (
                      <>
                        <FcGoogle size={20} className="shrink-0" />
                        <span>{isSignin ? "Continue with Google" : "Sign up with Google"}</span>
                      </>
                    )}
                  </button>
                )}
              </div>

              <p className="mt-5 text-left text-sm text-text-muted">
                {isSignin ? "Looking for opportunities?" : "Ready to explore opportunities?"}{" "}
                <Link
                  href="/jobs"
                  className="cursor-pointer font-semibold text-brand underline-offset-4 hover:underline"
                >
                  Browse jobs
                </Link>
              </p>

              <p className="mt-8 max-w-[340px] text-left text-2xs leading-5 text-text-muted">
                By continuing, you agree to our{" "}
                <Link
                  href="/terms"
                  className="cursor-pointer underline underline-offset-2 hover:text-text-primary"
                >
                  Terms
                </Link>{" "}
                and{" "}
                <Link
                  href="/privacy-policy"
                  className="cursor-pointer underline underline-offset-2 hover:text-text-primary"
                >
                  Privacy Policy
                </Link>
                .
              </p>
            </div>

            <footer className="mx-auto w-full max-w-[390px] pb-1 text-center text-3xs text-text-muted lg:absolute lg:bottom-5 lg:left-1/2 lg:w-auto lg:-translate-x-1/2 lg:pb-0">
              © {new Date().getFullYear()} Zenoway
            </footer>
          </section>
        </div>
      </main>
    </>
  );
}
