// src/app/api/jobs/route.ts
// Supabase-backed REST API route for Job listings.
// Replaces Google Sheets API entirely with PostgreSQL queries.

import { NextRequest, NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import {
  getAllJobs,
  getJobById,
  getPendingJobs,
  approveJob,
  createJob,
  updateJob,
  deleteJob,
  getRecentJobCountByUser,
  maskPublicJob,
} from "@/lib/supabase/jobs";
import type { Job } from "@/app/types/job";
import { validateEmailDomain } from "@/lib/validation/email";
import { normalizeHttpUrl } from "@/lib/validation/url";
import { checkDistributedRateLimit } from "@/lib/security/rate-limit";
import {
  createServerAuthClient,
  getServiceSupabase,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import { isAuthorizedAdminRequest } from "@/lib/auth/admin";
import { serverErrorResponse } from "@/lib/api/error-response";

function purgeJobsCache(jobId?: string) {
  try {
    revalidateTag("jobs", { expire: 0 });
    if (jobId) {
      revalidateTag(`job-${jobId}`, { expire: 0 });
      revalidatePath(`/jobs/${jobId}`);
    }
    revalidatePath("/jobs");
    revalidatePath("/");
    revalidatePath("/jobs/[id]", "page");
    revalidatePath("/sitemap.xml");
  } catch (err) {
    console.error("Cache purge failed:", err);
  }
}

// Length constraints for database hygiene and DoS defense
const MAX_TITLE_LEN = 120;
const MAX_COMPANY_LEN = 100;
const MAX_LOCATION_LEN = 200;
const MAX_SALARY_LEN = 80;
const MAX_EMAIL_LEN = 120;
const MAX_DESCRIPTION_LEN = 35000;
const MAX_URL_LEN = 300;
const MAX_EXPERIENCE_LEN = 60;
const MAX_SALARY_VALUE = 100_000_000;
const MAX_LOCATION_ITEMS = 20;

function validateSharedJobFields(body: Record<string, unknown>): string | null {
  if (typeof body.title === "string" && body.title.trim().length > MAX_TITLE_LEN) {
    return `Job title must be ${MAX_TITLE_LEN} characters or fewer.`;
  }
  if (typeof body.company === "string" && body.company.trim().length > MAX_COMPANY_LEN) {
    return `Company name must be ${MAX_COMPANY_LEN} characters or fewer.`;
  }
  if (typeof body.location === "string" && body.location.trim().length > MAX_LOCATION_LEN) {
    return `Location must be ${MAX_LOCATION_LEN} characters or fewer.`;
  }
  if (typeof body.salary === "string" && body.salary.trim().length > MAX_SALARY_LEN) {
    return `Salary label must be ${MAX_SALARY_LEN} characters or fewer.`;
  }
  if (typeof body.experience === "string" && body.experience.trim().length > MAX_EXPERIENCE_LEN) {
    return `Experience label must be ${MAX_EXPERIENCE_LEN} characters or fewer.`;
  }
  if (typeof body.description === "string" && body.description.trim().length > MAX_DESCRIPTION_LEN) {
    return `Job description must be ${MAX_DESCRIPTION_LEN} characters or fewer.`;
  }
  if (typeof body.mail === "string" && body.mail.trim().length > MAX_EMAIL_LEN) {
    return `Application email must be ${MAX_EMAIL_LEN} characters or fewer.`;
  }
  if (typeof body.companyLink === "string" && body.companyLink.trim().length > MAX_URL_LEN) {
    return `Company website must be ${MAX_URL_LEN} characters or fewer.`;
  }

  const sMin = typeof body.salaryMin === "number" ? body.salaryMin : undefined;
  const sMax = typeof body.salaryMax === "number" ? body.salaryMax : undefined;
  if (body.salaryMin !== undefined && body.salaryMin !== null) {
    if (typeof body.salaryMin !== "number" || !Number.isFinite(body.salaryMin) || body.salaryMin < 0 || body.salaryMin > MAX_SALARY_VALUE) {
      return `Minimum salary must be a finite number between 0 and ${MAX_SALARY_VALUE}.`;
    }
  }
  if (body.salaryMax !== undefined && body.salaryMax !== null) {
    if (typeof body.salaryMax !== "number" || !Number.isFinite(body.salaryMax) || body.salaryMax < 0 || body.salaryMax > MAX_SALARY_VALUE) {
      return `Maximum salary must be a finite number between 0 and ${MAX_SALARY_VALUE}.`;
    }
  }
  if (sMin !== undefined && sMax !== undefined && sMax < sMin) {
    return "Maximum salary cannot be less than minimum salary.";
  }

  if (typeof body.postedDate === "string" && body.postedDate.trim()) {
    const parsed = Date.parse(body.postedDate.trim());
    if (Number.isNaN(parsed)) {
      return "Posting date must be a valid date.";
    }
  }

  for (const arrField of [
    "physicalLocations",
    "remoteEligibilityCountries",
    "remoteEligibilityRegions",
    "remoteEligibilityCities",
  ] as const) {
    const val = body[arrField];
    if (val !== undefined && val !== null) {
      if (!Array.isArray(val) || val.length > MAX_LOCATION_ITEMS) {
        return `${arrField} cannot exceed ${MAX_LOCATION_ITEMS} entries.`;
      }
    }
  }

  return null;
}

async function resolveAuthenticatedUserId(req: NextRequest): Promise<string | null> {
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createServerAuthClient();
      const { data } = await supabase.auth.getUser();
      if (data.user) {
        return data.user.id;
      }
    } catch {
      // Continue to check Authorization header
    }
  }

  const authHeader = req.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    try {
      const token = authHeader.replace(/^Bearer\s+/i, "").trim();
      const service = getServiceSupabase();
      const { data } = await service.auth.getUser(token);
      if (data.user) {
        return data.user.id;
      }
    } catch {}
  }

  return null;
}

