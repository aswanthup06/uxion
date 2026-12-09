"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import logoImg from "../../../public/logo.png";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  RiAddLine,
  RiArrowDownSLine,
  RiArrowRightUpLine,
  RiBriefcase2Fill,
  RiCloseLine,
  RiCodeSSlashLine,
  RiDashboardFill,
  RiDatabase2Fill,
  RiGroupFill,
  RiImageAddFill,
  RiInboxFill,
  RiLogoutCircleRFill,
  RiMailFill,
  RiNotification3Fill,
  RiNotification3Line,
  RiPaletteFill,
  RiSettings3Fill,
  RiSparklingFill,
  RiUser3Fill,
  RiWallet3Fill,
} from "react-icons/ri";
import { useAuth } from "@/context/AuthContext";
import { ThemeToggle } from "@/components/ThemeToggle";
import { clearAdminSwrCache } from "@/lib/admin/swr";
import useSWR from "swr";
import { USER_SWR_KEYS, USER_SWR_OPTIONS, userFetcher } from "@/lib/swr/user";

const JOBS = "/jobs";
const POST_JOB = "/post-job";
const LEARN_POSTING = "/posting-guide";
const POSTER_STUDIO = "/job-posters";
const LOGIN = "/login";
const ADMIN_LOGIN = "/admin/login";

const categories = [
  {
    label: "UI/UX & Product Design",
    href: `${JOBS}?category=${encodeURIComponent("UI/UX & Product Design")}`,
    icon: RiPaletteFill,
  },
  {
    label: "Frontend & UI Engineering",
    href: `${JOBS}?category=${encodeURIComponent("Frontend & UI Engineering")}`,
    icon: RiCodeSSlashLine,
  },
  {
    label: "Full Stack Development",
    href: `${JOBS}?category=${encodeURIComponent("Full Stack Development")}`,
    icon: RiDatabase2Fill,
  },
  {
    label: "Graphic & Visual Design",
    href: `${JOBS}?category=${encodeURIComponent("Graphic & Visual Design")}`,
    icon: RiSparklingFill,
  },
  {
    label: "Marketing, SEO & Growth",
    href: `${JOBS}?category=${encodeURIComponent("Marketing, SEO & Growth")}`,
    icon: RiArrowRightUpLine,
  },
];

type DropdownName = "jobs" | "employers" | "user" | null;

const menuVariants = {
  hidden: { opacity: 0, y: -6 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.18 },
  },
  exit: {
    opacity: 0,
    y: -4,
    transition: { duration: 0.12 },
  },
};

const mobileVariants = {
  hidden: { opacity: 0, height: 0 },
  visible: {
    opacity: 1,
    height: "auto",
    transition: {
      height: { duration: 0.24 },
      opacity: { duration: 0.16 },
    },
  },
  exit: {
    opacity: 0,
    height: 0,
    transition: { duration: 0.18 },
  },
};

const iconClass = "block shrink-0";

