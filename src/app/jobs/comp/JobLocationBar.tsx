"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  RiCheckLine,
  RiCloseLine,
  RiMapPin2Fill,
  RiRestartLine,
  RiSearch2Fill,
} from "react-icons/ri";
import { resolveLocationAliases } from "@/lib/supabase/locations-data";
import { POPULAR_LOCATIONS } from "./jobs-client-utils";

interface LocationOption {
  name: string;
  state?: string;
  count: number;
}

interface JobLocationBarProps {
  search: string;
  setSearch: (search: string) => void;
  location: string;
  setLocation: (location: string) => void;
  availableLocations: LocationOption[];
  locationScope?: "all" | "exact";
  setLocationScope?: (scope: "all" | "exact") => void;
}

export function JobLocationBar({
  search,
  setSearch,
  location,
  setLocation,
  availableLocations,
  locationScope = "all",
  setLocationScope,
}: JobLocationBarProps) {
  const [locDropdownOpen, setLocDropdownOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState<number>(-1);
  const locDropdownRef = useRef<HTMLDivElement>(null);
  const locInputRef = useRef<HTMLInputElement>(null);

  // Close location dropdown on click outside or page scroll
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

  const filteredLocationSuggestions = useMemo(() => {
    const q = location.trim().toLowerCase();
    if (!q) {
      const popularSet = new Set(POPULAR_LOCATIONS.map((p) => p.toLowerCase()));
      const populars = POPULAR_LOCATIONS.map((p) =>
        availableLocations.find((a) => a.name.toLowerCase() === p.toLowerCase())
      ).filter((x): x is LocationOption => Boolean(x));

      const othersWithJobs = availableLocations
        .filter((a) => !popularSet.has(a.name.toLowerCase()) && a.count > 0)
        .sort((a, b) => b.count - a.count);

      return [...populars, ...othersWithJobs];
    }

    const aliases = resolveLocationAliases(q);
    const matches = availableLocations.filter((item) => {
      const nameLower = item.name.toLowerCase();
      if (nameLower.includes(q)) return true;
      if (item.state && item.state.toLowerCase().includes(q)) return true;
      return aliases.some((a) => nameLower.includes(a));
    });

    return matches.sort((a, b) => {
      if (b.count !== a.count) return b.count - a.count;
      return a.name.localeCompare(b.name);
    });
  }, [availableLocations, location]);

  const handleLocationKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!locDropdownOpen) {
      if (e.key === "ArrowDown" || e.key === "Enter") {
        setLocDropdownOpen(true);
        e.preventDefault();
      }
      return;
    }

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        prev < filteredLocationSuggestions.length - 1 ? prev + 1 : 0
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        prev > 0 ? prev - 1 : filteredLocationSuggestions.length - 1
      );
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (
        highlightedIndex >= 0 &&
        highlightedIndex < filteredLocationSuggestions.length
      ) {
        setLocation(filteredLocationSuggestions[highlightedIndex].name);
      }
      setLocDropdownOpen(false);
    } else if (e.key === "Escape") {
      setLocDropdownOpen(false);
    }
  };

  return (
    <>
      {/* Search Bar */}
      <div className="mt-4 grid grid-cols-1 rounded-control bg-surface-card transition-colors has-[input:focus]:ring-2 has-[input:focus]:ring-focus-ring sm:h-12 sm:grid-cols-2">
        <label className="flex items-center gap-3 px-4 py-3 sm:py-0">
          <RiSearch2Fill className="h-3.5 w-3.5 shrink-0 text-text-muted" />
          <span className="sr-only">Search job title, skill or company</span>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by role, skill or company"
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

        {/* Location Search Input with Custom Dropdown Popover */}
        <div ref={locDropdownRef} className="relative">
          <div className="flex h-full items-center gap-3 px-4 py-3 sm:py-0">
            <RiMapPin2Fill className="h-3.5 w-3.5 shrink-0 text-text-muted" />
            <span className="sr-only">Location</span>
            <input
              ref={locInputRef}
              role="combobox"
              value={location}
              onChange={(e) => {
                setLocation(e.target.value);
                setLocDropdownOpen(true);
                setHighlightedIndex(-1);
              }}
              onFocus={() => setLocDropdownOpen(true)}
              onKeyDown={handleLocationKeyDown}
              placeholder="City, state, or region"
              className="w-full bg-transparent text-sm text-text-primary outline-none placeholder:text-text-muted"
              aria-expanded={locDropdownOpen}
              aria-controls="location-listbox"
              aria-autocomplete="list"
            />
            {location && (
              <button
                type="button"
                onClick={() => {
                  setLocation("");
                  setLocDropdownOpen(false);
                  locInputRef.current?.focus();
                }}
                aria-label="Clear location"
                className="cursor-pointer rounded-full p-1 text-text-muted transition-colors hover:bg-surface-subtle hover:text-text-primary"
              >
                <RiCloseLine className="h-3.5 w-3.5" />
              </button>
            )}

            {/* Desktop inline scope toggle */}
            {location.trim() && setLocationScope && (
              <div
                role="group"
                aria-label="Location match scope"
                className="hidden shrink-0 items-center gap-0.5 rounded-pill bg-surface-subtle p-0.5 md:inline-flex"
              >
                <button
                  type="button"
                  aria-pressed={locationScope === "all"}
                  onClick={() => setLocationScope("all")}
                  className={`cursor-pointer rounded-pill px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    locationScope === "all"
                      ? "bg-surface-card text-text-primary shadow-subtle"
                      : "text-text-muted hover:text-text-primary"
                  }`}
                >
                  All (incl. Remote)
                </button>
                <button
                  type="button"
                  aria-pressed={locationScope === "exact"}
                  onClick={() => setLocationScope("exact")}
                  className={`cursor-pointer rounded-pill px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    locationScope === "exact"
                      ? "bg-brand text-text-inverse"
                      : "text-text-muted hover:text-text-primary"
                  }`}
                >
                  Exact
                </button>
              </div>
            )}
          </div>

          {/* Custom Popover Dropdown */}
          {locDropdownOpen && (
            <div
              id="location-listbox"
              className="absolute left-0 right-0 top-[calc(100%+6px)] z-50 overflow-hidden rounded-control  bg-surface-card shadow-modal ring-1 ring-black/5 animate-in fade-in-50 zoom-in-95 duration-100"
              role="listbox"
            >
              <div className="flex items-center justify-between border-b border-border-subtle bg-surface-subtle/50 px-3.5 py-2 text-2xs font-semibold uppercase tracking-wider text-text-muted">
                <span>Suggested Locations</span>
              </div>

              <div className="max-h-64 overflow-y-auto overscroll-contain p-1.5 [scrollbar-width:thin]">
                {location.trim() &&
                  !filteredLocationSuggestions.some(
                    (s) => s.name.toLowerCase() === location.trim().toLowerCase()
                  ) && (
                    <button
                      type="button"
                      onClick={() => {
                        setLocDropdownOpen(false);
                      }}
                      className="flex w-full cursor-pointer items-center justify-between rounded-control px-3 py-2 text-left text-sm text-brand transition-colors hover:bg-brand-soft/70"
                    >
                      <div className="flex items-center gap-2.5">
                        <RiSearch2Fill className="h-3.5 w-3.5 shrink-0" />
                        <span className="font-medium">Filter by &ldquo;{location.trim()}&rdquo;</span>
                      </div>
                      <span className="text-xs text-brand/80">Custom</span>
                    </button>
                  )}

                {filteredLocationSuggestions.length === 0 && !location.trim() && (
                  <div className="px-3 py-4 text-center text-xs text-text-muted">
                    No matching locations
                  </div>
                )}

                {filteredLocationSuggestions.map((item, idx) => {
                  const isSelected =
                    location.trim().toLowerCase() === item.name.toLowerCase();
                  const isHighlighted = idx === highlightedIndex;

                  return (
                    <button
                      key={item.name}
                      type="button"
                      onMouseEnter={() => setHighlightedIndex(idx)}
                      onClick={() => {
                        setLocation(item.name);
                        setLocDropdownOpen(false);
                      }}
                      className={`flex w-full cursor-pointer items-center justify-between rounded-control px-3 py-2 text-left text-xs transition-colors duration-150 ${
                        isSelected
                          ? "bg-brand-soft font-semibold text-brand"
                          : isHighlighted
                          ? "bg-surface-subtle text-text-primary"
                          : "text-text-primary hover:bg-surface-subtle"
                      }`}
                      role="option"
                      aria-selected={isSelected}
                    >
                      <span className="truncate">{item.name}</span>

                      {isSelected && (
                        <RiCheckLine className="h-3.5 w-3.5 shrink-0 text-brand" />
                      )}
                    </button>
                  );
                })}
              </div>

              {location && (
                <div className="border-t border-border-subtle bg-surface-subtle/30 p-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setLocation("");
                      setLocDropdownOpen(false);
                      locInputRef.current?.focus();
                    }}
                    className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-control py-1 text-xs font-medium text-text-muted transition-colors hover:bg-surface-subtle hover:text-text-primary"
                  >
                    <RiRestartLine className="h-3 w-3" />
                    <span>Clear location</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Quick Location Filter Links */}
      <div className="mt-3 hidden sm:flex max-w-full min-w-0 items-center gap-2 overflow-x-auto overscroll-x-contain pb-1 text-xs no-scrollbar">
        <span className="mr-1 shrink-0 font-medium text-text-muted">Quick location:</span>
        {POPULAR_LOCATIONS.map((loc) => {
          const isActive = location.toLowerCase() === loc.toLowerCase();
          return (
            <button
              key={loc}
              type="button"
              onClick={() => setLocation(isActive ? "" : loc)}
              className={`inline-flex shrink-0 cursor-pointer items-center px-1.5 py-0.5 text-xs transition-colors ${
                isActive
                  ? "font-semibold text-brand"
                  : "font-medium text-text-secondary hover:text-text-primary"
              }`}
            >
              <span>{loc}</span>
            </button>
          );
        })}
      </div>
    </>
  );
}