// Maximum job postings allowed per user per 24-hour rolling window
export const MAX_DAILY_JOBS_PER_USER = 20;

// GET → Fetch jobs (public gets published jobs; admin can pass ?status=pending or ?status=all)
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);

    // Check user posting limit quota for anti-spam tracking
    const checkLimitParam = searchParams.get("check_limit") || searchParams.get("user_limit");
    if (checkLimitParam === "true") {
      const userId = await resolveAuthenticatedUserId(req);
      if (!userId) {
        return NextResponse.json(
          { error: "Authentication required to check user posting limit" },
          { status: 401 }
        );
      }
      const used = await getRecentJobCountByUser(userId, 24);
      const remaining = Math.max(0, MAX_DAILY_JOBS_PER_USER - used);
      return NextResponse.json(
        {
          dailyLimit: MAX_DAILY_JOBS_PER_USER,
          used,
          remaining,
          canPost: remaining > 0,
        },
        {
          headers: {
            "Cache-Control": "no-store, max-age=0",
          },
        }
      );
    }

    const idParam = searchParams.get("id");

    if (idParam) {
      const isAdmin = await isAuthorizedAdminRequest(req);
      const job = await getJobById(idParam, { includeUnpublished: isAdmin });
      if (!job) {
        return NextResponse.json({ error: "Job not found" }, { status: 404 });
      }
      return NextResponse.json(isAdmin ? job : maskPublicJob(job), { status: 200 });
    }

    const statusParam = searchParams.get("status");

    // Pending review queue: restricted to authorized admins
    if (statusParam === "pending") {
      if (!(await isAuthorizedAdminRequest(req))) {
        return NextResponse.json(
          { error: "Unauthorized: Admin authentication required" },
          { status: 401 }
        );
      }
      const pendingJobs = await getPendingJobs();
      return NextResponse.json(pendingJobs, {
        status: 200,
        headers: { "Cache-Control": "no-store, max-age=0" },
      });
    }

    // All jobs including drafts: restricted to authorized admins
    if (statusParam === "all") {
      if (!(await isAuthorizedAdminRequest(req))) {
        return NextResponse.json(
          { error: "Unauthorized: Admin authentication required" },
          { status: 401 }
        );
      }
      const allJobs = await getAllJobs({ status: "all" });

      // Enrich jobs with exact uploader name/email from profiles, falling back to auth.users
      const userIds = Array.from(
        new Set(allJobs.map((j) => j.userId).filter((uid): uid is string => Boolean(uid)))
      );
      const uploaderMap = new Map<string, { name: string; email?: string; avatarUrl?: string }>();
      if (userIds.length > 0) {
        try {
          const serviceSupabase = getServiceSupabase();
          const { data: profiles, error: profilesError } = await serviceSupabase
            .from("profiles")
            .select("id, full_name, email, avatar_url")
            .in("id", userIds);
          if (profilesError) {
            console.warn("Could not query profiles for admin jobs:", profilesError.message);
          }
          for (const p of profiles || []) {
            const name = p.full_name?.trim();
            const email = p.email?.trim();
            const avatarUrl = p.avatar_url?.trim();
            if (p.id && (name || email || avatarUrl)) {
              uploaderMap.set(p.id, { name: name || email || "User", email, avatarUrl });
            }
          }

          // Fallback to auth.users for any userId missing from profiles
          const missingIds = userIds.filter((uid) => !uploaderMap.has(uid));
          if (missingIds.length > 0) {
            const authResults = await Promise.allSettled(
              missingIds.map((uid) => serviceSupabase.auth.admin.getUserById(uid))
            );
            authResults.forEach((result, idx) => {
              if (result.status === "fulfilled" && result.value.data?.user) {
                const u = result.value.data.user;
                const metaName =
                  (u.user_metadata?.full_name as string | undefined)?.trim() ||
                  (u.user_metadata?.name as string | undefined)?.trim();
                const email = u.email?.trim();
                const avatarUrl =
                  (u.user_metadata?.avatar_url as string | undefined)?.trim() ||
                  (u.user_metadata?.picture as string | undefined)?.trim();
                if (metaName || email || avatarUrl) {
                  uploaderMap.set(missingIds[idx], {
                    name: metaName || email || "User",
                    email,
                    avatarUrl,
                  });
                }
              }
            });
          }
        } catch (err) {
          console.warn("Could not load uploader profiles for admin jobs:", err);
        }
      }

      const enrichedJobs = allJobs.map((j) => {
        const uploader = j.userId ? uploaderMap.get(j.userId) : undefined;
        return {
          ...j,
          uploadedBy: j.userId
            ? uploader?.name || `User (${j.userId.slice(0, 8)})`
            : "Admin",
          uploadedByEmail: uploader?.email,
          uploadedByAvatar: uploader?.avatarUrl,
        };
      });

      return NextResponse.json(enrichedJobs, {
        status: 200,
        headers: { "Cache-Control": "no-store, max-age=0" },
      });
    }

    const pageParam = searchParams.get("page");
    const limitParam = searchParams.get("limit");

    const parsedPage = pageParam ? parseInt(pageParam, 10) : NaN;
    const parsedLimit = limitParam ? parseInt(limitParam, 10) : NaN;
    const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : undefined;
    const limit =
      Number.isFinite(parsedLimit) && parsedLimit > 0
        ? Math.min(parsedLimit, 100)
        : undefined;

    const isAdmin = await isAuthorizedAdminRequest(req);

    // Public request: only returns published jobs with recruiter emails masked
    const jobs = await getAllJobs({
      page,
      limit,
      status: "published",
    });

    const safeJobs = isAdmin ? jobs : jobs.map(maskPublicJob);

    return NextResponse.json(safeJobs, {
      status: 200,
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    });
  } catch (error) {
    return serverErrorResponse(
      "GET /api/jobs",
      error,
      "Unable to load jobs right now. Please try again."
    );
  }
}

