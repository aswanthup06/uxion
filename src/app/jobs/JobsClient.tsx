"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useSearchParams } from "next/navigation";
import {
  RiBuilding2Fill,
  RiEqualizerFill,
  RiGlobalFill,
  RiLockUnlockFill,
  RiMapPin2Fill,
  RiRestartLine,
  RiSearchLine,
  RiWifiOffLine,
} from "react-icons/ri";
import type { Job } from "@/app/types/job";
import { useAuth } from "@/context/AuthContext";
import { getJobCategory, parseExperience } from "@/app/components/jobs/jobs-utils";
import {
  CANONICAL_CITIES,
  getJobLocationMatchTier,
  INDIAN_STATES,
  jobMatchesLocation,
  type JobLocationScope,
} from "@/lib/supabase/locations-data";
import {
  categories,
  getJobType,
  getWorkMode,
  PAGE_SIZE,
  parseMonthlySalary,
  POPULAR_LOCATIONS,
} from "./comp/jobs-client-utils";
import { JobDetailModal } from "./comp/JobDetailModal";
import { JobCardItem } from "./comp/JobCardItem";
import { JobFilterSidebar } from "./comp/JobFilterSidebar";
import { JobLocationBar } from "./comp/JobLocationBar";
import JobCardSkeleton from "@/app/components/JobCardSkeleton";
import { useUserReferralCode } from "@/lib/referral/use-referral-code";
import { toast } from "react-hot-toast";


