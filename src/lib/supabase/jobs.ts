// src/lib/supabase/jobs.ts
// Database access layer for Job entities using Supabase PostgreSQL.

import type { Job } from "@/app/types/job";
import { getServiceSupabase, isSupabaseConfigured } from "./server";
import type { DbJob, DbJobInsert, DbJobUpdate } from "./types";
import { unstable_cache } from "next/cache";
import { cache } from "react";
import { formatSalaryBadge } from "@/app/admin/comp/job-wizard/wizard-utils";
import { isDisclosedSalary, isJobExpired } from "@/app/components/jobs/jobs-utils";
export { isJobExpired };
import { maskEmail } from "@/lib/payments/razorpay";

/**
 * Masks confidential recruiter contact fields before sending Job objects to public clients.
 * Preserves truthiness ("******************") when an email exists so UI buttons know
 * whether email applications are enabled, without exposing the real email address.
 */
export function maskPublicJob(job: Job): Job {
  return {
    ...job,
    mail: maskEmail(job.mail),
    userId: undefined,
    requiresReview: undefined,
  };
}

/**
 * Maps a database row (snake_case) to the application Job type (camelCase).
 */
export function mapDbJobToJob(row: DbJob): Job {
  const rawMin = typeof row.salary_min === "number" ? row.salary_min : (row.salary_min ? Number(row.salary_min) : undefined);
  const rawMax = typeof row.salary_max === "number" ? row.salary_max : (row.salary_max ? Number(row.salary_max) : undefined);
  const minNum = rawMin !== undefined && Number.isFinite(rawMin) && rawMin > 0 ? rawMin : undefined;
  const maxNum = rawMax !== undefined && Number.isFinite(rawMax) && rawMax > 0 ? rawMax : undefined;
  const curr = row.salary_currency || "INR";
  const period = (row.salary_period as Job["salaryPeriod"]) || "YEAR";

  const hasStructuredSalary = minNum !== undefined || maxNum !== undefined;
  const isZeroSalaryText = /^₹?\s*0+(?:\.0+)?\s*(?:LPA|k|\/.*)?$/i.test((row.salary || "").trim());
  const hasTextSalary = !isZeroSalaryText && isDisclosedSalary(row.salary);

  // If structured numeric salary or genuine salary text is present, preserve it as disclosed
  const isDisclosed = hasStructuredSalary || hasTextSalary
    ? true
    : row.salary_is_disclosed === true && !isZeroSalaryText;

  let displaySalary = row.salary || "Not Disclosed";
  if (!isDisclosed) {
    displaySalary = "Not Disclosed";
  } else if (hasStructuredSalary) {
    const isLpa = period === "YEAR" && curr.toUpperCase() === "INR";
    displaySalary = formatSalaryBadge({
      isDisclosed: true,
      min: minNum !== undefined ? (isLpa ? String(minNum / 100000) : String(minNum)) : "",
      max: maxNum !== undefined ? (isLpa ? String(maxNum / 100000) : String(maxNum)) : "",
      period,
      currency: curr,
      type: minNum !== undefined && maxNum !== undefined && minNum !== maxNum ? "RANGE" : minNum === undefined ? "UP_TO" : "FIXED",
    });
  } else if (row.salary) {
    displaySalary = row.salary;
  }

  return {
    id: row.id,
    title: row.title,
    company: row.company,
    location: row.location,
    experience: row.experience || "Fresher",
    postedDate: row.posted_date || new Date().toISOString(),
    salary: displaySalary,
    salaryMin: minNum,
    salaryMax: maxNum,
    salaryCurrency: curr,
    salaryPeriod: period,
    salaryIsDisclosed: isDisclosed,
    mail: row.mail || "",
    companyLink: row.company_link || "",
    apply: row.apply || "",
    description: row.description || "",
    views: typeof row.views === "number" ? row.views : 0,
    emailCopyCount: typeof row.email_copy_count === "number" ? row.email_copy_count : 0,
    applicantCountry: row.applicant_country || "IN",
    validThrough: row.valid_through || undefined,
    employmentType: row.employment_type || "FULL_TIME",
    workMode: row.work_mode || "Onsite",
    category: row.category || undefined,
    isTestData: Boolean(row.is_test_data),

    // Global structured location fields
    primaryCity: row.primary_city || undefined,
    primaryState: row.primary_state || undefined,
    primaryStateCode: row.primary_state_code || undefined,
    primaryCountry: row.primary_country || undefined,
    primaryCountryCode: row.primary_country_code || undefined,
    locality: row.locality || undefined,
    postalCode: row.postal_code || undefined,
    isMultiLocation: Boolean(row.is_multi_location),
    remoteEligibilityType: (row.remote_eligibility_type as Job["remoteEligibilityType"]) || undefined,
    remoteEligibilityCountries: row.remote_eligibility_countries || undefined,
    remoteEligibilityRegions: row.remote_eligibility_regions || undefined,
    remoteEligibilityCities: row.remote_eligibility_cities || undefined,
    hqLocationId: row.hq_location_id || undefined,
    rawLocation: row.raw_location || undefined,
    workModeNotes: row.work_mode_notes || undefined,
    requiresReview: Boolean(row.requires_review),
    status: row.status || "published",
    userId: row.user_id || undefined,
  };
}