// POST → Add new job
// - Public submissions from /post-job are accepted into "draft" status with requires_review = true
//   and attributed to the authenticated user (even if an admin-auth cookie is also present).
// - Admin panel submissions (without submissionSource === "public") default to "published" status
export async function POST(req: NextRequest) {
  try {
    const isAdmin = await isAuthorizedAdminRequest(req);
    const rawBody = await req.json().catch(() => null);
    const parsedBody = (
      rawBody && typeof rawBody === "object" && !Array.isArray(rawBody) ? rawBody : {}
    ) as Partial<Job> & { submissionSource?: unknown };
    const { submissionSource, ...body } = parsedBody;
    const isPublicSubmission = submissionSource === "public";
    const isAdminSubmission = isAdmin && !isPublicSubmission;

    let posterUserId: string | null = null;
    let userDailyJobCount = 0;

    // Enforce authentication & posting quotas for public/user job submissions:
    // Only authenticated users or admin-panel submissions can post jobs.
    if (!isAdminSubmission) {
      posterUserId = await resolveAuthenticatedUserId(req);

      if (!posterUserId) {
        return NextResponse.json(
          { error: "Authentication required. Please log in to post a job." },
          { status: 401 }
        );
      }

      // Anti-spam burst limiter (stops automated spam scripts firing dozens of requests concurrently)
      const burstLimit = await checkDistributedRateLimit("post-job-burst", posterUserId, {
        windowMs: 10 * 1000,
        maxRequests: 3,
      });
      if (!burstLimit.allowed) {
        return NextResponse.json(
          {
            error: `You are submitting too fast. Please wait ${burstLimit.retryAfterSec} seconds before submitting again.`,
          },
          {
            status: 429,
            headers: { "Retry-After": String(burstLimit.retryAfterSec) },
          }
        );
      }

      // Anti-spam daily limit per logged-in user: max 20 jobs per 24-hour rolling window
      userDailyJobCount = await getRecentJobCountByUser(posterUserId, 24);
      if (userDailyJobCount >= MAX_DAILY_JOBS_PER_USER) {
        return NextResponse.json(
          {
            error: `Daily posting limit reached. You can submit up to ${MAX_DAILY_JOBS_PER_USER} jobs per day. Please try again tomorrow.`,
            dailyLimit: MAX_DAILY_JOBS_PER_USER,
            currentCount: userDailyJobCount,
            remaining: 0,
          },
          {
            status: 429,
            headers: {
              "X-RateLimit-Limit": String(MAX_DAILY_JOBS_PER_USER),
              "X-RateLimit-Remaining": "0",
            },
          }
        );
      }
    }

    if (!body.title?.trim() || !body.company?.trim() || !body.description?.trim()) {
      return NextResponse.json(
        { error: "Missing required fields (title, company, description)" },
        { status: 400 }
      );
    }

    if (body.title.length > MAX_TITLE_LEN) {
      return NextResponse.json(
        { error: `Job title cannot exceed ${MAX_TITLE_LEN} characters.` },
        { status: 400 }
      );
    }
    if (body.company.length > MAX_COMPANY_LEN) {
      return NextResponse.json(
        { error: `Company name cannot exceed ${MAX_COMPANY_LEN} characters.` },
        { status: 400 }
      );
    }
    if (body.description.length > MAX_DESCRIPTION_LEN) {
      return NextResponse.json(
        { error: `Job description cannot exceed ${MAX_DESCRIPTION_LEN} characters.` },
        { status: 400 }
      );
    }
    if (body.mail && body.mail.length > MAX_EMAIL_LEN) {
      return NextResponse.json(
        { error: `Application email cannot exceed ${MAX_EMAIL_LEN} characters.` },
        { status: 400 }
      );
    }
    if (body.location && body.location.length > MAX_LOCATION_LEN) {
      return NextResponse.json(
        { error: `Location cannot exceed ${MAX_LOCATION_LEN} characters.` },
        { status: 400 }
      );
    }
    if (body.salary && body.salary.length > MAX_SALARY_LEN) {
      return NextResponse.json(
        { error: `Salary cannot exceed ${MAX_SALARY_LEN} characters.` },
        { status: 400 }
      );
    }

    // Application email is strictly mandatory for all jobs
    if (!body.mail?.trim()) {
      return NextResponse.json(
        { error: "Application email is required" },
        { status: 400 }
      );
    }

    // Verify email domain format and active MX records
    const emailValidation = await validateEmailDomain(body.mail);
    if (!emailValidation.valid) {
      return NextResponse.json(
        { error: emailValidation.reason || "Invalid application email address." },
        { status: 400 }
      );
    }

    let normalizedCompanyLink = "";
    if (body.companyLink && body.companyLink.trim()) {
      const safeUrl = normalizeHttpUrl(body.companyLink);
      if (!safeUrl) {
        return NextResponse.json(
          { error: "Company website must be a valid http/https URL." },
          { status: 400 }
        );
      }
      normalizedCompanyLink = safeUrl;
    }

    const workMode = (body.workMode || "Onsite").trim();
    const isRemote = workMode.toLowerCase() === "remote";
    const isHybrid = workMode.toLowerCase() === "hybrid";

    // Validate location for on-site/hybrid
    if (!isRemote && !body.location?.trim() && !body.primaryCity?.trim() && !body.primaryState?.trim()) {
      return NextResponse.json(
        { error: "Physical work location (City or State) is required for on-site and hybrid jobs" },
        { status: 400 }
      );
    }

    // Validate remote eligibility
    if (isRemote && body.remoteEligibilityType === "COUNTRIES") {
      if (!body.remoteEligibilityCountries || body.remoteEligibilityCountries.length === 0) {
        return NextResponse.json(
          { error: "Please select at least one eligible country for country-restricted remote jobs" },
          { status: 400 }
        );
      }
    }

    // Canonical location string fallback
    let canonicalLocation = body.location?.trim() || "";
    if (!canonicalLocation) {
      if (isRemote) {
        canonicalLocation = body.remoteEligibilityType === "WORLDWIDE" ? "Remote · Worldwide" : "Remote";
      } else if (body.primaryCity && body.primaryState) {
        canonicalLocation = `${body.primaryCity}, ${body.primaryState}`;
      } else if (body.primaryState) {
        canonicalLocation = `${body.primaryState}, ${body.primaryCountry || "India"}`;
      } else {
        canonicalLocation = "Job location";
      }
    }

    // Moderation enforcement:
    // If admin is creating the job from the admin panel, status defaults to 'published' unless explicitly specified.
    // If submitting via the public user flow, strictly force status = 'draft' and requiresReview = true.
    const sharedValidationError = validateSharedJobFields(body);
    if (sharedValidationError) {
      return NextResponse.json({ error: sharedValidationError }, { status: 400 });
    }

    const status = isAdminSubmission ? (body.status || "published") : "draft";
    const requiresReview = isAdminSubmission ? Boolean(body.requiresReview) : true;

    const { id: _ignoredId, views: _ignoredViews, emailCopyCount: _ignoredCopy, isTestData: _ignoredTest, ...safeBody } = body;
    void _ignoredId;
    void _ignoredViews;
    void _ignoredCopy;
    void _ignoredTest;

    const newJob = await createJob({
      ...(isAdminSubmission ? body : safeBody),
      title: body.title.trim(),
      company: body.company.trim(),
      location: canonicalLocation,
      description: body.description.trim(),
      salary: body.salary?.trim() || "Not Disclosed",
      salaryMin: typeof body.salaryMin === "number" ? body.salaryMin : undefined,
      salaryMax: typeof body.salaryMax === "number" ? body.salaryMax : undefined,
      salaryCurrency: body.salaryCurrency?.trim() || "INR",
      salaryPeriod: body.salaryPeriod || "YEAR",
      salaryIsDisclosed: typeof body.salaryIsDisclosed === "boolean" ? body.salaryIsDisclosed : undefined,
      mail: body.mail?.trim() || "",
      companyLink: normalizedCompanyLink,
      apply: "",
      experience: body.experience?.trim() || "Fresher",
      workMode: isRemote ? "Remote" : isHybrid ? "Hybrid" : "Onsite",
      category: body.category?.trim() || undefined,
      primaryCity: body.primaryCity?.trim() || undefined,
      primaryState: body.primaryState?.trim() || undefined,
      primaryStateCode: body.primaryStateCode?.trim() || undefined,
      primaryCountry: body.primaryCountry?.trim() || "India",
      primaryCountryCode: body.primaryCountryCode?.trim() || "IN",
      locality: body.locality?.trim() || undefined,
      postalCode: body.postalCode?.trim() || undefined,
      isMultiLocation: Boolean(body.isMultiLocation),
      physicalLocations: body.physicalLocations,
      workModeNotes: body.workModeNotes,
      remoteEligibilityType: body.remoteEligibilityType || (isRemote ? "UNSPECIFIED" : undefined),
      remoteEligibilityCountries: body.remoteEligibilityCountries || undefined,
      remoteEligibilityRegions: body.remoteEligibilityRegions || undefined,
      remoteEligibilityCities: body.remoteEligibilityCities || undefined,
      hqLocationId: body.hqLocationId || undefined,
      rawLocation: body.rawLocation || canonicalLocation,
      status,
      requiresReview,
      userId: isAdminSubmission ? undefined : (posterUserId || undefined),
    });

    if (!isAdminSubmission) {
      const remainingPosts = Math.max(0, MAX_DAILY_JOBS_PER_USER - (userDailyJobCount + 1));
      return NextResponse.json(
        {
          message: "Job submitted successfully! It is pending review and will be published once approved.",
          job: newJob,
          pendingReview: true,
          dailyLimit: MAX_DAILY_JOBS_PER_USER,
          remainingDailyPosts: remainingPosts,
        },
        {
          status: 201,
          headers: {
            "X-RateLimit-Limit": String(MAX_DAILY_JOBS_PER_USER),
            "X-RateLimit-Remaining": String(remainingPosts),
          },
        }
      );
    }

    purgeJobsCache(newJob.id);

    return NextResponse.json(
      { message: "Job added successfully", job: newJob },
      { status: 201 }
    );
  } catch (error) {
    return serverErrorResponse(
      "POST /api/jobs",
      error,
      "We couldn't submit your job right now. Please try again."
    );
  }
}

