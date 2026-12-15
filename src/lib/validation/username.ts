export const USERNAME_MIN_LENGTH = 3;
export const USERNAME_MAX_LENGTH = 30;
export const USERNAME_REGEX = /^[a-z0-9](?:[a-z0-9-]{1,28}[a-z0-9])?$/;

export const RESERVED_USERNAMES = new Set([
  "admin",
  "administrator",
  "api",
  "app",
  "auth",
  "blog",
  "candidate",
  "candidates",
  "careers",
  "communities",
  "community",
  "company",
  "companies",
  "contact",
  "dashboard",
  "edit",
  "explore",
  "help",
  "home",
  "in",
  "job",
  "jobs",
  "join",
  "login",
  "logout",
  "me",
  "new",
  "notifications",
  "null",
  "official",
  "post-job",
  "pricing",
  "privacy",
  "privacy-policy",
  "profile",
  "profiles",
  "recruiter",
  "recruiters",
  "referral",
  "referrals",
  "resume",
  "resume-builder",
  "robots",
  "root",
  "search",
  "settings",
  "signin",
  "signup",
  "sitemap",
  "staff",
  "support",
  "system",
  "talent",
  "talents",
  "team",
  "terms",
  "undefined",
  "user",
  "users",
  "uxion",
  "verify",
  "www",
  "zenoway",
]);

export interface UsernameValidationResult {
  valid: boolean;
  normalized: string;
  error?: string;
}

/**
 * Strips whitespace, leading `@` or `/in/` prefixes, and lowercases a candidate username.
 */
export function normalizeUsername(raw?: string | null): string {
  if (!raw) return "";
  return raw
    .trim()
    .replace(/^https?:\/\/[^/]+/i, "")
    .replace(/^\/?in\//i, "")
    .replace(/^@+/, "")
    .trim()
    .toLowerCase();
}

/**
 * Validates that a username satisfies format, length, and reserved-word rules.
 */
export function validateUsername(raw?: string | null): UsernameValidationResult {
  const normalized = normalizeUsername(raw);

  if (!normalized) {
    return {
      valid: false,
      normalized: "",
      error: "Username is required.",
    };
  }

  if (normalized.length < USERNAME_MIN_LENGTH) {
    return {
      valid: false,
      normalized,
      error: `Username must be at least ${USERNAME_MIN_LENGTH} characters.`,
    };
  }

  if (normalized.length > USERNAME_MAX_LENGTH) {
    return {
      valid: false,
      normalized,
      error: `Username must be ${USERNAME_MAX_LENGTH} characters or less.`,
    };
  }

  if (normalized.includes("--")) {
    return {
      valid: false,
      normalized,
      error: "Username cannot contain consecutive hyphens (--).",
    };
  }

  if (!USERNAME_REGEX.test(normalized)) {
    return {
      valid: false,
      normalized,
      error:
        "Use only lowercase letters, numbers, and single hyphens (must start and end with a letter or number).",
    };
  }

  if (RESERVED_USERNAMES.has(normalized)) {
    return {
      valid: false,
      normalized,
      error: "This username is reserved and cannot be claimed.",
    };
  }

  return { valid: true, normalized };
}

/**
 * Builds a clean suggested username slug from a user's full name (or email fallback).
 */
export function suggestUsernameFromName(
  fullName?: string | null,
  fallbackSeed?: string | null
): string {
  const sanitize = (text: string) =>
    text
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/-{2,}/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, USERNAME_MAX_LENGTH)
      .replace(/-+$/g, "");

  const fromName = fullName ? sanitize(fullName) : "";
  if (fromName.length >= USERNAME_MIN_LENGTH && !RESERVED_USERNAMES.has(fromName)) {
    return fromName;
  }

  const emailPrefix = fallbackSeed?.includes("@")
    ? fallbackSeed.split("@")[0]
    : fallbackSeed || "";
  const fromSeed = emailPrefix ? sanitize(emailPrefix) : "";
  if (fromSeed.length >= USERNAME_MIN_LENGTH && !RESERVED_USERNAMES.has(fromSeed)) {
    return fromSeed;
  }

  return "";
}

/**
 * Returns the canonical public path for a candidate: `/in/<username>` when a valid
 * username is set, otherwise `/candidates/<id>`.
 */
export function getPublicProfilePath(candidate: {
  id: string;
  username?: string | null;
}): string {
  const check = validateUsername(candidate.username);
  if (check.valid) {
    return `/in/${check.normalized}`;
  }
  return `/candidates/${candidate.id}`;
}

/**
 * Builds a valid base username slug from a display name, falling back to a short user ID.
 */
export function buildUsernameSlug(
  fullName?: string | null,
  fallbackId?: string | null
): string {
  const raw = (fullName || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, USERNAME_MAX_LENGTH)
    .replace(/-+$/g, "");

  if (raw.length >= USERNAME_MIN_LENGTH && !RESERVED_USERNAMES.has(raw)) {
    return raw;
  }

  const shortId = (fallbackId || "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
    .slice(0, 6);
  return `user-${shortId || "member"}`;
}
