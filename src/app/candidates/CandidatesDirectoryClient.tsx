"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import {
  RiArrowDownSLine,
  RiBookmarkFill,
  RiCheckLine,
  RiCloseLine,
  RiEqualizerFill,
  RiGroupFill,
  RiLockUnlockFill,
  RiMapPin2Fill,
  RiRestartLine,
  RiSearch2Fill,
  RiSendPlaneFill,
  RiTimeFill,
  RiUser3Fill,
  RiVerifiedBadgeFill,
} from "react-icons/ri";
import { useAuth } from "@/context/AuthContext";
import { createClient } from "@/lib/supabase/client";
import {
  findMatchingCanonicalCities,
  INDIAN_STATES,
  resolveLocationAliases,
} from "@/lib/supabase/locations-data";

const INDIAN_STATE_NAMES = new Set(
  INDIAN_STATES.map((s) => s.name.toLowerCase())
);
import { JOB_CATEGORIES } from "@/data/categories";
import type {
  DirectoryTalent,
  ExperienceLevel,
} from "@/lib/supabase/public-candidates";
import { getPublicProfilePath } from "@/lib/validation/username";
import CandidatesLoading from "./loading";
import { CandidateQuickViewModal } from "./CandidateQuickViewModal";

const TALENTS_PAGE_SIZE = 24;
const CLIENT_CACHE_TTL_MS = 60_000;

let cachedDirectoryTalents: DirectoryTalent[] | null = null;
let cachedDirectoryFetchedAt = 0;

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

const WORK_MODES = ["Remote", "Hybrid", "On-site"] as const;
const EXPERIENCE_LEVELS: ExperienceLevel[] = [
  "Junior",
  "Mid-Level",
  "Senior",
  "Lead",
];

type LocationMatchTier = 0 | 1 | 2 | 3;
type LocationScope = "all" | "exact";
type TalentViewMode = "all" | "shortlisted" | "requested";

function matchesAliases(text: string, aliases: string[]): boolean {
  const lower = text.toLowerCase();
  return aliases.some((alias) => lower.includes(alias));
}

function getLocationMatchTier(
  candidate: DirectoryTalent,
  rawQuery: string,
  scope: LocationScope
): LocationMatchTier | null {
  const q = rawQuery.trim();
  if (!q) return 0;

  const aliases = resolveLocationAliases(q);
  const queriedCityStates = new Set(
    findMatchingCanonicalCities(q).map((c) => c.state.toLowerCase())
  );

  const isExact = matchesAliases(candidate.location, aliases);
  const isPreferred = candidate.preferredLocations.some((pref) => {
    if (matchesAliases(pref, aliases)) return true;
    // Match whole-state preferences (e.g. candidate targets "Kerala", query is "Kochi")
    const prefLower = pref.trim().toLowerCase();
    return INDIAN_STATE_NAMES.has(prefLower) && queriedCityStates.has(prefLower);
  });

  if (scope === "exact") {
    return isExact ? 1 : null;
  }

  if (isExact) return 1;
  if (isPreferred) return 2;
  return null;
}

const navCls = (active: boolean) =>
  `flex w-full cursor-pointer items-center gap-3 rounded-control px-3 py-2 text-sm font-medium transition-colors ${active
    ? "bg-brand-soft text-brand font-semibold"
    : "text-text-secondary hover:bg-surface-subtle hover:text-text-primary"
  }`;