/**
 * Normalize date strings (supports DD/MM/YYYY, YYYY-MM-DD, or ISO strings) to clean ISO format.
 */
export function normalizeToIso(dateStr?: string | null): string {
  if (!dateStr) return new Date().toISOString();
  const trimmed = dateStr.trim();
  const todayStr = new Date().toISOString().slice(0, 10);

  const dateOnlyMatch = trimmed.match(/^(\d{4}-\d{2}-\d{2})(?:T00:00:00(?:\.000)?Z?)?$/);
  if (dateOnlyMatch) {
    const inputDate = dateOnlyMatch[1];
    if (inputDate === todayStr) {
      return new Date().toISOString();
    }
    return new Date(`${inputDate}T12:00:00.000Z`).toISOString();
  }

  const dmy = trimmed.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (dmy) {
    const formatted = `${dmy[3]}-${dmy[2].padStart(2, '0')}-${dmy[1].padStart(2, '0')}`;
    if (formatted === todayStr) {
      return new Date().toISOString();
    }
    const d = new Date(Date.UTC(Number(dmy[3]), Number(dmy[2]) - 1, Number(dmy[1]), 12, 0, 0));
    if (!isNaN(d.getTime())) return d.toISOString();
  }

  const parsed = new Date(trimmed);
  if (!isNaN(parsed.getTime())) return parsed.toISOString();
  return new Date().toISOString();
}

/**
 * Maps application Job fields to database row format for inserts/updates.
 */
export function mapJobToDbInsert(job: Partial<Job>): DbJobInsert {
  const insert: DbJobInsert = {
    title: job.title || "",
    company: job.company || "",
    location: job.location || "",
    description: job.description || "",
  };

  if (job.id) insert.id = job.id;
  if (job.experience) insert.experience = job.experience;
  if (job.postedDate) insert.posted_date = normalizeToIso(job.postedDate);
  if (job.salary) insert.salary = job.salary;
  if (job.salaryMin !== undefined) insert.salary_min = job.salaryMin;
  if (job.salaryMax !== undefined) insert.salary_max = job.salaryMax;
  if (job.salaryCurrency !== undefined) insert.salary_currency = job.salaryCurrency;
  if (job.salaryPeriod !== undefined) insert.salary_period = job.salaryPeriod;
  if (job.salaryIsDisclosed !== undefined) insert.salary_is_disclosed = job.salaryIsDisclosed;
  if (job.mail !== undefined) insert.mail = job.mail;
  if (job.companyLink !== undefined) insert.company_link = job.companyLink;
  if (job.apply !== undefined) insert.apply = job.apply;
  if (job.views !== undefined) insert.views = job.views;
  if (job.emailCopyCount !== undefined) insert.email_copy_count = job.emailCopyCount;
  if (job.employmentType) insert.employment_type = job.employmentType;
  if (job.workMode) insert.work_mode = job.workMode;
  if (job.category !== undefined) insert.category = job.category;
  if (job.applicantCountry) insert.applicant_country = job.applicantCountry;
  if (job.validThrough) insert.valid_through = normalizeToIso(job.validThrough);
  if (job.isTestData !== undefined) insert.is_test_data = job.isTestData;
  if (job.status !== undefined) insert.status = job.status;

  // Global structured location fields
  if (job.primaryCity !== undefined) insert.primary_city = job.primaryCity;
  if (job.primaryState !== undefined) insert.primary_state = job.primaryState;
  if (job.primaryStateCode !== undefined) insert.primary_state_code = job.primaryStateCode;
  if (job.primaryCountry !== undefined) insert.primary_country = job.primaryCountry;
  if (job.primaryCountryCode !== undefined) insert.primary_country_code = job.primaryCountryCode;
  if (job.locality !== undefined) insert.locality = job.locality;
  if (job.postalCode !== undefined) insert.postal_code = job.postalCode;
  if (job.isMultiLocation !== undefined) insert.is_multi_location = job.isMultiLocation;
  if (job.remoteEligibilityType !== undefined) insert.remote_eligibility_type = job.remoteEligibilityType;
  if (job.remoteEligibilityCountries !== undefined) insert.remote_eligibility_countries = job.remoteEligibilityCountries;
  if (job.remoteEligibilityRegions !== undefined) insert.remote_eligibility_regions = job.remoteEligibilityRegions;
  if (job.remoteEligibilityCities !== undefined) insert.remote_eligibility_cities = job.remoteEligibilityCities;
  if (job.hqLocationId !== undefined) insert.hq_location_id = job.hqLocationId;
  if (job.rawLocation !== undefined) insert.raw_location = job.rawLocation;
  if (job.workModeNotes !== undefined) insert.work_mode_notes = job.workModeNotes;
  if (job.requiresReview !== undefined) insert.requires_review = job.requiresReview;
  if (job.userId !== undefined) insert.user_id = job.userId || null;

  return insert;
}

