import { mutate } from "swr";

export const ADMIN_SWR_KEYS = {
  jobsPublished: "/api/jobs",
  jobsAll: "/api/jobs?status=all",
  jobsPending: "/api/jobs?status=pending",
  candidates: "/api/admin/candidates",
  unlocks: "/api/admin/unlocks",
  communities: "/api/admin/communities",
  referrals: "/api/admin/referrals",
  jobDetail: (id: string) => `/api/jobs?id=${encodeURIComponent(id)}`,
  jobUnlocks: (id: string) => `/api/admin/unlocks?jobId=${encodeURIComponent(id)}`,
  candidateDetail: (id: string) =>
    `/api/admin/candidates/${encodeURIComponent(id)}`,
} as const;

export class AdminFetchError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "AdminFetchError";
    this.status = status;
  }
}

/**
 * Shared fetcher for admin SWR hooks. Always bypasses HTTP cache so
 * background revalidations read fresh server/Supabase state.
 */
export async function adminFetcher<T>(url: string): Promise<T> {
  const res = await fetch(url, {
    cache: "no-store",
    credentials: "same-origin",
  });

  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as {
      error?: string;
      message?: string;
    } | null;
    const message =
      body?.error || body?.message || res.statusText || "Request failed";
    throw new AdminFetchError(message, res.status);
  }

  return (await res.json()) as T;
}

/**
 * Revalidates all cached job lists and job-dependent admin summaries
 * after a job is created, edited, approved, rejected, or deleted.
 */
export async function revalidateAdminJobs(jobId?: string) {
  await Promise.all([
    mutate(
      (key) => typeof key === "string" && key.startsWith("/api/jobs"),
      undefined,
      { revalidate: true },
    ),
    mutate(ADMIN_SWR_KEYS.communities, undefined, { revalidate: true }),
    ...(jobId
      ? [mutate(ADMIN_SWR_KEYS.jobUnlocks(jobId), undefined, { revalidate: true })]
      : []),
    mutate(ADMIN_SWR_KEYS.unlocks, undefined, { revalidate: true }),
  ]);
}

/**
 * Revalidates cached candidate lists/details and dependent counts
 * after a candidate is modified or deleted.
 */
export async function revalidateAdminCandidates() {
  await Promise.all([
    mutate(
      (key) =>
        typeof key === "string" && key.startsWith("/api/admin/candidates"),
      undefined,
      { revalidate: true },
    ),
    mutate(ADMIN_SWR_KEYS.communities, undefined, { revalidate: true }),
    mutate(ADMIN_SWR_KEYS.unlocks, undefined, { revalidate: true }),
  ]);
}

/**
 * Purges all cached admin API data in browser memory (e.g. on logout or 401).
 */
export async function clearAdminSwrCache() {
  await mutate(
    (key) =>
      typeof key === "string" &&
      (key.startsWith("/api/admin/") || key.startsWith("/api/jobs")),
    undefined,
    { revalidate: false },
  );
}
