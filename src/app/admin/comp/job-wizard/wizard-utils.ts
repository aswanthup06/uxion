import {
  CANONICAL_CITIES,
  INDIAN_STATES,
  GLOBAL_REGIONS,
  COUNTRIES,
} from "@/lib/supabase/locations-data";
import type { Job } from "@/app/types/job";
import type { OfficeLocation, SalaryPeriod, SalaryType } from "./types";
import { isDisclosedSalary } from "@/app/components/jobs/jobs-utils";
export { isDisclosedSalary };

let globalCscCities: Array<{ name: string; state: string; countryCode: string }> | null = null;
let cscCitiesPromise: Promise<Array<{ name: string; state: string; countryCode: string }>> | null = null;

export function getCachedCscCities(): Array<{ name: string; state: string; countryCode: string }> {
  return globalCscCities || [];
}

export function fetchCscCities(): Promise<Array<{ name: string; state: string; countryCode: string }>> {
  if (globalCscCities) return Promise.resolve(globalCscCities);
  if (cscCitiesPromise) return cscCitiesPromise;
  cscCitiesPromise = fetch("/api/locations?country=IN&type=cities")
    .then((res) => res.json())
    .then((data) => {
      if (Array.isArray(data)) {
        globalCscCities = data;
        return data;
      }
      return [];
    })
    .catch((err) => {
      console.warn("Could not load extended cities from API:", err);
      return [];
    });
  return cscCitiesPromise;
}

/**
 * Strips work-mode prefixes, parenthetical notes/eligibility constraints,
 * comma-separated state/country suffixes, and extra whitespace to return
 * a clean canonical or capitalized city name.
 */
export function cleanCityName(cityName?: string | null): string {
  if (!cityName) return "";
  let s = cityName.trim();
  if (!s) return "";

  // 1. Strip work mode prefixes (e.g. "On-site · ", "Hybrid - ", "Remote · ")
  s = s.replace(/^(on-?site|hybrid|remote)\s*[·•\-\|/:]\s*/i, "").trim();

  // 2. Strip parenthetical content (e.g. "(Telangana only)", "(Local only)", "(Worldwide)", "(Telangana)", "(TS)")
  s = s.replace(/\s*[\(\[].*?[\)\]]/g, "").trim();

  // 3. If there are commas (e.g. "Hyderabad, Telangana" or "Hyderabad, Telangana, India" or "Bengaluru, Karnataka"):
  if (s.includes(",")) {
    const parts = s.split(",").map((p) => p.trim()).filter(Boolean);
    if (parts.length > 0) {
      const p1Lower = (parts[1] || "").toLowerCase();
      const isStateOrCountry =
        INDIAN_STATES.some(
          (st) => st.name.toLowerCase() === p1Lower || st.code.toLowerCase() === p1Lower
        ) ||
        GLOBAL_REGIONS.some(
          (st) => st.name.toLowerCase() === p1Lower || st.code.toLowerCase() === p1Lower
        ) ||
        COUNTRIES.some(
          (co) => co.name.toLowerCase() === p1Lower || co.code.toLowerCase() === p1Lower
        ) ||
        /^(india|ind|in|usa|us|uk)$/i.test(p1Lower);

      const p1IsCanonicalCity = CANONICAL_CITIES.some(
        (c) => c.name.toLowerCase() === p1Lower || c.aliases.some((a) => a.toLowerCase() === p1Lower)
      );

      if (isStateOrCountry || !p1IsCanonicalCity) {
        s = parts[0];
      }
    }
  }

  // 4. Strip hyphens or dashes at the end or delimiters: "Hyderabad - Telangana"
  const hyphenParts = s.split(/\s+[-–—]\s+/);
  if (hyphenParts.length > 1) {
    const h1Lower = hyphenParts[1].toLowerCase();
    const isState = INDIAN_STATES.some((st) => st.name.toLowerCase() === h1Lower || st.code.toLowerCase() === h1Lower);
    if (isState) {
      s = hyphenParts[0];
    }
  }

  // 5. Strip any trailing "only", "preferred", etc.
  s = s.replace(/\b(only|preferred|talent only|residents only)\b/gi, "").trim();

  // 6. Check canonical city match to return standard casing/canonical name
  const sLower = s.toLowerCase();
  const canonical = CANONICAL_CITIES.find(
    (c) => c.name.toLowerCase() === sLower || c.aliases?.some((a) => a.toLowerCase() === sLower)
  );
  if (canonical) {
    return canonical.name;
  }

  return s.trim();
}