async function fetchPublishedJobsDirectly(): Promise<Job[]> {
  if (!isSupabaseConfigured()) return [];
  try {
    const supabase = getServiceSupabase();
    const CHUNK_SIZE = 500;
    let allRows: DbJob[] = [];
    let from = 0;
    let hasMore = true;

    while (hasMore) {
      const { data, error } = await supabase
        .from("jobs")
        .select("*")
        .or("status.eq.published,status.is.null")
        .order("posted_date", { ascending: false })
        .range(from, from + CHUNK_SIZE - 1);

      if (error) {
        console.error("Error querying Supabase jobs:", error.message);
        break;
      }

      if (!data || data.length === 0) {
        hasMore = false;
      } else {
        allRows = allRows.concat(data as DbJob[]);
        if (data.length < CHUNK_SIZE) {
          hasMore = false;
        } else {
          from += CHUNK_SIZE;
        }
      }
    }

    return allRows.map(mapDbJobToJob).filter((job) => !isJobExpired(job));
  } catch (error) {
    console.error("Failed to fetch jobs directly from Supabase:", error);
    return [];
  }
}

export const getCachedPublishedJobs = unstable_cache(
  async () => fetchPublishedJobsDirectly(),
  ["all-published-jobs"],
  {
    revalidate: 60,
    tags: ["jobs"],
  }
);

export interface PublishedJobStats {
  activeJobsCount: number;
  companiesCount: number;
}

const JOB_SUMMARY_COLUMNS = [
  "id",
  "title",
  "company",
  "location",
  "experience",
  "posted_date",
  "salary",
  "salary_min",
  "salary_max",
  "salary_currency",
  "salary_period",
  "salary_is_disclosed",
  "company_link",
  "apply",
  "views",
  "email_copy_count",
  "applicant_country",
  "valid_through",
  "employment_type",
  "work_mode",
  "category",
  "is_test_data",
  "primary_city",
  "primary_state",
  "primary_state_code",
  "primary_country",
  "primary_country_code",
  "locality",
  "postal_code",
  "is_multi_location",
  "remote_eligibility_type",
  "remote_eligibility_countries",
  "status",
].join(", ");

const getCachedRecentPublishedJobs = unstable_cache(
  async (limit: number): Promise<Job[]> => {
    if (!isSupabaseConfigured()) return [];
    try {
      const supabase = getServiceSupabase();
      const nowIso = new Date().toISOString();
      const { data, error } = await supabase
        .from("jobs")
        .select(JOB_SUMMARY_COLUMNS)
        .or("status.eq.published,status.is.null")
        .or(`valid_through.is.null,valid_through.gte.${nowIso}`)
        .order("posted_date", { ascending: false })
        .limit(limit);

      if (error || !data) {
        if (error) console.error("Error querying recent jobs:", error.message);
        return [];
      }

      return (data as unknown as DbJob[])
        .map(mapDbJobToJob)
        .filter((job) => !isJobExpired(job));
    } catch (error) {
      console.error("Failed to fetch recent published jobs:", error);
      return [];
    }
  },
  ["recent-published-jobs"],
  {
    revalidate: 60,
    tags: ["jobs"],
  }
);