export default function Navbar() {
  const rawPathname = usePathname();
  // Vercel ISR/prerender can expose the root route as "/index" via usePathname()
  const pathname = rawPathname === "/index" ? "/" : rawPathname;
  const router = useRouter();
  const reduceMotion = useReducedMotion();

  const [dropdown, setDropdown] = useState<DropdownName>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [returnPath, setReturnPath] = useState("");
  const [failedAvatarUrl, setFailedAvatarUrl] = useState<string | null>(null);
  const { user, profile, navHint, isLoading: authLoading, signOut } = useAuth();

  const matchedHint = user && navHint?.id === user.id ? navHint : null;
  const navAvatarUrl =
    profile?.avatar_url ||
    matchedHint?.avatar_url ||
    user?.user_metadata?.avatar_url ||
    user?.user_metadata?.picture ||
    null;
  const navDisplayName =
    profile?.full_name ||
    matchedHint?.full_name ||
    user?.user_metadata?.full_name ||
    user?.user_metadata?.name ||
    "Candidate";
  const navAvatarError = Boolean(navAvatarUrl && failedAvatarUrl === navAvatarUrl);

  const isAdminRoute = pathname.startsWith("/admin");
  const isAdminLogin = pathname === ADMIN_LOGIN;
  const profilePath = profile?.username
    ? `/in/${profile.username}`
    : "/profile";

  const { data: notifSummary } = useSWR<{ unreadCount?: number }>(
    !authLoading && user && !isAdminRoute
      ? USER_SWR_KEYS.notifications(user.id)
      : null,
    userFetcher,
    { ...USER_SWR_OPTIONS, refreshInterval: 60_000 }
  );
  const unreadNotifCount = notifSummary?.unreadCount ?? 0;

  useEffect(() => {
    if (typeof window === "undefined") return;

    const updateReturnPath = () => {
      const fullPath = window.location.pathname + window.location.search;
      if (
        fullPath &&
        !fullPath.startsWith("/login") &&
        !fullPath.startsWith("/admin")
      ) {
        setReturnPath(fullPath);
      }
    };

    updateReturnPath();
    window.addEventListener("popstate", updateReturnPath);
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDropdown(null);
        setMobileOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("popstate", updateReturnPath);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [pathname]);

  const currentTarget =
    returnPath ||
    (pathname && !pathname.startsWith("/login") && !pathname.startsWith("/admin")
      ? pathname
      : "");

  const loginHref = currentTarget
    ? `${LOGIN}?redirect=${encodeURIComponent(currentTarget)}`
    : LOGIN;

  const handleSignInClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (typeof window !== "undefined") {
      const fullPath = window.location.pathname + window.location.search;
      if (
        fullPath &&
        !fullPath.startsWith("/login") &&
        !fullPath.startsWith("/admin")
      ) {
        e.preventDefault();
        closeMenus();
        router.push(`${LOGIN}?redirect=${encodeURIComponent(fullPath)}`);
        return;
      }
    }
    closeMenus();
  };

  const closeMenus = () => {
    setDropdown(null);
    setMobileOpen(false);
  };

  const toggleDropdown = (name: Exclude<DropdownName, null>) => {
    setDropdown((current) => (current === name ? null : name));
  };

  const linkClass = (href: string) =>
    `cursor-pointer text-sm transition-colors duration-200 ${pathname === href ? "font-semibold text-brand" : "font-medium text-text-secondary hover:text-brand"
    }`;

  const isAdminActive = (href: string) => {
    if (href === "/admin") {
      return pathname === "/admin";
    }
    if (href === "/admin/jobs") {
      return (
        pathname === "/admin/jobs" ||
        (pathname.startsWith("/admin/jobs/") && !pathname.startsWith("/admin/jobs/add"))
      );
    }
    return pathname === href || pathname.startsWith(href + "/");
  };

  const adminLinkClass = (href: string) =>
    `cursor-pointer text-sm font-medium transition-colors duration-200 ${isAdminActive(href)
      ? "text-brand font-semibold"
      : "text-text-secondary hover:text-brand"
    }`;

  const motionProps = reduceMotion
    ? {
      initial: false as const,
      animate: { opacity: 1 },
      exit: { opacity: 0 },
      transition: { duration: 0.01 },
    }
    : {
      variants: menuVariants,
      initial: "hidden" as const,
      animate: "visible" as const,
      exit: "exit" as const,
    };

  const handleAdminLogout = async () => {
    if (loggingOut) return;

    setLoggingOut(true);

    try {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "same-origin",
      });

      if (!response.ok) {
        throw new Error("Logout failed");
      }

      await clearAdminSwrCache();
      closeMenus();
      router.replace(ADMIN_LOGIN);
      router.refresh();
    } catch (error) {
      console.error("Admin logout error:", error);
      setLoggingOut(false);
    }
  };

  if (isAdminLogin) return null;

  return (
    <header
      className="sticky top-0 z-50 shrink-0 border-b border-border-default bg-surface-card/95 backdrop-blur-sm"
      onMouseLeave={() => setDropdown(null)}
    >
      <div className="mx-auto flex h-nav-height w-full items-center justify-between px-3.5 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link
          href="/"
          onClick={closeMenus}
          aria-label="Zenoway home"
          className="group flex shrink-0 cursor-pointer items-center gap-2.5"
        >
          <span className="relative grid shrink-0 place-items-center transition-transform duration-200 group-hover:scale-105 group-hover:rotate-3">
            <Image
              src={logoImg}
              alt="zenoway logo"
              priority
              sizes="24px"
              className="block h-6 w-auto object-contain"
            />
          </span>

          <span className="text-[20px] font-bold tracking-[-0.8px] text-text-primary sm:text-[21px]">
            zenoway
          </span>

          {isAdminRoute && (
            <span className="rounded-control bg-brand-soft px-1.5 py-0.5 text-3xs font-bold uppercase tracking-wider text-brand">
              Admin
            </span>
          )}
        </Link>

        {/* Desktop navigation */}
        <nav className="ml-6 hidden h-full items-center gap-5 md:flex lg:ml-10 lg:gap-7">
          {!isAdminRoute ? (
            <>
              <Link
                href="/"
                prefetch={true}
                onMouseEnter={() => setDropdown(null)}
                onClick={closeMenus}
                className={linkClass("/")}
              >
                Home
              </Link>

              <Link
                href="/jobs"
                prefetch={true}
                onMouseEnter={() => setDropdown(null)}
                onClick={closeMenus}
                className={linkClass("/jobs")}
              >
                Explore Jobs
              </Link>

              <Link
                href="/candidates"
                prefetch={true}
                onMouseEnter={() => setDropdown(null)}
                onClick={closeMenus}
                className={linkClass("/candidates")}
              >
                Talents
              </Link>

              <Link
                href="/communities"
                prefetch={true}
                onMouseEnter={() => setDropdown(null)}
                onClick={closeMenus}
                className={linkClass("/communities")}
              >
                Community
              </Link>

              {/* Job seekers */}
              <div className="relative flex h-full items-center">
                <button
                  type="button"
                  aria-expanded={dropdown === "jobs"}
                  aria-haspopup="true"
                  onMouseEnter={() => setDropdown("jobs")}
                  onClick={() => toggleDropdown("jobs")}
                  className={`flex cursor-pointer items-center gap-1.5 text-sm font-medium transition-colors ${dropdown === "jobs"
                      ? "text-brand"
                      : "text-text-secondary hover:text-brand"
                    }`}
                >
                  For Job Seekers
                  <RiArrowDownSLine
                    size={15}
                    className={`${iconClass} transition-transform duration-200 ${dropdown === "jobs" ? "rotate-180" : ""
                      }`}
                  />
                </button>

                <AnimatePresence>
                  {dropdown === "jobs" && (
                    <motion.div
                      key="jobs-dropdown"
                      {...motionProps}
                      className="absolute left-0 top-full pt-1.5 w-[580px] origin-top-left z-50"
                    >
                      <div className="rounded-panel border border-border-default bg-surface-card shadow-modal overflow-hidden">
                        <div className="grid grid-cols-2 divide-x divide-border-subtle p-3.5">
                          {/* Left column: Explore by Domain */}
                          <div className="pr-3">
                            <p className="px-2.5 pb-2 text-2xs font-bold uppercase tracking-wider text-text-muted">
                              Explore by domain
                            </p>
                            <div className="space-y-1">
                              {categories.map(({ label, href, icon: Icon }) => (
                                <Link
                                  key={label}
                                  href={href}
                                  onClick={closeMenus}
                                  className="group flex cursor-pointer items-center gap-3 rounded-card px-2.5 py-2 transition-colors duration-150"
                                >
                                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-card bg-surface-subtle text-text-secondary transition-colors duration-150 group-hover:text-brand">
                                    <Icon size={15} />
                                  </span>
                                  <span className="text-xs-compact font-medium text-text-primary transition-colors group-hover:text-brand">
                                    {label}
                                  </span>
                                </Link>
                              ))}
                            </div>
                          </div>

                          {/* Right column: Candidate Resources */}
                          <div className="pl-3 flex flex-col justify-between">
                            <div>
                              <p className="px-2.5 pb-2 text-2xs font-bold uppercase tracking-wider text-text-muted">
                                Candidate resources
                              </p>
                              <div className="space-y-1">
                                <Link
                                  href={user ? profilePath : "/profile"}
                                  onClick={closeMenus}
                                  className="group flex cursor-pointer items-start gap-3 rounded-card px-2.5 py-2 transition-colors duration-150"
                                >
                                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-card bg-surface-subtle text-text-secondary transition-colors duration-150 group-hover:text-brand">
                                    <RiUser3Fill size={14} />
                                  </span>
                                  <span className="min-w-0 flex-1">
                                    <span className="block text-xs-compact font-medium text-text-primary transition-colors group-hover:text-brand">
                                      {authLoading ? (
                                        <>
                                          <span className="zw-auth-authed">My Profile</span>
                                          <span className="zw-auth-guest">Candidate Profile</span>
                                        </>
                                      ) : user ? "My Profile" : "Candidate Profile"}
                                    </span>
                                    <span className="mt-0.5 block text-xs text-text-muted leading-snug">
                                      {authLoading ? (
                                        <>
                                          <span className="zw-auth-authed">View account details & settings</span>
                                          <span className="zw-auth-guest">Sign in to manage your account</span>
                                        </>
                                      ) : user ? "View account details & settings" : "Sign in to manage your account"}
                                    </span>
                                  </span>
                                </Link>

                                <Link
                                  href="/email"
                                  onClick={closeMenus}
                                  className="group flex cursor-pointer items-start gap-3 rounded-card px-2.5 py-2 transition-colors duration-150"
                                >
                                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-card bg-surface-subtle text-text-secondary transition-colors duration-150 group-hover:text-brand">
                                    <RiMailFill size={14} />
                                  </span>
                                  <span className="min-w-0 flex-1">
                                    <span className="block text-xs-compact font-medium text-text-primary transition-colors group-hover:text-brand">
                                      Email Guide
                                    </span>
                                    <span className="mt-0.5 block text-xs text-text-muted leading-snug">
                                      Professional outreach templates
                                    </span>
                                  </span>
                                </Link>

                                <Link
                                  href="/communities"
                                  onClick={closeMenus}
                                  className="group flex cursor-pointer items-start gap-3 rounded-card px-2.5 py-2 transition-colors duration-150"
                                >
                                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-card bg-surface-subtle text-text-secondary transition-colors duration-150 group-hover:text-brand">
                                    <RiGroupFill size={14} />
                                  </span>
                                  <span className="min-w-0 flex-1">
                                    <span className="block text-xs-compact font-medium text-text-primary transition-colors group-hover:text-brand">
                                      Community
                                    </span>
                                    <span className="mt-0.5 block text-xs text-text-muted leading-snug">
                                      Connect with design & tech peers
                                    </span>
                                  </span>
                                </Link>
                              </div>
                            </div>

                            {/* Spotlight Card */}
                            <div className="mt-2.5 rounded-card bg-gradient-to-r from-brand-soft via-brand-soft/85 to-brand-soft/60 p-3">
                              <p className="text-xs font-semibold text-text-primary">
                                Direct Hiring
                              </p>
                              <p className="mt-1 text-xs text-text-secondary leading-relaxed">
                                Zero middleman. Connect directly with hiring managers &amp; founders.
                              </p>
                            </div>
                          </div>
                        </div>

                        {/* Bottom Footer Bar */}
                        <div className="border-t border-border-subtle bg-surface-subtle/70 px-4 py-4">
                          <Link
                            href={JOBS}
                            onClick={closeMenus}
                            className="group flex cursor-pointer items-center justify-between text-xs font-semibold text-text-secondary transition-colors hover:text-brand"
                          >
                            <span className="flex items-center gap-2">
                              <span className="h-1.5 w-1.5 rounded-full bg-brand" />
                              <span>Browse all active jobs on Zenoway</span>
                            </span>
                            <RiArrowRightUpLine
                              size={14}
                              className="text-text-muted transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-brand"
                            />
                          </Link>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Employers */}
              <div className="relative flex h-full items-center">
                <button
                  type="button"
                  aria-expanded={dropdown === "employers"}
                  aria-haspopup="true"
                  onMouseEnter={() => setDropdown("employers")}
                  onClick={() => toggleDropdown("employers")}
                  className={`flex cursor-pointer items-center gap-1.5 text-sm font-medium transition-colors ${dropdown === "employers"
                      ? "text-brand"
                      : "text-text-secondary hover:text-brand"
                    }`}
                >
                  For Employers
                  <RiArrowDownSLine
                    size={15}
                    className={`${iconClass} transition-transform duration-200 ${dropdown === "employers" ? "rotate-180" : ""
                      }`}
                  />
                </button>

                <AnimatePresence>
                  {dropdown === "employers" && (
                    <motion.div
                      key="employers-dropdown"
                      {...motionProps}
                      className="absolute left-0 top-full pt-1.5 w-[250px] origin-top-left z-50"
                    >
                      <div className="rounded-panel border border-border-default bg-surface-card p-2 shadow-modal overflow-hidden">
                        <Link
                          href={LEARN_POSTING}
                          onClick={closeMenus}
                          className="group flex cursor-pointer items-center gap-3 rounded-card px-2.5 py-2.5 transition-colors duration-150"
                        >
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-card bg-surface-subtle text-text-secondary transition-colors duration-150 group-hover:text-brand">
                            <RiBriefcase2Fill size={17} />
                          </span>
                          <span>
                            <span className="block text-xs-compact font-semibold text-text-primary transition-colors group-hover:text-brand">
                              Learn about posting
                            </span>
                            <span className="mt-0.5 block text-xs text-text-muted">
                              How Zenoway hiring works
                            </span>
                          </span>
                        </Link>

                        <Link
                          href={POSTER_STUDIO}
                          onClick={closeMenus}
                          className="group flex cursor-pointer items-center gap-3 rounded-card px-2.5 py-2.5 transition-colors duration-150"
                        >
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-card bg-surface-subtle text-text-secondary transition-colors duration-150 group-hover:text-brand">
                            <RiImageAddFill size={17} />
                          </span>
                          <span>
                            <span className="block text-xs-compact font-semibold text-text-primary transition-colors group-hover:text-brand">
                              Poster Studio
                            </span>
                            <span className="mt-0.5 block text-xs text-text-muted">
                              Create job posters
                            </span>
                          </span>
                        </Link>

                        {/* My jobs (commented out per request)
                        <Link
                          href={MY_JOBS}
                          onClick={closeMenus}
                          className="group flex cursor-pointer items-center gap-3 rounded-control px-2.5 py-2.5 text-text-secondary transition-colors hover:text-brand"
                        >
                          <BriefcaseBusiness size={18} strokeWidth={1.8} className="shrink-0 text-text-secondary transition-colors group-hover:text-brand" />
                          <span>
                            <span className="block text-xs-compact font-semibold text-text-primary transition-colors group-hover:text-brand">
                              My jobs
                            </span>
                            <span className="mt-0.5 block text-xs text-text-muted">
                              Manage listings
                            </span>
                          </span>
                        </Link>
                        */}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </>
          ) : (
            /* Admin menu items rendered outside the dropdown */
            <>
              <Link
                href="/admin"
                onClick={closeMenus}
                className={adminLinkClass("/admin")}
              >
                Dashboard
              </Link>

              <Link
                href="/admin/jobs"
                onClick={closeMenus}
                className={adminLinkClass("/admin/jobs")}
              >
                Manage jobs
              </Link>

              <Link
                href="/admin/submissions"
                onClick={closeMenus}
                className={adminLinkClass("/admin/submissions")}
              >
                Submissions
              </Link>

              <Link
                href="/admin/candidates"
                onClick={closeMenus}
                className={adminLinkClass("/admin/candidates")}
              >
                Candidates
              </Link>

              <Link
                href="/admin/referrals"
                onClick={closeMenus}
                className={adminLinkClass("/admin/referrals")}
              >
                Referrals
              </Link>

              <Link
                href="/admin/communities"
                onClick={closeMenus}
                className={adminLinkClass("/admin/communities")}
              >
                Communities
              </Link>
            </>
          )}
        </nav>

        <div className="flex-1" />

        {/* Desktop actions */}
        {!isAdminRoute ? (
          <div className="hidden shrink-0 h-full items-center gap-3 md:flex lg:gap-3">
            <ThemeToggle />

            <Link
              href={POST_JOB}
              onClick={closeMenus}
              className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-control bg-brand px-3.5 text-xs font-semibold text-text-inverse shadow-subtle transition-all duration-200 hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
            >
              <RiAddLine size={14} />
              <span>Post Job</span>
            </Link>

            {authLoading ? (
              <>
                <div
                  aria-hidden="true"
                  className="zw-auth-authed h-9 w-9 animate-pulse rounded-full bg-surface-subtle"
                />
                <Link
                  href={loginHref}
                  onClick={handleSignInClick}
                  className="zw-auth-guest inline-flex h-9 cursor-pointer items-center justify-center rounded-control bg-surface-subtle px-3.5 text-xs font-semibold text-text-primary transition-colors duration-200 hover:bg-brand-soft hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
                >
                  Sign in
                </Link>
              </>
            ) : user ? (
              <>
                <Link
                  href="/notifications"
                  onClick={closeMenus}
                  aria-label={
                    unreadNotifCount > 0
                      ? `Notifications (${unreadNotifCount} unread)`
                      : "Notifications"
                  }
                  className={`relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-full transition-colors duration-150 ${
                    pathname === "/notifications"
                      ? "bg-brand-soft text-brand"
                      : "bg-surface-subtle text-text-secondary hover:bg-brand-soft hover:text-brand"
                  }`}
                >
                  {pathname === "/notifications" ? (
                    <RiNotification3Fill size={17} />
                  ) : (
                    <RiNotification3Line size={17} />
                  )}
                  {unreadNotifCount > 0 && (
                    <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand px-1 text-[10px] font-bold leading-none text-text-inverse ring-2 ring-surface-card">
                      {unreadNotifCount > 9 ? "9+" : unreadNotifCount}
                    </span>
                  )}
                </Link>

                <div className="relative flex h-full items-center">
                <button
                  type="button"
                  onClick={() => toggleDropdown("user")}
                  aria-label="User account menu"
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full overflow-hidden transition-opacity hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                >
                  {navAvatarUrl && !navAvatarError ? (
                    <Image
                      src={navAvatarUrl}
                      alt={navDisplayName}
                      width={36}
                      height={36}
                      priority
                      unoptimized
                      referrerPolicy="no-referrer"
                      onError={() => setFailedAvatarUrl(navAvatarUrl)}
                      className="h-full w-full rounded-full object-cover"
                    />
                  ) : (
                    <div className="grid h-full w-full place-items-center rounded-full bg-brand-soft text-xs font-semibold text-brand">
                      {(navDisplayName !== "Candidate" ? navDisplayName : user.email || "C").charAt(0).toUpperCase()}
                    </div>
                  )}
                </button>

                <AnimatePresence>
                  {dropdown === "user" && (
                    <motion.div
                      key="user-dropdown"
                      {...motionProps}
                      className="absolute right-0 top-full pt-1.5 w-56 origin-top-right z-50"
                    >
                      <div className="rounded-panel border border-border-default bg-surface-card p-1.5 shadow-modal">
                        <div className="px-2.5 py-2">
                          <p className="truncate text-xs font-semibold text-text-primary">
                            {navDisplayName}
                          </p>
                          <p className="mt-0.5 truncate text-2xs text-text-muted">{user.email}</p>
                        </div>

                        <div className="space-y-0.5">
                          <Link
                            href={profilePath}
                            onClick={closeMenus}
                            className="group flex cursor-pointer items-center gap-2.5 rounded-card px-2.5 py-2 text-xs font-medium text-text-secondary transition-colors duration-150 hover:text-brand"
                          >
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-card bg-surface-subtle text-text-secondary transition-colors duration-150 group-hover:text-brand">
                              <RiUser3Fill size={14} />
                            </span>
                            <span>My Profile</span>
                          </Link>

                          <Link
                            href="/notifications"
                            onClick={closeMenus}
                            className="group flex cursor-pointer items-center gap-2.5 rounded-card px-2.5 py-2 text-xs font-medium text-text-secondary transition-colors duration-150 hover:text-brand"
                          >
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-card bg-surface-subtle text-text-secondary transition-colors duration-150 group-hover:text-brand">
                              <RiNotification3Fill size={14} />
                            </span>
                            <span className="flex-1">Notifications</span>
                            {unreadNotifCount > 0 && (
                              <span className="rounded-pill bg-brand-soft px-1.5 py-0.5 text-[10px] font-bold text-brand">
                                {unreadNotifCount}
                              </span>
                            )}
                          </Link>

                          <Link
                            href="/my-jobs"
                            onClick={closeMenus}
                            className="group flex cursor-pointer items-center gap-2.5 rounded-card px-2.5 py-2 text-xs font-medium text-text-secondary transition-colors duration-150 hover:text-brand"
                          >
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-card bg-surface-subtle text-text-secondary transition-colors duration-150 group-hover:text-brand">
                              <RiBriefcase2Fill size={14} />
                            </span>
                            <span>My Posted Jobs</span>
                          </Link>

                          <Link
                            href="/referral-dashboard"
                            onClick={closeMenus}
                            className="group flex cursor-pointer items-center gap-2.5 rounded-card px-2.5 py-2 text-xs font-medium text-text-secondary transition-colors duration-150 hover:text-brand"
                          >
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-card bg-surface-subtle text-text-secondary transition-colors duration-150 group-hover:text-brand">
                              <RiWallet3Fill size={14} />
                            </span>
                            <span className="flex-1">Partner Program</span>
                            <span className="rounded-pill bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                              Soon
                            </span>
                          </Link>

                          <Link
                            href="/settings"
                            onClick={closeMenus}
                            className="group flex cursor-pointer items-center gap-2.5 rounded-card px-2.5 py-2 text-xs font-medium text-text-secondary transition-colors duration-150 hover:text-brand"
                          >
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-card bg-surface-subtle text-text-secondary transition-colors duration-150 group-hover:text-brand">
                              <RiSettings3Fill size={14} />
                            </span>
                            <span>Settings</span>
                          </Link>

                          <button
                            type="button"
                            onClick={async () => {
                              closeMenus();
                              await signOut();
                            }}
                            className="group flex w-full cursor-pointer items-center gap-2.5 rounded-card px-2.5 py-2 text-left text-xs font-medium text-status-error transition-all duration-150 hover:bg-status-error-bg"
                          >
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-card bg-status-error-bg text-status-error transition-colors">
                              <RiLogoutCircleRFill size={14} />
                            </span>
                            <span>Sign out</span>
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
              </>
            ) : (
              <Link
                href={loginHref}
                onClick={handleSignInClick}
                className="inline-flex h-9 cursor-pointer items-center justify-center rounded-control bg-surface-subtle px-3.5 text-xs font-semibold text-text-primary transition-colors duration-200 hover:bg-brand-soft hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
              >
                Sign in
              </Link>
            )}
          </div>
        ) : (
          <div className="hidden shrink-0 items-center gap-2 md:flex">
            <ThemeToggle />

            <button
              type="button"
              disabled={loggingOut}
              onClick={handleAdminLogout}
              title="Log out of admin"
              className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-control bg-surface-subtle px-3.5 text-xs font-semibold text-text-primary transition-colors duration-200 hover:bg-status-error-bg hover:text-status-error focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RiLogoutCircleRFill size={14} className={iconClass} />
              <span>{loggingOut ? "Logging out..." : "Log out"}</span>
            </button>

            <Link
              href="/admin/jobs/add"
              className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-control bg-brand px-3.5 text-xs font-semibold text-text-inverse shadow-subtle transition-colors duration-200 hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
            >
              <RiAddLine size={14} />
              <span>Post Job</span>
            </Link>
          </div>
        )}

        {/* Mobile menu toggle & quick action */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5 md:hidden">
          {!isAdminRoute && user && (
            <Link
              href="/notifications"
              onClick={closeMenus}
              aria-label={
                unreadNotifCount > 0
                  ? `Notifications (${unreadNotifCount} unread)`
                  : "Notifications"
              }
              className={`relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-full transition-colors ${
                pathname === "/notifications"
                  ? "bg-brand-soft text-brand"
                  : "text-text-secondary hover:bg-surface-subtle hover:text-brand"
              }`}
            >
              {pathname === "/notifications" ? (
                <RiNotification3Fill size={18} />
              ) : (
                <RiNotification3Line size={18} />
              )}
              {unreadNotifCount > 0 && (
                <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand px-1 text-[10px] font-bold leading-none text-text-inverse ring-2 ring-surface-card">
                  {unreadNotifCount > 9 ? "9+" : unreadNotifCount}
                </span>
              )}
            </Link>
          )}

          <ThemeToggle size="sm" />

          {!isAdminRoute && (
            <Link
              href={POST_JOB}
              onClick={closeMenus}
              className="hidden sm:inline-flex h-9 cursor-pointer items-center justify-center gap-1 rounded-control bg-brand px-2.5 sm:px-3 text-xs font-semibold text-text-inverse shadow-subtle transition-colors duration-200 hover:bg-brand-hover"
            >
              <RiAddLine size={13} />
              <span>Post Job</span>
            </Link>
          )}

          <button
            type="button"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            onClick={() => {
              setMobileOpen((open) => !open);
              setDropdown(null);
            }}
            className="group grid h-10 w-10 shrink-0 cursor-pointer place-items-center bg-transparent text-brand transition-transform duration-200 hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2"
          >
            {mobileOpen ? (
              <RiCloseLine
                size={21}
                className={`${iconClass} transition-transform duration-200 group-hover:rotate-90`}
                aria-hidden="true"
              />
            ) : (
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
                className={`${iconClass} overflow-visible`}
              >
                <path
                  d="M4 8.5H19"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  className="transition-transform duration-200 group-hover:translate-x-[1px]"
                />
                <path
                  d="M9 15.5H19"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  className="transition-transform duration-200 group-hover:-translate-x-[1px]"
                />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Mobile navigation */}
      <AnimatePresence initial={false}>
        {mobileOpen && (
          <motion.div
            key="mobile-navigation"
            initial={reduceMotion ? false : "hidden"}
            animate="visible"
            exit="exit"
            variants={mobileVariants}
            className="absolute inset-x-0 top-full overflow-hidden border-b border-border-default bg-surface-card shadow-dropdown md:hidden"
          >
            <div className="max-h-[calc(100dvh-var(--spacing-nav-height))] overflow-y-auto px-5 pb-6">
              {!isAdminRoute ? (
                <>
                  <Link
                    href="/"
                    onClick={closeMenus}
                    className={`block cursor-pointer py-4 text-sm font-medium transition-colors hover:text-brand ${pathname === "/" ? "text-brand" : "text-text-primary"
                      }`}
                  >
                    Home
                  </Link>

                  <Link
                    href="/jobs"
                    prefetch={true}
                    onClick={closeMenus}
                    className={`block cursor-pointer py-4 text-sm font-medium transition-colors hover:text-brand ${pathname === "/jobs" ? "text-brand" : "text-text-primary"
                      }`}
                  >
                    Explore Jobs
                  </Link>

                  <Link
                    href="/candidates"
                    prefetch={true}
                    onClick={closeMenus}
                    className={`block cursor-pointer py-4 text-sm font-medium transition-colors hover:text-brand ${pathname.startsWith("/candidates") ? "text-brand" : "text-text-primary"
                      }`}
                  >
                    Talents
                  </Link>

                  <Link
                    href="/communities"
                    onClick={closeMenus}
                    className={`block cursor-pointer py-4 text-sm font-medium transition-colors hover:text-brand ${pathname === "/communities" ? "text-brand" : "text-text-primary"
                      }`}
                  >
                    Community
                  </Link>

                  {/* Mobile job seeker accordion */}
                  <button
                    type="button"
                    aria-expanded={dropdown === "jobs"}
                    onClick={() => toggleDropdown("jobs")}
                    className="flex w-full cursor-pointer items-center justify-between py-4 text-left text-sm font-medium text-text-primary"
                  >
                    For Job Seekers
                    <RiArrowDownSLine
                      size={17}
                      className={`${iconClass} transition-transform duration-200 ${dropdown === "jobs" ? "rotate-180" : ""
                        }`}
                    />
                  </button>

                  <AnimatePresence initial={false}>
                    {dropdown === "jobs" && (
                      <motion.div
                        key="mobile-jobs"
                        variants={mobileVariants}
                        initial="hidden"
                        animate="visible"
                        exit="exit"
                        className="overflow-hidden"
                      >
                        <div className="space-y-1 py-2 pl-1">
                          <p className="px-2.5 pb-1 pt-1 text-3xs font-bold uppercase tracking-[1.4px] text-text-muted">
                            Explore by domain
                          </p>
                          {categories.map(({ label, href, icon: Icon }) => (
                            <Link
                              key={label}
                              href={href}
                              onClick={closeMenus}
                              className="group flex cursor-pointer items-center gap-3 rounded-card px-2.5 py-2 text-sm text-text-secondary transition-all duration-150 hover:bg-surface-subtle hover:text-brand"
                            >
                              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-card bg-surface-subtle text-text-secondary transition-all duration-150 group-hover:bg-brand-soft group-hover:text-brand">
                                <Icon size={15} />
                              </span>
                              <span className="font-medium text-text-primary group-hover:text-brand">{label}</span>
                            </Link>
                          ))}

                          <div className="my-2 border-t border-border-default" />

                          <p className="px-2.5 pb-1 pt-1 text-3xs font-bold uppercase tracking-[1.4px] text-text-muted">
                            Candidate resources
                          </p>

                          <Link
                            href="/profile"
                            onClick={closeMenus}
                            className="group flex cursor-pointer items-start gap-3 rounded-card px-2.5 py-2 text-sm text-text-secondary transition-all duration-150 hover:bg-surface-subtle"
                          >
                            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-card bg-surface-subtle text-text-secondary transition-all duration-150 group-hover:bg-brand-soft group-hover:text-brand">
                              <RiUser3Fill size={14} />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block font-medium text-text-primary group-hover:text-brand">
                                {authLoading ? (
                                  <>
                                    <span className="zw-auth-authed">My Profile</span>
                                    <span className="zw-auth-guest">Candidate Profile</span>
                                  </>
                                ) : user ? "My Profile" : "Candidate Profile"}
                              </span>
                              <span className="mt-0.5 block text-xs text-text-muted leading-snug">
                                {authLoading ? (
                                  <>
                                    <span className="zw-auth-authed">View account details & settings</span>
                                    <span className="zw-auth-guest">Sign in to manage your account</span>
                                  </>
                                ) : user ? "View account details & settings" : "Sign in to manage your account"}
                              </span>
                            </span>
                          </Link>

                          <Link
                            href="/email"
                            onClick={closeMenus}
                            className="group flex cursor-pointer items-start gap-3 rounded-card px-2.5 py-2 text-sm text-text-secondary transition-all duration-150 hover:bg-surface-subtle"
                          >
                            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-card bg-surface-subtle text-text-secondary transition-all duration-150 group-hover:bg-brand-soft group-hover:text-brand">
                              <RiMailFill size={14} />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block font-medium text-text-primary group-hover:text-brand">
                                Email Guide
                              </span>
                              <span className="mt-0.5 block text-xs text-text-muted leading-snug">
                                Professional outreach templates
                              </span>
                            </span>
                          </Link>

                          <Link
                            href="/communities"
                            onClick={closeMenus}
                            className="group flex cursor-pointer items-start gap-3 rounded-card px-2.5 py-2 text-sm text-text-secondary transition-all duration-150 hover:bg-surface-subtle"
                          >
                            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-card bg-surface-subtle text-text-secondary transition-all duration-150 group-hover:bg-brand-soft group-hover:text-brand">
                              <RiGroupFill size={14} />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block font-medium text-text-primary group-hover:text-brand">
                                Community
                              </span>
                              <span className="mt-0.5 block text-xs text-text-muted leading-snug">
                                Connect with design & tech peers
                              </span>
                            </span>
                          </Link>

                          <Link
                            href={JOBS}
                            onClick={closeMenus}
                            className="mt-2 flex cursor-pointer items-center justify-between rounded-control bg-brand-soft px-3.5 py-2.5 text-xs font-semibold text-brand transition-colors hover:bg-brand-soft-hover"
                          >
                            <span>Browse all active jobs on Zenoway</span>
                            <RiArrowRightUpLine size={14} className={iconClass} />
                          </Link>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Mobile employers accordion */}
                  <button
                    type="button"
                    aria-expanded={dropdown === "employers"}
                    onClick={() => toggleDropdown("employers")}
                    className="flex w-full cursor-pointer items-center justify-between py-4 text-left text-sm font-medium text-text-primary"
                  >
                    For Employers
                    <RiArrowDownSLine
                      size={17}
                      className={`${iconClass} transition-transform duration-200 ${dropdown === "employers" ? "rotate-180" : ""
                        }`}
                    />
                  </button>

                  <AnimatePresence initial={false}>
                    {dropdown === "employers" && (
                      <motion.div
                        key="mobile-employers"
                        variants={mobileVariants}
                        initial="hidden"
                        animate="visible"
                        exit="exit"
                        className="overflow-hidden"
                      >
                        <div className="space-y-1 py-2 pl-1">
                          <Link
                            href={LEARN_POSTING}
                            onClick={closeMenus}
                            className="group flex cursor-pointer items-center gap-3 rounded-card px-2.5 py-2 text-sm text-text-secondary transition-all duration-150 hover:bg-surface-subtle hover:text-brand"
                          >
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-card bg-surface-subtle text-text-secondary transition-all duration-150 group-hover:bg-brand-soft group-hover:text-brand">
                              <RiBriefcase2Fill size={14} />
                            </span>
                            <span className="font-medium text-text-primary group-hover:text-brand">Learn about posting</span>
                          </Link>

                          <Link
                            href={POSTER_STUDIO}
                            onClick={closeMenus}
                            className="group flex cursor-pointer items-center gap-3 rounded-card px-2.5 py-2 text-sm text-text-secondary transition-all duration-150 hover:bg-surface-subtle hover:text-brand"
                          >
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-card bg-surface-subtle text-text-secondary transition-all duration-150 group-hover:bg-brand-soft group-hover:text-brand">
                              <RiImageAddFill size={14} />
                            </span>
                            <span className="font-medium text-text-primary group-hover:text-brand">Poster Studio</span>
                          </Link>

                          {/* My jobs (commented out per request)
                          <Link
                            href={MY_JOBS}
                            onClick={closeMenus}
                            className="flex cursor-pointer items-center gap-3 rounded-control px-3 py-2.5 text-sm text-text-secondary transition-colors hover:bg-surface-subtle"
                          >
                            <BriefcaseBusiness
                              size={17}
                              className={`${iconClass} text-text-muted`}
                            />
                            My jobs
                          </Link>
                          */}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Mobile actions */}
                  <div className="mt-5 grid grid-cols-2 gap-3 border-t border-border-default pt-5">
                    {authLoading ? (
                      <>
                        <div
                          aria-hidden="true"
                          className="zw-auth-authed h-9 animate-pulse rounded-control bg-surface-subtle"
                        />
                        <Link
                          href={loginHref}
                          onClick={handleSignInClick}
                          className="zw-auth-guest flex h-9 cursor-pointer items-center justify-center rounded-control bg-brand px-3 text-xs font-semibold text-text-inverse transition-colors hover:bg-brand-hover"
                        >
                          Sign in
                        </Link>
                      </>
                    ) : user ? (
                      <Link
                        href={profilePath}
                        onClick={closeMenus}
                        className="flex h-9 cursor-pointer items-center justify-center gap-2 rounded-control bg-surface-subtle px-3 text-xs font-semibold text-text-primary transition-colors hover:bg-brand-soft hover:text-brand"
                      >
                        {navAvatarUrl && !navAvatarError ? (
                          <Image
                            src={navAvatarUrl}
                            alt="Profile"
                            width={20}
                            height={20}
                            unoptimized
                            referrerPolicy="no-referrer"
                            className="h-5 w-5 rounded-full object-cover"
                          />
                        ) : (
                          <RiUser3Fill size={14} />
                        )}
                        My Profile
                      </Link>
                    ) : (
                      <Link
                        href={loginHref}
                        onClick={handleSignInClick}
                        className="flex h-9 cursor-pointer items-center justify-center rounded-control bg-brand px-3 text-xs font-semibold text-text-inverse transition-colors hover:bg-brand-hover"
                      >
                        Sign in
                      </Link>
                    )}

                    <Link
                      href={POST_JOB}
                      onClick={closeMenus}
                      className="flex h-9 cursor-pointer items-center justify-center gap-2 rounded-control bg-brand px-3 text-xs font-semibold text-text-inverse transition-colors hover:bg-brand-hover"
                    >
                      Post a job
                      <RiArrowRightUpLine size={14} className={iconClass} />
                    </Link>
                  </div>

                  {user && (
                    <>
                      <Link
                        href="/notifications"
                        onClick={closeMenus}
                        className="mt-3 flex h-9 w-full cursor-pointer items-center justify-center gap-2 rounded-control bg-surface-subtle px-3 text-xs font-semibold text-text-primary transition-colors hover:bg-brand-soft hover:text-brand"
                      >
                        <RiNotification3Fill size={14} />
                        <span>Notifications</span>
                        {unreadNotifCount > 0 && (
                          <span className="rounded-pill bg-brand px-1.5 py-0.5 text-[10px] font-bold text-text-inverse">
                            {unreadNotifCount}
                          </span>
                        )}
                      </Link>

                      <Link
                        href="/my-jobs"
                        onClick={closeMenus}
                        className="mt-2 flex h-9 w-full cursor-pointer items-center justify-center gap-2 rounded-control bg-surface-subtle px-3 text-xs font-semibold text-text-primary transition-colors hover:bg-brand-soft hover:text-brand"
                      >
                        <RiBriefcase2Fill size={14} />
                        My Posted Jobs
                      </Link>

                      <Link
                        href="/referral-dashboard"
                        onClick={closeMenus}
                        className="mt-2 flex h-9 w-full cursor-pointer items-center justify-center gap-2 rounded-control bg-surface-subtle px-3 text-xs font-semibold text-text-primary transition-colors hover:bg-brand-soft hover:text-brand"
                      >
                        <RiWallet3Fill size={14} />
                        Partner Program
                      </Link>

                      <Link
                        href="/settings"
                        onClick={closeMenus}
                        className="mt-2 flex h-9 w-full cursor-pointer items-center justify-center gap-2 rounded-control bg-surface-subtle px-3 text-xs font-semibold text-text-primary transition-colors hover:bg-brand-soft hover:text-brand"
                      >
                        <RiSettings3Fill size={14} />
                        Settings
                      </Link>
                    </>
                  )}

                  {user && (
                    <button
                      type="button"
                      onClick={async () => {
                        closeMenus();
                        await signOut();
                      }}
                      className="mt-2.5 flex h-9 w-full cursor-pointer items-center justify-center gap-2 rounded-control bg-status-error-bg/40 text-xs font-semibold text-status-error transition-colors hover:bg-status-error-bg/70"
                    >
                      <RiLogoutCircleRFill size={15} />
                      Sign out
                    </button>
                  )}
                </>
              ) : (
                <>
                  <p className="pb-2 pt-4 text-3xs font-semibold uppercase tracking-[1.4px] text-text-muted">
                    Administration
                  </p>

                  <Link
                    href="/admin"
                    onClick={closeMenus}
                    className="flex cursor-pointer items-center gap-3 rounded-control px-3 py-3 text-sm font-medium text-text-secondary hover:bg-surface-subtle"
                  >
                    <RiDashboardFill size={16} className={iconClass} />
                    Dashboard
                  </Link>

                  <Link
                    href="/admin/jobs"
                    onClick={closeMenus}
                    className="flex cursor-pointer items-center gap-3 rounded-control px-3 py-3 text-sm font-medium text-text-secondary hover:bg-surface-subtle"
                  >
                    <RiBriefcase2Fill size={16} className={iconClass} />
                    Manage jobs
                  </Link>

                  <Link
                    href="/admin/submissions"
                    onClick={closeMenus}
                    className="flex cursor-pointer items-center gap-3 rounded-control px-3 py-3 text-sm font-medium text-text-secondary hover:bg-surface-subtle"
                  >
                    <RiInboxFill size={16} className={iconClass} />
                    Submissions
                  </Link>

                  <Link
                    href="/admin/communities"
                    onClick={closeMenus}
                    className="flex cursor-pointer items-center gap-3 rounded-control px-3 py-3 text-sm font-medium text-text-secondary hover:bg-surface-subtle"
                  >
                    <RiGroupFill size={16} className={iconClass} />
                    Communities
                  </Link>

                  <Link
                    href="/admin/candidates"
                    onClick={closeMenus}
                    className="flex cursor-pointer items-center gap-3 rounded-control px-3 py-3 text-sm font-medium text-text-secondary hover:bg-surface-subtle"
                  >
                    <RiGroupFill size={16} className={iconClass} />
                    Candidates
                  </Link>

                  <div className="my-3 border-t border-border-default pt-2">
                    <button
                      type="button"
                      disabled={loggingOut}
                      onClick={handleAdminLogout}
                      className="mb-2 flex h-9 w-full cursor-pointer items-center justify-center gap-2 rounded-control bg-surface-subtle px-3 text-xs font-semibold text-text-primary transition-colors hover:bg-status-error-bg hover:text-status-error disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <RiLogoutCircleRFill size={15} className={iconClass} />
                      {loggingOut ? "Logging out..." : "Log out"}
                    </button>

                    <Link
                      href="/admin/jobs/add"
                      onClick={closeMenus}
                      className="flex h-9 cursor-pointer items-center justify-center gap-2 rounded-control bg-brand px-4 text-xs font-semibold text-text-inverse transition-colors hover:bg-brand-hover shadow-subtle"
                    >
                      <RiAddLine size={15} />
                      Post Job
                    </Link>
                  </div>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
