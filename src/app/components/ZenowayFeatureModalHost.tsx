"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import {
  ZenowayFeatureBanner,
  type ZenowayFeatureBannerProps,
} from "./ZenowayFeatureBanner";

const DISMISSED_KEY = "zw_feature_modal_dismissed_at";
const SESSION_ELAPSED_KEY = "zw_feature_modal_elapsed_ms";
const COOLDOWN_MS = 14 * 24 * 60 * 60 * 1000; // 14 days
const TRIGGER_DELAY_MS = 60_000; // 1 minute cumulative browsing
const TICK_MS = 2000;

const ALLOWED_PATHS = new Set(["/", "/jobs", "/candidates"]);

function getDefaultAudience(
  pathname: string
): ZenowayFeatureBannerProps["defaultAudience"] {
  return pathname === "/jobs" ? "candidate" : "hr";
}

function wasRecentlyDismissed(): boolean {
  try {
    const raw = window.localStorage.getItem(DISMISSED_KEY);
    if (!raw) return false;
    const dismissedAt = Number(raw);
    return Number.isFinite(dismissedAt) && Date.now() - dismissedAt < COOLDOWN_MS;
  } catch {
    return false;
  }
}

function markDismissed() {
  try {
    window.localStorage.setItem(DISMISSED_KEY, String(Date.now()));
  } catch {
    // Ignore storage quota / privacy-mode errors
  }
}

function getSessionElapsedMs(): number {
  try {
    const raw = window.sessionStorage.getItem(SESSION_ELAPSED_KEY);
    const val = Number(raw);
    return Number.isFinite(val) && val > 0 ? val : 0;
  } catch {
    return 0;
  }
}

function setSessionElapsedMs(ms: number) {
  try {
    window.sessionStorage.setItem(SESSION_ELAPSED_KEY, String(ms));
  } catch {
    // Ignore storage errors
  }
}

function hasAnotherOpenModal(): boolean {
  return (
    document.body.classList.contains("modal-scroll-locked") ||
    Boolean(document.querySelector('[role="dialog"]'))
  );
}

export function ZenowayFeatureModalHost() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);

  const isAllowedRoute = ALLOWED_PATHS.has(pathname);

  useEffect(() => {
    if (!isAllowedRoute || isOpen || wasRecentlyDismissed()) return;

    const interval = window.setInterval(() => {
      if (wasRecentlyDismissed()) {
        window.clearInterval(interval);
        return;
      }

      // Pause counting while tab is hidden
      if (document.visibilityState !== "visible") return;

      const nextElapsed = getSessionElapsedMs() + TICK_MS;
      setSessionElapsedMs(nextElapsed);

      if (nextElapsed >= TRIGGER_DELAY_MS && !hasAnotherOpenModal()) {
        window.clearInterval(interval);
        setIsOpen(true);
      }
    }, TICK_MS);

    return () => window.clearInterval(interval);
  }, [isAllowedRoute, isOpen]);

  function handleClose() {
    setIsOpen(false);
    markDismissed();
  }

  if (!isAllowedRoute && !isOpen) return null;

  return (
    <ZenowayFeatureBanner
      key={pathname}
      isOpen={isOpen}
      onClose={handleClose}
      defaultAudience={getDefaultAudience(pathname)}
    />
  );
}