// PUT → Update existing job (admin only)
export async function PUT(req: NextRequest) {
  try {
    if (!(await isAuthorizedAdminRequest(req))) {
      return NextResponse.json(
        { error: "Unauthorized: Admin authentication required" },
        { status: 401 }
      );
    }

    const body: Partial<Job> = await req.json();

    if (!body.id) {
      return NextResponse.json(
        { error: "Job ID is required for updating" },
        { status: 400 }
      );
    }

    const putValidationError = validateSharedJobFields(body);
    if (putValidationError) {
      return NextResponse.json({ error: putValidationError }, { status: 400 });
    }

    if (body.mail) {
      const emailValidation = await validateEmailDomain(body.mail);
      if (!emailValidation.valid) {
        return NextResponse.json(
          { error: emailValidation.reason || "Invalid application email address." },
          { status: 400 }
        );
      }
    }

    let sanitizedCompanyLink: string | undefined = undefined;
    if (body.companyLink !== undefined) {
      const trimmedLink = body.companyLink.trim();
      if (!trimmedLink) {
        sanitizedCompanyLink = "";
      } else {
        const safeUrl = normalizeHttpUrl(trimmedLink);
        if (!safeUrl) {
          return NextResponse.json(
            { error: "Company website must be a valid http/https URL." },
            { status: 400 }
          );
        }
        sanitizedCompanyLink = safeUrl;
      }
    }

    const updatedJob = await updateJob(body.id, {
      ...body,
      title: body.title?.trim(),
      company: body.company?.trim(),
      location: body.location?.trim(),
      description: body.description?.trim(),
      salary: body.salary?.trim(),
      salaryMin: typeof body.salaryMin === "number" ? body.salaryMin : undefined,
      salaryMax: typeof body.salaryMax === "number" ? body.salaryMax : undefined,
      salaryCurrency: body.salaryCurrency?.trim(),
      salaryPeriod: body.salaryPeriod,
      salaryIsDisclosed: typeof body.salaryIsDisclosed === "boolean" ? body.salaryIsDisclosed : undefined,
      mail: body.mail?.trim(),
      companyLink: sanitizedCompanyLink,
      apply: "",
      experience: body.experience?.trim(),
      category: body.category?.trim(),
      primaryCity: body.primaryCity?.trim(),
      primaryState: body.primaryState?.trim(),
      primaryStateCode: body.primaryStateCode?.trim(),
      primaryCountry: body.primaryCountry?.trim(),
      primaryCountryCode: body.primaryCountryCode?.trim(),
      locality: body.locality?.trim(),
      postalCode: body.postalCode?.trim(),
      isMultiLocation: body.isMultiLocation,
      remoteEligibilityType: body.remoteEligibilityType,
      remoteEligibilityCountries: body.remoteEligibilityCountries,
      remoteEligibilityRegions: body.remoteEligibilityRegions,
      remoteEligibilityCities: body.remoteEligibilityCities,
      hqLocationId: body.hqLocationId,
      workModeNotes: body.workModeNotes,
      requiresReview: body.requiresReview,
      status: body.status,
    });

    purgeJobsCache(body.id);

    return NextResponse.json(
      { message: "Job updated successfully", job: updatedJob },
      { status: 200 }
    );
  } catch (error) {
    return serverErrorResponse(
      "PUT /api/jobs",
      error,
      "Unable to update the job right now. Please try again."
    );
  }
}

