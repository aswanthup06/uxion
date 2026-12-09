import { describe, it, expect } from "vitest";
import {
  normalizeHttpUrl,
  isValidOptionalHttpUrl,
  sanitizeRelativeRedirectPath,
} from "../url";

describe("URL & Redirect Sanitization Helpers", () => {
  describe("normalizeHttpUrl", () => {
    it("accepts valid http and https URLs and normalizes bare domains", () => {
      expect(normalizeHttpUrl("https://zenoway.online/jobs")).toBe(
        "https://zenoway.online/jobs"
      );
      expect(normalizeHttpUrl("http://acme.org")).toBe("http://acme.org/");
      expect(normalizeHttpUrl("acme.com")).toBe("https://acme.com/");
    });

    it("rejects dangerous URI schemes and malformed values", () => {
      expect(normalizeHttpUrl("javascript:alert(1)")).toBeNull();
      expect(normalizeHttpUrl("  JaVaScRiPt:alert(document.cookie)")).toBeNull();
      expect(normalizeHttpUrl("data:text/html,<script>alert(1)</script>")).toBeNull();
      expect(normalizeHttpUrl("vbscript:msgbox(1)")).toBeNull();
      expect(normalizeHttpUrl("file:///etc/passwd")).toBeNull();
      expect(normalizeHttpUrl("not a host")).toBeNull();
      expect(normalizeHttpUrl("")).toBeNull();
      expect(normalizeHttpUrl(`https://example.com/${"a".repeat(300)}`)).toBeNull();
    });
  });

  describe("isValidOptionalHttpUrl", () => {
    it("allows empty values and valid URLs while rejecting unsafe schemes", () => {
      expect(isValidOptionalHttpUrl("")).toBe(true);
      expect(isValidOptionalHttpUrl("   ")).toBe(true);
      expect(isValidOptionalHttpUrl("https://company.com")).toBe(true);
      expect(isValidOptionalHttpUrl("javascript:alert(1)")).toBe(false);
    });
  });

  describe("sanitizeRelativeRedirectPath", () => {
    it("preserves safe internal relative paths with query and hash", () => {
      expect(sanitizeRelativeRedirectPath("/jobs?page=2#top")).toBe("/jobs?page=2#top");
      expect(sanitizeRelativeRedirectPath("/admin/jobs", "/admin")).toBe("/admin/jobs");
    });

    it("blocks protocol-relative, backslash, and absolute external redirect tricks", () => {
      expect(sanitizeRelativeRedirectPath("//evil.com", "/jobs")).toBe("/jobs");
      expect(sanitizeRelativeRedirectPath("/\\evil.com", "/jobs")).toBe("/jobs");
      expect(sanitizeRelativeRedirectPath("https://evil.com/phish", "/jobs")).toBe("/jobs");
      expect(sanitizeRelativeRedirectPath("javascript:alert(1)", "/admin")).toBe("/admin");
      expect(sanitizeRelativeRedirectPath(null, "/admin")).toBe("/admin");
    });
  });
});
