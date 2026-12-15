import { normalizeHttpUrl } from "./url";

export const PROFILE_LIMITS = {
  fullNameMin: 2,
  fullNameMax: 100,
  headlineMax: 140,
  locationMax: 120,
  phoneMinDigits: 7,
  phoneMaxChars: 20,
  expectedSalaryMax: 120,
  noticePeriodMax: 80,
  summaryMax: 500,
  urlMax: 300,
  resumeNameMax: 160,
  skillsMaxCount: 15,
  skillMaxLen: 80,
  categoriesMaxCount: 3,
  categoryMaxLen: 80,
  targetRolesMaxCount: 5,
  targetRoleMaxLen: 100,
  targetLocationsMaxCount: 5,
  targetLocationMaxLen: 100,
  workModesMaxCount: 5,
  workModeMaxLen: 40,
  experiencesMaxCount: 25,
  expRoleMax: 120,
  expCompanyMax: 120,
  expDateMax: 32,
  expDescriptionMax: 500,
  educationsMaxCount: 15,
  eduDegreeMax: 140,
  eduInstitutionMax: 160,
  eduFieldMax: 140,
  eduGradeMax: 60,
  eduMinYear: 1950,
  eduMaxYear: 2035,
  projectsMaxCount: 3,
  projTitleMax: 140,
  projCategoryMax: 80,
  projRoleMax: 100,
  projYearMax: 10,
  projDescriptionMax: 500,
  projImpactMax: 200,
  projTagsMaxCount: 8,
  projTagMaxLen: 50,
  customLinksMaxCount: 5,
  customLinkLabelMax: 40,
} as const;

export interface ExperienceDateRange {
  start_date?: string | null;
  end_date?: string | null;
  is_current?: boolean | null;
}

/**
 * Parses an optional experience_years value (number or numeric string) within [0, 50],
 * rounded to one decimal place. Returns null for null/empty/invalid inputs.
 */
export function parseExperienceYears(raw: unknown): number | null {
  if (raw === null || raw === undefined || typeof raw === "boolean") {
    return null;
  }
  let num: number;
  if (typeof raw === "number") {
    num = raw;
  } else if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    num = Number(trimmed);
  } else {
    return null;
  }
  if (!Number.isFinite(num) || num < 0 || num > 50) {
    return null;
  }
  return Math.round(num * 10) / 10;
}

function parseYmToMonths(ym?: string | null): number | null {
  if (!ym) return null;
  const match = /^(\d{4})-(\d{1,2})$/.exec(ym.trim());
  if (!match) return null;
  const year = parseInt(match[1], 10);
  const month = parseInt(match[2], 10);
  if (!Number.isFinite(year) || !Number.isFinite(month) || month < 1 || month > 12) {
    return null;
  }
  return year * 12 + (month - 1);
}

/**
 * Auto-calculates total years of experience from work history entries (YYYY-MM),
 * rounded to one decimal place.
 */
export function computeExperienceYears(experiences: ExperienceDateRange[]): number {
  if (!experiences || experiences.length === 0) return 0;
  const now = new Date();
  const currentMonths = now.getFullYear() * 12 + now.getMonth();
  let totalMonths = 0;

  for (const exp of experiences) {
    const start = parseYmToMonths(exp.start_date);
    if (start === null) continue;
    const end = exp.is_current
      ? currentMonths
      : parseYmToMonths(exp.end_date) ?? currentMonths;
    if (end >= start) {
      totalMonths += Math.max(1, end - start + 1);
    }
  }

  return Math.max(0, Math.round((totalMonths / 12) * 10) / 10);
}

/**
 * Resolves the experience years to display: uses explicit manual override when set
 * (including 0 for Fresher), otherwise falls back to auto-calculated history if > 0.
 */
export function resolveDisplayExperienceYears(
  explicitYears: unknown,
  experiences: ExperienceDateRange[]
): number | null {
  const manual = parseExperienceYears(explicitYears);
  if (manual !== null) return manual;
  const auto = computeExperienceYears(experiences);
  return auto > 0 ? auto : null;
}