// PATCH → Quick 1-click admin actions (approve, reject, status toggle)
export async function PATCH(req: NextRequest) {
  try {
    if (!(await isAuthorizedAdminRequest(req))) {
      return NextResponse.json(
        { error: "Unauthorized: Admin authentication required" },
        { status: 401 }
      );
    }

    const body = await req.json();
    const { id, action } = body;

    if (!id) {
      return NextResponse.json(
        { error: "Job ID is required" },
        { status: 400 }
      );
    }

    if (action === "approve") {
      const approvedJob = await approveJob(id);
      purgeJobsCache(id);
      return NextResponse.json(
        { message: "Job approved and published successfully", job: approvedJob },
        { status: 200 }
      );
    }

    if (action === "reject") {
      await deleteJob(id);
      purgeJobsCache(id);
      return NextResponse.json(
        { message: "Submission rejected and deleted" },
        { status: 200 }
      );
    }

    // Generic partial update
    const patchValidationError = validateSharedJobFields(body);
    if (patchValidationError) {
      return NextResponse.json({ error: patchValidationError }, { status: 400 });
    }
    if (typeof body.mail === "string" && body.mail.trim()) {
      const emailValidation = await validateEmailDomain(body.mail);
      if (!emailValidation.valid) {
        return NextResponse.json(
          { error: emailValidation.reason || "Invalid application email address." },
          { status: 400 }
        );
      }
    }
    if (typeof body.companyLink === "string" && body.companyLink.trim()) {
      const safeUrl = normalizeHttpUrl(body.companyLink.trim(), MAX_URL_LEN);
      if (!safeUrl) {
        return NextResponse.json(
          { error: "Company website must be a valid http/https URL." },
          { status: 400 }
        );
      }
      body.companyLink = safeUrl;
    }

    const updatedJob = await updateJob(id, body);
    purgeJobsCache(body.id);

    return NextResponse.json(
      { message: "Job updated successfully", job: updatedJob },
      { status: 200 }
    );
  } catch (error) {
    return serverErrorResponse(
      "PATCH /api/jobs",
      error,
      "Unable to process the job action right now. Please try again."
    );
  }
}

// DELETE → Remove a job (admin only)
export async function DELETE(req: NextRequest) {
  try {
    if (!(await isAuthorizedAdminRequest(req))) {
      return NextResponse.json(
        { error: "Unauthorized: Admin authentication required" },
        { status: 401 }
      );
    }

    const { id } = await req.json();

    if (!id) {
      return NextResponse.json(
        { message: "Job ID is required" },
        { status: 400 }
      );
    }

    await deleteJob(id);
    purgeJobsCache(id);

    return NextResponse.json(
      { message: "Job deleted successfully" },
      { status: 200 }
    );
  } catch (error) {
    return serverErrorResponse(
      "DELETE /api/jobs",
      error,
      "Unable to delete the job right now. Please try again."
    );
  }
}