// src/lib/referral/constants.ts
// Program constants for Zenoway Referral Partner Program

export const MIN_PAYOUT_PAISE = 20000; // ₹200 INR in paise (100 verified unlocks)
export const COMMISSION_PAISE = 200; // Permanent ₹2 INR per verified unlock (200 paise)
export const COMMISSION_LAUNCH_PAISE = 200; // Alias for backwards compatibility
export const JOB_UNLOCK_PRICE_PAISE = 500; // ₹5 INR in paise (redemption cost per employer unlock)

export const REFERRAL_COOKIE_NAME = "zenoway_ref";
export const REFERRAL_COOKIE_MAX_AGE = 60 * 60 * 24 * 30; // 30 days in seconds

/**
 * Returns permanent commission rate (₹2 / 200 paise per verified unlock)
 */
export function getCommissionRatePaise(_date?: Date): number {
  return COMMISSION_PAISE;
}

/**
 * Validates Indian UPI ID format (e.g. user@okhdfcbank, 9876543210@paytm, user@upi)
 */
export function isValidUpiId(upiId: string): boolean {
  if (!upiId || typeof upiId !== "string") return false;
  const trimmed = upiId.trim();
  if (trimmed.length < 5 || trimmed.length > 100) return false;
  // Valid VPA format: letters/numbers/dots/hyphens/underscores followed by @ and handle
  const upiRegex = /^[a-zA-Z0-9.\-_]{2,64}@[a-zA-Z0-9.\-_]{2,35}$/;
  return upiRegex.test(trimmed);
}