const selectCls =
  "mt-2 block w-full cursor-pointer appearance-none rounded-control bg-surface-subtle px-3.5 py-2.5 text-sm text-text-primary outline-none transition-colors duration-200 hover:bg-surface-muted focus:ring-2 focus:ring-brand/40";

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
      className={`inline-flex cursor-pointer items-center rounded-control px-3 py-1.5 text-xs font-medium transition-colors duration-200 ${active
          ? "bg-brand text-text-inverse font-semibold shadow-subtle"
          : "bg-surface-subtle text-text-secondary hover:bg-surface-muted hover:text-text-primary"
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
    .toUpperCase() || "C";

  return avatarUrl && !imgError ? (
    <Image
      src={avatarUrl}
      alt={name}
      width={40}
      height={40}
      unoptimized
      referrerPolicy="no-referrer"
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
  requestStatus,
  onToggleShortlist,
  onSelect,
  onHideOwnProfile,
  onCompleteOwnProfile,
  isHidingProfile,
  matchTier,
  isOwnCard,
}: {
  candidate: DirectoryTalent;
  isShortlisted: boolean;
  requestStatus?: "pending" | "approved" | "declined";
  onToggleShortlist: (id: string) => void;
  onSelect: (candidate: DirectoryTalent) => void;
  onHideOwnProfile: () => void;
  onCompleteOwnProfile: () => void;
  isHidingProfile: boolean;
  matchTier: LocationMatchTier;
  isOwnCard: boolean;
}) {
  const visibleSkills = candidate.skills.slice(0, 3);
  const extraSkillsCount = candidate.skills.length - visibleSkills.length;

  const exactLocationLower = candidate.location.trim().toLowerCase();
  const exactCity = exactLocationLower.split(",")[0]?.trim() || "";
  const exactAliases = exactCity ? resolveLocationAliases(exactCity) : [];
  const displayPreferred = candidate.preferredLocations.filter((pref) => {
    const prefLower = pref.trim().toLowerCase();
    const prefCity = prefLower.split(",")[0]?.trim() || "";
    if (!prefLower) return false;
    if (prefLower === exactLocationLower) return false;
    if (exactCity && prefCity === exactCity) return false;
    if (exactAliases.length > 0 && prefCity && exactAliases.includes(prefCity)) {
      return false;
    }
    return true;
  });

  const preferenceParts: string[] = [];
  if (displayPreferred.length > 0) {
    preferenceParts.push(`Prefers: ${displayPreferred.slice(0, 2).join(", ")}`);
  }

  return (
    <Link
      href={
        isOwnCard && !candidate.username
          ? "/profile"
          : getPublicProfilePath(candidate)
      }
      prefetch={false}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
          return;
        }
        e.preventDefault();
        onSelect(candidate);
      }}
      aria-label={
        isOwnCard
          ? "Open your profile"
          : `View ${candidate.name} — ${candidate.role}`
      }
      className="group relative flex h-full min-h-[208px] cursor-pointer flex-col justify-between rounded-card bg-surface-card p-5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:shadow-card focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
    >
      <div>
        {/* Top: Avatar + Name + Shortlist */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <CandidateAvatar
              name={candidate.name}
              avatarUrl={candidate.avatarUrl}
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h2 className="truncate text-[16px] font-semibold leading-snug tracking-[-0.015em] text-text-primary transition-colors group-hover:text-brand">
                  {candidate.name}
                </h2>
                {candidate.isProfileComplete ? (
                  <span
                    title="100% profile complete"
                    className="inline-flex shrink-0 items-center gap-0.5 text-[11px] font-semibold tabular-nums text-brand"
                  >
                    <RiVerifiedBadgeFill className="h-3.5 w-3.5 shrink-0" />
                    <span>100%</span>
                  </span>
                ) : (
                  candidate.completionPct > 0 && (
                    <span
                      title={`${candidate.completionPct}% profile complete`}
                      className="shrink-0 text-[11px] font-medium tabular-nums text-text-muted"
                    >
                      {candidate.completionPct}%
                    </span>
                  )
                )}
                {isOwnCard && (
                  <span className="shrink-0 text-[10px] font-semibold uppercase tracking-wider text-text-muted">
                    You
                  </span>
                )}
                {candidate.isDummy && (
                  <span className="shrink-0 rounded-pill bg-brand-soft px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-brand">
                    Dummy
                  </span>
                )}
              </div>
              <p className="mt-0.5 flex items-center text-xs text-text-muted">
                <span
                  className={`truncate font-medium ${candidate.hasProfileDetails
                      ? "text-text-secondary"
                      : "text-text-muted"
                    }`}
                >
                  {candidate.hasProfileDetails
                    ? candidate.role
                    : "Profile not added"}
                </span>
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            {requestStatus === "approved" && (
              <span
                title="Unlocked"
                aria-label="Unlocked"
                className="inline-flex items-center justify-center p-1 text-brand"
              >
                <RiLockUnlockFill className="h-3.5 w-3.5" />
              </span>
            )}
            {requestStatus === "pending" && (
              <span
                title="Requested (Pending)"
                aria-label="Requested"
                className="inline-flex items-center justify-center p-1 text-text-muted"
              >
                <RiTimeFill className="h-3.5 w-3.5" />
              </span>
            )}
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onToggleShortlist(candidate.id);
              }}
              aria-label={isShortlisted ? "Remove from shortlist" : "Shortlist talent"}
              aria-pressed={isShortlisted}
              className={`shrink-0 cursor-pointer rounded-control p-1.5 transition-colors ${isShortlisted
                  ? "text-brand"
                  : "text-text-muted hover:text-text-primary"
                }`}
            >
              <RiBookmarkFill
                className={`h-3 w-3 ${isShortlisted ? "fill-brand" : ""}`}
              />
            </button>
          </div>
        </div>

        {!candidate.hasProfileDetails ? (
          isOwnCard ? (
            <div className="mt-3.5 space-y-2.5">
              <p className="text-xs text-text-muted">
                You haven&apos;t started your profile yet.
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={isHidingProfile}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onHideOwnProfile();
                  }}
                  className="inline-flex h-7.5 cursor-pointer items-center justify-center rounded-control px-2.5 text-[11px] font-medium text-text-secondary transition-colors hover:bg-surface-subtle hover:text-text-primary disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isHidingProfile ? "Hiding..." : "Hide profile"}
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onCompleteOwnProfile();
                  }}
                  className="inline-flex h-7.5 cursor-pointer items-center justify-center rounded-control bg-brand px-2.5 text-[11px] font-semibold text-text-inverse transition-colors hover:bg-brand-hover"
                >
                  Complete profile
                </button>
              </div>
            </div>
          ) : (
            <p className="mt-3.5 text-xs text-text-muted">
              This candidate hasn&apos;t added their profile details yet.
            </p>
          )
        ) : (
          <>
            {/* Clean Editorial Metadata: Experience · Projects · Immediate */}
            {(candidate.experienceYears > 0 ||
              candidate.projectsCount > 0 ||
              candidate.isImmediateJoiner) && (
                <div className="mt-3.5 flex items-center gap-x-2 overflow-hidden whitespace-nowrap text-xs text-text-secondary">
                  {candidate.experienceYears > 0 && (
                    <span>{candidate.experienceYears} yrs exp</span>
                  )}
                  {candidate.projectsCount > 0 && (
                    <>
                      {candidate.experienceYears > 0 && (
                        <span className="text-border-strong select-none">·</span>
                      )}
                      <span className="text-text-muted">
                        {candidate.projectsCount}{" "}
                        {candidate.projectsCount === 1 ? "project" : "projects"}
                      </span>
                    </>
                  )}
                  {candidate.isImmediateJoiner && (
                    <>
                      {(candidate.experienceYears > 0 ||
                        candidate.projectsCount > 0) && (
                          <span className="text-border-strong select-none">·</span>
                        )}
                      <span className="font-semibold text-brand">Immediate</span>
                    </>
                  )}
                </div>
              )}

            {/* Compact Skills */}
            {visibleSkills.length > 0 && (
              <div className="mt-2.5 flex items-center gap-x-2 overflow-hidden whitespace-nowrap text-[11px] font-medium text-text-secondary">
                {visibleSkills.map((skill, idx) => (
                  <span key={skill} className="inline-flex shrink-0 items-center gap-2">
                    {idx > 0 && (
                      <span className="text-border-strong select-none">·</span>
                    )}
                    <span>{skill}</span>
                  </span>
                ))}
                {extraSkillsCount > 0 && (
                  <span className="inline-flex shrink-0 items-center gap-2 text-text-muted">
                    <span className="text-border-strong select-none">·</span>
                    <span>+{extraSkillsCount}</span>
                  </span>
                )}
              </div>
            )}

            {/* Preferred Locations & Relocate Status */}
            {preferenceParts.length > 0 && (
              <p
                className={`mt-2.5 truncate text-[11px] ${matchTier === 2 || matchTier === 3
                    ? "font-medium text-brand"
                    : "text-text-muted"
                  }`}
              >
                {preferenceParts.join(" · ")}
              </p>
            )}
          </>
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

        {candidate.location && (
          <span
            className="flex max-w-[58%] items-center gap-1 truncate text-text-muted"
            title={`Current location: ${candidate.location}`}
          >
            <RiMapPin2Fill className="h-3 w-3 shrink-0 text-brand" />
            <span
              className={`truncate font-medium ${matchTier === 1 ? "text-brand" : "text-text-secondary"
                }`}
            >
              {candidate.location}
            </span>
          </span>
        )}
      </div>
    </Link>
  );
}

export default function CandidatesDirectoryClient({
  talents: initialTalents,
}: {
  talents?: DirectoryTalent[];
} = {}) {
  const router = useRouter();
  const { user } = useAuth();
  const [isHidingProfile, setIsHidingProfile] = useState(false);
  const [fetchedTalents, setFetchedTalents] = useState<DirectoryTalent[]>(
    () => cachedDirectoryTalents ?? []
  );
  const [isLoadingTalents, setIsLoadingTalents] = useState<boolean>(
    () => initialTalents === undefined && cachedDirectoryTalents === null
  );

  const talents = initialTalents ?? fetchedTalents;

  useEffect(() => {
    if (initialTalents !== undefined) {
      cachedDirectoryTalents = initialTalents;
      cachedDirectoryFetchedAt = Date.now();
      return;
    }

    const isCacheFresh =
      cachedDirectoryTalents !== null &&
      Date.now() - cachedDirectoryFetchedAt < CLIENT_CACHE_TTL_MS;

    if (isCacheFresh) {
      return;
    }

    let cancelled = false;
    fetch("/api/candidates")
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error("Failed"))))
      .then((data: { talents?: DirectoryTalent[] }) => {
        if (cancelled) return;
        const next = Array.isArray(data.talents) ? data.talents : [];
        cachedDirectoryTalents = next;
        cachedDirectoryFetchedAt = Date.now();
        setFetchedTalents(next);
      })
      .catch((err) => {
        console.warn("Could not fetch talents:", err);
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoadingTalents(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [initialTalents]);
  const [search, setSearch] = useState("");
  const [location, setLocation] = useState("");
  const [locationScope, setLocationScope] = useState<LocationScope>("all");
  const [locDropdownOpen, setLocDropdownOpen] = useState(false);
  const [workMode, setWorkMode] = useState<string>("All modes");
  const [category, setCategory] = useState<string>("All categories");
  const [experience, setExperience] = useState<string>("Any experience");
  const [viewMode, setViewMode] = useState<TalentViewMode>("all");
  const [completeOnly, setCompleteOnly] = useState(false);
  const [projectsOnly, setProjectsOnly] = useState(false);
  const [immediateOnly, setImmediateOnly] = useState(false);
  const [shortlistedIds, setShortlistedIds] = useState<string[]>([]);
  const [requestedIds, setRequestedIds] = useState<string[]>([]);
  const [requestedTalents, setRequestedTalents] = useState<DirectoryTalent[]>([]);
  const [requestStatusById, setRequestStatusById] = useState<
    Record<string, "pending" | "approved" | "declined">
  >({});
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [activeCandidate, setActiveCandidate] =
    useState<DirectoryTalent | null>(null);

  useEffect(() => {
    if (!user?.id) {
      setRequestedIds([]);
      setRequestedTalents([]);
      setRequestStatusById({});
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const supabase = createClient();
        const {
          data: { session },
        } = await supabase.auth.getSession();
        const headers: Record<string, string> = session?.access_token
          ? { Authorization: `Bearer ${session.access_token}` }
          : {};
        const res = await fetch("/api/candidates/requests?mine=1", { headers });
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as {
          requestedIds?: string[];
          requestedTalents?: DirectoryTalent[];
          statusByCandidateId?: Record<string, "pending" | "approved" | "declined">;
        };
        if (cancelled) return;
        setRequestedIds(Array.isArray(data.requestedIds) ? data.requestedIds : []);
        setRequestedTalents(
          Array.isArray(data.requestedTalents) ? data.requestedTalents : []
        );
        setRequestStatusById(
          data.statusByCandidateId && typeof data.statusByCandidateId === "object"
            ? data.statusByCandidateId
            : {}
        );
      } catch {
        // Ignore transient fetch errors
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [user?.id, activeCandidate]);

  const openCandidatePreview = (candidate: DirectoryTalent) => {
    setActiveCandidate(candidate);
  };

  const closeCandidatePreview = () => {
    setActiveCandidate(null);
  };

  const handleHideOwnProfile = async () => {
    if (!user?.id || isHidingProfile) return;
    setIsHidingProfile(true);
    try {
      const res = await fetch("/api/profile/visibility", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isPublic: false }),
      });
      if (res.ok) {
        setFetchedTalents((prev) => prev.filter((t) => t.id !== user.id));
        if (cachedDirectoryTalents) {
          cachedDirectoryTalents = cachedDirectoryTalents.filter(
            (t) => t.id !== user.id
          );
        }
        if (activeCandidate?.id === user.id) {
          closeCandidatePreview();
        }
      }
    } catch (err) {
      console.warn("Could not hide profile:", err);
    } finally {
      setIsHidingProfile(false);
    }
  };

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
    function handleScroll(event: Event) {
      if (
        locDropdownRef.current &&
        !locDropdownRef.current.contains(event.target as Node)
      ) {
        setLocDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("scroll", handleScroll, {
      capture: true,
      passive: true,
    });
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("scroll", handleScroll, true);
    };
  }, []);

  const toggleShortlist = (id: string) => {
    setShortlistedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const availableCategories = useMemo(() => {
    const set = new Set<string>();
    for (const item of talents) {
      for (const c of item.categories) {
        set.add(c);
      }
    }
    return set;
  }, [talents]);

  // Build autocomplete suggestions only when the dropdown is open
  const locationSuggestions = useMemo(() => {
    if (!locDropdownOpen) return [];

    const q = location.trim();
    return !q
      ? POPULAR_CITIES
      : Array.from(
        new Set([
          ...INDIAN_STATES.filter(
            (s) =>
              s.name.toLowerCase().includes(q.toLowerCase()) ||
              s.code.toLowerCase() === q.toLowerCase()
          ).map((s) => s.name),
          ...POPULAR_CITIES.filter((p) =>
            p.toLowerCase().includes(q.toLowerCase())
          ),
          ...findMatchingCanonicalCities(q).map((c) => c.name),
        ])
      ).slice(0, 8);
  }, [locDropdownOpen, location]);

  const activeFilters =
    (workMode !== "All modes" ? 1 : 0) +
    (category !== "All categories" ? 1 : 0) +
    (experience !== "Any experience" ? 1 : 0) +
    (viewMode !== "all" ? 1 : 0) +
    (completeOnly ? 1 : 0) +
    (projectsOnly ? 1 : 0) +
    (immediateOnly ? 1 : 0);

  const hasActiveCriteria =
    activeFilters > 0 ||
    search.trim() !== "" ||
    location.trim() !== "" ||
    locationScope !== "all";

  const clearFilters = () => {
    setSearch("");
    setLocation("");
    setLocationScope("all");
    setWorkMode("All modes");
    setCategory("All categories");
    setExperience("Any experience");
    setViewMode("all");
    setCompleteOnly(false);
    setProjectsOnly(false);
    setImmediateOnly(false);
  };

  const filteredCandidates = useMemo(() => {
    const q = search.trim().toLowerCase();
    const sourceTalents =
      viewMode === "requested" ? requestedTalents : talents;

    const matched: Array<{
      candidate: DirectoryTalent;
      matchTier: LocationMatchTier;
    }> = [];

    for (const c of sourceTalents) {
      if (viewMode === "shortlisted" && !shortlistedIds.includes(c.id)) continue;
      if (viewMode === "requested" && !requestedIds.includes(c.id)) continue;
      if (completeOnly && !c.isProfileComplete) continue;
      if (projectsOnly && (c.projectsCount ?? 0) === 0) continue;
      if (immediateOnly && !c.isImmediateJoiner) continue;
      if (
        workMode !== "All modes" &&
        !c.workModes.some((m) => m.toLowerCase() === workMode.toLowerCase())
      ) {
        continue;
      }
      if (
        category !== "All categories" &&
        !c.categories.includes(category)
      ) {
        continue;
      }
      if (experience === "Fresher") {
        if (c.experienceYears !== 0) continue;
      } else if (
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
          ...c.categories,
          c.location,
          ...c.preferredLocations,
          c.bio,
          ...c.skills,
          c.featuredProjectTitle || "",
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
    talents,
    requestedTalents,
    search,
    location,
    locationScope,
    workMode,
    category,
    experience,
    viewMode,
    completeOnly,
    projectsOnly,
    immediateOnly,
    shortlistedIds,
    requestedIds,
  ]);

  const [visibleCount, setVisibleCount] = useState(TALENTS_PAGE_SIZE);
  const sentinelRef = useRef<HTMLDivElement>(null);

  const visibleCandidates = useMemo(
    () => filteredCandidates.slice(0, visibleCount),
    [filteredCandidates, visibleCount]
  );
  const hasMore = visibleCount < filteredCandidates.length;

  const filterKey = `${search}|${location}|${locationScope}|${workMode}|${category}|${experience}|${viewMode}|${completeOnly}|${projectsOnly}|${immediateOnly}`;
  const [prevFilterKey, setPrevFilterKey] = useState(filterKey);
  if (filterKey !== prevFilterKey) {
    setPrevFilterKey(filterKey);
    setVisibleCount(TALENTS_PAGE_SIZE);
  }

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || !hasMore) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisibleCount((prev) =>
            Math.min(prev + TALENTS_PAGE_SIZE, filteredCandidates.length)
          );
        }
      },
      { root: null, rootMargin: "400px" }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, filteredCandidates.length]);

  if (isLoadingTalents) {
    return <CandidatesLoading />;
  }

  return (
    <div className="min-h-full bg-surface-page text-text-primary lg:grid lg:grid-cols-[272px_minmax(0,1fr)]">
      {/* Left Sticky Filter Sidebar */}
      <aside
        className={`${filtersOpen ? "flex" : "hidden"
          } bg-surface-card lg:flex lg:sticky lg:top-[calc(var(--spacing-nav-height)+1px)] lg:self-start lg:h-[calc(100vh-var(--spacing-nav-height)-1px)] lg:w-[272px] lg:shrink-0`}
      >
        <div className="flex w-full flex-col gap-6 p-5 lg:h-full lg:overflow-y-auto lg:overscroll-contain lg:p-6 lg:pb-8 [&>*]:shrink-0">
          <div className="flex items-center justify-between lg:hidden">
            <span className="text-sm font-semibold text-text-primary">Filters</span>
            <button
              type="button"
              onClick={() => setFiltersOpen(false)}
              aria-label="Close filters"
              className="rounded-control p-1.5 text-text-muted hover:bg-surface-subtle"
            >
              <RiCloseLine className="h-4 w-4" />
            </button>
          </div>

          <nav className="space-y-1" aria-label="Talent views">
            <button
              type="button"
              onClick={() => {
                setViewMode("all");
                setFiltersOpen(false);
              }}
              className={navCls(viewMode === "all")}
            >
              <RiGroupFill className="h-3 w-3" /> All talents{" "}
              <span className="ml-auto text-xs opacity-60">
                {talents.length}
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                setViewMode("shortlisted");
                setFiltersOpen(false);
              }}
              className={navCls(viewMode === "shortlisted")}
            >
              <RiBookmarkFill className="h-3 w-3" /> Shortlisted{" "}
              <span className="ml-auto text-xs opacity-60">
                {shortlistedIds.length}
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                setViewMode("requested");
                setFiltersOpen(false);
              }}
              className={navCls(viewMode === "requested")}
            >
              <RiSendPlaneFill className="h-3 w-3" /> Requested{" "}
              <span className="ml-auto text-xs opacity-60">
                {requestedIds.length}
              </span>
            </button>
          </nav>

          <div className="space-y-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-text-muted">
                Quick Filters
              </p>
              <div className="mt-3 space-y-2">
                <button
                  type="button"
                  onClick={() => setImmediateOnly((prev) => !prev)}
                  className={`flex w-full cursor-pointer items-center rounded-control px-3 py-2 text-xs font-medium transition-colors duration-200 ${immediateOnly
                      ? "bg-brand text-text-inverse font-semibold shadow-subtle"
                      : "bg-surface-subtle text-text-secondary hover:bg-surface-muted hover:text-text-primary"
                    }`}
                >
                  <span className="inline-flex items-center gap-2">
                    <RiCheckLine className="h-3.5 w-3.5" />
                    Immediate joiners
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setCompleteOnly((prev) => !prev)}
                  aria-pressed={completeOnly}
                  className={`flex w-full cursor-pointer items-center rounded-control px-3 py-2 text-xs font-medium transition-colors duration-200 ${completeOnly
                      ? "bg-brand text-text-inverse font-semibold shadow-subtle"
                      : "bg-surface-subtle text-text-secondary hover:bg-surface-muted hover:text-text-primary"
                    }`}
                >
                  <span className="inline-flex items-center gap-2">
                    <RiVerifiedBadgeFill className="h-3.5 w-3.5" />
                    100% Completed
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setProjectsOnly((prev) => !prev)}
                  aria-pressed={projectsOnly}
                  className={`flex w-full cursor-pointer items-center rounded-control px-3 py-2 text-xs font-medium transition-colors duration-200 ${projectsOnly
                      ? "bg-brand text-text-inverse font-semibold shadow-subtle"
                      : "bg-surface-subtle text-text-secondary hover:bg-surface-muted hover:text-text-primary"
                    }`}
                >
                  <span className="inline-flex items-center gap-2">
                    <RiCheckLine className="h-3.5 w-3.5" />
                    Has Projects
                  </span>
                </button>
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-text-muted">
                Work Mode
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {WORK_MODES.map((m) => (
                  <Chip
                    key={m}
                    active={workMode === m}
                    onClick={() =>
                      setWorkMode(workMode === m ? "All modes" : m)
                    }
                  >
                    {m}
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
                    className={`flex w-full cursor-pointer items-center justify-between py-1 text-left text-sm transition-colors ${category === "All categories"
                        ? "font-semibold text-brand"
                        : "text-text-secondary hover:text-text-primary"
                      }`}
                  >
                    <span>All</span>
                  </button>
                </li>

                {JOB_CATEGORIES.map((c) => {
                  if (!availableCategories.has(c)) return null;
                  const active = category === c;

                  return (
                    <li key={c}>
                      <button
                        type="button"
                        onClick={() => setCategory(active ? "All categories" : c)}
                        className={`flex w-full cursor-pointer items-center justify-between py-1 text-left text-sm transition-colors ${active
                            ? "font-semibold text-brand"
                            : "text-text-secondary hover:text-text-primary"
                          }`}
                      >
                        <span className="truncate pr-2">{c}</span>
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
                  <option value="Fresher">Fresher (0 yrs)</option>
                  {EXPERIENCE_LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
                <RiArrowDownSLine className="pointer-events-none absolute right-3 top-1/2 mt-1 h-4 w-4 -translate-y-1/2 text-text-muted" />
              </div>
            </label>
          </div>

          <button
            type="button"
            onClick={clearFilters}
            disabled={!hasActiveCriteria}
            className="mt-2 inline-flex h-9 w-full cursor-pointer items-center justify-center gap-2 rounded-control bg-surface-subtle px-5 text-xs font-semibold text-text-primary transition-colors duration-200 hover:bg-brand-soft hover:text-brand disabled:cursor-not-allowed disabled:bg-surface-subtle/50 disabled:text-text-muted"
          >
            <RiRestartLine className="h-3.5 w-3.5 shrink-0" />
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
        <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-semibold tracking-[-0.04em] text-text-primary sm:text-[1.75rem]">
                Explore talents
              </h1>
            </div>
            <p className="mt-1.5 text-sm text-text-secondary">
              Explore public profiles — look for the 100% badge on complete portfolios.
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setFiltersOpen((v) => !v)}
              className={`inline-flex h-9.5 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-control px-3 text-xs font-medium transition-colors duration-200 lg:hidden ${filtersOpen
                  ? "bg-brand-soft text-brand-dark"
                  : "bg-surface-card text-text-secondary hover:bg-surface-subtle hover:text-text-primary"
                }`}
            >
              <RiEqualizerFill className="h-3 w-3" />
              <span>Filters</span>
              {activeFilters > 0 && (
                <span className="grid h-4 min-w-4 place-items-center rounded-pill bg-brand-dark px-1 text-3xs text-white">
                  {activeFilters}
                </span>
              )}
            </button>
          </div>
        </header>

        {/* Search & Location Bar (Unified, matching Jobs) */}
        <div className="mt-4 grid grid-cols-1 rounded-control bg-surface-card transition-colors has-[input:focus]:ring-2 has-[input:focus]:ring-focus-ring sm:h-12 sm:grid-cols-2">
          <label className="flex items-center gap-3 px-4 py-3 sm:py-0">
            <RiSearch2Fill className="h-3.5 w-3.5 shrink-0 text-text-muted" />
            <span className="sr-only">
              Search talents, roles, projects, or skills
            </span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search talents, roles, projects, or skills..."
              className="w-full bg-transparent text-sm text-text-primary outline-none placeholder:text-text-muted"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
                className="cursor-pointer rounded-full p-1 text-text-muted transition-colors hover:bg-surface-subtle hover:text-text-primary"
              >
                <RiCloseLine className="h-3.5 w-3.5" />
              </button>
            )}
          </label>

          <div ref={locDropdownRef} className="relative">
            <div className="flex h-full items-center gap-3 px-4 py-3 sm:py-0">
              <RiMapPin2Fill className="h-3.5 w-3.5 shrink-0 text-text-muted" />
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
                  className="shrink-0 cursor-pointer rounded-full p-1 text-text-muted transition-colors hover:bg-surface-subtle hover:text-text-primary"
                >
                  <RiCloseLine className="h-3.5 w-3.5" />
                </button>
              )}

              {/* Desktop inline scope toggle */}
              {location.trim() && (
                <div
                  role="group"
                  aria-label="Location match scope"
                  className="hidden shrink-0 items-center gap-0.5 rounded-pill bg-surface-subtle p-0.5 md:inline-flex"
                >
                  <button
                    type="button"
                    aria-pressed={locationScope === "all"}
                    onClick={() => setLocationScope("all")}
                    className={`cursor-pointer rounded-pill px-2.5 py-1 text-[11px] font-semibold transition-colors ${locationScope === "all"
                        ? "bg-surface-card text-text-primary shadow-subtle"
                        : "text-text-muted hover:text-text-primary"
                      }`}
                  >
                    All (incl. preferred)
                  </button>
                  <button
                    type="button"
                    aria-pressed={locationScope === "exact"}
                    onClick={() => setLocationScope("exact")}
                    className={`cursor-pointer rounded-pill px-2.5 py-1 text-[11px] font-semibold transition-colors ${locationScope === "exact"
                        ? "bg-brand text-text-inverse"
                        : "text-text-muted hover:text-text-primary"
                      }`}
                  >
                    Exact
                  </button>
                </div>
              )}
            </div>

            {locDropdownOpen && locationSuggestions.length > 0 && (
              <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-30 max-h-64 overflow-y-auto rounded-panel bg-surface-card p-2 shadow-dropdown">
                <p className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-text-muted">
                  {location.trim()
                    ? "Matching cities"
                    : "Popular cities"}
                </p>
                {locationSuggestions.map((cityName) => {
                  const selected =
                    location.trim().toLowerCase() === cityName.toLowerCase();
                  return (
                    <button
                      key={cityName}
                      type="button"
                      onClick={() => {
                        setLocation(cityName);
                        setLocDropdownOpen(false);
                      }}
                      className={`flex w-full cursor-pointer items-center justify-between rounded-control px-3 py-2 text-left text-xs transition-colors ${selected
                          ? "bg-brand-soft font-semibold text-brand"
                          : "text-text-primary hover:bg-surface-subtle"
                        }`}
                    >
                      <span className="truncate">{cityName}</span>
                      {selected && (
                        <RiCheckLine className="h-3.5 w-3.5 shrink-0 text-brand" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Mobile-only scope bar below search */}
        {location.trim() && (
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs md:hidden">
            <div
              role="group"
              aria-label="Location match scope"
              className="inline-flex items-center gap-1 rounded-control bg-surface-card p-1 shadow-xs"
            >
              {(
                [
                  { id: "all", label: "All (incl. preferred)" },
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
                    className={`cursor-pointer rounded-control px-2.5 py-1 text-xs font-medium transition-colors ${active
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
                ? "Current city matches shown first, followed by preferred cities."
                : `Showing talents currently in ${location.trim()}.`}
            </span>
          </div>
        )}

        {/* Grid / Empty State */}
        <div className="mt-5">
          {talents.length === 0 ? (
            <div className="rounded-panel bg-surface-card px-5 py-16 text-center">
              <div className="mx-auto grid h-12 w-12 place-items-center rounded-pill bg-brand-soft text-brand">
                <RiUser3Fill className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-text-primary">
                No public talents yet
              </h3>
              <p className="mx-auto mt-1 max-w-md text-sm text-text-secondary">
                Candidates who complete 100% of their profile and enable Public visibility appear here.
              </p>
              <Link
                href="/profile"
                className="mt-5 inline-flex h-9 items-center gap-2 rounded-control bg-brand px-4 text-xs font-semibold text-text-inverse shadow-subtle transition-colors duration-200 hover:bg-brand-hover"
              >
                Complete your profile
              </Link>
            </div>
          ) : filteredCandidates.length === 0 ? (
            <div className="px-5 py-16 text-center">
              <div className="mx-auto grid h-12 w-12 place-items-center rounded-pill bg-surface-muted text-text-muted">
                <RiGroupFill className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-text-primary">
                {viewMode === "requested" && requestedIds.length === 0
                  ? "No requested talents yet"
                  : "No matching talents"}
              </h3>
              <p className="mt-1 text-sm text-text-secondary">
                {viewMode === "requested" && requestedIds.length === 0
                  ? user
                    ? "Candidates you send a Basic Details or Direct Contact request to will appear here."
                    : "Sign in to view candidates you have requested details from."
                  : "Try adjusting your search, location, or active filters."}
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="mt-5 inline-flex h-9 cursor-pointer items-center gap-2 rounded-control bg-brand px-4 text-xs font-semibold text-text-inverse shadow-subtle transition-colors duration-200 hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                <RiRestartLine className="h-3.5 w-3.5" />
                Reset filters
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {visibleCandidates.map(({ candidate, matchTier }) => (
                  <CandidateCardItem
                    key={candidate.id}
                    candidate={candidate}
                    isShortlisted={shortlistedIds.includes(candidate.id)}
                    requestStatus={requestStatusById[candidate.id]}
                    onToggleShortlist={toggleShortlist}
                    onSelect={openCandidatePreview}
                    onHideOwnProfile={handleHideOwnProfile}
                    onCompleteOwnProfile={() =>
                      router.push(
                        candidate.username
                          ? `/in/${candidate.username}`
                          : "/profile"
                      )
                    }
                    isHidingProfile={isHidingProfile}
                    matchTier={matchTier}
                    isOwnCard={Boolean(user?.id && candidate.id === user.id)}
                  />
                ))}
              </div>

              {/* Pagination / End indicator */}
              <div
                ref={sentinelRef}
                className="mt-10 flex flex-col items-center gap-3"
              >
                <p className="text-xs text-text-muted">
                  Showing {visibleCandidates.length} of{" "}
                  {filteredCandidates.length} talents
                </p>
                {hasMore && (
                  <button
                    type="button"
                    onClick={() =>
                      setVisibleCount((prev) =>
                        Math.min(
                          prev + TALENTS_PAGE_SIZE,
                          filteredCandidates.length
                        )
                      )
                    }
                    className="inline-flex h-9 cursor-pointer items-center justify-center rounded-control bg-surface-subtle px-5 text-xs font-semibold text-text-primary transition-colors hover:bg-brand-soft hover:text-brand"
                  >
                    Load more talents
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      <CandidateQuickViewModal
        activeCandidate={activeCandidate}
        onClose={closeCandidatePreview}
        isShortlisted={
          activeCandidate ? shortlistedIds.includes(activeCandidate.id) : false
        }
        onToggleShortlist={toggleShortlist}
        onHideOwnProfile={handleHideOwnProfile}
        isHidingProfile={isHidingProfile}
        isOwnCard={Boolean(
          activeCandidate && user?.id && activeCandidate.id === user.id
        )}
      />
    </div>
  );
}