export interface ProfilePayloadInput {
  full_name?: unknown;
  headline?: unknown;
  location?: unknown;
  phone?: unknown;
  expected_salary?: unknown;
  notice_period?: unknown;
  show_immediate_badge?: unknown;
  summary?: unknown;
  resume_url?: unknown;
  resume_name?: unknown;
  skills?: unknown;
  categories?: unknown;
  target_roles?: unknown;
  target_locations?: unknown;
  work_modes?: unknown;
  portfolio_url?: unknown;
  linkedin_url?: unknown;
  github_url?: unknown;
  behance_url?: unknown;
  experience_years?: unknown;
  custom_links?: unknown;
  experiences?: unknown;
  educations?: unknown;
  projects?: unknown;
}

function cleanOptionalText(
  raw: unknown,
  maxLen: number,
  fieldLabel: string
): { value: string | null; error?: string } {
  if (raw === undefined || raw === null) return { value: null };
  if (typeof raw !== "string") {
    return { value: null, error: `${fieldLabel} must be a string.` };
  }
  const trimmed = raw.trim();
  if (!trimmed) return { value: null };
  if (trimmed.length > maxLen) {
    return {
      value: null,
      error: `${fieldLabel} must be ${maxLen} characters or fewer.`,
    };
  }
  return { value: trimmed };
}

function cleanStringArray(
  raw: unknown,
  maxCount: number,
  maxItemLen: number,
  fieldLabel: string
): { value?: string[]; error?: string } {
  if (raw === undefined) return {};
  if (!Array.isArray(raw)) {
    return { error: `${fieldLabel} must be an array.` };
  }
  if (raw.length > maxCount) {
    return { error: `${fieldLabel} cannot exceed ${maxCount} items.` };
  }
  const result: string[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (typeof item !== "string") {
      return { error: `${fieldLabel} entries must be strings.` };
    }
    const trimmed = item.trim();
    if (!trimmed) continue;
    if (trimmed.length > maxItemLen) {
      return {
        error: `${fieldLabel} items must be ${maxItemLen} characters or fewer.`,
      };
    }
    const key = trimmed.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(trimmed);
    }
  }
  return { value: result };
}

function cleanOptionalUrl(
  raw: unknown,
  fieldLabel: string
): { value: string | null; error?: string } {
  if (raw === undefined || raw === null) return { value: null };
  if (typeof raw !== "string") {
    return { value: null, error: `${fieldLabel} must be a string.` };
  }
  const trimmed = raw.trim();
  if (!trimmed) return { value: null };
  if (trimmed.length > PROFILE_LIMITS.urlMax) {
    return {
      value: null,
      error: `${fieldLabel} must be ${PROFILE_LIMITS.urlMax} characters or fewer.`,
    };
  }
  const normalized = normalizeHttpUrl(trimmed, PROFILE_LIMITS.urlMax);
  if (!normalized) {
    return {
      value: null,
      error: `${fieldLabel} must be a valid http(s) URL.`,
    };
  }
  return { value: normalized };
}

export function validatePhone(raw: unknown): { value: string | null; error?: string } {
  if (raw === undefined || raw === null) return { value: null };
  if (typeof raw !== "string") {
    return { value: null, error: "Phone number must be a string." };
  }
  const trimmed = raw.trim();
  if (!trimmed) return { value: null };
  if (trimmed.length > PROFILE_LIMITS.phoneMaxChars) {
    return {
      value: null,
      error: `Phone number must be ${PROFILE_LIMITS.phoneMaxChars} characters or fewer.`,
    };
  }
  if (!/^[+\d\s().-]+$/.test(trimmed)) {
    return {
      value: null,
      error: "Phone number contains invalid characters.",
    };
  }
  const digits = trimmed.replace(/\D/g, "");
  if (digits.length < PROFILE_LIMITS.phoneMinDigits || digits.length > 16) {
    return {
      value: null,
      error: "Phone number must contain between 7 and 16 digits.",
    };
  }
  return { value: trimmed };
}

