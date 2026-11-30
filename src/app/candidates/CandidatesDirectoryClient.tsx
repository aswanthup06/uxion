"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Bookmark,
  Check,
  ChevronDown,
  MapPin,
  PlaneTakeoff,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Users,
  X,
} from "lucide-react";
import {
  CANONICAL_CITIES,
  findMatchingCanonicalCities,
  resolveLocationAliases,
} from "@/lib/supabase/locations-data";
import {
  AVAILABILITIES,
  CANDIDATE_CATEGORIES,
  DEMO_CANDIDATES,
  EXPERIENCE_LEVELS,
  type Availability,
  type CandidateCategory,
  type DemoCandidate,
  type ExperienceLevel,
} from "./candidates-demo-data";

const POPULAR_CITIES = [
  "Bengaluru",
  "Mumbai",
  "Delhi NCR",
  "Hyderabad",
  "Pune",
  "Chennai",
  "Kochi",
  "Remote",
];

type LocationMatchTier = 0 | 1 | 2 | 3;
type LocationScope = "all" | "exact" | "preferred";

function matchesAliases(text: string, aliases: string[]): boolean {
  const lower = text.toLowerCase();
  return aliases.some((alias) => lower.includes(alias));
}

function getLocationMatchTier(
  candidate: DemoCandidate,
  rawQuery: string,
  scope: LocationScope
): LocationMatchTier | null {
  const q = rawQuery.trim();
  if (!q) return 0;

  const aliases = resolveLocationAliases(q);
  const isExact = matchesAliases(candidate.location, aliases);
  const isPreferred = candidate.preferredLocations.some((pref) =>
    matchesAliases(pref, aliases)
  );

  if (scope === "exact") {
    return isExact ? 1 : null;
  }

  if (scope === "preferred") {
    if (isPreferred) return 2;
    if (candidate.readyToRelocate) return 3;
    return null;
  }

  if (isExact) return 1;
  if (isPreferred) return 2;
  if (candidate.readyToRelocate) return 3;
  return null;
}

const navCls = (active: boolean) =>
  `flex w-full cursor-pointer items-center gap-3 rounded-control px-3 py-2 text-sm font-medium transition-colors ${
    active
      ? "bg-brand-soft text-brand font-semibold"
      : "text-text-secondary hover:bg-surface-subtle hover:text-text-primary"
  }`;

const selectCls =
  "mt-2 block w-full cursor-pointer appearance-none rounded-control border border-border-default bg-surface-subtle px-3.5 py-2.5 text-sm text-text-primary outline-none transition-colors duration-200 hover:bg-surface-muted focus:border-brand focus:ring-1 focus:ring-brand";

