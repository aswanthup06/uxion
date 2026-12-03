import { describe, it, expect } from "vitest";
import crypto from "crypto";
import {
  maskEmail,
  verifyRazorpaySignature,
  verifyRazorpayWebhookSignature,
  UNLOCK_PRICE_INR,
  UNLOCK_PRICE_PAISE,
} from "../razorpay";

describe("Razorpay payment helpers", () => {
  it("has correct ₹5 pricing constants", () => {
    expect(UNLOCK_PRICE_INR).toBe(5);
    expect(UNLOCK_PRICE_PAISE).toBe(500);
  });

  describe("maskEmail", () => {
    it("masks email addresses completely with full stars", () => {
      expect(maskEmail("careers@example.com")).toBe("******************");
      expect(maskEmail("recruitment@zenoway.com")).toBe("******************");
      expect(maskEmail("founder@gmail.com")).toBe("******************");
    });

    it("handles invalid or empty inputs safely", () => {
      expect(maskEmail("")).toBe("");
      expect(maskEmail(null)).toBe("");
      expect(maskEmail(undefined)).toBe("");
      expect(maskEmail("invalid-email")).toBe("");
    });
  });

  describe("verifyRazorpaySignature", () => {
    const testSecret = "test_razorpay_secret_12345";
    const orderId = "order_O6bZ3lK8Wq1s";
    const paymentId = "pay_P8cM4rL9Xt2y";

    it("verifies valid HMAC-SHA256 signature", () => {
      const validSignature = crypto
        .createHmac("sha256", testSecret)
        .update(`${orderId}|${paymentId}`)
        .digest("hex");

      const result = verifyRazorpaySignature({
        orderId,
        paymentId,
        signature: validSignature,
        secret: testSecret,
      });

      expect(result).toBe(true);
    });

    it("rejects invalid signature", () => {
      const invalidSignature = crypto
        .createHmac("sha256", "wrong_secret")
        .update(`${orderId}|${paymentId}`)
        .digest("hex");

      const result = verifyRazorpaySignature({
        orderId,
        paymentId,
        signature: invalidSignature,
        secret: testSecret,
      });

      expect(result).toBe(false);
    });

    it("returns false safely on mismatched signature length without throwing RangeError", () => {
      const result = verifyRazorpaySignature({
        orderId,
        paymentId,
        signature: "short",
        secret: testSecret,
      });

      expect(result).toBe(false);
    });
  });

  describe("verifyRazorpayWebhookSignature", () => {
    const webhookSecret = "whsec_test_12345";
    const rawBody = JSON.stringify({ event: "payment.captured" });

    it("accepts valid webhook HMAC-SHA256 signature", () => {
      const sig = crypto
        .createHmac("sha256", webhookSecret)
        .update(rawBody)
        .digest("hex");

      expect(
        verifyRazorpayWebhookSignature({
          rawBody,
          signature: sig,
          secret: webhookSecret,
        })
      ).toBe(true);
    });

    it("rejects tampered payload or malformed signature", () => {
      expect(
        verifyRazorpayWebhookSignature({
          rawBody,
          signature: "bad_len",
          secret: webhookSecret,
        })
      ).toBe(false);
    });
  });
});