/**
 * Resolves the Indian state or global region for a given city or location string.
 * Handles messy inputs like "Hyderabad (Telangana only)", "Hyderabad, Telangana",
 * "Hyderabad (TS)", "Bangalore", or raw state names like "Telangana".
 */
export function resolveOfficeState(cityName?: string | null): string {
  if (!cityName) return "";
  const raw = cityName.trim();
  if (!raw) return "";

  // 1. Direct state name or code match (e.g. "Telangana", "TS", "Karnataka", "KA")
  const rawLower = raw.toLowerCase();
  const directState =
    INDIAN_STATES.find(
      (s) => s.name.toLowerCase() === rawLower || s.code.toLowerCase() === rawLower
    ) ||
    GLOBAL_REGIONS.find(
      (s) => s.name.toLowerCase() === rawLower || s.code.toLowerCase() === rawLower
    );
  if (directState) return directState.name;

  // 2. Check if a known state name or code is contained in parenthetical or after delimiter
  // e.g. "Hyderabad (Telangana only)" -> contains "Telangana"
  // e.g. "Hyderabad, Telangana" -> contains "Telangana"
  for (const s of INDIAN_STATES) {
    const stateRegex = new RegExp(`\\b${s.name}\\b`, "i");
    if (stateRegex.test(raw)) {
      return s.name;
    }
  }

  // Also check state codes in parentheses, e.g. "(TS)", "(KA)", "(MH)", "(KL)"
  const codeInParen = raw.match(
    /\b(AN|AP|AR|AS|BR|CH|CT|DH|DL|GA|GJ|HR|HP|JK|JH|KA|KL|LA|LD|MP|MH|MN|ML|MZ|NL|OR|PY|PB|RJ|SK|TN|TS|TR|UP|UK|WB)\b/i
  );
  if (codeInParen && (raw.includes("(") || raw.includes(","))) {
    const found = INDIAN_STATES.find((s) => s.code.toUpperCase() === codeInParen[1].toUpperCase());
    if (found) return found.name;
  }

  // 3. Clean the city name and match canonical cities
  const clean = cleanCityName(raw);
  const cleanLower = clean.toLowerCase();

  const canonical = CANONICAL_CITIES.find(
    (c) => c.name.toLowerCase() === cleanLower || c.aliases?.some((a) => a.toLowerCase() === cleanLower)
  );
  if (canonical?.state) return canonical.state;

  // 4. Check cached CSC cities
  const cscList = globalCscCities || getCachedCscCities();
  if (cscList && cscList.length > 0) {
    const csc = cscList.find((c) => c.name.toLowerCase() === cleanLower);
    if (csc?.state) return csc.state;
  }

  return "";
}

/**
 * Returns distinct state names for the given offices, resolving missing or messy states.
 */
export function getOfficeStates(offices: OfficeLocation[]): string[] {
  const states: string[] = [];
  for (const o of offices) {
    let st = (o.state || "").trim();
    // Clean any trailing "only" e.g. "Telangana only" -> "Telangana"
    st = st.replace(/\s+only$/i, "").trim();
    if (!st || !INDIAN_STATES.some((s) => s.name.toLowerCase() === st.toLowerCase())) {
      const resolved = resolveOfficeState(st) || (o.city ? resolveOfficeState(o.city) : "");
      if (resolved) st = resolved;
    }
    if (st && !states.some((existing) => existing.toLowerCase() === st.toLowerCase())) {
      states.push(st);
    }
  }
  return states;
}

/**
 * Parses office locations from a raw location string (e.g. "Hyderabad (Telangana only)",
 * "Bengaluru, Mumbai (Karnataka, Maharashtra only)", "On-site · Kochi", "Hybrid · Bengaluru, Mumbai").
 */
