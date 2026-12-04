"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  RiAddLine,
  RiCloseLine,
  RiLoader4Line,
  RiMapPin2Fill,
} from "react-icons/ri";
import {
  findMatchingCanonicalCities,
  getStatesForCountry,
} from "@/lib/supabase/locations-data";

interface LocationSuggestion {
  label: string;
  value: string;
  meta: string;
}

interface LocationTagInputProps {
  label: string;
  values: string[];
  onChange: (next: string[]) => void;
  placeholder?: string;
}

export default function LocationTagInput({
  label,
  values,
  onChange,
  placeholder = "Type a state or city (e.g. Gujarat, Ahmedabad, Kochi)...",
}: LocationTagInputProps) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [cityResults, setCityResults] = useState<
    Array<{ name: string; state: string }>
  >([]);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [coords, setCoords] = useState<{
    top?: number;
    bottom?: number;
    left: number;
    width: number;
    maxHeight: number;
  } | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const indianStates = useMemo(() => getStatesForCountry("IN"), []);

  const updatePosition = useCallback(() => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    const openUpward = spaceBelow < 210 && spaceAbove > spaceBelow;
    const available = openUpward ? spaceAbove - 16 : spaceBelow - 16;

    setCoords({
      ...(openUpward
        ? { bottom: window.innerHeight - rect.top + 6 }
        : { top: rect.bottom + 6 }),
      left: Math.max(12, Math.min(rect.left, window.innerWidth - rect.width - 12)),
      width: rect.width,
      maxHeight: Math.max(140, Math.min(240, available)),
    });
  }, []);

  useEffect(() => {
    if (!open) return;
    updatePosition();

    const handleReposition = () => updatePosition();
    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        containerRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };
    const handleCaptureKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        setOpen(false);
      }
    };

    window.addEventListener("scroll", handleReposition, true);
    window.addEventListener("resize", handleReposition);
    document.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("keydown", handleCaptureKeyDown, true);
    return () => {
      window.removeEventListener("scroll", handleReposition, true);
      window.removeEventListener("resize", handleReposition);
      document.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("keydown", handleCaptureKeyDown, true);
    };
  }, [open, updatePosition]);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) return;

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(
          `/api/locations?country=IN&type=cities&q=${encodeURIComponent(trimmed)}`,
          { signal: controller.signal },
        );
        if (!res.ok) return;
        const data = await res.json();
        if (Array.isArray(data)) {
          setCityResults(data.slice(0, 10));
        }
      } catch {
        // Ignore aborted or network errors
      } finally {
        setLoading(false);
      }
    }, 150);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [query]);

  const suggestions = useMemo<LocationSuggestion[]>(() => {
    const q = query.trim().toLowerCase();
    const existingLower = new Set(values.map((v) => v.toLowerCase()));
    const list: LocationSuggestion[] = [];
    const seen = new Set<string>();

    const push = (labelText: string, valueText: string, meta: string) => {
      const key = valueText.toLowerCase();
      if (existingLower.has(key) || seen.has(key)) return;
      seen.add(key);
      list.push({ label: labelText, value: valueText, meta });
    };

    if (!q) {
      push("Remote", "Remote", "Work mode");
      push("Pan-India", "Pan-India", "Country-wide");
      for (const st of indianStates.slice(0, 10)) {
        push(st.name, st.name, "State · India");
      }
      return list;
    }

    if ("remote".includes(q)) push("Remote", "Remote", "Work mode");
    if ("pan-india".includes(q) || "india".includes(q)) {
      push("Pan-India", "Pan-India", "Country-wide");
    }

    for (const st of indianStates) {
      if (
        st.name.toLowerCase().includes(q) ||
        st.code.toLowerCase() === q
      ) {
        push(st.name, st.name, "State · India");
      }
    }

    for (const c of findMatchingCanonicalCities(q)) {
      push(`${c.name}, ${c.state}`, c.name, `City · ${c.state}`);
    }

    for (const c of cityResults) {
      push(`${c.name}, ${c.state}`, c.name, `City · ${c.state}`);
    }

    return list.slice(0, 12);
  }, [query, values, indianStates, cityResults]);

  const addTag = (raw: string) => {
    const cleaned = raw.trim();
    if (!cleaned) return;
    if (values.some((v) => v.toLowerCase() === cleaned.toLowerCase())) {
      setQuery("");
      return;
    }
    onChange([...values, cleaned]);
    setQuery("");
    setCityResults([]);
    setActiveIndex(-1);
    inputRef.current?.focus();
  };

  const removeTag = (target: string) => {
    onChange(values.filter((v) => v !== target));
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      if (suggestions.length > 0) {
        setActiveIndex((prev) => (prev + 1) % suggestions.length);
      }
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (suggestions.length > 0) {
        setActiveIndex((prev) =>
          prev <= 0 ? suggestions.length - 1 : prev - 1,
        );
      }
    } else if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      if (open && activeIndex >= 0 && activeIndex < suggestions.length) {
        addTag(suggestions[activeIndex].value);
      } else if (query.trim()) {
        addTag(query);
      }
    } else if (event.key === "Backspace" && !query && values.length > 0) {
      removeTag(values[values.length - 1]);
    }
  };

  return (
    <div className="block">
      <span className="mb-1 block text-xs font-semibold text-text-secondary">
        {label}
      </span>

      <div
        ref={containerRef}
        onClick={() => {
          inputRef.current?.focus();
          setOpen(true);
        }}
        className={`flex min-h-[38px] w-full flex-wrap items-center gap-1.5 rounded-control px-2.5 py-1.5 transition-all ${
          open
            ? "bg-surface-card ring-2 ring-brand/45"
            : "bg-surface-subtle hover:bg-surface-muted/70"
        }`}
      >
        {values.map((val) => (
          <span
            key={val}
            className="inline-flex items-center gap-1 rounded-pill bg-brand-soft px-2 py-0.5 text-3xs font-semibold text-brand"
          >
            <span>{val}</span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                removeTag(val);
              }}
              aria-label={`Remove ${val}`}
              className="grid h-3.5 w-3.5 cursor-pointer place-items-center rounded-pill hover:bg-brand hover:text-text-inverse"
            >
              <RiCloseLine size={10} />
            </button>
          </span>
        ))}

        <input
          ref={inputRef}
          type="text"
          value={query}
          onFocus={() => {
            updatePosition();
            setOpen(true);
          }}
          onChange={(e) => {
            setQuery(e.target.value);
            setActiveIndex(0);
            if (!open) setOpen(true);
          }}
          onKeyDown={handleKeyDown}
          placeholder={values.length === 0 ? placeholder : "Add state or city..."}
          className="min-w-[140px] flex-1 bg-transparent py-0.5 text-xs text-text-primary outline-none placeholder:text-text-muted"
        />

        {loading && (
          <RiLoader4Line size={13} className="shrink-0 animate-spin text-brand" />
        )}
      </div>

      {typeof document !== "undefined" &&
        open &&
        coords &&
        createPortal(
          <div
            ref={menuRef}
            style={{
              position: "fixed",
              top: coords.top,
              bottom: coords.bottom,
              left: coords.left,
              width: coords.width,
              maxHeight: coords.maxHeight,
              zIndex: 75,
            }}
            className="overflow-y-auto overscroll-contain rounded-panel bg-surface-card p-1.5 shadow-modal no-scrollbar"
          >
            {suggestions.length === 0 ? (
              query.trim() ? (
                <button
                  type="button"
                  onClick={() => addTag(query)}
                  className="flex w-full cursor-pointer items-center gap-2 rounded-card px-2.5 py-2 text-left text-xs font-medium text-brand hover:bg-brand-soft"
                >
                  <RiAddLine size={13} />
                  <span>Add &ldquo;{query.trim()}&rdquo;</span>
                </button>
              ) : (
                <p className="px-3 py-3 text-center text-xs text-text-muted">
                  Type any Indian state or city name.
                </p>
              )
            ) : (
              <>
                {suggestions.map((item, idx) => (
                  <button
                    key={`${item.value}-${item.meta}`}
                    type="button"
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => addTag(item.value)}
                    className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-card px-2.5 py-2 text-left transition-colors ${
                      idx === activeIndex
                        ? "bg-brand-soft text-brand"
                        : "text-text-primary hover:bg-surface-subtle"
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <RiMapPin2Fill size={12} className="shrink-0 text-brand" />
                      <span className="truncate text-xs font-medium">
                        {item.label}
                      </span>
                    </span>
                    <span className="shrink-0 text-3xs text-text-muted">
                      {item.meta}
                    </span>
                  </button>
                ))}
                {query.trim() &&
                  !suggestions.some(
                    (s) => s.value.toLowerCase() === query.trim().toLowerCase(),
                  ) && (
                    <button
                      type="button"
                      onClick={() => addTag(query)}
                      className="mt-0.5 flex w-full cursor-pointer items-center gap-2 rounded-card px-2.5 py-2 text-left text-xs font-medium text-brand hover:bg-brand-soft"
                    >
                      <RiAddLine size={13} />
                      <span>Add custom &ldquo;{query.trim()}&rdquo;</span>
                    </button>
                  )}
              </>
            )}
          </div>,
          document.body,
        )}
    </div>
  );
}