function Chip({
  active,
  children,
  onClick,
}: {
  active: boolean;
  children: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex cursor-pointer items-center rounded-control px-3 py-1.5 text-xs font-medium transition-colors duration-200 ${
        active
          ? "bg-brand text-text-inverse font-semibold shadow-subtle"
          : "border border-border-default bg-surface-subtle text-text-secondary hover:bg-surface-muted hover:text-text-primary"
      }`}
    >
      {children}
    </button>
  );
}

function CandidateAvatar({
  name,
  avatarUrl,
}: {
  name: string;
  avatarUrl: string;
}) {
  const [imgError, setImgError] = useState(false);

  const initials = name
    .split(" ")
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return !imgError ? (
    <Image
      src={avatarUrl}
      alt={name}
      width={40}
      height={40}
      onError={() => setImgError(true)}
      className="h-10 w-10 shrink-0 rounded-full bg-surface-subtle object-cover"
    />
  ) : (
    <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-soft text-xs font-semibold text-brand">
      {initials}
    </div>
  );
}

function CandidateCardItem({
  candidate,
  isShortlisted,
  onToggleShortlist,
  matchTier,
}: {
  candidate: DemoCandidate;
  isShortlisted: boolean;
  onToggleShortlist: (id: string) => void;
  matchTier: LocationMatchTier;
}) {
  const visibleSkills = candidate.skills.slice(0, 3);
  const extraSkillsCount = candidate.skills.length - visibleSkills.length;

  // Exclude exact city duplicate from preferred list display if identical
  const exactCity = candidate.location.split(",")[0]?.trim().toLowerCase();
  const displayPreferred = candidate.preferredLocations.filter(
    (pref) => pref.toLowerCase() !== exactCity
  );

  const preferenceParts: string[] = [];
  if (displayPreferred.length > 0) {
    preferenceParts.push(`Prefers: ${displayPreferred.slice(0, 2).join(", ")}`);
  }
  if (candidate.readyToRelocate) {
    preferenceParts.push("Open to relocate");
  }

  return (
    <Link
      href="/dummy-profile"
      aria-label={`View ${candidate.name} — ${candidate.role}`}
      className="group relative flex cursor-pointer flex-col justify-between rounded-card border border-border-default bg-surface-card p-5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-border-strong focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
    >
      <div>
        {/* Top: Avatar + Name + Dummy Label + Shortlist */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <CandidateAvatar
              name={candidate.name}
              avatarUrl={candidate.avatarUrl}
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="truncate text-[16px] font-semibold leading-snug tracking-[-0.015em] text-text-primary transition-colors group-hover:text-brand">
                  {candidate.name}
                </h2>
                <span className="shrink-0 text-[10px] font-semibold uppercase tracking-wider text-brand">
                  Dummy
                </span>
              </div>
              <p className="mt-0.5 flex flex-wrap items-center text-xs text-text-muted">
                <span className="truncate font-medium text-text-secondary">
                  {candidate.role}
                </span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onToggleShortlist(candidate.id);
            }}
            aria-label={isShortlisted ? "Remove from shortlist" : "Shortlist talent"}
            aria-pressed={isShortlisted}
            className={`shrink-0 cursor-pointer rounded-control p-1.5 transition-colors ${
              isShortlisted
                ? "text-brand"
                : "text-text-muted hover:text-text-primary"
            }`}
          >
            <Bookmark
              className={`h-4 w-4 ${isShortlisted ? "fill-brand" : ""}`}
              strokeWidth={1.75}
            />
          </button>
        </div>

        {/* Clean Editorial Metadata: Work Mode · Experience · Availability */}
        <div className="mt-3.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-text-secondary">
          <span className="font-semibold text-brand">{candidate.workMode}</span>
          <span className="text-border-strong select-none">·</span>
          <span>{candidate.experienceYears} yrs exp</span>
          <span className="text-border-strong select-none">·</span>
          <span className="text-text-muted">{candidate.availability}</span>
        </div>

        {/* Compact Skills (no background, no border) */}
        <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-medium text-text-secondary">
          {visibleSkills.map((skill, idx) => (
            <span key={skill} className="inline-flex items-center gap-2">
              {idx > 0 && (
                <span className="text-border-strong select-none">·</span>
              )}
              <span>{skill}</span>
            </span>
          ))}
          {extraSkillsCount > 0 && (
            <span className="inline-flex items-center gap-2 text-text-muted">
              <span className="text-border-strong select-none">·</span>
              <span>+{extraSkillsCount}</span>
            </span>
          )}
        </div>

        {/* Preferred Locations & Relocate Status */}
        {preferenceParts.length > 0 && (
          <p
            className={`mt-2.5 truncate text-[11px] ${
              matchTier === 2 || matchTier === 3
                ? "font-medium text-brand"
                : "text-text-muted"
            }`}
          >
            {preferenceParts.join(" · ")}
          </p>
        )}
      </div>

      {/* Bottom Row: Last active on left, Exact Location on right */}
      <div className="mt-4 flex items-center justify-between gap-3 pt-1 text-xs">
        <span
          className={
            candidate.activeDaysAgo === 0
              ? "inline-flex items-center gap-1.5 font-medium text-status-success"
              : "text-text-muted"
          }
        >
          {candidate.activeDaysAgo === 0 && (
            <span className="h-1.5 w-1.5 rounded-full bg-status-success" />
          )}
          {candidate.lastActive}
        </span>

        <span
          className="flex max-w-[58%] items-center gap-1 truncate text-text-muted"
          title={`Current location: ${candidate.location}`}
        >
          <MapPin className="h-3.5 w-3.5 shrink-0 text-brand" strokeWidth={1.75} />
          <span
            className={`truncate font-medium ${
              matchTier === 1 ? "text-brand" : "text-text-secondary"
            }`}
          >
            {candidate.location}
          </span>
        </span>
      </div>
    </Link>
  );
}

export default function CandidatesDirectoryClient() {
  const [search, setSearch] = useState("");
  const [location, setLocation] = useState("");
  const [locationScope, setLocationScope] = useState<LocationScope>("all");
  const [locDropdownOpen, setLocDropdownOpen] = useState(false);
  const [availability, setAvailability] = useState<string>("All availability");
  const [category, setCategory] = useState<string>("All categories");
  const [experience, setExperience] = useState<string>("Any experience");
  const [relocateOnly, setRelocateOnly] = useState(false);
  const [shortlistedOnly, setShortlistedOnly] = useState(false);
  const [shortlistedIds, setShortlistedIds] = useState<string[]>([]);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const locDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        locDropdownRef.current &&
        !locDropdownRef.current.contains(event.target as Node)
      ) {
        setLocDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const toggleShortlist = (id: string) => {
    setShortlistedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const c of CANDIDATE_CATEGORIES) {
      counts[c] = DEMO_CANDIDATES.filter((item) => item.category === c).length;
    }
    return counts;
  }, []);

  const relocateCount = useMemo(
    () => DEMO_CANDIDATES.filter((c) => c.readyToRelocate).length,
    []
  );

  // Build autocomplete suggestions from POPULAR_CITIES + CANONICAL_CITIES
  const locationSuggestions = useMemo(() => {
    const q = location.trim();
    const candidateCityCounts = new Map<string, number>();

    const allKnownCities = Array.from(
      new Set([
        ...POPULAR_CITIES,
        ...CANONICAL_CITIES.filter((c) => c.countryCode === "IN").map(
          (c) => c.name
        ),
      ])
    );

    for (const cityName of allKnownCities) {
      const aliases = resolveLocationAliases(cityName);
      const count = DEMO_CANDIDATES.filter(
        (c) =>
          matchesAliases(c.location, aliases) ||
          c.preferredLocations.some((p) => matchesAliases(p, aliases))
      ).length;
      candidateCityCounts.set(cityName, count);
    }

    if (!q) {
      return POPULAR_CITIES.map((name) => ({
        name,
        count: candidateCityCounts.get(name) ?? 0,
      }));
    }

    const canonicalMatches = findMatchingCanonicalCities(q).map((c) => c.name);
    const merged = Array.from(
      new Set([
        ...POPULAR_CITIES.filter((p) =>
          p.toLowerCase().includes(q.toLowerCase())
        ),
        ...canonicalMatches,
      ])
    );

    return merged.slice(0, 8).map((name) => ({
      name,
      count: candidateCityCounts.get(name) ?? 0,
    }));
  }, [location]);

  const activeFilters =
    (availability !== "All availability" ? 1 : 0) +
    (category !== "All categories" ? 1 : 0) +
    (experience !== "Any experience" ? 1 : 0) +
    (relocateOnly ? 1 : 0) +
    (shortlistedOnly ? 1 : 0);

  const hasActiveCriteria =
    activeFilters > 0 ||
    search.trim() !== "" ||
    location.trim() !== "" ||
    locationScope !== "all";

  const clearFilters = () => {
    setSearch("");
    setLocation("");
    setLocationScope("all");
    setAvailability("All availability");
    setCategory("All categories");
    setExperience("Any experience");
    setRelocateOnly(false);
    setShortlistedOnly(false);
  };

  const filteredCandidates = useMemo(() => {
    const q = search.trim().toLowerCase();

    const matched: Array<{
      candidate: DemoCandidate;
      matchTier: LocationMatchTier;
    }> = [];

    for (const c of DEMO_CANDIDATES) {
      if (shortlistedOnly && !shortlistedIds.includes(c.id)) continue;
      if (relocateOnly && !c.readyToRelocate) continue;
      if (availability !== "All availability" && c.availability !== availability) {
        continue;
      }
      if (
        category !== "All categories" &&
        c.category !== (category as CandidateCategory)
      ) {
        continue;
      }
      if (
        experience !== "Any experience" &&
        c.experienceLevel !== (experience as ExperienceLevel)
      ) {
        continue;
      }

      const tier = getLocationMatchTier(c, location, locationScope);
      if (tier === null) continue;

      if (q) {
        const haystack = [
          c.name,
          c.role,
          c.category,
          c.location,
          ...c.preferredLocations,
          c.bio,
          ...c.skills,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) continue;
      }

      matched.push({ candidate: c, matchTier: tier });
    }

    // Rank: Tier 1 (exact city) -> Tier 2 (preferred city) -> Tier 3 (open to relocate)
    return matched.sort((a, b) => a.matchTier - b.matchTier);
  }, [
    search,
    location,
    locationScope,
    availability,
    category,
    experience,
    relocateOnly,
    shortlistedOnly,
    shortlistedIds,
  ]);

  return (
    <div className="min-h-full bg-surface-page text-text-primary lg:grid lg:grid-cols-[272px_minmax(0,1fr)]">
      {/* Left Sticky Filter Sidebar */}
      <aside
        className={`${
          filtersOpen ? "flex" : "hidden"
        } border-b border-border-default bg-surface-card lg:flex lg:sticky lg:top-[calc(var(--spacing-nav-height)+1px)] lg:self-start lg:h-[calc(100vh-var(--spacing-nav-height)-1px)] lg:w-[272px] lg:shrink-0 lg:border-b-0 lg:border-r`}
      >
        <div className="flex w-full flex-col gap-7 p-5 lg:h-full lg:overflow-y-auto lg:overscroll-contain lg:p-6 lg:pb-8 [&>*]:shrink-0">
          <div className="flex items-center justify-between lg:hidden">
            <span className="text-sm font-semibold text-text-primary">Filters</span>
            <button
              type="button"
              onClick={() => setFiltersOpen(false)}
              aria-label="Close filters"
              className="rounded-control p-1.5 text-text-muted hover:bg-surface-subtle"
            >
              <X className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>

          <nav className="space-y-1" aria-label="Talent views">
            <button
              type="button"
              onClick={() => {
                setShortlistedOnly(false);
                setFiltersOpen(false);
              }}
              className={navCls(!shortlistedOnly)}
            >
              <Users className="h-4 w-4" strokeWidth={1.75} /> All talents{" "}
              <span className="ml-auto text-xs opacity-60">
                {DEMO_CANDIDATES.length}
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                setShortlistedOnly(true);
                setFiltersOpen(false);
              }}
              className={navCls(shortlistedOnly)}
            >
              <Bookmark className="h-4 w-4" strokeWidth={1.75} /> Shortlisted{" "}
              <span className="ml-auto text-xs opacity-60">
                {shortlistedIds.length}
              </span>
            </button>
          </nav>

          <div className="space-y-6 border-t border-border-subtle pt-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-text-muted">
                Relocation
              </p>
              <div className="mt-3">
                <button
                  type="button"
                  onClick={() => setRelocateOnly((prev) => !prev)}
                  className={`flex w-full cursor-pointer items-center justify-between rounded-control px-3 py-2 text-xs font-medium transition-colors duration-200 ${
                    relocateOnly
                      ? "bg-brand text-text-inverse font-semibold shadow-subtle"
                      : "bg-surface-subtle text-text-secondary hover:bg-surface-muted hover:text-text-primary"
                  }`}
                >
                  <span className="inline-flex items-center gap-2">
                    <PlaneTakeoff className="h-3.5 w-3.5" strokeWidth={1.8} />
                    Open to relocate
                  </span>
                  <span className="text-[11px] opacity-75">{relocateCount}</span>
                </button>
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-text-muted">
                Availability
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {AVAILABILITIES.map((a: Availability) => (
                  <Chip
                    key={a}
                    active={availability === a}
                    onClick={() =>
                      setAvailability(availability === a ? "All availability" : a)
                    }
                  >
                    {a}
                  </Chip>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-text-muted">
                Category
              </p>
              <ul className="mt-2 space-y-1">
                <li>
                  <button
                    type="button"
                    onClick={() => setCategory("All categories")}
                    className={`flex w-full cursor-pointer items-center justify-between py-1 text-left text-sm transition-colors ${
                      category === "All categories"
                        ? "font-semibold text-brand"
                        : "text-text-secondary hover:text-text-primary"
                    }`}
                  >
                    <span>All</span>
                    <span
                      className={`text-xs ${
                        category === "All categories"
                          ? "font-semibold text-brand"
                          : "text-text-muted"
                      }`}
                    >
                      {DEMO_CANDIDATES.length}
                    </span>
                  </button>
                </li>

                {CANDIDATE_CATEGORIES.map((c) => {
                  const count = categoryCounts[c] ?? 0;
                  if (count === 0) return null;
                  const active = category === c;

                  return (
                    <li key={c}>
                      <button
                        type="button"
                        onClick={() => setCategory(active ? "All categories" : c)}
                        className={`flex w-full cursor-pointer items-center justify-between py-1 text-left text-sm transition-colors ${
                          active
                            ? "font-semibold text-brand"
                            : "text-text-secondary hover:text-text-primary"
                        }`}
                      >
                        <span className="truncate pr-2">{c}</span>
                        <span
                          className={`shrink-0 text-xs ${
                            active ? "font-semibold text-brand" : "text-text-muted"
                          }`}
                        >
                          {count}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-text-muted">
              Experience
              <div className="relative">
                <select
                  value={experience}
                  onChange={(e) => setExperience(e.target.value)}
                  className={`${selectCls} font-normal normal-case tracking-normal`}
                >
                  <option value="Any experience">Any experience</option>
                  {EXPERIENCE_LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 mt-1 h-4 w-4 -translate-y-1/2 text-text-muted" />
              </div>
            </label>
          </div>

          <button
            type="button"
            onClick={clearFilters}
            disabled={!hasActiveCriteria}
            className="mt-2 inline-flex h-9 w-full cursor-pointer items-center justify-center gap-2 rounded-control border border-border-default bg-surface-subtle px-5 text-xs font-medium text-text-secondary transition-colors duration-200 hover:bg-surface-muted hover:text-text-primary disabled:cursor-not-allowed disabled:bg-surface-subtle/50 disabled:text-text-muted"
          >
            <RotateCcw className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
            <span>Reset filters</span>
            {activeFilters > 0 && (
              <span className="grid h-5 min-w-5 place-items-center rounded-pill bg-surface-muted px-1.5 text-2xs font-semibold tabular-nums text-text-secondary">
                {activeFilters}
              </span>
            )}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="min-w-0 bg-surface-base px-5 py-5 pb-24 sm:px-8 lg:px-10 lg:py-6">
        <header className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-semibold tracking-[-0.04em] text-text-primary sm:text-[1.75rem]">
                Explore talents
              </h1>
              <span className="rounded-pill bg-brand-soft px-2.5 py-0.5 text-[11px] font-semibold text-brand">
                Beta
              </span>
            </div>
            <p className="mt-1.5 text-sm text-text-secondary">
              Designers, engineers, and growth specialists ready for their next role.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setFiltersOpen((v) => !v)}
            className={`inline-flex h-9.5 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-control border px-3 text-xs font-medium transition-colors duration-200 lg:hidden ${
              filtersOpen
                ? "border-brand bg-brand-soft text-brand-dark"
                : "border-border-default bg-surface-card text-text-secondary hover:border-border-strong hover:bg-surface-subtle hover:text-text-primary"
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Filters</span>
            {activeFilters > 0 && (
              <span className="grid h-4 min-w-4 place-items-center rounded-pill bg-brand-dark px-1 text-3xs text-white">
                {activeFilters}
              </span>
            )}
          </button>
        </header>

        {/* Search & Location Bar */}
        <div className="mt-5 grid gap-3 sm:grid-cols-[minmax(0,1fr)_330px]">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted"
              strokeWidth={1.75}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search talents, roles, or skills..."
              className="h-10.5 w-full rounded-control border border-border-default bg-surface-card pl-10 pr-9 text-sm text-text-primary outline-none transition-colors placeholder:text-text-muted hover:border-border-strong focus:border-brand focus:ring-1 focus:ring-brand"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer rounded-control p-1 text-text-muted hover:bg-surface-subtle hover:text-text-primary"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div ref={locDropdownRef} className="relative">
            <div className="flex h-10.5 w-full items-center rounded-control border border-border-default bg-surface-card pl-3.5 pr-1.5 transition-colors focus-within:border-brand focus-within:ring-1 focus-within:ring-brand">
              <MapPin
                className="mr-2.5 h-4 w-4 shrink-0 text-text-muted"
                strokeWidth={1.75}
              />
              <input
                type="text"
                value={location}
                onFocus={() => setLocDropdownOpen(true)}
                onChange={(e) => {
                  setLocation(e.target.value);
                  setLocDropdownOpen(true);
                }}
                placeholder="City (e.g. Bengaluru)..."
                className="min-w-0 flex-1 bg-transparent text-sm text-text-primary outline-none placeholder:text-text-muted"
              />
              {location && (
                <button
                  type="button"
                  onClick={() => {
                    setLocation("");
                    setLocDropdownOpen(false);
                  }}
                  aria-label="Clear location"
                  className="mr-1 shrink-0 cursor-pointer rounded-control p-1 text-text-muted hover:bg-surface-subtle hover:text-text-primary"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}

              {/* Inline Scope Selector inside location input */}
              <div className="relative shrink-0">
                <select
                  aria-label="Location match scope"
                  value={locationScope}
                  onChange={(e) =>
                    setLocationScope(e.target.value as LocationScope)
                  }
                  className="h-7.5 cursor-pointer appearance-none rounded-control bg-surface-subtle pl-2.5 pr-6 text-[11px] font-semibold text-text-secondary outline-none transition-colors hover:bg-surface-muted hover:text-text-primary"
                >
                  <option value="all">All</option>
                  <option value="preferred">Preferred</option>
                  <option value="exact">Exact</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-1.5 top-1/2 h-3 w-3 -translate-y-1/2 text-text-muted" />
              </div>
            </div>

            {locDropdownOpen && locationSuggestions.length > 0 && (
              <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-30 max-h-64 overflow-y-auto rounded-panel bg-surface-card p-1.5 shadow-dropdown">
                <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-text-muted">
                  {location.trim()
                    ? "Matching cities (current + preferred)"
                    : "Popular cities"}
                </p>
                {locationSuggestions.map((item) => {
                  const selected =
                    location.trim().toLowerCase() === item.name.toLowerCase();
                  return (
                    <button
                      key={item.name}
                      type="button"
                      onClick={() => {
                        setLocation(item.name);
                        setLocDropdownOpen(false);
                      }}
                      className={`flex w-full cursor-pointer items-center justify-between rounded-control px-2.5 py-2 text-left text-xs transition-colors ${
                        selected
                          ? "bg-brand-soft font-semibold text-brand"
                          : "text-text-primary hover:bg-surface-subtle"
                      }`}
                    >
                      <span className="flex items-center gap-2 truncate">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-text-muted" />
                        <span className="truncate">{item.name}</span>
                      </span>
                      <span className="flex items-center gap-1.5 text-[11px] text-text-muted">
                        {item.count > 0 && <span>{item.count}</span>}
                        {selected && <Check className="h-3.5 w-3.5 text-brand" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {location.trim() && (
          <p className="mt-2.5 text-xs text-text-muted">
            Showing <span className="font-semibold text-text-primary">{filteredCandidates.length}</span>{" "}
            {filteredCandidates.length === 1 ? "talent" : "talents"} for{" "}
            <span className="font-medium text-text-primary">{location.trim()}</span>{" "}
            {locationScope === "exact"
              ? "(exact current location only)."
              : locationScope === "preferred"
              ? "(preferred locations & open to relocate)."
              : "— ranked by current city, preferred cities, then open to relocate."}
          </p>
        )}

        {/* Grid / Empty State */}
        <div className="mt-5">
          {filteredCandidates.length === 0 ? (
            <div className="rounded-panel border border-dashed border-border-default bg-surface-card px-5 py-16 text-center">
              <div className="mx-auto grid h-12 w-12 place-items-center rounded-pill bg-surface-muted text-text-muted">
                <Users className="h-5 w-5" strokeWidth={1.75} />
              </div>
              <h3 className="mt-4 text-base font-semibold text-text-primary">
                No matching talents
              </h3>
              <p className="mt-1 text-sm text-text-secondary">
                Try adjusting your search, location, or active filters.
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="mt-5 inline-flex h-9 cursor-pointer items-center gap-2 rounded-control bg-brand px-4 text-xs font-semibold text-text-inverse shadow-subtle transition-colors duration-200 hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
                Reset filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {filteredCandidates.map(({ candidate, matchTier }) => (
                <CandidateCardItem
                  key={candidate.id}
                  candidate={candidate}
                  isShortlisted={shortlistedIds.includes(candidate.id)}
                  onToggleShortlist={toggleShortlist}
                  matchTier={matchTier}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
