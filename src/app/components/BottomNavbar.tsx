"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  RiAddLine,
  RiBriefcase4Fill,
  RiBriefcase4Line,
  RiGroupFill,
  RiGroupLine,
  RiUser3Fill,
  RiUser3Line,
  RiUserSearchFill,
  RiUserSearchLine,
} from "react-icons/ri";
import { useAuth } from "@/context/AuthContext";

export default function BottomNavbar() {
  const rawPathname = usePathname();
  // Vercel ISR/prerender can expose the root route as "/index" via usePathname()
  const pathname = rawPathname === "/index" ? "/" : rawPathname;
  const { user, profile, isLoading: authLoading } = useAuth();

  const [pendingPath, setPendingPath] = useState<string | null>(null);
  const [avatarError, setAvatarError] = useState(false);
  const [prevPathname, setPrevPathname] = useState(pathname);
  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    if (pendingPath) setPendingPath(null);
  }

  const effectivePath = pendingPath ?? pathname;
  const isJobs = effectivePath.startsWith("/jobs");
  const isTalents = effectivePath.startsWith("/candidates");
  const isPostJob = effectivePath === "/post-job";
  const isCommunity = effectivePath === "/communities";
  const ownProfilePath = profile?.username
    ? `/in/${profile.username}`
    : "/profile";
  const isProfile =
    effectivePath.startsWith("/profile") ||
    effectivePath === "/login" ||
    Boolean(profile?.username && effectivePath === `/in/${profile.username}`);
  const profileHref = user || authLoading ? ownProfilePath : "/login";
  const avatarUrl =
    profile?.avatar_url ||
    user?.user_metadata?.avatar_url ||
    user?.user_metadata?.picture ||
    "";

  return (
    <div className="fixed inset-x-3 bottom-[max(0.6rem,env(safe-area-inset-bottom,0px))] z-40 mx-auto max-w-md transition-all duration-200 md:hidden">
      <nav
        aria-label="Mobile Navigation"
        className="relative flex h-[62px] items-center justify-around rounded-xl /80 bg-surface-card/90 px-1.5 shadow-[0_10px_30px_-5px_rgba(0,0,0,0.12),0_4px_10px_-2px_rgba(0,0,0,0.06)] backdrop-blur-2xl transition-colors dark:border-white/10 dark:bg-surface-card/92 dark:shadow-[0_12px_36px_rgba(0,0,0,0.65)]"
      >
        {/* 1. Jobs Tab */}
        <Link
          href="/jobs"
          prefetch={true}
          onClick={() => !pathname.startsWith("/jobs") && setPendingPath("/jobs")}
          aria-current={isJobs ? "page" : undefined}
          className={`relative flex flex-1 flex-col items-center justify-center py-1 transition-all duration-150 active:scale-90 ${
            isJobs
              ? "text-brand"
              : "text-text-muted hover:text-text-primary"
          }`}
        >
          {isJobs ? (
            <RiBriefcase4Fill size={20} className="text-brand transition-transform scale-105" />
          ) : (
            <RiBriefcase4Line size={20} className="transition-transform group-hover:scale-105" />
          )}
          <span
            className={`mt-1 text-[10px] tracking-tight leading-none ${
              isJobs ? "font-bold text-brand" : "font-medium text-text-muted"
            }`}
          >
            Jobs
          </span>
        </Link>

        {/* 2. Talents Tab */}
        <Link
          href="/candidates"
          prefetch={true}
          onClick={() => !pathname.startsWith("/candidates") && setPendingPath("/candidates")}
          aria-current={isTalents ? "page" : undefined}
          className={`relative flex flex-1 flex-col items-center justify-center py-1 transition-all duration-150 active:scale-90 ${
            isTalents
              ? "text-brand"
              : "text-text-muted hover:text-text-primary"
          }`}
        >
          {isTalents ? (
            <RiUserSearchFill size={20} className="text-brand transition-transform scale-105" />
          ) : (
            <RiUserSearchLine size={20} className="transition-transform group-hover:scale-105" />
          )}
          <span
            className={`mt-1 text-[10px] tracking-tight leading-none ${
              isTalents ? "font-bold text-brand" : "font-medium text-text-muted"
            }`}
          >
            Talents
          </span>
        </Link>

        {/* 3. Center Action Button (Post Job) */}
        <div className="flex flex-1 items-center justify-center">
          <Link
            href="/post-job"
            prefetch={true}
            onClick={() => pathname !== "/post-job" && setPendingPath("/post-job")}
            aria-label="Post a Job"
            aria-current={isPostJob ? "page" : undefined}
            className="group flex h-11 w-11 items-center justify-center rounded-full bg-brand text-text-inverse shadow-subtle transition-all duration-200 active:scale-95 hover:bg-brand-hover"
          >
            <RiAddLine
              size={20}
              className="transition-transform duration-200 group-hover:rotate-90"
            />
          </Link>
        </div>

        {/* 4. Community Tab */}
        <Link
          href="/communities"
          prefetch={true}
          onClick={() => pathname !== "/communities" && setPendingPath("/communities")}
          aria-current={isCommunity ? "page" : undefined}
          className={`relative flex flex-1 flex-col items-center justify-center py-1 transition-all duration-150 active:scale-90 ${
            isCommunity
              ? "text-brand"
              : "text-text-muted hover:text-text-primary"
          }`}
        >
          {isCommunity ? (
            <RiGroupFill size={20} className="text-brand transition-transform scale-105" />
          ) : (
            <RiGroupLine size={20} className="transition-transform group-hover:scale-105" />
          )}
          <span
            className={`mt-1 text-[10px] tracking-tight leading-none ${
              isCommunity ? "font-bold text-brand" : "font-medium text-text-muted"
            }`}
          >
            Community
          </span>
        </Link>

        {/* 5. Profile Tab */}
        {authLoading ? (
          <>
            <Link
              href="/profile"
              prefetch={true}
              onClick={() => pathname !== "/profile" && setPendingPath("/profile")}
              aria-current={isProfile ? "page" : undefined}
              className={`zw-auth-authed relative flex flex-1 flex-col items-center justify-center py-1 transition-all duration-150 active:scale-90 ${
                isProfile
                  ? "text-brand"
                  : "text-text-muted hover:text-text-primary"
              }`}
            >
              {isProfile ? (
                <RiUser3Fill size={20} className="text-brand transition-transform scale-105" />
              ) : (
                <RiUser3Line size={20} className="transition-transform group-hover:scale-105" />
              )}
              <span
                aria-hidden="true"
                className="mt-1 h-2.5 w-8 animate-pulse rounded-full bg-surface-subtle"
              />
            </Link>
            <Link
              href="/login"
              prefetch={true}
              onClick={() => pathname !== "/login" && setPendingPath("/login")}
              aria-current={isProfile ? "page" : undefined}
              className={`zw-auth-guest relative flex flex-1 flex-col items-center justify-center py-1 transition-all duration-150 active:scale-90 ${
                isProfile
                  ? "text-brand"
                  : "text-text-muted hover:text-text-primary"
              }`}
            >
              {isProfile ? (
                <RiUser3Fill size={20} className="text-brand transition-transform scale-105" />
              ) : (
                <RiUser3Line size={20} className="transition-transform group-hover:scale-105" />
              )}
              <span
                className={`mt-1 text-[10px] tracking-tight leading-none ${
                  isProfile ? "font-bold text-brand" : "font-medium text-text-muted"
                }`}
              >
                Sign In
              </span>
            </Link>
          </>
        ) : (
          <Link
            href={profileHref}
            prefetch={true}
            onClick={() => pathname !== profileHref && setPendingPath(profileHref)}
            aria-current={isProfile ? "page" : undefined}
            className={`relative flex flex-1 flex-col items-center justify-center py-1 transition-all duration-150 active:scale-90 ${
              isProfile
                ? "text-brand"
                : "text-text-muted hover:text-text-primary"
            }`}
          >
            {user && avatarUrl && !avatarError ? (
              <img
                src={avatarUrl}
                alt={profile?.full_name || "Profile"}
                onError={() => setAvatarError(true)}
                className={`h-5 w-5 rounded-full object-cover transition-transform ${
                  isProfile
                    ? "scale-105 ring-2 ring-brand ring-offset-1 ring-offset-surface-card"
                    : ""
                }`}
              />
            ) : isProfile ? (
              <RiUser3Fill size={20} className="text-brand transition-transform scale-105" />
            ) : (
              <RiUser3Line size={20} className="transition-transform group-hover:scale-105" />
            )}
            <span
              className={`mt-1 text-[10px] tracking-tight leading-none ${
                isProfile ? "font-bold text-brand" : "font-medium text-text-muted"
              }`}
            >
              {user ? "Profile" : "Sign In"}
            </span>
          </Link>
        )}
      </nav>
    </div>
  );
}
