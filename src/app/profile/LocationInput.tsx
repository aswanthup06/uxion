"use client";

import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { createPortal } from "react-dom";
import {
  RiCheckLine,
  RiCloseLine,
  RiLoader4Line,
  RiMapPin2Fill,
} from "react-icons/ri";
import {
  findMatchingCanonicalCities,
  INDIAN_STATES,
} from "@/lib/supabase/locations-data";

const INDIAN_STATE_NAMES = new Set(
  INDIAN_STATES.map((s) => s.name.toLowerCase())
);

const POPULAR_STATES = [
  "Kerala",
  "Karnataka",
  "Maharashtra",
  "Tamil Nadu",
  "Telangana",
  "Delhi",
  "Gujarat",
];

interface LocationItem {
  name: string;
  state?: string;
  countryCode?: string;
}

interface LocationInputProps {
  value: string;
  onChange: (value: string) => void;
  onSelectOption?: (value: string) => void;
  includeStates?: boolean;
  placeholder?: string;
  className?: string;
  required?: boolean;
}

interface DropdownCoords {
  top?: number;
  bottom?: number;
  left: number;
  width: number;
  maxHeight: number;
}

// Popular Indian candidate tech hubs and cities (strictly physical locations)
const POPULAR_CITIES: Array<{ label: string; city: string; state: string }> = [
  { label: "Bengaluru, Karnataka", city: "Bengaluru", state: "Karnataka" },
  { label: "Kochi, Kerala", city: "Kochi", state: "Kerala" },
  { label: "Mumbai, Maharashtra", city: "Mumbai", state: "Maharashtra" },
  { label: "Delhi NCR", city: "New Delhi", state: "Delhi" },
  { label: "Hyderabad, Telangana", city: "Hyderabad", state: "Telangana" },
  { label: "Pune, Maharashtra", city: "Pune", state: "Maharashtra" },
  { label: "Chennai, Tamil Nadu", city: "Chennai", state: "Tamil Nadu" },
  { label: "Kozhikode, Kerala", city: "Kozhikode", state: "Kerala" },
  { label: "Thiruvananthapuram, Kerala", city: "Thiruvananthapuram", state: "Kerala" },
  { label: "Gurugram, Haryana", city: "Gurugram", state: "Haryana" },
  { label: "Noida, Uttar Pradesh", city: "Noida", state: "Uttar Pradesh" },
  { label: "Ahmedabad, Gujarat", city: "Ahmedabad", state: "Gujarat" },
  { label: "Kolkata, West Bengal", city: "Kolkata", state: "West Bengal" },
  { label: "Coimbatore, Tamil Nadu", city: "Coimbatore", state: "Tamil Nadu" },
];

