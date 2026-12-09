import { mutate, type SWRConfiguration } from "swr";

export const USER_SWR_URLS = {
  myJobs: "/api/jobs/my-posts",
  referralMe: "/api/referral/me",
  settings: "/api/user/settings",
  notifications: "/api/notifications",
} as const;

export type UserSwrKey = readonly [string, string];

export const USER_SWR_KEYS = {
  myJobs: (userId: string): UserSwrKey => [USER_SWR_URLS.myJobs, userId],
  referralMe: (userId: string): UserSwrKey => [USER_SWR_URLS.referralMe, userId],
  settings: (userId: string): UserSwrKey => [USER_SWR_URLS.settings, userId],
  notifications: (userId: string): UserSwrKey => [USER_SWR_URLS.notifications, userId],
} as const;

export class UserFetchError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "UserFetchError";
    this.status = status;
  }
}

export async function userFetcher<T>(key: string | UserSwrKey): Promise<T> {
  const url = typeof key === "string" ? key : key[0];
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
    throw new UserFetchError(message, res.status);
  }

  return (await res.json()) as T;
}

export const USER_SWR_OPTIONS: SWRConfiguration = {
  dedupingInterval: 10_000,
  revalidateOnMount: true,
  revalidateOnFocus: true,
  revalidateOnReconnect: true,
  shouldRetryOnError: (err) =>
    !(
      err instanceof UserFetchError &&
      (err.status === 401 || err.status === 403 || err.status === 404)
    ),
};

function matchesUserSwrKey(key: unknown, url: string, userId?: string): boolean {
  if (typeof key === "string") {
    return key === url;
  }
  if (Array.isArray(key) && key[0] === url) {
    return !userId || key[1] === userId;
  }
  return false;
}

export async function revalidateUserMyJobs(userId?: string) {
  await mutate(
    (key) => matchesUserSwrKey(key, USER_SWR_URLS.myJobs, userId),
    undefined,
    { revalidate: true },
  );
}

export async function revalidateUserReferral(userId?: string) {
  await mutate(
    (key) => matchesUserSwrKey(key, USER_SWR_URLS.referralMe, userId),
    undefined,
    { revalidate: true },
  );
}

export async function revalidateUserNotifications(userId?: string) {
  await mutate(
    (key) => matchesUserSwrKey(key, USER_SWR_URLS.notifications, userId),
    undefined,
    { revalidate: true },
  );
}

export async function clearUserSwrCache(userId?: string) {
  await mutate(
    (key) =>
      matchesUserSwrKey(key, USER_SWR_URLS.myJobs, userId) ||
      matchesUserSwrKey(key, USER_SWR_URLS.referralMe, userId) ||
      matchesUserSwrKey(key, USER_SWR_URLS.settings, userId) ||
      matchesUserSwrKey(key, USER_SWR_URLS.notifications, userId),
    undefined,
    { revalidate: false },
  );
}
