// src/lib/referral/use-referral-code.ts
"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";

let cachedReferralCode: string | null = null;

/**
 * Returns the current authenticated user's referral code (if logged in).
 * Caches in memory to prevent repeated API calls across pages.
 */
export function useUserReferralCode(): string | null {
  const { user } = useAuth();
  const [code, setCode] = useState<string | null>(cachedReferralCode);

  useEffect(() => {
    if (!user) {
      cachedReferralCode = null;
      setCode(null);
      return;
    }

    if (cachedReferralCode) {
      setCode(cachedReferralCode);
      return;
    }

    fetch("/api/referral/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (json?.data?.referralCode) {
          cachedReferralCode = json.data.referralCode;
          setCode(cachedReferralCode);
        }
      })
      .catch(() => {
        // Non-blocking
      });
  }, [user]);

  return code;
}