/**
 * Fetches a small, lightweight slice of recent published jobs without 35KB descriptions.
 */
export async function getRecentPublishedJobs(limit = 3): Promise<Job[]> {
  return getCachedRecentPublishedJobs(limit);
}

const getCachedPublishedJobStats = unstable_cache(
  async (): Promise<PublishedJobStats> => {
    if (!isSupabaseConfigured()) {
      return { activeJobsCount: 70, companiesCount: 60 };
    }
    try {
      const supabase = getServiceSupabase();
      const nowIso = new Date().toISOString();
      const { data, count, error } = await supabase
        .from("jobs")
        .select("company", { count: "exact" })
        .or("status.eq.published,status.is.null")
        .or(`valid_through.is.null,valid_through.gte.${nowIso}`);

      if (error || !data) {
        return { activeJobsCount: 70, companiesCount: 60 };
      }

      const uniqueCompanies = new Set(
        data
          .map((row) => (typeof row.company === "string" ? row.company.trim().toLowerCase() : ""))
          .filter((c): c is string => Boolean(c))
      );

      return {
        activeJobsCount: typeof count === "number" ? count : data.length,
        companiesCount: uniqueCompanies.size,
      };
    } catch (error) {
      console.error("Failed to get published job stats:", error);
      return { activeJobsCount: 70, companiesCount: 60 };
    }
  },
  ["published-job-stats"],
  {
    revalidate: 60,
    tags: ["jobs"],
  }
);

export async function getPublishedJobStats(): Promise<PublishedJobStats> {
  return getCachedPublishedJobStats();
}

/**
 * Fetch jobs sorted by posted_date descending.
 * Defaults to fetching only "published" jobs for public views.
 * Supports optional pagination (page, limit) while safely retrieving rows in chunks
 * to avoid server-side PostgREST row limits.
 */
export async function getAllJobs(options?: {
  page?: number;
  limit?: number;
  status?: "published" | "draft" | "archived" | "all";
}): Promise<Job[]> {
  // Fast path: cached published jobs
  const isDefaultPublishedQuery =
    !options?.page &&
    !options?.limit &&
    (!options?.status || options.status === "published");

  if (isDefaultPublishedQuery) {
    return getCachedPublishedJobs();
  }

  if (!isSupabaseConfigured()) {
    console.warn("getAllJobs: Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL in .env.local.");
    return [];
  }

  try {
    const supabase = getServiceSupabase();
    const targetStatus = options?.status ?? "published";

    // If explicit pagination requested (e.g. ?page=1&limit=20)
    if (options?.page && options?.limit) {
      const from = (options.page - 1) * options.limit;
      const to = from + options.limit - 1;
      let query = supabase
        .from("jobs")
        .select("*")
        .order("posted_date", { ascending: false });

      if (targetStatus !== "all") {
        if (targetStatus === "published") {
          query = query.or("status.eq.published,status.is.null");
        } else {
          query = query.eq("status", targetStatus);
        }
      }

      const { data, error } = await query.range(from, to);

      if (error) {
        console.error("Error querying Supabase jobs:", error.message);
        return [];
      }

      const mapped = (data as DbJob[]).map(mapDbJobToJob);
      return targetStatus === "published"
        ? mapped.filter((job) => !isJobExpired(job))
        : mapped;
    }

    // Otherwise retrieve all rows safely in chunks (guards against default PostgREST row limits)
    const CHUNK_SIZE = 500;
    let allRows: DbJob[] = [];
    let from = 0;
    let hasMore = true;

    while (hasMore) {
      let query = supabase
        .from("jobs")
        .select("*")
        .order("posted_date", { ascending: false });

      if (targetStatus !== "all") {
        if (targetStatus === "published") {
          query = query.or("status.eq.published,status.is.null");
        } else {
          query = query.eq("status", targetStatus);
        }
      }

      const { data, error } = await query.range(from, from + CHUNK_SIZE - 1);

      if (error) {
        console.error("Error querying Supabase jobs:", error.message);
        break;
      }

      if (!data || data.length === 0) {
        hasMore = false;
      } else {
        allRows = allRows.concat(data as DbJob[]);
        if (data.length < CHUNK_SIZE) {
          hasMore = false;
        } else {
          from += CHUNK_SIZE;
        }
      }
    }

    const mapped = allRows.map(mapDbJobToJob);
    return targetStatus === "published"
      ? mapped.filter((job) => !isJobExpired(job))
      : mapped;
  } catch (error) {
    console.error("Failed to fetch jobs from Supabase:", error);
    return [];
  }
}