export default function LocationInput({
  value,
  onChange,
  onSelectOption,
  includeStates = false,
  placeholder = "e.g. Bengaluru, Kochi, Mumbai...",
  className = "",
  required = false,
}: LocationInputProps) {
  const [query, setQuery] = useState(value);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<LocationItem[]>([]);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const [coords, setCoords] = useState<DropdownCoords | null>(null);
  const [mounted, setMounted] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Sync external value changes
  useEffect(() => {
    setQuery(value);
  }, [value]);

  // Calculate and update floating portal position
  const updatePosition = useCallback(() => {
    if (!inputRef.current) return;
    const rect = inputRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;

    // Flip upward if below space is cramped and above has more space
    const openUpward = spaceBelow < 220 && spaceAbove > spaceBelow;
    const maxHeight = Math.min(224, openUpward ? spaceAbove - 24 : spaceBelow - 24);

    if (openUpward) {
      setCoords({
        bottom: window.innerHeight - rect.top + 4,
        left: Math.max(8, rect.left),
        width: rect.width,
        maxHeight: Math.max(120, maxHeight),
      });
    } else {
      setCoords({
        top: rect.bottom + 4,
        left: Math.max(8, rect.left),
        width: rect.width,
        maxHeight: Math.max(120, maxHeight),
      });
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    updatePosition();
    window.addEventListener("scroll", updatePosition, true);
    window.addEventListener("resize", updatePosition);
    return () => {
      window.removeEventListener("scroll", updatePosition, true);
      window.removeEventListener("resize", updatePosition);
    };
  }, [isOpen, updatePosition]);

  // Click outside listener for input and portal dropdown
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node;
      const clickedInsideInput = containerRef.current?.contains(target);
      const clickedInsideDropdown = dropdownRef.current?.contains(target);
      if (!clickedInsideInput && !clickedInsideDropdown) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Fetch location suggestions from /api/locations
  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setSuggestions([]);
      setIsLoading(false);
      return;
    }

    // Debounce search query to API
    setIsLoading(true);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/locations?country=IN&type=cities&q=${encodeURIComponent(trimmed)}`
        );
        if (!res.ok) throw new Error("Failed to fetch locations");
        const data = await res.json();
        if (Array.isArray(data)) {
          setSuggestions(data.slice(0, 15));
        } else {
          setSuggestions([]);
        }
      } catch (err) {
        console.error("Location search error:", err);
        setSuggestions([]);
      } finally {
        setIsLoading(false);
      }
    }, 150);

    return () => clearTimeout(timer);
  }, [query]);

  const handleSelect = useCallback(
    (locString: string) => {
      if (onSelectOption) {
        onSelectOption(locString);
        setQuery("");
        onChange("");
      } else {
        setQuery(locString);
        onChange(locString);
      }
      setIsOpen(false);
      setHighlightedIndex(-1);
      inputRef.current?.blur();
    },
    [onChange, onSelectOption]
  );

  const handleClear = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setQuery("");
    onChange("");
    setSuggestions([]);
    inputRef.current?.focus();
    setIsOpen(true);
  };

  // Determine full list of selectable options
  const selectableOptions = useMemo(() => {
    const trimmed = query.trim().toLowerCase();

    // 1. If empty query, show popular cities (and popular states when includeStates is enabled)
    if (!trimmed) {
      const defaults = POPULAR_CITIES.map((p) => p.label);
      if (includeStates) {
        return [...POPULAR_STATES, ...defaults];
      }
      return defaults;
    }

    const list: string[] = [];
    const seen = new Set<string>();

    const add = (locStr: string) => {
      const key = locStr.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        list.push(locStr);
      }
    };

    // 2. When state selection is enabled, prioritize matching Indian States & UTs
    if (includeStates) {
      for (const st of INDIAN_STATES) {
        const sLower = st.name.toLowerCase();
        const codeLower = st.code.toLowerCase();
        if (sLower.includes(trimmed) || codeLower === trimmed) {
          add(st.name);
        }
      }
    }

    // 3. Instant client-side matches for canonical Indian tech hubs & aliases (Kozhi, Kozhikode, Calicut, etc.)
    const canonicalMatches = findMatchingCanonicalCities(trimmed);
    for (const c of canonicalMatches) {
      add(`${c.name}, ${c.state}`);
    }

    // 4. Client-side matches from popular cities
    for (const p of POPULAR_CITIES) {
      const lLower = p.label.toLowerCase();
      const cLower = p.city.toLowerCase();
      if (lLower.includes(trimmed) || cLower.startsWith(trimmed) || cLower.includes(trimmed)) {
        add(p.label);
      }
    }

    // 5. API suggestions from /api/locations
    for (const s of suggestions) {
      const formatted = s.state ? `${s.name}, ${s.state}` : s.name;
      add(formatted);
    }

    // 6. Custom fallback if typed query doesn't match an existing suggestion
    const hasMatch = list.some(
      (item) =>
        item.toLowerCase() === trimmed ||
        item.toLowerCase().startsWith(trimmed + ",") ||
        item.toLowerCase().split(",")[0].trim() === trimmed
    );

    if (!hasMatch && query.trim().length > 0) {
      list.push(query.trim());
    }

    return list;
  }, [query, suggestions, includeStates]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen) {
      if (e.key === "ArrowDown" || e.key === "Enter") {
        setIsOpen(true);
        e.preventDefault();
      }
      return;
    }

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        prev < selectableOptions.length - 1 ? prev + 1 : 0
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        prev > 0 ? prev - 1 : selectableOptions.length - 1
      );
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (
        highlightedIndex >= 0 &&
        highlightedIndex < selectableOptions.length
      ) {
        handleSelect(selectableOptions[highlightedIndex]);
      } else if (selectableOptions.length > 0) {
        // Select the top suggestion by default when Enter is pressed
        handleSelect(selectableOptions[0]);
      } else if (query.trim()) {
        handleSelect(query.trim());
      }
    } else if (e.key === "Escape") {
      setIsOpen(false);
      setHighlightedIndex(-1);
    }
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <div className="relative flex items-center">
        {/* Input matches exact px-3 alignment of Full Name, Headline, and Phone */}
        <input
          ref={inputRef}
          type="text"
          required={required}
          value={query}
          onFocus={() => {
            setIsOpen(true);
            updatePosition();
          }}
          onClick={() => {
            setIsOpen(true);
            updatePosition();
          }}
          onChange={(e) => {
            setQuery(e.target.value);
            onChange(e.target.value);
            setIsOpen(true);
            updatePosition();
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          autoComplete="off"
          className={`h-9 w-full rounded-control border border-border-default bg-surface-base px-3 pr-8 text-xs text-text-primary placeholder:text-text-muted focus:border-brand focus:outline-none transition ${className}`}
        />

        {/* Right action indicator */}
        <div className="absolute right-2.5 flex items-center gap-1">
          {isLoading ? (
            <RiLoader4Line size={13} className="animate-spin text-brand" />
          ) : query ? (
            <button
              type="button"
              onMouseDown={handleClear}
              className="cursor-pointer text-text-muted hover:text-text-primary transition p-0.5 rounded"
              title="Clear location"
            >
              <RiCloseLine size={13} />
            </button>
          ) : (
            <span className="pointer-events-none text-text-muted/70">
              <RiMapPin2Fill size={13} />
            </span>
          )}
        </div>
      </div>

      {/* Floating Portal Dropdown (Renders outside the modal scroll container to avoid modal scrollbars) */}
      {isOpen && mounted && coords && createPortal(
        <div
          ref={dropdownRef}
          style={{
            position: "fixed",
            top: coords.top !== undefined ? `${coords.top}px` : undefined,
            bottom: coords.bottom !== undefined ? `${coords.bottom}px` : undefined,
            left: `${coords.left}px`,
            width: `${coords.width}px`,
            maxHeight: `${coords.maxHeight}px`,
            zIndex: 9999,
          }}
          className="overflow-y-auto rounded-control border border-border-default bg-surface-card p-1 text-xs shadow-dropdown animate-in fade-in-50 duration-100"
        >
          {!query.trim() ? (
            <div className="px-2.5 py-1 text-3xs font-semibold uppercase tracking-wider text-text-muted">
              {includeStates ? "Popular States & Cities" : "Popular Cities"}
            </div>
          ) : selectableOptions.length > 0 ? (
            <div className="px-2.5 py-1 text-3xs font-semibold uppercase tracking-wider text-text-muted">
              Matching Locations
            </div>
          ) : null}

          {selectableOptions.map((opt, idx) => {
            const optLower = opt.toLowerCase();
            const isStateOption = includeStates && INDIAN_STATE_NAMES.has(optLower);
            const isSelected = value.toLowerCase() === optLower;
            const isHighlighted = highlightedIndex === idx;
            const isCustom =
              !isStateOption &&
              Boolean(query.trim()) &&
              idx === selectableOptions.length - 1 &&
              !POPULAR_CITIES.some((p) => p.label.toLowerCase() === optLower) &&
              !suggestions.some(
                (s) =>
                  `${s.name}, ${s.state}`.toLowerCase() === optLower ||
                  s.name.toLowerCase() === optLower
              ) &&
              !findMatchingCanonicalCities(query.trim()).some(
                (c) => `${c.name}, ${c.state}`.toLowerCase() === optLower
              );

            // Clean format: city name in bold/medium, state in muted
            const commaIndex = opt.indexOf(",");
            const cityName = commaIndex !== -1 ? opt.slice(0, commaIndex) : opt;
            const stateName = commaIndex !== -1 ? opt.slice(commaIndex) : "";

            return (
              <button
                key={`${opt}-${idx}`}
                type="button"
                onMouseEnter={() => setHighlightedIndex(idx)}
                onMouseDown={(e) => {
                  e.preventDefault();
                  handleSelect(opt);
                }}
                className={`flex w-full cursor-pointer items-center justify-between rounded px-2.5 py-2 text-left text-xs transition ${
                  isHighlighted
                    ? "bg-surface-subtle text-brand"
                    : isSelected
                    ? "bg-brand-soft/20 text-brand font-medium"
                    : "text-text-primary hover:bg-surface-subtle"
                }`}
              >
                <span className="flex items-center gap-2 truncate">
                  <RiMapPin2Fill size={13} className="shrink-0 text-text-secondary" />
                  {isCustom ? (
                    <span className="truncate">
                      Use <span className="font-semibold text-brand">&quot;{opt}&quot;</span>
                    </span>
                  ) : (
                    <span className="truncate">
                      <span className="font-medium">{cityName}</span>
                      {stateName && (
                        <span className="text-text-muted text-2xs">{stateName}</span>
                      )}
                    </span>
                  )}
                </span>
                <span className="ml-2 flex shrink-0 items-center gap-1.5">
                  {isStateOption && (
                    <span className="rounded-pill bg-brand-soft px-1.5 py-0.5 text-[10px] font-semibold text-brand">
                      State
                    </span>
                  )}
                  {isSelected && (
                    <span
                      aria-hidden="true"
                      className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-brand text-text-inverse"
                    >
                      <RiCheckLine size={10} className="translate-y-[0.5px]" />
                    </span>
                  )}
                </span>
              </button>
            );
          })}

          {selectableOptions.length === 0 && !isLoading && (
            <div className="px-3 py-2 text-center text-xs text-text-muted">
              No matching locations found.
            </div>
          )}
        </div>,
        document.body
      )}
    </div>
  );
}
