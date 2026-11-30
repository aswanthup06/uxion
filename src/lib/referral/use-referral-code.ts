// src/lib/referral/use-referral-code.ts
"use client";

/**
 * Returns the current authenticated user's referral code (if logged in).
 * Temporarily returns null while the Referral Partner Program is in Coming Soon mode,
 * so shared job URLs remain clean without `?ref=` query parameters.
 */
export function useUserReferralCode(): string | null {
  return null;
}