/**
 * Fetch all pending submissions that require admin review or are in draft status.
 * Uses service client to access moderation queue.
 */
export async function getPendingJobs(): Promise<Job[]> {
  if (!isSupabaseConfigured()) {
    console.warn("getPendingJobs: Supabase is not configured.");
    return [];
  }

  try {
    const supabase = getServiceSupabase();
    const { data, error } = await supabase
      .from("jobs")
      .select("*")
      .or("status.eq.draft,requires_review.eq.true")
      .order("posted_date", { ascending: false });

    if (error) {
      console.error("Error fetching pending jobs:", error.message);
      return [];
    }

    return (data as DbJob[]).map(mapDbJobToJob);
  } catch (error) {
    console.error("Failed to fetch pending jobs:", error);
    return [];
  }
}

/**
 * Approve a pending job submission:
 * Marks status as 'published', requires_review as false, and refreshes posted_date to now.
 */
export async function approveJob(id: string): Promise<Job> {
  const supabase = getServiceSupabase();
  const { data, error } = await supabase
    .from("jobs")
    .update({
      status: "published",
      requires_review: false,
      posted_date: new Date().toISOString(),
    })
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    throw new Error(`Failed to approve job ${id}: ${error.message}`);
  }

  return mapDbJobToJob(data as DbJob);
}

/**
 * Fetch a single job by its ID.
 * By default restricts to published jobs so unapproved drafts/archived listings are not exposed publicly.
 */
const fetchJobDirectly = async (
  id: string,
  options?: { includeUnpublished?: boolean }
): Promise<Job | null> => {
  if (!isSupabaseConfigured()) {
    console.warn(`getJobById(${id}): Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL in .env.local.`);
    return null;
  }

  try {
    const supabase = getServiceSupabase();
    let query = supabase
      .from("jobs")
      .select("*")
      .eq("id", id);

    if (!options?.includeUnpublished) {
      query = query.or("status.eq.published,status.is.null");
    }

    const { data, error } = await query.single();

    if (error || !data) {
      return null;
    }

    return mapDbJobToJob(data as DbJob);
  } catch (error) {
    console.error(`Failed to fetch job with ID ${id}:`, error);
    return null;
  }
};

/**
 * Fetch a single published job by its ID, cached across requests with a 60s TTL.
 */
export const getCachedJobById = (id: string) =>
  unstable_cache(
    async () => fetchJobDirectly(id, { includeUnpublished: false }),
    [`job-published-${id}`],
    {
      revalidate: 60,
      tags: ["jobs", `job-${id}`],
    }
  )();

/**
 * Fetch a single job by its ID.
 * Wrapped in React cache() to deduplicate requests across generateMetadata and Page rendering.
 */
export const getJobById = cache(async (
  id: string,
  options?: { includeUnpublished?: boolean }
): Promise<Job | null> => {
  if (options?.includeUnpublished) {
    return await fetchJobDirectly(id, { includeUnpublished: true });
  }
  try {
    return await getCachedJobById(id);
  } catch {
    // Graceful fallback for test environments or non-Next.js contexts where incrementalCache is not mounted
    return await fetchJobDirectly(id, { includeUnpublished: false });
  }
});

/**
 * Extract the missing column name from PostgREST schema-cache or PostgreSQL undefined-column errors.
 */
function extractMissingColumn(errorMessage: string): string | null {
  const schemaCacheMatch = errorMessage.match(/Could not find the '([^']+)' column/);
  if (schemaCacheMatch) return schemaCacheMatch[1];
  const pgMatch = errorMessage.match(/column "([^"]+)"(?: of relation "[^"]+")? does not exist/);
  if (pgMatch) return pgMatch[1];
  return null;
}

/**
 * Insert a new job record using privileged server credentials.
 * Gracefully falls back by stripping unmigrated columns if Supabase's schema cache is behind.
 */