export function parseOfficesFromLocation(locationStr?: string | null): OfficeLocation[] {
  if (!locationStr) return [];
  let s = locationStr.trim();
  if (!s) return [];

  // Strip work mode prefixes
  s = s.replace(/^(on-?site|hybrid|remote)\s*[·•\-\|/:]\s*/i, "").trim();

  // Extract parenthetical notes (e.g. "(Telangana only)", "(Local only)")
  let parenNote = "";
  const parenMatch = s.match(/^(.*?)\s*[\(\[](.*?)[\)\]]$/);
  if (parenMatch) {
    s = parenMatch[1].trim();
    parenNote = parenMatch[2].trim();
  }

  if (!s) return [];

  // Split multiple cities if comma-separated
  const rawParts = s.split(",").map((p) => p.trim()).filter(Boolean);
  const offices: OfficeLocation[] = [];
  const seen = new Set<string>();

  // Check if comma parts are City, State, Country (e.g. "Hyderabad, Telangana, India")
  // vs multiple cities (e.g. "Bengaluru, Mumbai")
  let isCityStateCountry = false;
  if (rawParts.length >= 2) {
    const p1Lower = rawParts[1].toLowerCase();
    const p1IsState =
      INDIAN_STATES.some(
        (st) => st.name.toLowerCase() === p1Lower || st.code.toLowerCase() === p1Lower
      ) ||
      GLOBAL_REGIONS.some(
        (st) => st.name.toLowerCase() === p1Lower || st.code.toLowerCase() === p1Lower
      );
    const p1IsCountry = /^(india|ind|in|usa|us|uk)$/i.test(p1Lower);
    const p1IsCanonicalCity = CANONICAL_CITIES.some(
      (c) => c.name.toLowerCase() === p1Lower || c.aliases.some((a) => a.toLowerCase() === p1Lower)
    );

    if ((p1IsState || p1IsCountry) && !p1IsCanonicalCity) {
      isCityStateCountry = true;
    }
  }

  if (isCityStateCountry) {
    const cityClean = cleanCityName(rawParts[0]);
    if (cityClean && !/^(remote|worldwide|pan-india|anywhere|india)$/i.test(cityClean)) {
      const stateResolved =
        resolveOfficeState(rawParts[1]) ||
        resolveOfficeState(cityClean) ||
        (parenNote ? resolveOfficeState(parenNote) : "");
      offices.push({
        city: cityClean,
        state: stateResolved,
        country: "India",
        countryCode: "IN",
      });
    }
    return offices;
  }

  // Multiple cities or single city
  for (const part of rawParts) {
    const clean = cleanCityName(part);
    if (!clean || /^(remote|worldwide|pan-india|anywhere|india)$/i.test(clean)) {
      continue;
    }

    const cleanLower = clean.toLowerCase();
    if (seen.has(cleanLower)) continue;
    seen.add(cleanLower);

    const resolvedState =
      resolveOfficeState(clean) ||
      resolveOfficeState(part) ||
      (parenNote ? resolveOfficeState(parenNote) : "");

    offices.push({
      city: clean,
      state: resolvedState,
      country: "India",
      countryCode: "IN",
    });
  }

  return offices;
}

/**
 * Safely extracts clean office locations from a Job object, handling
 * physicalLocations, primaryCity, and legacy location strings.
 */
export function parseOfficesFromJob(job: Partial<Job>): OfficeLocation[] {
  let offices: OfficeLocation[] = [];

  // 1. If physicalLocations array exists and has entries
  if (Array.isArray(job.physicalLocations) && job.physicalLocations.length > 0) {
    const valid = job.physicalLocations.filter((pl) => Boolean(pl.city?.trim()));
    if (valid.length > 0) {
      offices = valid.map((pl) => {
        const clean = cleanCityName(pl.city!);
        const state = (pl.state || "").trim().replace(/\s+only$/i, "") || resolveOfficeState(clean || pl.city!);
        return {
          city: clean || pl.city!,
          state,
          country: pl.country || "India",
          countryCode: pl.countryCode || "IN",
        };
      });
    }
  }

  // 2. If primaryCity is present
  if (offices.length === 0 && job.primaryCity?.trim()) {
    const rawPrimary = job.primaryCity.trim();
    const parsedFromPrimary = parseOfficesFromLocation(rawPrimary);
    if (parsedFromPrimary.length > 0) {
      offices = parsedFromPrimary.map((o) => ({
        ...o,
        state: o.state || (job.primaryState || "").trim().replace(/\s+only$/i, "") || resolveOfficeState(o.city),
        country: job.primaryCountry || o.country || "India",
        countryCode: job.primaryCountryCode || o.countryCode || "IN",
      }));
    } else {
      const clean = cleanCityName(rawPrimary);
      if (clean && !/^(remote|worldwide|pan-india|anywhere|india)$/i.test(clean)) {
        offices = [
          {
            city: clean,
            state: (job.primaryState || "").trim().replace(/\s+only$/i, "") || resolveOfficeState(clean),
            country: job.primaryCountry || "India",
            countryCode: job.primaryCountryCode || "IN",
          },
        ];
      }
    }
  }

  // 3. Fallback to location string
  if (offices.length === 0 && job.location?.trim()) {
    offices = parseOfficesFromLocation(job.location);
  }

  return offices;
}

