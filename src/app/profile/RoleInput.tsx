"use client";

import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { createPortal } from "react-dom";
import { RiAddLine, RiBriefcase4Fill, RiCloseLine } from "react-icons/ri";
import {
  extractLeadingSeniority,
  searchCanonicalRoles,
  getCategoryForRole,
  type CanonicalRole,
} from "@/data/roles";
import type { JobCategory } from "@/data/categories";

interface RoleInputProps {
  value?: string;
  onChange?: (val: string) => void;
  maxLength?: number;
  selectedRoles?: string[];
  onSelectRole?: (title: string, category: JobCategory) => void;
  placeholder?: string;
  className?: string;
}

interface DropdownCoords {
  top?: number;
  bottom?: number;
  left: number;
  width: number;
  maxHeight: number;
}

export default function RoleInput({
  value,
  onChange,
  maxLength,
  selectedRoles = [],
  onSelectRole,
  placeholder = "Search role (e.g. Graphic Designer, React, HTML...)",
  className = "",
}: RoleInputProps) {
  const isControlled = value !== undefined && onChange !== undefined;
  const [internalQuery, setInternalQuery] = useState("");
  const query = isControlled ? value : internalQuery;
  const setQuery = useCallback(
    (next: string) => {
      if (isControlled) {
        onChange(next);
      } else {
        setInternalQuery(next);
      }
    },
    [isControlled, onChange]
  );

  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const [coords, setCoords] = useState<DropdownCoords | null>(null);
  const [mounted, setMounted] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const suggestions = useMemo(
    () => searchCanonicalRoles(query, selectedRoles, 15),
    [query, selectedRoles]
  );

  const trimmedQuery = query.replace(/,/g, "").trim();

  const hasExactMatch = useMemo(() => {
    if (!trimmedQuery) return true;
    const qLower = trimmedQuery.toLowerCase();
    return (
      suggestions.some((r) => r.title.toLowerCase() === qLower) ||
      selectedRoles.some((r) => r.toLowerCase() === qLower)
    );
  }, [trimmedQuery, suggestions, selectedRoles]);

  const customCategory = useMemo(
    () => (trimmedQuery && !hasExactMatch ? getCategoryForRole(trimmedQuery) : null),
    [trimmedQuery, hasExactMatch]
  );

  // Total selectable rows (canonical suggestions + optional custom "+ Add" row)
  const totalItems = suggestions.length + (customCategory ? 1 : 0);

  const updatePosition = useCallback(() => {
    if (!inputRef.current) return;
    const rect = inputRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;

    const openUpward = spaceBelow < 220 && spaceAbove > spaceBelow;
    const maxHeight = Math.min(240, openUpward ? spaceAbove - 24 : spaceBelow - 24);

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

    const handleScrollOrResize = () => updatePosition();
    window.addEventListener("scroll", handleScrollOrResize, true);
    window.addEventListener("resize", handleScrollOrResize);
    return () => {
      window.removeEventListener("scroll", handleScrollOrResize, true);
      window.removeEventListener("resize", handleScrollOrResize);
    };
  }, [isOpen, updatePosition]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        containerRef.current &&
        !containerRef.current.contains(target) &&
        (!dropdownRef.current || !dropdownRef.current.contains(target))
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const commitRole = (title: string, category: JobCategory) => {
    const clean = title.replace(/,/g, "").trim();
    if (!clean) return;
    let finalTitle = clean;
    if (isControlled) {
      const prefix = extractLeadingSeniority(trimmedQuery);
      if (prefix && !clean.toLowerCase().startsWith(prefix.toLowerCase())) {
        finalTitle = `${prefix} ${clean}`;
      }
      setQuery(finalTitle);
    } else {
      setQuery("");
    }
    onSelectRole?.(finalTitle, category);
    setHighlightedIndex(-1);
    setIsOpen(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
        return;
      }
      if (totalItems > 0) {
        setHighlightedIndex((prev) => (prev + 1) % totalItems);
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (isOpen && totalItems > 0) {
        setHighlightedIndex((prev) => (prev <= 0 ? totalItems - 1 : prev - 1));
      }
    } else if (e.key === "Enter" || (!isControlled && e.key === ",")) {
      if (isControlled && highlightedIndex < 0) {
        setIsOpen(false);
        return;
      }
      e.preventDefault();
      if (isOpen && highlightedIndex >= 0 && highlightedIndex < suggestions.length) {
        const picked: CanonicalRole = suggestions[highlightedIndex];
        commitRole(picked.title, picked.category);
      } else if (
        isOpen &&
        customCategory &&
        highlightedIndex === suggestions.length
      ) {
        commitRole(trimmedQuery, customCategory);
      } else if (trimmedQuery) {
        commitRole(trimmedQuery, getCategoryForRole(trimmedQuery));
      }
    } else if (e.key === "Escape") {
      setIsOpen(false);
    }
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <div className="relative flex items-center">
        <RiBriefcase4Fill
          size={14}
          className="pointer-events-none absolute left-3 text-text-secondary"
        />
        <input
          ref={inputRef}
          type="text"
          maxLength={maxLength}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setHighlightedIndex(-1);
            if (!isOpen) setIsOpen(true);
          }}
          onFocus={() => {
            updatePosition();
            setIsOpen(true);
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          autoComplete="off"
          className="w-full rounded-control border border-border-default bg-surface-base py-2 pl-8 pr-8 text-xs text-text-primary placeholder:text-text-muted focus:border-brand focus:outline-none transition"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setHighlightedIndex(-1);
              inputRef.current?.focus();
            }}
            className="absolute right-2.5 text-text-muted hover:text-text-primary transition cursor-pointer"
            aria-label="Clear role search"
          >
            <RiCloseLine size={13} />
          </button>
        )}
      </div>

      {mounted &&
        isOpen &&
        coords &&
        totalItems > 0 &&
        createPortal(
          <div
            ref={dropdownRef}
            style={{
              position: "fixed",
              top: coords.top,
              bottom: coords.bottom,
              left: coords.left,
              width: coords.width,
              maxHeight: coords.maxHeight,
              zIndex: 9999,
            }}
            className="overflow-y-auto rounded-panel border border-border-default bg-surface-card p-1 shadow-lg animate-in fade-in duration-100"
          >
            <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-text-muted">
              {trimmedQuery ? "Matching Roles" : "Popular Tech & Design Roles"}
            </div>

            {suggestions.map((role, idx) => {
              const isHighlighted = idx === highlightedIndex;
              return (
                <button
                  key={role.title}
                  type="button"
                  onMouseEnter={() => setHighlightedIndex(idx)}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    commitRole(role.title, role.category);
                  }}
                  className={`flex w-full items-center justify-between gap-2 rounded-control px-2.5 py-2 text-left text-xs transition cursor-pointer ${
                    isHighlighted
                      ? "bg-brand-soft/40 text-brand"
                      : "text-text-primary hover:bg-surface-subtle"
                  }`}
                >
                  <span className="font-medium truncate">{role.title}</span>
                  <span className="shrink-0 rounded-pill border border-border-subtle bg-surface-base px-2 py-0.5 text-[10px] text-text-muted">
                    {role.category}
                  </span>
                </button>
              );
            })}

            {customCategory && (
              <button
                type="button"
                onMouseEnter={() => setHighlightedIndex(suggestions.length)}
                onMouseDown={(e) => {
                  e.preventDefault();
                  commitRole(trimmedQuery, customCategory);
                }}
                className={`mt-0.5 flex w-full items-center justify-between gap-2 rounded-control border-t border-border-subtle px-2.5 py-2 text-left text-xs transition cursor-pointer ${
                  highlightedIndex === suggestions.length
                    ? "bg-brand-soft/40 text-brand"
                    : "text-brand hover:bg-brand-soft/20"
                }`}
              >
                <span className="inline-flex items-center gap-1.5 font-semibold truncate">
                  <RiAddLine size={12} />
                  {isControlled ? `Use "${trimmedQuery}"` : `Add "${trimmedQuery}"`}
                </span>
                <span className="shrink-0 rounded-pill border border-brand/20 bg-brand-soft/30 px-2 py-0.5 text-[10px] font-medium text-brand">
                  → {customCategory}
                </span>
              </button>
            )}
          </div>,
          document.body
        )}
    </div>
  );
}