export async function createJob(jobData: Partial<Job>): Promise<Job> {
  const supabase = getServiceSupabase();
  const dbPayload = mapJobToDbInsert(jobData);

  // Ensure unique sequential JOB{number} identifier if not provided.
  // Prefer atomic PostgreSQL sequence RPC when available to prevent concurrent ID collisions.
  if (!dbPayload.id) {
    let generatedId: string | null = null;
    if (typeof (supabase as { rpc?: unknown }).rpc === "function") {
      try {
        const { data: rpcId, error: rpcErr } = await supabase.rpc("next_job_id");
        if (!rpcErr && typeof rpcId === "string" && rpcId.trim()) {
          generatedId = rpcId.trim();
        }
      } catch {
        // Fallback below if migration hasn't run yet
      }
    }

    if (generatedId) {
      dbPayload.id = generatedId;
    } else {
      const { data: allIds } = await supabase.from("jobs").select("id");
      let maxNum = 1000;
      for (const item of allIds || []) {
        const match = item.id?.match(/^JOB(\d+)$/i);
        if (match) {
          const num = parseInt(match[1], 10);
          if (num > maxNum && num < 1000000) {
            maxNum = num;
          }
        }
      }
      dbPayload.id = `JOB${maxNum + 1}`;
    }
  }

  // Default posted_date if not specified
  if (!dbPayload.posted_date) {
    dbPayload.posted_date = new Date().toISOString();
  }
  // Application email is mandatory for all jobs
  if (!dbPayload.mail || !dbPayload.mail.trim()) {
    throw new Error("Application email is mandatory for all jobs.");
  }

  // Email-only applications
  dbPayload.apply = "";

  if (jobData.status !== undefined) {
    dbPayload.status = jobData.status;
  } else if (!dbPayload.status) {
    dbPayload.status = "published";
  }

  let insertPayload: Record<string, unknown> = { ...dbPayload };
  let { data, error } = await supabase
    .from("jobs")
    .insert(insertPayload)
    .select("*")
    .single();

  // If columns are missing from Supabase schema cache (migration not run yet), strip them and retry
  let retries = 0;
  while (
    error &&
    retries < 10 &&
    (error.message.includes("schema cache") || error.message.includes("does not exist"))
  ) {
    const missingCol = extractMissingColumn(error.message);
    if (missingCol && missingCol in insertPayload) {
      console.warn(
        `createJob: column '${missingCol}' missing from schema cache (${error.message}). Retrying without it...`
      );
      const nextPayload = { ...insertPayload };
      delete nextPayload[missingCol];
      insertPayload = nextPayload;
    } else {
      console.warn(
        `createJob: database schema cache warning (${error.message}). Retrying with core columns...`
      );
      const corePayload: Record<string, unknown> = {
        title: dbPayload.title,
        company: dbPayload.company,
        location: dbPayload.location,
        description: dbPayload.description,
        salary: dbPayload.salary || "Not Disclosed",
        mail: dbPayload.mail || "",
        company_link: dbPayload.company_link || "",
        apply: "",
        posted_date: dbPayload.posted_date,
        experience: dbPayload.experience || "Fresher",
        work_mode: dbPayload.work_mode,
        employment_type: dbPayload.employment_type,
      };
      if (dbPayload.id) corePayload.id = dbPayload.id;
      if (dbPayload.is_test_data !== undefined) corePayload.is_test_data = dbPayload.is_test_data;
      if (dbPayload.status) corePayload.status = dbPayload.status;
      insertPayload = corePayload;
    }

    const retry = await supabase
      .from("jobs")
      .insert(insertPayload)
      .select("*")
      .single();

    data = retry.data;
    error = retry.error;
    retries++;
  }

  if (error) {
    throw new Error(`Failed to create job in Supabase: ${error.message}`);
  }

  return mapDbJobToJob(data as DbJob);
}

/**
 * Update an existing job record using privileged server credentials.
 * Gracefully falls back to core columns if newer structured columns haven't been migrated yet in Supabase.
 */
