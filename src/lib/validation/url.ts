// src/lib/validation/url.ts
// Shared URL and redirect-path sanitization helpers to prevent XSS and open redirects.

/**
 * Validates and normalizes an external HTTP/HTTPS URL.
 * Rejects javascript:, data:, vbscript:, file:, and malformed URLs.
 * Prepends https:// when protocol is omitted (e.g. "acme.com").
 */
export function normalizeHttpUrl(
  raw?: string | null,
  maxLength: number = 300
): string | null {
  const value = raw?.trim();
  if (!value || value.length > maxLength) return null;

  if (/^(javascript|data|vbscript|file):/i.test(value)) {
    return null;
  }

  try {
    const candidate = /^https?:\/\//i.test(value) ? value : `https://${value}`;
    const url = new URL(candidate);
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return null;
    }
    if (!url.hostname || !url.hostname.includes(".")) {
      return null;
    }
    return url.toString();
  } catch {
    return null;
  }
}

/**
 * Validates that a user-supplied URL string is either empty or a valid HTTP/HTTPS URL.
 */
export function isValidOptionalHttpUrl(raw?: string | null): boolean {
  const value = raw?.trim();
  if (!value) return true;
  return normalizeHttpUrl(value) !== null;
}

/**
 * Sanitizes an internal redirect path to prevent open redirects (including // and /\ tricks).
 */
export function sanitizeRelativeRedirectPath(
  raw?: string | null,
  fallback: string = "/jobs",
): string {
  if (!raw || typeof raw !== "string") return fallback;
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/")) return fallback;
  // Block protocol-relative (//) and backslash-prefixed (/\) paths
  if (/^[/\\]{2}/.test(trimmed) || trimmed.includes("\\")) {
    return fallback;
  }
  try {
    const parsed = new URL(trimmed, "https://www.zenoway.online");
    if (parsed.origin !== "https://www.zenoway.online") {
      return fallback;
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}
