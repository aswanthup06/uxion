import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  PROFILE_LIMITS,
  computeExperienceYears,
  parseExperienceYears,
  resolveDisplayExperienceYears,
  validateAndSanitizeProfilePayload,
} from "../profile";
import { isValidUpiId } from "@/lib/referral/constants";

describe("Profile Validation & Character-Limit Boundaries", () => {
  it("accepts exact maximum lengths for core profile fields", () => {
    const res = validateAndSanitizeProfilePayload({
      full_name: "A".repeat(PROFILE_LIMITS.fullNameMax),
      headline: "H".repeat(PROFILE_LIMITS.headlineMax),
      location: "L".repeat(PROFILE_LIMITS.locationMax),
      summary: "S".repeat(PROFILE_LIMITS.summaryMax),
      expected_salary: "E".repeat(PROFILE_LIMITS.expectedSalaryMax),
      notice_period: "N".repeat(PROFILE_LIMITS.noticePeriodMax),
      phone: "+91 98765 43210",
      portfolio_url: `https://example.com/${"p".repeat(PROFILE_LIMITS.urlMax - 20)}`,
      skills: Array.from({ length: PROFILE_LIMITS.skillsMaxCount }, (_, i) => `Skill ${i}`),
    });

    expect(res.error).toBeUndefined();
    expect(res.data?.full_name).toBe("A".repeat(PROFILE_LIMITS.fullNameMax));
    expect(res.data?.skills).toHaveLength(PROFILE_LIMITS.skillsMaxCount);
  });

  it("rejects one character over max length on full_name, headline, summary, and URLs", () => {
    expect(
      validateAndSanitizeProfilePayload({
        full_name: "A".repeat(PROFILE_LIMITS.fullNameMax + 1),
      }).error
    ).toBeDefined();

    expect(
      validateAndSanitizeProfilePayload({
        headline: "H".repeat(PROFILE_LIMITS.headlineMax + 1),
      }).error
    ).toBeDefined();

    expect(
      validateAndSanitizeProfilePayload({
        summary: "S".repeat(PROFILE_LIMITS.summaryMax + 1),
      }).error
    ).toBeDefined();

    expect(
      validateAndSanitizeProfilePayload({
        portfolio_url: `https://example.com/${"p".repeat(PROFILE_LIMITS.urlMax)}`,
      }).error
    ).toBeDefined();
  });

  it("rejects invalid phone numbers, unsafe URLs, and invalid education years", () => {
    expect(validateAndSanitizeProfilePayload({ phone: "not-a-phone" }).error).toBeDefined();
    expect(validateAndSanitizeProfilePayload({ phone: "123" }).error).toBeDefined();
    expect(
      validateAndSanitizeProfilePayload({ portfolio_url: "javascript:alert(1)" }).error
    ).toBeDefined();
    expect(
      validateAndSanitizeProfilePayload({
        educations: [
          {
            degree: "B.Tech",
            institution: "NIT",
            start_year: "2022",
            end_year: "2020",
            is_current: false,
          },
        ],
      }).error
    ).toContain("earlier than start year");
    expect(
      validateAndSanitizeProfilePayload({
        educations: [
          {
            degree: "B.Tech",
            institution: "NIT",
            start_year: "abcd",
            is_current: true,
          },
        ],
      }).error
    ).toContain("4-digit year");
  });

  it("enforces UPI ID length bounds", () => {
    expect(isValidUpiId("aarav@okhdfcbank")).toBe(true);
    expect(isValidUpiId("a@b")).toBe(false);
    expect(isValidUpiId(`${"a".repeat(95)}@okhdfcbank`)).toBe(false);
  });

  describe("experience_years parsing and resolution", () => {
    beforeEach(() => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date("2026-12-14T12:00:00Z"));
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it("parses valid numbers and numeric strings and rejects invalid values", () => {
      expect(parseExperienceYears(3)).toBe(3);
      expect(parseExperienceYears(0)).toBe(0);
      expect(parseExperienceYears("3")).toBe(3);
      expect(parseExperienceYears("3.0")).toBe(3);
      expect(parseExperienceYears(" 2.24 ")).toBe(2.2);
      expect(parseExperienceYears(null)).toBeNull();
      expect(parseExperienceYears(undefined)).toBeNull();
      expect(parseExperienceYears("")).toBeNull();
      expect(parseExperienceYears("   ")).toBeNull();
      expect(parseExperienceYears(false)).toBeNull();
      expect(parseExperienceYears(-1)).toBeNull();
      expect(parseExperienceYears(51)).toBeNull();
      expect(parseExperienceYears("abc")).toBeNull();
    });

    it("prefers explicit manual experience_years over auto-calculated history", () => {
      // Nov 2023 -> Dec 2026 inclusive = 38 months => 3.2 yrs auto-calculated
      const experiences = [{ start_date: "2023-11", is_current: true }];
      expect(computeExperienceYears(experiences)).toBe(3.2);
      expect(resolveDisplayExperienceYears(3, experiences)).toBe(3);
      expect(resolveDisplayExperienceYears("3.0", experiences)).toBe(3);
      expect(resolveDisplayExperienceYears(0, experiences)).toBe(0);
      expect(resolveDisplayExperienceYears(null, experiences)).toBe(3.2);
      expect(resolveDisplayExperienceYears(null, [])).toBeNull();
    });

    it("validates and sanitizes experience_years in profile payloads", () => {
      expect(validateAndSanitizeProfilePayload({ experience_years: 3 }).data?.experience_years).toBe(3);
      expect(validateAndSanitizeProfilePayload({ experience_years: 0 }).data?.experience_years).toBe(0);
      expect(validateAndSanitizeProfilePayload({ experience_years: "   " }).data?.experience_years).toBeNull();
      expect(validateAndSanitizeProfilePayload({ experience_years: null }).data?.experience_years).toBeNull();
      expect(validateAndSanitizeProfilePayload({ experience_years: false }).error).toBeDefined();
      expect(validateAndSanitizeProfilePayload({ experience_years: -1 }).error).toBeDefined();
    });
  });
});
