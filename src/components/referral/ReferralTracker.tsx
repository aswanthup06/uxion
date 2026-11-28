// src/components/referral/ReferralTracker.tsx
"use client";

import { useEffect } from "react";
import { REFERRAL_COOKIE_NAME, REFERRAL_COOKIE_MAX_AGE } from "@/lib/referral/constants";

/**
 * Client helper to read stored referral code from cookies or localStorage.
 */
export function getStoredReferralCode(): string | null {
  if (typeof window === "undefined") return null;

  // 1. Check document.cookie
  const match = document.cookie.match(
    new RegExp(`(?:^|; )${REFERRAL_COOKIE_NAME}=([^;]*)`)
  );
  if (match && match[1]) {
    return decodeURIComponent(match[1]);
  }

  // 2. Fallback to localStorage
  try {
    const local = localStorage.getItem(REFERRAL_COOKIE_NAME);
    if (local) return local;
  } catch {
    // localStorage might be unavailable/restricted
  }

  return null;
}

/**
 * ReferralTracker Component:
 * Inspects URL search params for ?ref=XYZ on initial page mount.
 * Stores referral code in a 30-day first-party cookie and localStorage.
 */
export default function ReferralTracker() {
  useEffect(() => {
    if (typeof window === "undefined") return;

    try {
      const urlParams = new URLSearchParams(window.location.search);
      const refParam = urlParams.get("ref")?.trim();

      if (refParam && refParam.length >= 3 && refParam.length <= 64) {
        // Set 30-day cookie
        const cookieVal = encodeURIComponent(refParam.toLowerCase());
        const isSecure = window.location.protocol === "https:";
        document.cookie = `${REFERRAL_COOKIE_NAME}=${cookieVal}; max-age=${REFERRAL_COOKIE_MAX_AGE}; path=/; SameSite=Lax${
          isSecure ? "; Secure" : ""
        }`;

        // Also save to localStorage for cross-session resilience
        localStorage.setItem(REFERRAL_COOKIE_NAME, refParam.toLowerCase());
      }
    } catch {
      // Ignore URL parsing errors
    }
  }, []);

  return null;
}