export async function updateJob(id: string, jobData: Partial<Job>): Promise<Job> {
  const supabase = getServiceSupabase();
  const dbPayload: DbJobUpdate = {};

  if (jobData.title !== undefined) dbPayload.title = jobData.title;
  if (jobData.company !== undefined) dbPayload.company = jobData.company;
  if (jobData.location !== undefined) dbPayload.location = jobData.location;
  if (jobData.experience !== undefined) dbPayload.experience = jobData.experience;
  if (jobData.postedDate !== undefined) dbPayload.posted_date = normalizeToIso(jobData.postedDate);
  if (jobData.salary !== undefined) dbPayload.salary = jobData.salary;
  if (jobData.salaryMin !== undefined) dbPayload.salary_min = jobData.salaryMin;
  if (jobData.salaryMax !== undefined) dbPayload.salary_max = jobData.salaryMax;
  if (jobData.salaryCurrency !== undefined) dbPayload.salary_currency = jobData.salaryCurrency;
  if (jobData.salaryPeriod !== undefined) dbPayload.salary_period = jobData.salaryPeriod;
  if (jobData.salaryIsDisclosed !== undefined) dbPayload.salary_is_disclosed = jobData.salaryIsDisclosed;
  if (jobData.mail !== undefined) dbPayload.mail = jobData.mail;
  if (jobData.companyLink !== undefined) dbPayload.company_link = jobData.companyLink;
  dbPayload.apply = "";
  if (jobData.description !== undefined) dbPayload.description = jobData.description;
  if (jobData.views !== undefined) dbPayload.views = jobData.views;
  if (jobData.emailCopyCount !== undefined) dbPayload.email_copy_count = jobData.emailCopyCount;
  if (jobData.employmentType !== undefined) dbPayload.employment_type = jobData.employmentType;
  if (jobData.workMode !== undefined) dbPayload.work_mode = jobData.workMode;
  if (jobData.category !== undefined) dbPayload.category = jobData.category;
  if (jobData.validThrough !== undefined) dbPayload.valid_through = normalizeToIso(jobData.validThrough);
  if (jobData.isTestData !== undefined) dbPayload.is_test_data = jobData.isTestData;
  if (jobData.status !== undefined) dbPayload.status = jobData.status;

  // Structured location fields
  if (jobData.primaryCity !== undefined) dbPayload.primary_city = jobData.primaryCity;
  if (jobData.primaryState !== undefined) dbPayload.primary_state = jobData.primaryState;
  if (jobData.primaryStateCode !== undefined) dbPayload.primary_state_code = jobData.primaryStateCode;
  if (jobData.primaryCountry !== undefined) dbPayload.primary_country = jobData.primaryCountry;
  if (jobData.primaryCountryCode !== undefined) dbPayload.primary_country_code = jobData.primaryCountryCode;
  if (jobData.locality !== undefined) dbPayload.locality = jobData.locality;
  if (jobData.postalCode !== undefined) dbPayload.postal_code = jobData.postalCode;
  if (jobData.isMultiLocation !== undefined) dbPayload.is_multi_location = jobData.isMultiLocation;
  if (jobData.remoteEligibilityType !== undefined) dbPayload.remote_eligibility_type = jobData.remoteEligibilityType;
  if (jobData.remoteEligibilityCountries !== undefined) dbPayload.remote_eligibility_countries = jobData.remoteEligibilityCountries;
  if (jobData.remoteEligibilityRegions !== undefined) {
    dbPayload.remote_eligibility_regions = Array.isArray(jobData.remoteEligibilityRegions)
      ? jobData.remoteEligibilityRegions
      : [];
  }
  if (jobData.remoteEligibilityCities !== undefined) dbPayload.remote_eligibility_cities = jobData.remoteEligibilityCities;
  if (jobData.hqLocationId !== undefined) dbPayload.hq_location_id = jobData.hqLocationId;
  if (jobData.rawLocation !== undefined) dbPayload.raw_location = jobData.rawLocation;
  if (jobData.workModeNotes !== undefined) dbPayload.work_mode_notes = jobData.workModeNotes;
  if (jobData.requiresReview !== undefined) dbPayload.requires_review = jobData.requiresReview;
  if (jobData.userId !== undefined) dbPayload.user_id = jobData.userId || null;

  let { data, error } = await supabase
    .from("jobs")
    .update(dbPayload)
    .eq("id", id)
    .select("*")
    .single();

  // If a column is missing from Supabase schema cache (migration not run yet), retry with core legacy columns
  if (error && (error.message.includes("schema cache") || error.message.includes("does not exist"))) {
    console.warn(`updateJob: database schema cache warning (${error.message}). Retrying with core columns...`);

    const coreUpdate: Record<string, unknown> = {};
    if (dbPayload.title !== undefined) coreUpdate.title = dbPayload.title;
    if (dbPayload.company !== undefined) coreUpdate.company = dbPayload.company;
    if (dbPayload.location !== undefined) coreUpdate.location = dbPayload.location;
    if (dbPayload.experience !== undefined) coreUpdate.experience = dbPayload.experience;
    if (dbPayload.posted_date !== undefined) coreUpdate.posted_date = dbPayload.posted_date;
    if (dbPayload.salary !== undefined) coreUpdate.salary = dbPayload.salary;
    if (dbPayload.salary_min !== undefined) coreUpdate.salary_min = dbPayload.salary_min;
    if (dbPayload.salary_max !== undefined) coreUpdate.salary_max = dbPayload.salary_max;
    if (dbPayload.salary_currency !== undefined) coreUpdate.salary_currency = dbPayload.salary_currency;
    if (dbPayload.salary_period !== undefined) coreUpdate.salary_period = dbPayload.salary_period;
    if (dbPayload.salary_is_disclosed !== undefined) coreUpdate.salary_is_disclosed = dbPayload.salary_is_disclosed;
    if (dbPayload.mail !== undefined) coreUpdate.mail = dbPayload.mail;
    if (dbPayload.company_link !== undefined) coreUpdate.company_link = dbPayload.company_link;
    if (dbPayload.description !== undefined) coreUpdate.description = dbPayload.description;
    if (dbPayload.work_mode !== undefined) coreUpdate.work_mode = dbPayload.work_mode;
    if (dbPayload.employment_type !== undefined) coreUpdate.employment_type = dbPayload.employment_type;
    if (dbPayload.status !== undefined) coreUpdate.status = dbPayload.status;
    if (dbPayload.requires_review !== undefined) coreUpdate.requires_review = dbPayload.requires_review;

    const retry = await supabase
      .from("jobs")
      .update(coreUpdate)
      .eq("id", id)
      .select("*")
      .single();

    data = retry.data;
    error = retry.error;
  }

  if (error) {
    throw new Error(`Failed to update job ${id} in Supabase: ${error.message}`);
  }

  return mapDbJobToJob(data as DbJob);
}