export function validateAndSanitizeProfilePayload(
  input: unknown
): { data?: Record<string, unknown>; error?: string } {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { error: "Invalid profile payload." };
  }

  const body = input as ProfilePayloadInput;
  const out: Record<string, unknown> = {};

  if ("full_name" in body) {
    const res = cleanOptionalText(body.full_name, PROFILE_LIMITS.fullNameMax, "Full name");
    if (res.error) return { error: res.error };
    if (res.value !== null && res.value.length < PROFILE_LIMITS.fullNameMin) {
      return { error: `Full name must be at least ${PROFILE_LIMITS.fullNameMin} characters.` };
    }
    out.full_name = res.value;
  }

  if ("headline" in body) {
    const res = cleanOptionalText(body.headline, PROFILE_LIMITS.headlineMax, "Headline");
    if (res.error) return { error: res.error };
    out.headline = res.value;
  }

  if ("location" in body) {
    const res = cleanOptionalText(body.location, PROFILE_LIMITS.locationMax, "Location");
    if (res.error) return { error: res.error };
    out.location = res.value;
  }

  if ("phone" in body) {
    const res = validatePhone(body.phone);
    if (res.error) return { error: res.error };
    out.phone = res.value;
  }

  if ("expected_salary" in body) {
    const res = cleanOptionalText(
      body.expected_salary,
      PROFILE_LIMITS.expectedSalaryMax,
      "Expected salary"
    );
    if (res.error) return { error: res.error };
    out.expected_salary = res.value;
  }

  if ("notice_period" in body) {
    const res = cleanOptionalText(
      body.notice_period,
      PROFILE_LIMITS.noticePeriodMax,
      "Notice period"
    );
    if (res.error) return { error: res.error };
    out.notice_period = res.value;
  }

  if ("show_immediate_badge" in body) {
    if (
      body.show_immediate_badge !== undefined &&
      typeof body.show_immediate_badge !== "boolean"
    ) {
      return { error: "Show immediate badge must be a boolean." };
    }
    if (typeof body.show_immediate_badge === "boolean") {
      out.show_immediate_badge = body.show_immediate_badge;
    }
  }

  if ("summary" in body) {
    const res = cleanOptionalText(body.summary, PROFILE_LIMITS.summaryMax, "Bio");
    if (res.error) return { error: res.error };
    out.summary = res.value;
  }

  if ("resume_name" in body) {
    const res = cleanOptionalText(body.resume_name, PROFILE_LIMITS.resumeNameMax, "Resume name");
    if (res.error) return { error: res.error };
    out.resume_name = res.value;
  }

  if ("resume_url" in body) {
    const res = cleanOptionalText(body.resume_url, 500, "Resume path");
    if (res.error) return { error: res.error };
    out.resume_url = res.value;
  }

  for (const [key, label] of [
    ["portfolio_url", "Portfolio URL"],
    ["linkedin_url", "LinkedIn URL"],
    ["github_url", "GitHub URL"],
    ["behance_url", "Behance URL"],
  ] as const) {
    if (key in body) {
      const res = cleanOptionalUrl(body[key], label);
      if (res.error) return { error: res.error };
      out[key] = res.value;
    }
  }

  if ("experience_years" in body) {
    if (
      body.experience_years === null ||
      body.experience_years === undefined ||
      (typeof body.experience_years === "string" && body.experience_years.trim() === "")
    ) {
      out.experience_years = null;
    } else {
      const parsed = parseExperienceYears(body.experience_years);
      if (parsed === null) {
        return {
          error: "Total years of experience must be between 0 and 50.",
        };
      }
      out.experience_years = parsed;
    }
  }

  if ("custom_links" in body) {
    if (!Array.isArray(body.custom_links)) {
      return { error: "Custom links must be an array." };
    }
    if (body.custom_links.length > PROFILE_LIMITS.customLinksMaxCount) {
      return {
        error: `You can add up to ${PROFILE_LIMITS.customLinksMaxCount} additional links.`,
      };
    }
    const sanitizedLinks: { id: string; label: string; url: string }[] = [];
    for (const item of body.custom_links) {
      if (!item || typeof item !== "object" || Array.isArray(item)) {
        return { error: "Invalid custom link entry." };
      }
      const linkObj = item as Record<string, unknown>;
      const urlRes = cleanOptionalUrl(linkObj.url, "Link URL");
      if (urlRes.error || !urlRes.value) {
        return { error: urlRes.error || "Please enter a valid http(s) URL for each link." };
      }
      const labelRes = cleanOptionalText(
        linkObj.label,
        PROFILE_LIMITS.customLinkLabelMax,
        "Link label"
      );
      if (labelRes.error) return { error: labelRes.error };

      sanitizedLinks.push({
        id:
          typeof linkObj.id === "string"
            ? linkObj.id.slice(0, 64)
            : `link_${sanitizedLinks.length}`,
        label: labelRes.value || "Website",
        url: urlRes.value,
      });
    }
    out.custom_links = sanitizedLinks;
  }

  if ("skills" in body) {
    const res = cleanStringArray(
      body.skills,
      PROFILE_LIMITS.skillsMaxCount,
      PROFILE_LIMITS.skillMaxLen,
      "Skills"
    );
    if (res.error) return { error: res.error };
    out.skills = res.value;
  }

  if ("categories" in body) {
    const res = cleanStringArray(
      body.categories,
      PROFILE_LIMITS.categoriesMaxCount,
      PROFILE_LIMITS.categoryMaxLen,
      "Categories"
    );
    if (res.error) return { error: res.error };
    out.categories = res.value;
  }

  if ("target_roles" in body) {
    const res = cleanStringArray(
      body.target_roles,
      PROFILE_LIMITS.targetRolesMaxCount,
      PROFILE_LIMITS.targetRoleMaxLen,
      "Target roles"
    );
    if (res.error) return { error: res.error };
    out.target_roles = res.value;
  }

  if ("target_locations" in body) {
    const res = cleanStringArray(
      body.target_locations,
      PROFILE_LIMITS.targetLocationsMaxCount,
      PROFILE_LIMITS.targetLocationMaxLen,
      "Target locations"
    );
    if (res.error) return { error: res.error };
    out.target_locations = res.value;
  }

  if ("work_modes" in body) {
    const res = cleanStringArray(
      body.work_modes,
      PROFILE_LIMITS.workModesMaxCount,
      PROFILE_LIMITS.workModeMaxLen,
      "Work modes"
    );
    if (res.error) return { error: res.error };
    out.work_modes = res.value;
  }

  if ("experiences" in body) {
    if (!Array.isArray(body.experiences)) {
      return { error: "Experiences must be an array." };
    }
    if (body.experiences.length > PROFILE_LIMITS.experiencesMaxCount) {
      return {
        error: `Experiences cannot exceed ${PROFILE_LIMITS.experiencesMaxCount} entries.`,
      };
    }
    const sanitizedExps: Record<string, unknown>[] = [];
    for (const item of body.experiences) {
      if (!item || typeof item !== "object" || Array.isArray(item)) {
        return { error: "Invalid experience entry." };
      }
      const exp = item as Record<string, unknown>;
      const role = cleanOptionalText(exp.role, PROFILE_LIMITS.expRoleMax, "Experience role");
      if (role.error || !role.value) {
        return { error: role.error || "Experience role is required." };
      }
      const company = cleanOptionalText(
        exp.company,
        PROFILE_LIMITS.expCompanyMax,
        "Experience company"
      );
      if (company.error || !company.value) {
        return { error: company.error || "Experience company is required." };
      }
      const companyUrl = cleanOptionalUrl(exp.company_url, "Company URL");
      if (companyUrl.error) return { error: companyUrl.error };
      const startDate = cleanOptionalText(
        exp.start_date,
        PROFILE_LIMITS.expDateMax,
        "Experience start date"
      );
      if (startDate.error) return { error: startDate.error };
      const endDate = cleanOptionalText(
        exp.end_date,
        PROFILE_LIMITS.expDateMax,
        "Experience end date"
      );
      if (endDate.error) return { error: endDate.error };
      const isCurrent = Boolean(exp.is_current);
      if (!isCurrent && startDate.value && endDate.value && endDate.value < startDate.value) {
        return { error: "Experience end date cannot be earlier than start date." };
      }
      const description = cleanOptionalText(
        exp.description,
        PROFILE_LIMITS.expDescriptionMax,
        "Experience description"
      );
      if (description.error) return { error: description.error };

      sanitizedExps.push({
        id: typeof exp.id === "string" ? exp.id.slice(0, 64) : `exp_${sanitizedExps.length}`,
        role: role.value,
        company: company.value,
        company_url: companyUrl.value,
        employment_type:
          typeof exp.employment_type === "string" && exp.employment_type.trim()
            ? exp.employment_type.trim().slice(0, 40)
            : null,
        start_date: startDate.value || "",
        end_date: isCurrent ? null : endDate.value,
        is_current: isCurrent,
        description: description.value,
      });
    }
    out.experiences = sanitizedExps;
  }

  if ("educations" in body) {
    if (!Array.isArray(body.educations)) {
      return { error: "Educations must be an array." };
    }
    if (body.educations.length > PROFILE_LIMITS.educationsMaxCount) {
      return {
        error: `Educations cannot exceed ${PROFILE_LIMITS.educationsMaxCount} entries.`,
      };
    }
    const sanitizedEdus: Record<string, unknown>[] = [];
    for (const item of body.educations) {
      if (!item || typeof item !== "object" || Array.isArray(item)) {
        return { error: "Invalid education entry." };
      }
      const edu = item as Record<string, unknown>;
      const degree = cleanOptionalText(edu.degree, PROFILE_LIMITS.eduDegreeMax, "Degree");
      if (degree.error || !degree.value) {
        return { error: degree.error || "Degree is required." };
      }
      const institution = cleanOptionalText(
        edu.institution,
        PROFILE_LIMITS.eduInstitutionMax,
        "Institution"
      );
      if (institution.error || !institution.value) {
        return { error: institution.error || "Institution is required." };
      }
      const fieldOfStudy = cleanOptionalText(
        edu.field_of_study,
        PROFILE_LIMITS.eduFieldMax,
        "Field of study"
      );
      if (fieldOfStudy.error) return { error: fieldOfStudy.error };
      const grade = cleanOptionalText(edu.grade, PROFILE_LIMITS.eduGradeMax, "Grade");
      if (grade.error) return { error: grade.error };

      const startYearStr =
        typeof edu.start_year === "string" || typeof edu.start_year === "number"
          ? String(edu.start_year).trim()
          : "";
      const endYearStr =
        typeof edu.end_year === "string" || typeof edu.end_year === "number"
          ? String(edu.end_year).trim()
          : "";
      const isCurrent = Boolean(edu.is_current);

      let startNum: number | null = null;
      if (startYearStr) {
        if (!/^\d{4}$/.test(startYearStr)) {
          return { error: "Education start year must be a 4-digit year." };
        }
        startNum = Number(startYearStr);
        if (startNum < PROFILE_LIMITS.eduMinYear || startNum > PROFILE_LIMITS.eduMaxYear) {
          return {
            error: `Education start year must be between ${PROFILE_LIMITS.eduMinYear} and ${PROFILE_LIMITS.eduMaxYear}.`,
          };
        }
      }

      let endNum: number | null = null;
      if (!isCurrent && endYearStr) {
        if (!/^\d{4}$/.test(endYearStr)) {
          return { error: "Education end year must be a 4-digit year." };
        }
        endNum = Number(endYearStr);
        if (endNum < PROFILE_LIMITS.eduMinYear || endNum > PROFILE_LIMITS.eduMaxYear) {
          return {
            error: `Education end year must be between ${PROFILE_LIMITS.eduMinYear} and ${PROFILE_LIMITS.eduMaxYear}.`,
          };
        }
      }

      if (startNum !== null && endNum !== null && endNum < startNum) {
        return { error: "Education end year cannot be earlier than start year." };
      }

      sanitizedEdus.push({
        id: typeof edu.id === "string" ? edu.id.slice(0, 64) : `edu_${sanitizedEdus.length}`,
        degree: degree.value,
        institution: institution.value,
        field_of_study: fieldOfStudy.value,
        start_year: startYearStr,
        end_year: isCurrent ? null : endYearStr || null,
        is_current: isCurrent,
        grade: grade.value,
      });
    }
    out.educations = sanitizedEdus;
  }

  if ("projects" in body) {
    if (!Array.isArray(body.projects)) {
      return { error: "Projects must be an array." };
    }
    if (body.projects.length > PROFILE_LIMITS.projectsMaxCount) {
      return {
        error: `Projects cannot exceed ${PROFILE_LIMITS.projectsMaxCount} entries.`,
      };
    }
    const sanitizedProjects: Record<string, unknown>[] = [];
    for (const item of body.projects) {
      if (!item || typeof item !== "object" || Array.isArray(item)) {
        return { error: "Invalid project entry." };
      }
      const proj = item as Record<string, unknown>;
      const title = cleanOptionalText(proj.title, PROFILE_LIMITS.projTitleMax, "Project title");
      if (title.error || !title.value) {
        return { error: title.error || "Project title is required." };
      }
      const category = cleanOptionalText(
        proj.category,
        PROFILE_LIMITS.projCategoryMax,
        "Project category"
      );
      if (category.error) return { error: category.error };
      const role = cleanOptionalText(proj.role, PROFILE_LIMITS.projRoleMax, "Project role");
      if (role.error) return { error: role.error };
      const year = cleanOptionalText(proj.year, PROFILE_LIMITS.projYearMax, "Project year");
      if (year.error) return { error: year.error };
      const description = cleanOptionalText(
        proj.description,
        PROFILE_LIMITS.projDescriptionMax,
        "Project description"
      );
      if (description.error) return { error: description.error };
      const impact = cleanOptionalText(proj.impact, PROFILE_LIMITS.projImpactMax, "Project impact");
      if (impact.error) return { error: impact.error };
      const demoUrl = cleanOptionalUrl(proj.demo_url, "Project demo URL");
      if (demoUrl.error) return { error: demoUrl.error };
      const thumbnailUrl = cleanOptionalUrl(proj.thumbnail_url, "Project thumbnail URL");
      if (thumbnailUrl.error) return { error: thumbnailUrl.error };
      const tags = cleanStringArray(
        proj.tags ?? [],
        PROFILE_LIMITS.projTagsMaxCount,
        PROFILE_LIMITS.projTagMaxLen,
        "Project tags"
      );
      if (tags.error) return { error: tags.error };

      sanitizedProjects.push({
        id: typeof proj.id === "string" ? proj.id.slice(0, 64) : `proj_${sanitizedProjects.length}`,
        title: title.value,
        category: category.value || "Project",
        role: role.value,
        year: year.value,
        description: description.value,
        impact: impact.value,
        demo_url: demoUrl.value,
        thumbnail_url: thumbnailUrl.value,
        tags: tags.value || [],
        is_featured: Boolean(proj.is_featured),
      });
    }
    out.projects = sanitizedProjects;
  }

  return { data: out };
}
