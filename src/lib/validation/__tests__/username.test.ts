import { describe, expect, it } from "vitest";
import {
  getPublicProfilePath,
  normalizeUsername,
  suggestUsernameFromName,
  validateUsername,
} from "../username";

describe("username validation helpers", () => {
  it("normalizes uppercase, whitespace, leading @, and full /in/ URLs", () => {
    expect(normalizeUsername("  @Aswanth  ")).toBe("aswanth");
    expect(normalizeUsername("https://zenoway.online/in/Aarav-Mehta")).toBe("aarav-mehta");
    expect(normalizeUsername("/in/diya-nair")).toBe("diya-nair");
  });

  it("accepts valid 3-30 char lowercase alphanumeric and single-hyphen usernames", () => {
    expect(validateUsername("aswanth")).toEqual({
      valid: true,
      normalized: "aswanth",
    });
    expect(validateUsername("aswanth-p-01")).toEqual({
      valid: true,
      normalized: "aswanth-p-01",
    });
    expect(validateUsername("abc")).toEqual({
      valid: true,
      normalized: "abc",
    });
  });

  it("rejects short, long, malformed, dot-containing, consecutive-hyphen, and reserved usernames", () => {
    expect(validateUsername("ab").valid).toBe(false);
    expect(validateUsername("a".repeat(31)).valid).toBe(false);
    expect(validateUsername("-aswanth").valid).toBe(false);
    expect(validateUsername("aswanth-").valid).toBe(false);
    expect(validateUsername("aswanth--dev").valid).toBe(false);
    expect(validateUsername("aswanth.dev").valid).toBe(false);
    expect(validateUsername("aswanth_dev").valid).toBe(false);
    expect(validateUsername("admin").valid).toBe(false);
    expect(validateUsername("zenoway").valid).toBe(false);
    expect(validateUsername("in").valid).toBe(false);
  });

  it("suggests clean slugs from names or email seeds", () => {
    expect(suggestUsernameFromName("Aswanth P")).toBe("aswanth-p");
    expect(suggestUsernameFromName("Aarav Mehta")).toBe("aarav-mehta");
    expect(suggestUsernameFromName("A", "rohan.kulkarni@example.com")).toBe("rohan-kulkarni");
    expect(suggestUsernameFromName("Admin")).toBe("");
  });

  it("builds canonical public profile paths with /in/<username> priority and UUID fallback", () => {
    expect(getPublicProfilePath({ id: "uuid-123", username: "aswanth" })).toBe(
      "/in/aswanth"
    );
    expect(getPublicProfilePath({ id: "uuid-123", username: null })).toBe(
      "/candidates/uuid-123"
    );
    expect(getPublicProfilePath({ id: "uuid-123", username: "admin" })).toBe(
      "/candidates/uuid-123"
    );
  });
});
