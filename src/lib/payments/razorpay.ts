import Razorpay from "razorpay";
import crypto from "crypto";
import { getServiceSupabase, isSupabaseConfigured } from "@/lib/supabase/server";

export const UNLOCK_PRICE_INR = 5;
export const UNLOCK_PRICE_PAISE = UNLOCK_PRICE_INR * 100; // 500 paise = ₹5

export function isFreeEmailUnlockEnabled(): boolean {
  // Free unlock with login active for launch. Can be explicitly turned off with NEXT_PUBLIC_FREE_EMAIL_UNLOCK="false"
  if (process.env.NEXT_PUBLIC_FREE_EMAIL_UNLOCK === "false") {
    return false;
  }
  return true;
}

let razorpayInstance: Razorpay | null = null;

/**
 * Returns a configured Razorpay instance.
 */
export function getRazorpayClient(): Razorpay {
  if (razorpayInstance) return razorpayInstance;

  const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!keyId || !keySecret) {
    throw new Error(
      "Razorpay credentials missing. Please set NEXT_PUBLIC_RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in .env.local."
    );
  }

  razorpayInstance = new Razorpay({
    key_id: keyId,
    key_secret: keySecret,
  });

  return razorpayInstance;
}

/**
 * Verifies Razorpay HMAC-SHA256 payment signature.
 */
export function verifyRazorpaySignature({
  orderId,
  paymentId,
  signature,
  secret,
}: {
  orderId: string;
  paymentId: string;
  signature: string;
  secret?: string;
}): boolean {
  const keySecret = secret || process.env.RAZORPAY_KEY_SECRET;
  if (!keySecret) {
    throw new Error("RAZORPAY_KEY_SECRET is not configured for signature verification.");
  }

  if (!orderId || !paymentId || !signature || typeof signature !== "string") {
    return false;
  }

  const generatedSignature = crypto
    .createHmac("sha256", keySecret)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");

  const expectedBuf = Buffer.from(generatedSignature, "utf-8");
  const actualBuf = Buffer.from(signature.trim(), "utf-8");

  if (expectedBuf.byteLength !== actualBuf.byteLength) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

/**
 * Verifies Razorpay Webhook HMAC-SHA256 signature against the raw request body.
 */
export function verifyRazorpayWebhookSignature({
  rawBody,
  signature,
  secret,
}: {
  rawBody: string;
  signature: string | null | undefined;
  secret?: string;
}): boolean {
  const webhookSecret = secret || process.env.RAZORPAY_WEBHOOK_SECRET?.trim();
  if (!webhookSecret || !signature || typeof rawBody !== "string") {
    return false;
  }

  const expectedHex = crypto
    .createHmac("sha256", webhookSecret)
    .update(rawBody)
    .digest("hex");

  const expectedBuf = Buffer.from(expectedHex, "utf-8");
  const actualBuf = Buffer.from(signature.trim(), "utf-8");

  if (expectedBuf.byteLength !== actualBuf.byteLength) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

/**
 * Masks an email address with full stars for confidential preview before unlock.
 * Completely conceals username and domain to prevent bias against @gmail.com or personal domains.
 */
export function maskEmail(email?: string | null): string {
  if (!email || typeof email !== "string" || !email.includes("@")) {
    return "";
  }

  return "******************";
}

/**
 * Checks whether an authenticated user has unlocked the email for a given job.
 */
export async function isJobEmailUnlocked(userId?: string | null, jobId?: string | null): Promise<boolean> {
  if (!isSupabaseConfigured() || !userId || !jobId) {
    return false;
  }

  try {
    const supabase = getServiceSupabase();
    const { data } = await supabase
      .from("unlocked_job_emails")
      .select("id")
      .eq("user_id", userId)
      .eq("job_id", jobId)
      .eq("status", "paid")
      .maybeSingle();

    return Boolean(data);
  } catch (error) {
    console.error("isJobEmailUnlocked query error:", error);
    return false;
  }
}