export function formatExperienceLabel(minVal: string, maxVal: string): string {
  const minNum = minVal.trim() === "" ? 0 : Number(minVal);
  const hasMax = maxVal.trim() !== "";
  const maxNum = hasMax ? Number(maxVal) : null;

  if (minNum === 0 && (maxNum === null || maxNum === 0)) {
    return "Fresher";
  }
  if (minNum === 0 && maxNum !== null && maxNum > 0) {
    return `0–${maxNum} years`;
  }
  if (maxNum !== null && maxNum > minNum) {
    return `${minNum}–${maxNum} years`;
  }
  if (maxNum !== null && maxNum === minNum) {
    return `${minNum} year${minNum === 1 ? "" : "s"}`;
  }
  return `${minNum}+ years`;
}

export function parseExperienceFromJob(job: Job): { min: string; max: string } {
  const value = (job.experience || "").trim();
  if (!value || /^fresher$/i.test(value)) {
    return { min: "0", max: "0" };
  }
  const range = value.match(/(\d+(?:\.\d+)?)\s*[-–]\s*(\d+(?:\.\d+)?)/);
  if (range) {
    return { min: range[1], max: range[2] };
  }
  const plus = value.match(/(\d+(?:\.\d+)?)\s*\+/);
  if (plus) {
    return { min: plus[1], max: "" };
  }
  const single = value.match(/(\d+(?:\.\d+)?)/);
  if (single) {
    return { min: single[1], max: single[1] };
  }
  return { min: "0", max: "0" };
}

export function dateForInput(value?: string): string {
  if (!value) return "";
  const dateOnly = value.match(/^(\d{4}-\d{2}-\d{2})/);
  if (dateOnly) return dateOnly[1];
  const dmy = value.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})/);
  if (dmy) {
    return `${dmy[3]}-${dmy[2].padStart(2, "0")}-${dmy[1].padStart(2, "0")}`;
  }
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "" : d.toISOString().slice(0, 10);
}

export function computeSubmitPostedDate(
  formPostedDate: string,
  todayStr: string,
  mode: string,
  initialJobPostedDate?: string
): string {
  if (mode === "edit" && initialJobPostedDate) {
    const initialInputDate = dateForInput(initialJobPostedDate);
    if (initialInputDate === formPostedDate) {
      const isMidnight =
        /T00:00:00(\.000)?Z?$/i.test(initialJobPostedDate) ||
        /00:00:00/.test(initialJobPostedDate);
      if (formPostedDate === todayStr && isMidnight) {
        return new Date().toISOString();
      }
      return initialJobPostedDate;
    }
  }

  if (formPostedDate === todayStr) {
    return new Date().toISOString();
  }

  return new Date(`${formPostedDate}T12:00:00.000Z`).toISOString();
}

export const WIZARD_STEPS = [
  {
    num: 1,
    tag: "01",
    label: "Role",
    brief: "Job title, company & type",
  },
  {
    num: 2,
    tag: "02",
    label: "Location",
    brief: "Offices & candidate residency",
  },
  {
    num: 3,
    tag: "03",
    label: "Compensation",
    brief: "Experience, salary & contact email",
  },
  {
    num: 4,
    tag: "04",
    label: "Review",
    brief: "Job description & publish",
  },
];

