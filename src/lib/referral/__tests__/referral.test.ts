// src/lib/referral/__tests__/referral.test.ts
import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  isValidUpiId,
  getCommissionRatePaise,
  COMMISSION_PAISE,
  MIN_PAYOUT_PAISE,
} from "../constants";

// Mock Supabase server
vi.mock("@/lib/supabase/server", () => ({
  isSupabaseConfigured: vi.fn().mockReturnValue(true),
  getServiceSupabase: vi.fn(),
  createServerAuthClient: vi.fn(),
}));

import { getServiceSupabase } from "@/lib/supabase/server";
import {
  generateRandomCode,
  recordReferralConversion,
  requestPayout,
  redeemReferralBalanceForJobUnlock,
} from "../referral-service";

describe("Referral Program Logic", () => {
  describe("UPI Validation", () => {
    it("accepts valid Indian UPI IDs", () => {
      expect(isValidUpiId("aswanth@okhdfcbank")).toBe(true);
      expect(isValidUpiId("9876543210@paytm")).toBe(true);
      expect(isValidUpiId("creator.design@ybl")).toBe(true);
      expect(isValidUpiId("zenoway_partner@upi")).toBe(true);
    });

    it("rejects invalid UPI formats", () => {
      expect(isValidUpiId("")).toBe(false);
      expect(isValidUpiId("invalid-upi")).toBe(false);
      expect(isValidUpiId("@okhdfcbank")).toBe(false);
      expect(isValidUpiId("user@")).toBe(false);
      expect(isValidUpiId("user @okhdfcbank")).toBe(false);
      expect(isValidUpiId("user!#@bank")).toBe(false);
    });
  });

  describe("Commission Rate Calculation (Permanent ₹2 Rate)", () => {
    it("returns ₹2 (200 paise) permanently per verified unlock", () => {
      expect(getCommissionRatePaise()).toBe(COMMISSION_PAISE);
      expect(COMMISSION_PAISE).toBe(200);
    });
  });

  describe("Referral Code Generation", () => {
    it("generates memorable codes starting with zen_", () => {
      const code1 = generateRandomCode();
      const code2 = generateRandomCode();

      expect(code1.startsWith("zen_")).toBe(true);
      expect(code1.length).toBe(10);
      expect(code2.startsWith("zen_")).toBe(true);
      expect(code1).not.toBe(code2);
    });
  });

  describe("Anti-Fraud & Attribution Controls", () => {
    beforeEach(() => {
      vi.clearAllMocks();
    });

    it("rejects conversion when missing required parameters", async () => {
      const result = await recordReferralConversion({
        referralCode: "",
        applicantUserId: "user-1",
        jobId: "job-1",
        razorpayPaymentId: "pay-1",
      });
      expect(result.success).toBe(false);
      expect(result.reason).toContain("Missing required parameters");
    });

    it("rejects self-referrals (applicant matching the partner)", async () => {
      const mockQuery = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn().mockResolvedValue({
          data: { id: "user-1", referral_code: "zen_abc123", status: "active" },
        }),
      };
      (getServiceSupabase as unknown as { mockReturnValue: (v: unknown) => void }).mockReturnValue({
        from: vi.fn().mockReturnValue(mockQuery),
      });

      const result = await recordReferralConversion({
        referralCode: "zen_abc123",
        applicantUserId: "user-1", // same user!
        jobId: "job-1",
        razorpayPaymentId: "pay-1",
      });

      expect(result.success).toBe(false);
      expect(result.reason).toContain("Self-referral excluded");
    });

    it("rejects duplicate unlocks for the same candidate on the same job", async () => {
      let callCount = 0;
      const conversionsQuery = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn().mockImplementation(() => {
          callCount++;
          // First call: paymentId check -> returns null (not duplicate payment)
          if (callCount === 1) return Promise.resolve({ data: null });
          // Second call: duplicate candidate + job check -> returns existing conversion!
          return Promise.resolve({ data: { id: "existing-conv" } });
        }),
        insert: vi.fn().mockReturnValue({
          select: vi.fn().mockReturnValue({
            single: vi.fn().mockResolvedValue({ data: { id: "conv-1" }, error: null }),
          }),
        }),
      };

      const partnersQuery = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn().mockResolvedValue({
          data: { id: "partner-99", referral_code: "zen_partner99", status: "active" },
        }),
      };

      (getServiceSupabase as unknown as { mockReturnValue: (v: unknown) => void }).mockReturnValue({
        from: vi.fn().mockImplementation((table: string) => {
          if (table === "referral_partners") return partnersQuery;
          if (table === "referral_conversions") return conversionsQuery;
          return { select: vi.fn().mockReturnThis(), eq: vi.fn().mockReturnThis() };
        }),
      });

      const result = await recordReferralConversion({
        referralCode: "zen_partner99",
        applicantUserId: "candidate-1",
        jobId: "job-1",
        razorpayPaymentId: "pay-1",
      });

      expect(result.success).toBe(false);
      expect(result.reason).toContain("Duplicate job unlock");
    });
  });

  describe("Payout Request Validation", () => {
    it("rejects payout requests with invalid UPI ID", async () => {
      const result = await requestPayout("user-1", "invalid_upi_format");
      expect(result.success).toBe(false);
      expect(result.error).toContain("valid Indian UPI ID");
    });

    it("rejects payout requests below the ₹200 minimum threshold", async () => {
      const mockSupabase = {
        from: vi.fn().mockImplementation((table: string) => {
          if (table === "referral_partners") {
            return {
              select: vi.fn().mockReturnThis(),
              eq: vi.fn().mockReturnThis(),
              maybeSingle: vi.fn().mockResolvedValue({
                data: { id: "user-1", referral_code: "zen_test", status: "active" },
              }),
            };
          }
          if (table === "profiles") {
            return {
              select: vi.fn().mockReturnThis(),
              eq: vi.fn().mockReturnThis(),
              maybeSingle: vi.fn().mockResolvedValue({ data: { full_name: "Test User" } }),
            };
          }
          if (table === "referral_conversions") {
            return {
              select: vi.fn().mockReturnThis(),
              eq: vi.fn().mockReturnThis(),
              order: vi.fn().mockResolvedValue({
                // Only 50 unlocks = ₹100, which is below ₹200 threshold
                data: Array(50).fill({
                  commission_amount_paise: 200,
                  status: "eligible",
                  created_at: new Date().toISOString(),
                  job_id: "job-1",
                }),
              }),
            };
          }
          if (table === "referral_payouts") {
            return {
              select: vi.fn().mockReturnThis(),
              eq: vi.fn().mockReturnThis(),
              order: vi.fn().mockResolvedValue({ data: [] }),
            };
          }
          if (table === "jobs") {
            return {
              select: vi.fn().mockReturnValue({
                in: vi.fn().mockResolvedValue({
                  data: [{ id: "job-1", title: "Designer", company: "Studio", location: "Remote" }],
                }),
              }),
            };
          }
          return { select: vi.fn().mockReturnThis(), eq: vi.fn().mockReturnThis() };
        }),
      };
      (getServiceSupabase as unknown as { mockReturnValue: (v: unknown) => void }).mockReturnValue(
        mockSupabase
      );

      const result = await requestPayout("user-1", "test@okhdfcbank");
      expect(result.success).toBe(false);
      expect(result.error).toContain(`Minimum payout threshold is ₹${MIN_PAYOUT_PAISE / 100}`);
    });
  });

  describe("Redeem Referral Balance for Job Unlock", () => {
    it("rejects redemption if user has insufficient referral balance (< ₹5)", async () => {
      const mockSupabase = {
        from: vi.fn().mockImplementation((table: string) => {
          if (table === "jobs") {
            return {
              select: vi.fn().mockReturnThis(),
              eq: vi.fn().mockReturnThis(),
              maybeSingle: vi.fn().mockResolvedValue({
                data: { id: "job-1", title: "Dev", company: "Corp", mail: "hr@corp.com" },
              }),
              in: vi.fn().mockResolvedValue({
                data: [{ id: "job-0", title: "Dev", company: "Corp", location: "Remote" }],
              }),
            };
          }
          if (table === "unlocked_job_emails") {
            return {
              select: vi.fn().mockReturnThis(),
              eq: vi.fn().mockReturnThis(),
              maybeSingle: vi.fn().mockResolvedValue({ data: null }),
            };
          }
          if (table === "referral_partners") {
            return {
              select: vi.fn().mockReturnThis(),
              eq: vi.fn().mockReturnThis(),
              maybeSingle: vi.fn().mockResolvedValue({
                data: { id: "user-1", referral_code: "zen_123", status: "active" },
              }),
            };
          }
          if (table === "profiles") {
            return {
              select: vi.fn().mockReturnThis(),
              eq: vi.fn().mockReturnThis(),
              maybeSingle: vi.fn().mockResolvedValue({ data: { full_name: "Test User" } }),
            };
          }
          if (table === "referral_conversions") {
            return {
              select: vi.fn().mockReturnThis(),
              eq: vi.fn().mockReturnThis(),
              order: vi.fn().mockResolvedValue({
                // Only 1 unlock = ₹2 balance (less than ₹5 required)
                data: [{ commission_amount_paise: 200, status: "eligible", created_at: new Date().toISOString(), job_id: "job-0" }],
              }),
            };
          }
          if (table === "referral_payouts") {
            return {
              select: vi.fn().mockReturnThis(),
              eq: vi.fn().mockReturnThis(),
              order: vi.fn().mockResolvedValue({ data: [] }),
            };
          }
          return { select: vi.fn().mockReturnThis(), eq: vi.fn().mockReturnThis() };
        }),
      };
      (getServiceSupabase as unknown as { mockReturnValue: (v: unknown) => void }).mockReturnValue(
        mockSupabase
      );

      const result = await redeemReferralBalanceForJobUnlock("user-1", "job-1");
      expect(result.success).toBe(false);
      expect(result.error).toContain("Insufficient referral balance");
    });

    it("successfully unlocks job and deducts ₹5 when balance >= ₹5", async () => {
      let payoutInserted = false;
      let emailUpserted = false;

      const mockSupabase = {
        from: vi.fn().mockImplementation((table: string) => {
          if (table === "jobs") {
            return {
              select: vi.fn().mockReturnThis(),
              eq: vi.fn().mockReturnThis(),
              maybeSingle: vi.fn().mockResolvedValue({
                data: { id: "job-1", title: "Dev", company: "Corp", mail: "hr@corp.com" },
              }),
              in: vi.fn().mockResolvedValue({
                data: [{ id: "job-0", title: "Dev", company: "Corp", location: "Remote" }],
              }),
            };
          }
          if (table === "unlocked_job_emails") {
            return {
              select: vi.fn().mockReturnThis(),
              eq: vi.fn().mockReturnThis(),
              maybeSingle: vi.fn().mockResolvedValue({ data: null }),
              upsert: vi.fn().mockImplementation(() => {
                emailUpserted = true;
                return Promise.resolve({ error: null });
              }),
            };
          }
          if (table === "referral_partners") {
            return {
              select: vi.fn().mockReturnThis(),
              eq: vi.fn().mockReturnThis(),
              maybeSingle: vi.fn().mockResolvedValue({
                data: { id: "user-1", referral_code: "zen_123", status: "active" },
              }),
            };
          }
          if (table === "profiles") {
            return {
              select: vi.fn().mockReturnThis(),
              eq: vi.fn().mockReturnThis(),
              maybeSingle: vi.fn().mockResolvedValue({ data: { full_name: "Test User" } }),
            };
          }
          if (table === "referral_conversions") {
            return {
              select: vi.fn().mockReturnThis(),
              eq: vi.fn().mockReturnThis(),
              order: vi.fn().mockResolvedValue({
                // 5 unlocks = ₹10 balance (plenty for ₹5 unlock)
                data: Array(5).fill({
                  commission_amount_paise: 200,
                  status: "eligible",
                  created_at: new Date().toISOString(),
                  job_id: "job-0",
                }),
              }),
            };
          }
          if (table === "referral_payouts") {
            return {
              select: vi.fn().mockReturnThis(),
              eq: vi.fn().mockReturnThis(),
              order: vi.fn().mockResolvedValue({ data: [] }),
              insert: vi.fn().mockReturnValue({
                select: vi.fn().mockReturnValue({
                  single: vi.fn().mockImplementation(() => {
                    payoutInserted = true;
                    return Promise.resolve({ data: { id: "payout-redemption-1" }, error: null });
                  }),
                }),
              }),
            };
          }
          return { select: vi.fn().mockReturnThis(), eq: vi.fn().mockReturnThis() };
        }),
      };
      (getServiceSupabase as unknown as { mockReturnValue: (v: unknown) => void }).mockReturnValue(
        mockSupabase
      );

      const result = await redeemReferralBalanceForJobUnlock("user-1", "job-1");
      expect(result.success).toBe(true);
      expect(result.email).toBe("hr@corp.com");
      expect(result.remainingBalance).toBe(5); // ₹10 - ₹5 = ₹5
      expect(payoutInserted).toBe(true);
      expect(emailUpserted).toBe(true);
    });

    it("fails closed in production when atomic RPCs are missing", async () => {
      vi.stubEnv("NODE_ENV", "production");
      try {
        (getServiceSupabase as unknown as { mockReturnValue: (v: unknown) => void }).mockReturnValue({
          rpc: vi.fn().mockResolvedValue({
            data: null,
            error: { message: "Could not find the function public.redeem_referral_balance_for_job_unlock" },
          }),
          from: vi.fn(),
        });

        const unlockResult = await redeemReferralBalanceForJobUnlock("user-1", "job-1");
        expect(unlockResult.success).toBe(false);
        expect(unlockResult.error).toContain("Unable to process balance unlock");

        const payoutResult = await requestPayout("user-1", "aswanth@okhdfcbank");
        expect(payoutResult.success).toBe(false);
        expect(payoutResult.error).toContain("Unable to process payout request");
      } finally {
        vi.unstubAllEnvs();
      }
    });
  });
});