function JobsViewContent({
  initialJobs,
  initialCategory,
}: {
  initialJobs?: Job[];
  initialCategory?: string;
}) {
  const userReferralCode = useUserReferralCode();
  const searchParams = useSearchParams();
  const urlCategory = searchParams ? searchParams.get("category") : null;
  const effectiveInitialCategory = initialCategory || urlCategory || undefined;

  const [jobs, setJobs] = useState<Job[]>(initialJobs && initialJobs.length > 0 ? initialJobs : []);
  const [loading, setLoading] = useState(initialJobs && initialJobs.length > 0 ? false : true);
  const [error, setError] = useState(false);

  const [search, setSearch] = useState("");
  const [location, setLocation] = useState("");
  const [locationScope, setLocationScope] = useState<JobLocationScope>("all");
  const [type, setType] = useState<string>("All job types");
  const [mode, setMode] = useState<string>("All work modes");
  const [category, setCategory] = useState<string>(
    effectiveInitialCategory
      ? categories.find((c) => c.toLowerCase().includes(effectiveInitialCategory.toLowerCase())) || "All categories"
      : "All categories"
  );
  const [experience, setExperience] = useState<string>("Any experience");
  const [salaryFloor, setSalaryFloor] = useState<string>("0");

  const { user } = useAuth();
  const [loadedUnlockedJobIds, setLoadedUnlockedJobIds] = useState<string[]>([]);
  const unlockedJobIds = useMemo(
    () => (user ? loadedUnlockedJobIds : []),
    [user, loadedUnlockedJobIds]
  );
  const [unlockedOnly, setUnlockedOnly] = useState(false);

  useEffect(() => {
    if (!user) return;
    let ignore = false;
    fetch("/api/jobs/unlocked")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!ignore && data && Array.isArray(data.unlockedJobIds)) {
          setLoadedUnlockedJobIds(data.unlockedJobIds);
        }
      })
      .catch(() => {});
    return () => {
      ignore = true;
    };
  }, [user]);

  const [activeJob, setActiveJob] = useState<Job | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const mainRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);

  // Sync category if URL search param changes during render
  const [prevUrlCategory, setPrevUrlCategory] = useState(urlCategory);
  if (urlCategory !== prevUrlCategory) {
    setPrevUrlCategory(urlCategory);
    if (urlCategory) {
      const match = categories.find((c) => c.toLowerCase().includes(urlCategory.toLowerCase()));
      if (match) {
        setCategory(match);
      }
    }
  }

  const loadJobs = useCallback(async () => {
    try {
      setLoading(true);
      setError(false);
      const res = await fetch("/api/jobs");
      if (!res.ok) throw new Error(String(res.status));
      const data: Job[] = await res.json();
      setJobs(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error("Error fetching jobs:", e);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialJobs && initialJobs.length > 0) return;
    let ignore = false;
    async function fetchJobs() {
      try {
        const res = await fetch("/api/jobs");
        if (!res.ok) throw new Error(String(res.status));
        const data: Job[] = await res.json();
        if (!ignore) setJobs(Array.isArray(data) ? data : []);
      } catch (e) {
        console.error("Error fetching jobs:", e);
        if (!ignore) setError(true);
      } finally {
        if (!ignore) setLoading(false);
      }
    }
    fetchJobs();
    return () => {
      ignore = true;
    };
  }, [initialJobs]);

  // Derived category counts
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const c of categories) counts[c] = 0;
    for (const j of jobs) {
      const cat = getJobCategory(j);
      if (counts[cat] !== undefined) counts[cat]++;
    }
    return counts;
  }, [jobs]);

  // Locations with live job counts
  const availableLocations = useMemo(() => {
    const locMap = new Map<string, { name: string; state?: string }>();

    locMap.set("pan-india", { name: "Pan-India" });

    for (const loc of POPULAR_LOCATIONS) {
      locMap.set(loc.toLowerCase(), { name: loc });
    }

    for (const city of CANONICAL_CITIES) {
      if (!locMap.has(city.name.toLowerCase())) {
        locMap.set(city.name.toLowerCase(), {
          name: city.name,
          state: city.state,
        });
      }
    }

    for (const state of INDIAN_STATES) {
      if (!locMap.has(state.name.toLowerCase())) {
        locMap.set(state.name.toLowerCase(), {
          name: state.name,
        });
      }
    }

    for (const job of jobs) {
      if (
        job.primaryCity &&
        job.primaryCity.toLowerCase() !== "remote" &&
        !locMap.has(job.primaryCity.toLowerCase())
      ) {
        locMap.set(job.primaryCity.toLowerCase(), {
          name: job.primaryCity,
        });
      }
      if (Array.isArray(job.physicalLocations)) {
        for (const pl of job.physicalLocations) {
          if (
            pl.city &&
            pl.city.toLowerCase() !== "remote" &&
            !locMap.has(pl.city.toLowerCase())
          ) {
            locMap.set(pl.city.toLowerCase(), {
              name: pl.city,
            });
          }
        }
      }
    }

    return Array.from(locMap.values()).map((item) => {
      let count = 0;
      for (const j of jobs) {
        if (jobMatchesLocation(j, item.name)) {
          count++;
        }
      }
      return {
        ...item,
        count,
      };
    });
  }, [jobs]);

  // Filter & sort logic
  const filteredJobs = useMemo(() => {
    const q = search.trim().toLowerCase();
    const loc = location.trim().toLowerCase();
    const floor = Number(salaryFloor);

    const matched: Array<{ job: Job; tier: number }> = [];

    for (const job of jobs) {
      const cat = getJobCategory(job);
      const jMode = getWorkMode(job);
      const jType = getJobType(job);
      const searchable = [
        job.title,
        job.company,
        cat,
        job.location,
        job.description,
        job.experience,
      ]
        .join(" ")
        .toLowerCase();

      if (q && !searchable.includes(q) && !jobMatchesLocation(job, q)) continue;

      const locTier = loc ? getJobLocationMatchTier(job, loc, locationScope) : 0;
      if (loc && locTier === null) continue;

      if (type !== "All job types" && jType !== type) continue;
      if (mode !== "All work modes" && jMode !== mode) continue;
      if (category !== "All categories" && cat !== category) continue;
      if (unlockedOnly && !unlockedJobIds.includes(job.id)) continue;

      if (experience !== "Any experience") {
        const r = parseExperience(job.experience);
        if (r) {
          if (experience === "Entry level" && r[0] > 1) continue;
          if (experience === "0–2 years" && !(r[0] <= 2 && r[1] >= 0)) continue;
          if (experience === "1–3 years" && !(r[0] <= 3 && r[1] >= 1)) continue;
          if (experience === "2–4 years" && !(r[0] <= 4 && r[1] >= 2)) continue;
          if (experience === "3–5 years" && !(r[0] <= 5 && r[1] >= 3)) continue;
          if (experience === "5+ years" && r[1] < 5 && r[0] < 5) continue;
        }
      }

      if (floor > 0) {
        const monthly = parseMonthlySalary(job);
        if (monthly > 0 && monthly < floor) continue;
      }

      matched.push({ job, tier: locTier ?? 0 });
    }

    matched.sort((a, b) => {
      if (a.tier !== b.tier) return a.tier - b.tier;
      return (
        new Date(b.job.postedDate).getTime() -
        new Date(a.job.postedDate).getTime()
      );
    });

    return matched.map((item) => item.job);
  }, [
    jobs,
    search,
    location,
    locationScope,
    type,
    mode,
    category,
    experience,
    salaryFloor,
    unlockedOnly,
    unlockedJobIds,
  ]);

  const activeFilters = [
    type !== "All job types",
    mode !== "All work modes",
    category !== "All categories",
    experience !== "Any experience",
    salaryFloor !== "0",
    Boolean(location.trim()),
  ].filter(Boolean).length;

  const clearFilters = () => {
    setSearch("");
    setLocation("");
    setLocationScope("all");
    setType("All job types");
    setMode("All work modes");
    setCategory("All categories");
    setExperience("Any experience");
    setSalaryFloor("0");
    setUnlockedOnly(false);
    setFiltersOpen(false);
  };

  const hasActiveCriteria = Boolean(
    search.trim() ||
    location.trim() ||
    activeFilters > 0 ||
    unlockedOnly
  );

  const visibleJobs = useMemo(
    () => filteredJobs.slice(0, visibleCount),
    [filteredJobs, visibleCount]
  );
  const hasMore = visibleCount < filteredJobs.length;

  // Reset paging when filters change
  const filterKey = `${search}|${location}|${type}|${mode}|${category}|${experience}|${salaryFloor}|${unlockedOnly}`;
  const [prevFilterKey, setPrevFilterKey] = useState(filterKey);
  if (filterKey !== prevFilterKey) {
    setPrevFilterKey(filterKey);
    setVisibleCount(PAGE_SIZE);
  }

  useEffect(() => {
    if (window.scrollY > 0) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [filterKey]);

  // Infinite scroll sentinel
  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || !hasMore) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisibleCount((prev) => Math.min(prev + PAGE_SIZE, filteredJobs.length));
        }
      },
      { root: null, rootMargin: "400px" }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, filteredJobs.length]);

  const [shareCopied, setShareCopied] = useState(false);

  const shareJob = async (job: Job) => {
    const baseUrl = `${window.location.origin}/jobs/${job.id}`;
    const url = userReferralCode
      ? `${baseUrl}?ref=${encodeURIComponent(userReferralCode)}`
      : baseUrl;

    const shareTitle = `${job.title} at ${job.company}`;
    const shareText = [
      job.title,
      `Company: ${job.company}`,
      job.location ? `Location: ${job.location}` : null,
      job.experience ? `Experience: ${job.experience}` : null,
      job.salary ? `Salary: ${job.salary}` : null,
      "",
      "Apply directly on Zenoway:",
    ]
      .filter(Boolean)
      .join("\n");

    if (navigator.share) {
      try {
        await navigator.share({
          title: shareTitle,
          text: shareText,
          url,
        });
        return;
      } catch {
        // User cancelled share or dismissed
      }
    }

    try {
      const fullText = `${shareText}\n\n${url}`;
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(fullText);
      } else {
        const textarea = document.createElement("textarea");
        textarea.value = fullText;
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand("copy");
        document.body.removeChild(textarea);
      }
      setShareCopied(true);
      toast.success(
        userReferralCode
          ? "Referral link copied to clipboard!"
          : "Job link copied to clipboard!"
      );
      setTimeout(() => setShareCopied(false), 2000);
    } catch {
      toast.error("Failed to copy link.");
    }
  };

  const noUnlockedYet = unlockedOnly && unlockedJobIds.length === 0;

  return (
    <div className="min-h-full bg-surface-page text-text-primary lg:grid lg:grid-cols-[272px_minmax(0,1fr)]">
      {/* Extracted Modular Sidebar */}
      <JobFilterSidebar
        filtersOpen={filtersOpen}
        onCloseFilters={() => setFiltersOpen(false)}
        unlockedOnly={unlockedOnly}
        setUnlockedOnly={setUnlockedOnly}
        totalJobsCount={jobs.length}
        unlockedCount={unlockedJobIds.length}
        type={type}
        setType={setType}
        category={category}
        setCategory={setCategory}
        categoryCounts={categoryCounts}
        experience={experience}
        setExperience={setExperience}
        salaryFloor={salaryFloor}
        setSalaryFloor={setSalaryFloor}
        hasActiveCriteria={hasActiveCriteria}
        activeFilters={activeFilters}
        clearFilters={clearFilters}
      />

      {/* Main content */}
      <div
        ref={mainRef}
        className="min-w-0 bg-surface-base px-5 py-5 sm:px-8 lg:px-10 lg:py-6"
      >
        <header>
          <h1 className="text-2xl font-semibold tracking-[-0.04em] text-text-primary sm:text-[1.75rem]">
            Explore open roles
          </h1>
          <p className="mt-1.5 text-sm text-text-secondary">
            Roles that match your skills, your goals, and the way you want to work.
          </p>
        </header>

        {/* Work Mode Switcher & Filter Toolbar */}
        <div className="mt-5 flex min-w-0 max-w-full items-center justify-between gap-2.5 sm:gap-3">
          {/* Scrollable Work Mode Switcher Box */}
          <div className="flex h-9.5 min-w-0 flex-1 sm:flex-initial items-center gap-1 overflow-x-auto overscroll-x-contain rounded-control  bg-surface-card p-1 shadow-xs no-scrollbar">
            {[
              { id: "All work modes", label: "All" },
              { id: "Remote", label: "Remote", icon: RiGlobalFill },
              { id: "Hybrid", label: "Hybrid", icon: RiBuilding2Fill },
              { id: "On-site", label: "On-site", icon: RiMapPin2Fill },
            ].map(({ id, label, icon: Icon }) => {
              const isActive = mode === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setMode(id)}
                  className={`inline-flex h-full shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-control px-2.5 sm:px-3 text-xs transition-all duration-150 ${
                    isActive
                      ? "bg-brand text-text-inverse font-semibold shadow-subtle"
                      : "text-text-secondary hover:bg-surface-subtle hover:text-text-primary font-medium"
                  }`}
                >
                  {Icon && (
                    <Icon
                      className={`h-3 w-3 shrink-0 ${
                        isActive ? "text-text-inverse" : "text-text-secondary"
                      }`}
                    />
                  )}
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          {/* Filter button on the right with matching height */}
          <button
            type="button"
            onClick={() => setFiltersOpen((v) => !v)}
            className={`inline-flex h-9.5 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-control px-3 text-xs font-medium shadow-xs transition-colors duration-200 lg:hidden ${
              filtersOpen
                ? "bg-brand-soft text-brand-dark"
                : "bg-surface-card text-text-secondary hover:bg-surface-subtle hover:text-text-primary"
            }`}
          >
            <RiEqualizerFill className="h-3 w-3" />
            <span>Filters</span>
            {activeFilters > 0 && (
              <span className="grid h-4 min-w-4 place-items-center rounded-pill bg-brand-dark px-1 text-3xs text-text-inverse">
                {activeFilters}
              </span>
            )}
          </button>
        </div>

        {/* Extracted Search Bar & Location Autocomplete */}
        <JobLocationBar
          search={search}
          setSearch={setSearch}
          location={location}
          setLocation={setLocation}
          availableLocations={availableLocations}
          locationScope={locationScope}
          setLocationScope={setLocationScope}
        />

        {location.trim() && (
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs md:hidden">
            <div
              role="group"
              aria-label="Location match scope"
              className="inline-flex items-center gap-1 rounded-control bg-surface-card p-1 shadow-xs"
            >
              {(
                [
                  { id: "all", label: "All eligible (incl. Remote)" },
                  { id: "exact", label: `Exact: ${location.trim()}` },
                ] as const
              ).map(({ id, label }) => {
                const active = locationScope === id;
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setLocationScope(id)}
                    className={`cursor-pointer rounded-control px-2.5 py-1 text-xs font-medium transition-colors ${
                      active
                        ? "bg-brand-soft text-brand font-semibold"
                        : "text-text-secondary hover:bg-surface-subtle hover:text-text-primary"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
            <span className="text-2xs text-text-muted">
              {locationScope === "all"
                ? "Exact city matches shown first, followed by eligible remote roles."
                : `Showing roles directly in ${location.trim()}.`}
            </span>
          </div>
        )}

        {/* Content State: Loading, Error, or Grid */}
        <div className="mt-6">
          {loading ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <JobCardSkeleton key={i} />
              ))}
            </div>
          ) : error ? (
            <div className="rounded-panel border border-dashed border-status-error/40 bg-surface-card px-5 py-16 text-center">
              <div className="mx-auto grid h-12 w-12 place-items-center rounded-pill bg-status-error-bg text-status-error">
                <RiWifiOffLine className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-text-primary">
                Failed to load jobs
              </h3>
              <p className="mt-1 text-sm text-text-secondary">
                Please check your connection or database setup and try again.
              </p>
              <button
                type="button"
                onClick={loadJobs}
                className="mt-5 inline-flex h-9 cursor-pointer items-center gap-2 rounded-control bg-brand px-4 text-xs font-semibold text-text-inverse shadow-subtle transition-colors duration-200 hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                <RiRestartLine className="h-3.5 w-3.5" /> Try again
              </button>
            </div>
          ) : filteredJobs.length === 0 ? (
            <div className="px-5 py-16 text-center">
              <div className="mx-auto grid h-12 w-12 place-items-center rounded-pill bg-surface-muted text-text-muted">
                {noUnlockedYet ? <RiLockUnlockFill className="h-5 w-5" /> : <RiSearchLine className="h-5 w-5" />}
              </div>
              <h3 className="mt-4 text-base font-semibold text-text-primary">
                {noUnlockedYet ? "No unlocked roles yet" : "No matching jobs found"}
              </h3>
              <p className="mt-1 text-sm text-text-secondary">
                {noUnlockedYet
                  ? "Roles whose recruitment emails you've unlocked for ₹5 will appear here."
                  : "Try adjusting your search terms, removing filters, or widening the salary criteria."}
              </p>
              <button
                type="button"
                onClick={noUnlockedYet ? () => setUnlockedOnly(false) : clearFilters}
                className="mt-5 inline-flex h-9 cursor-pointer items-center gap-2 rounded-control bg-surface-card px-4 text-xs font-semibold text-text-primary transition-colors duration-200 hover:bg-brand-soft-hover hover:text-brand"
              >
                <RiRestartLine className="h-3.5 w-3.5" />
                {noUnlockedYet ? "Browse all jobs" : "Reset search and filters"}
              </button>
            </div>
          ) : (
            <>
              {/* Extracted Modular Job Card Item */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {visibleJobs.map((job) => (
                  <JobCardItem
                    key={job.id}
                    job={job}
                    isUnlocked={unlockedJobIds.includes(job.id)}
                    onSelect={(selected) => setActiveJob(selected)}
                  />
                ))}
              </div>

              {/* Pagination / End indicator */}
              <div ref={sentinelRef} className="mt-10 flex flex-col items-center gap-3">
                <p className="text-xs text-text-muted">
                  Showing {visibleJobs.length} of {filteredJobs.length} roles
                </p>
                {hasMore && (
                  <button
                    type="button"
                    onClick={() =>
                      setVisibleCount((prev) => Math.min(prev + PAGE_SIZE, filteredJobs.length))
                    }
                    className="inline-flex h-9 cursor-pointer items-center justify-center rounded-control bg-surface-subtle px-5 text-xs font-semibold text-text-primary transition-colors hover:bg-brand-soft hover:text-brand"
                  >
                    Load more roles
                  </button>
                )}
              </div>
            </>
          )}
        </div>

        {/* Footer info banner */}
        <div className="mt-10 flex flex-col items-center justify-between gap-3  pt-5 text-xs text-text-muted sm:flex-row">
          <span>Find your next career opportunity with Zenoway.</span>
          <span>Verified listings · Direct applications</span>
        </div>
      </div>

      {/* Extracted Modular Quick Details Modal */}
      <JobDetailModal
        activeJob={activeJob}
        onClose={() => setActiveJob(null)}
        isUnlocked={Boolean(activeJob && unlockedJobIds.includes(activeJob.id))}
        onShare={shareJob}
        shareCopied={shareCopied}
        userReferralCode={userReferralCode}
      />
    </div>
  );
}

export default function JobsClient({
  initialJobs,
  initialCategory,
}: {
  initialJobs?: Job[];
  initialCategory?: string;
}) {
  return (
    <Suspense fallback={null}>
      <JobsViewContent
        initialJobs={initialJobs}
        initialCategory={initialCategory}
      />
    </Suspense>
  );
}
