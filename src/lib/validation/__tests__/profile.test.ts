import { describe, it, expect } from "vitest";
import { PROFILE_LIMITS, validateAndSanitizeProfilePayload } from "../profile";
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
});