export function cleanDescriptionText(raw: string): string {
  if (!raw) return "";
  let text = raw.trim();

  // Strip code blocks if any
  text = text.replace(/^```[a-z]*\s*/i, "").replace(/```\s*$/i, "").trim();

  // 1. Remove leading metadata block if any (Role Title:, Company:, etc.)
  const lines = text.split("\n");
  let startIdx = 0;
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i].trim();
    if (/^(role(\s+title)?|job\s+title|company(\s+name)?|location|work\s+mode|experience(\s+level)?|salary|contact\s+email)\s*[:–—\-]/i.test(l)) {
      startIdx = i + 1;
    } else if (l === "" && startIdx > 0) {
      // Empty line after metadata block
      startIdx = i + 1;
      break;
    } else {
      break;
    }
  }

  if (startIdx > 0) {
    text = lines.slice(startIdx).join("\n").trim();
  }

  // 2. Remove trailing hashtag blocks
  text = text.replace(/(?:\r?\n)+(?:#[a-zA-Z0-9_\u00c0-\u024f-]+\s*)+$/gu, "").trim();

  // 3. Normalize section headers to standard format with line breaks
  text = text.replace(/^(About the (Role|Company)|Key Responsibilities|Responsibilities|Requirements|Skills|What we offer|Perks|Benefits):/gim, "\n\n$1:\n");

  // 4. Clean up excessive consecutive blank lines
  text = text.replace(/\n{3,}/g, "\n\n").trim();

  return text;
}

export const inputClass =
  "w-full rounded-control border border-border-default bg-surface-card px-3.5 py-2.5 text-sm text-text-primary outline-none transition placeholder:text-text-muted hover:border-border-strong focus:border-brand focus:ring-2 focus:ring-brand/20 disabled:cursor-not-allowed disabled:bg-surface-subtle";

export const labelClass =
  "mb-1.5 block text-xs font-semibold text-text-secondary";

export const SAMPLE_JOB_DESCRIPTION = `Role: Senior Frontend Engineer
Company: Zenoway Tech
Location: Bengaluru, Karnataka (Hybrid)
Employment Type: Full-time
Experience: 3 to 6 years
Salary: ₹18,00,000 - ₹26,00,000 per annum
Contact Email: careers@zenoway.online

About the Role:
We are looking for an experienced Senior Frontend Engineer to build high-performance web applications using Next.js, React, and TypeScript. You will collaborate closely with UI/UX designers and backend engineers to craft responsive, accessible interfaces.

Key Responsibilities:
- Build modular, accessible web interfaces using Next.js App Router and Tailwind CSS.
- Optimize web application performance, Core Web Vitals, and responsive layouts.
- Collaborate with product designers in Figma to implement design systems and reusable components.

Requirements:
- 3+ years of experience with React, Next.js, and TypeScript.
- Strong knowledge of modern CSS, Tailwind, state management, and web performance.
- Passion for great developer experience, automated testing, and semantic HTML.`;

export function getCurrencySymbol(currency: string = "INR"): string {
  switch (currency.toUpperCase()) {
    case "USD":
      return "$";
    case "EUR":
      return "€";
    case "GBP":
      return "£";
    case "AED":
      return "AED ";
    case "SGD":
      return "S$";
    case "CAD":
      return "CA$";
    case "INR":
    default:
      return "₹";
  }
}

export function formatSalaryBadge({
  isDisclosed = false,
  min = "",
  max = "",
  period = "YEAR",
  currency = "INR",
  type = "RANGE",
}: {
  isDisclosed?: boolean;
  min?: string;
  max?: string;
  period?: SalaryPeriod;
  currency?: string;
  type?: SalaryType;
}): string {
  if (!isDisclosed) return "Not Disclosed";

  const sym = getCurrencySymbol(currency);
  const normPositive = (val?: string) => {
    const cleaned = (val || "").trim();
    if (!cleaned) return "";
    const parsed = parseFloat(cleaned.replace(/,/g, ""));
    return Number.isFinite(parsed) && parsed > 0 ? cleaned : "";
  };
  const minClean = normPositive(min);
  const maxClean = normPositive(max);

  if (!minClean && !maxClean) return "Not Disclosed";

  if (period === "YEAR") {
    if (currency.toUpperCase() === "INR") {
      if (type === "FIXED" || (!maxClean && minClean)) {
        return `${sym}${minClean} LPA`;
      }
      if (type === "UP_TO" || (!minClean && maxClean)) {
        return `Up to ${sym}${maxClean} LPA`;
      }
      return `${sym}${minClean}–${maxClean} LPA`;
    } else {
      const suffix = " / yr";
      if (type === "FIXED" || (!maxClean && minClean)) {
        return `${sym}${minClean}k${suffix}`;
      }
      if (type === "UP_TO" || (!minClean && maxClean)) {
        return `Up to ${sym}${maxClean}k${suffix}`;
      }
      return `${sym}${minClean}k–${maxClean}k${suffix}`;
    }
  }

  const periodSuffix = period === "MONTH" ? " / month" : " / hour";
  const formatNum = (val: string) => {
    const n = parseFloat(val.replace(/,/g, ""));
    return isNaN(n) ? val : n.toLocaleString("en-IN");
  };

  if (type === "FIXED" || (!maxClean && minClean)) {
    return `${sym}${formatNum(minClean)}${periodSuffix}`;
  }
  if (type === "UP_TO" || (!minClean && maxClean)) {
    return `Up to ${sym}${formatNum(maxClean)}${periodSuffix}`;
  }
  return `${sym}${formatNum(minClean)} – ${sym}${formatNum(maxClean)}${periodSuffix}`;
}

export function calculateNumericSalary({
  isDisclosed = false,
  min = "",
  max = "",
  period = "YEAR",
  currency = "INR",
  type = "RANGE",
}: {
  isDisclosed?: boolean;
  min?: string;
  max?: string;
  period?: SalaryPeriod;
  currency?: string;
  type?: SalaryType;
}): { salaryMin?: number; salaryMax?: number } {
  if (!isDisclosed) {
    return { salaryMin: undefined, salaryMax: undefined };
  }

  const cleanNum = (val?: string): number | undefined => {
    if (!val) return undefined;
    const n = parseFloat(val.replace(/,/g, "").trim());
    return isNaN(n) ? undefined : n;
  };

  const rawMin = cleanNum(min);
  const rawMax = cleanNum(max);

  if (rawMin === undefined && rawMax === undefined) {
    return { salaryMin: undefined, salaryMax: undefined };
  }

  const isLpa = period === "YEAR" && currency.toUpperCase() === "INR";
  const multiplier = (raw: number) => {
    if (isLpa) {
      return raw < 1000 ? Math.round(raw * 100000) : Math.round(raw);
    }
    return Math.round(raw);
  };

  if (type === "UP_TO") {
    const finalMax = rawMax !== undefined ? multiplier(rawMax) : rawMin !== undefined ? multiplier(rawMin) : undefined;
    return { salaryMin: undefined, salaryMax: finalMax };
  }

  if (type === "FIXED") {
    const val = rawMin !== undefined ? multiplier(rawMin) : rawMax !== undefined ? multiplier(rawMax) : undefined;
    return { salaryMin: val, salaryMax: val };
  }

  const finalMin = rawMin !== undefined ? multiplier(rawMin) : undefined;
  const finalMax = rawMax !== undefined ? multiplier(rawMax) : undefined;

  return { salaryMin: finalMin, salaryMax: finalMax };
}

export function parseSalaryFromJob(job: Partial<Job>): {
  isDisclosed: boolean;
  min: string;
  max: string;
  currency: string;
  period: SalaryPeriod;
  type: SalaryType;
  formatted: string;
} {
  const raw = (job.salary || "").trim();
  const hasStructured =
    (job.salaryMin !== undefined && job.salaryMin !== null) ||
    (job.salaryMax !== undefined && job.salaryMax !== null);
  const hasTextSalary = isDisclosedSalary(raw);

  // If structured numeric salary or non-empty text salary is present, treat as disclosed
  const isDisclosed =
    job.salaryIsDisclosed === true ||
    hasStructured ||
    hasTextSalary;

  if (!isDisclosed) {
    return {
      isDisclosed: false,
      min: "",
      max: "",
      currency: "INR",
      period: "YEAR",
      type: "RANGE",
      formatted: "Not Disclosed",
    };
  }

  // Detect currency from raw text or job
  let currency = job.salaryCurrency || "INR";
  if (/[$]/i.test(raw) || /\busd\b/i.test(raw)) currency = "USD";
  else if (/[€]/i.test(raw) || /\beur\b/i.test(raw)) currency = "EUR";
  else if (/[£]/i.test(raw) || /\bgbp\b/i.test(raw)) currency = "GBP";
  else if (/[₹]/i.test(raw) || /\b(inr|rs|rupees?|lpa|lakhs?|lacs?)\b/i.test(raw)) currency = "INR";

  // Detect period from raw text or job
  let period: SalaryPeriod = (job.salaryPeriod as SalaryPeriod) || "YEAR";
  if (/(?:\/hour|\/hr|per\s*hour|hourly|\/h\b|\bph\b)/i.test(raw)) {
    period = "HOUR";
  } else if (/(?:\/month|\/m\b|per\s*month|monthly|\/mo\b|\bpm\b|\/pm\b)/i.test(raw)) {
    period = "MONTH";
  } else if (/(?:\/year|\/yr|per\s*annum|annually|p\.a\.|\/pa\b|\blpa\b|\blakhs?\b|\blacs?\b)/i.test(raw)) {
    period = "YEAR";
  }

  // If structured numeric values are already present on the job object
  if (job.salaryMin !== undefined || job.salaryMax !== undefined) {
    const isLpa = period === "YEAR" && currency.toUpperCase() === "INR";
    const minVal = job.salaryMin !== undefined
      ? isLpa ? String(job.salaryMin / 100000) : String(job.salaryMin)
      : "";
    const maxVal = job.salaryMax !== undefined
      ? isLpa ? String(job.salaryMax / 100000) : String(job.salaryMax)
      : "";

    let type: SalaryType = "RANGE";
    if (job.salaryMin === undefined && job.salaryMax !== undefined) {
      type = "UP_TO";
    } else if (job.salaryMin !== undefined && job.salaryMax !== undefined && job.salaryMin === job.salaryMax) {
      type = "FIXED";
    }

    return {
      isDisclosed: true,
      min: minVal,
      max: maxVal,
      currency,
      period,
      type,
      formatted: raw || formatSalaryBadge({ isDisclosed: true, min: minVal, max: maxVal, currency, period, type }),
    };
  }

  // Parse legacy string
  const isUpTo = /\b(?:up\s*to|upto|max(?:imum)?)\b/i.test(raw);

  // Strip commas inside numbers (e.g. "20,000" -> "20000", "12,00,000" -> "1200000")
  const cleanNumeric = raw.replace(/(\d+),(?=\d)/g, "$1").replace(/(\d+),(?=\d)/g, "$1");

  // 1. LPA / Lakhs match
  const lpaMatch = cleanNumeric.match(/(\d+(?:\.\d+)?)\s*(?:[-–—to~]\s*(\d+(?:\.\d+)?))?\s*(?:lpa|lakhs?|lacs?)/i);
  if (lpaMatch) {
    const min = isUpTo ? "" : lpaMatch[1];
    const max = isUpTo ? lpaMatch[1] : (lpaMatch[2] || lpaMatch[1]);
    const type: SalaryType = isUpTo ? "UP_TO" : !lpaMatch[2] ? "FIXED" : "RANGE";
    return {
      isDisclosed: true,
      min,
      max,
      currency: "INR",
      period: "YEAR",
      type,
      formatted: raw,
    };
  }

  // 2. Monthly format (handles "₹20,000 – ₹35,000 / month", "20k - 35k / m", "₹25000 / month")
  if (period === "MONTH") {
    const monthMatch = cleanNumeric.match(/(\d+(?:\.\d+)?)\s*(k\b)?\s*(?:[-–—to~]\s*[₹$€£]?\s*(\d+(?:\.\d+)?)\s*(k\b)?)?/i);
    if (monthMatch && monthMatch[1]) {
      let minRaw = monthMatch[1];
      if (monthMatch[2]) minRaw = String(parseFloat(minRaw) * 1000);

      let maxRaw = monthMatch[3] ? monthMatch[3] : "";
      if (monthMatch[4]) maxRaw = String(parseFloat(maxRaw) * 1000);

      const type: SalaryType = isUpTo ? "UP_TO" : (!maxRaw || maxRaw === minRaw ? "FIXED" : "RANGE");
      const min = isUpTo ? "" : minRaw;
      const max = isUpTo ? minRaw : (maxRaw || minRaw);

      return {
        isDisclosed: true,
        min,
        max,
        currency,
        period: "MONTH",
        type,
        formatted: raw,
      };
    }
  }

  // 3. Hourly format (handles "₹500 - ₹1,000 / hour", "50 / hr")
  if (period === "HOUR") {
    const hourMatch = cleanNumeric.match(/(\d+(?:\.\d+)?)\s*(?:[-–—to~]\s*[₹$€£]?\s*(\d+(?:\.\d+)?))?/i);
    if (hourMatch && hourMatch[1]) {
      const minRaw = hourMatch[1];
      const maxRaw = hourMatch[2] || "";
      const type: SalaryType = isUpTo ? "UP_TO" : (!maxRaw || maxRaw === minRaw ? "FIXED" : "RANGE");
      const min = isUpTo ? "" : minRaw;
      const max = isUpTo ? minRaw : (maxRaw || minRaw);

      return {
        isDisclosed: true,
        min,
        max,
        currency,
        period: "HOUR",
        type,
        formatted: raw,
      };
    }
  }

  // 4. Large annual rupee figures e.g. "₹12,00,000 - ₹18,00,000" or "1200000 - 1800000"
  const largeNumberMatch = cleanNumeric.match(/[₹$€£]?\s*(\d{5,9})\s*(?:[-–—to~]\s*[₹$€£]?\s*(\d{5,9}))?/i);
  if (largeNumberMatch && largeNumberMatch[1]) {
    const num1 = Number(largeNumberMatch[1]);
    const num2 = largeNumberMatch[2] ? Number(largeNumberMatch[2]) : null;

    if (currency === "INR" && num1 >= 100000) {
      // Annual LPA in India
      const minLpa = String(num1 / 100000);
      const maxLpa = num2 ? String(num2 / 100000) : minLpa;
      const type: SalaryType = isUpTo ? "UP_TO" : (!num2 || num2 === num1 ? "FIXED" : "RANGE");
      return {
        isDisclosed: true,
        min: isUpTo ? "" : minLpa,
        max: isUpTo ? minLpa : maxLpa,
        currency: "INR",
        period: "YEAR",
        type,
        formatted: raw,
      };
    } else if (currency === "INR" && num1 < 100000 && num1 >= 3000) {
      // Typical monthly range in India without explicit "/month" keyword
      const minMonthly = String(num1);
      const maxMonthly = num2 ? String(num2) : minMonthly;
      const type: SalaryType = isUpTo ? "UP_TO" : (!num2 || num2 === num1 ? "FIXED" : "RANGE");
      return {
        isDisclosed: true,
        min: isUpTo ? "" : minMonthly,
        max: isUpTo ? minMonthly : maxMonthly,
        currency: "INR",
        period: "MONTH",
        type,
        formatted: raw,
      };
    }
  }

  // 5. USD / EUR / GBP format e.g. "$80k - $120k", "$80,000 - $120,000"
  if (currency !== "INR") {
    const usdMatch = cleanNumeric.match(/(\d+(?:\.\d+)?)\s*(k\b)?\s*(?:[-–—to~]\s*[₹$€£]?\s*(\d+(?:\.\d+)?)\s*(k\b)?)?/i);
    if (usdMatch && usdMatch[1]) {
      let num1 = parseFloat(usdMatch[1]);
      if (usdMatch[2]) num1 = num1 * 1000;
      let num2 = usdMatch[3] ? parseFloat(usdMatch[3]) : null;
      if (num2 && usdMatch[4]) num2 = num2 * 1000;

      // In USD, annual salaries are typically expressed in k (e.g. 80-120k)
      let minStr = String(num1);
      let maxStr = num2 ? String(num2) : minStr;
      if (num1 >= 1000 && period === "YEAR") {
        minStr = String(num1 / 1000);
        maxStr = num2 ? String(num2 / 1000) : minStr;
      }

      const type: SalaryType = isUpTo ? "UP_TO" : (!num2 || num2 === num1 ? "FIXED" : "RANGE");
      return {
        isDisclosed: true,
        min: isUpTo ? "" : minStr,
        max: isUpTo ? minStr : maxStr,
        currency,
        period,
        type,
        formatted: raw,
      };
    }
  }

  // 6. Generic number extraction
  const genericMatch = cleanNumeric.match(/(\d+(?:\.\d+)?)\s*(?:[-–—to~]\s*(\d+(?:\.\d+)?))?/);
  if (genericMatch && genericMatch[1]) {
    const num1 = genericMatch[1];
    const num2 = genericMatch[2] || "";
    const type: SalaryType = isUpTo ? "UP_TO" : (!num2 || num2 === num1 ? "FIXED" : "RANGE");
    return {
      isDisclosed: true,
      min: isUpTo ? "" : num1,
      max: isUpTo ? num1 : (num2 || num1),
      currency,
      period,
      type,
      formatted: raw,
    };
  }

  return {
    isDisclosed: true,
    min: "",
    max: "",
    currency,
    period,
    type: "RANGE",
    formatted: raw,
  };
}
