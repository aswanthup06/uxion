"use client";

import type { ReactNode } from "react";
import { SWRConfig } from "swr";
import {
  AdminFetchError,
  adminFetcher,
  clearAdminSwrCache,
} from "@/lib/admin/swr";

export default function AdminSwrProvider({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <SWRConfig
      value={{
        fetcher: adminFetcher,
        dedupingInterval: 10_000,
        revalidateOnMount: true,
        revalidateOnFocus: true,
        revalidateOnReconnect: true,
        shouldRetryOnError: (err) =>
          !(
            err instanceof AdminFetchError &&
            (err.status === 401 || err.status === 403 || err.status === 404)
          ),
        onError: (err) => {
          if (err instanceof AdminFetchError && err.status === 401) {
            void clearAdminSwrCache();
            if (
              typeof window !== "undefined" &&
              !window.location.pathname.startsWith("/admin/login")
            ) {
              const from = encodeURIComponent(window.location.pathname);
              window.location.replace(`/admin/login?from=${from}`);
            }
          }
        },
      }}
    >
      {children}
    </SWRConfig>
  );
}