/**
 * Delete a job record by ID using privileged server credentials.
 */
export async function deleteJob(id: string): Promise<boolean> {
  const supabase = getServiceSupabase();
  const { error } = await supabase
    .from("jobs")
    .delete()
    .eq("id", id);

  if (error) {
    throw new Error(`Failed to delete job ${id} in Supabase: ${error.message}`);
  }

  return true;
}

/**
 * Increment a numeric counter column on a job row safely using an atomic SQL RPC,
 * falling back to read-update if the RPC migration hasn't been applied yet.
 */
async function incrementJobCounter(
  id: string,
  column: "views" | "email_copy_count"
): Promise<void> {
  if (!isSupabaseConfigured()) return;
  try {
    const supabase = getServiceSupabase();
    if (typeof (supabase as { rpc?: unknown }).rpc === "function") {
      const { error: rpcError } = await supabase.rpc("increment_job_counter", {
        p_job_id: id,
        p_column: column,
      });
      if (!rpcError) return;
    }

    const { data, error } = await supabase
      .from("jobs")
      .select(column)
      .eq("id", id)
      .maybeSingle();

    if (error || !data) {
      if (error) {
        console.error(`Failed to read ${column} for job ${id}:`, error.message);
      }
      return;
    }

    const row = data as Record<string, unknown>;
    const currentValue = typeof row[column] === "number" ? (row[column] as number) : 0;
    const { error: updateError } = await supabase
      .from("jobs")
      .update({ [column]: currentValue + 1 })
      .eq("id", id);

    if (updateError) {
      console.error(`Failed to increment ${column} for job ${id}:`, updateError.message);
    }
  } catch (error) {
    console.error(`Failed to increment ${column} for job ${id}:`, error);
  }
}

/**
 * Increment job view count.
 */
export async function incrementJobViews(id: string): Promise<void> {
  await incrementJobCounter(id, "views");
}

/**
 * Increment job email copy button click count.
 */
export async function incrementJobEmailCopyCount(id: string): Promise<void> {
  await incrementJobCounter(id, "email_copy_count");
}

/**
 * Count how many jobs have been created by a specific user within the last `hours` (default 24h).
 * Used to enforce daily job posting limits (e.g. 20 posts/day) and protect against spam.
 */
export async function getRecentJobCountByUser(
  userId: string,
  hours: number = 24
): Promise<number> {
  if (!userId) return 0;
  if (!isSupabaseConfigured()) return 0;

  try {
    const supabase = getServiceSupabase();
    const cutoffDate = new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();

    const { count, error } = await supabase
      .from("jobs")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .gte("created_at", cutoffDate);

    if (error) {
      console.warn("getRecentJobCountByUser created_at query error:", error.message);
      // Fallback: If created_at filtering fails, try posted_date
      const fallback = await supabase
        .from("jobs")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId)
        .gte("posted_date", cutoffDate);
      return fallback.count ?? 0;
    }

    return count ?? 0;
  } catch (err) {
    console.error("Failed to query user job count:", err);
    return 0;
  }
}
