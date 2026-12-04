"use client";

import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { createPortal } from "react-dom";
import {
  RiArrowDownSLine,
  RiCheckLine,
  RiSearchLine,
  RiStackFill,
} from "react-icons/ri";
import { JOB_CATEGORIES } from "@/data/categories";

interface CategorySelectProps {
  selectedCategories: string[];
  maxCategories?: number;
  onToggleCategory: (category: string) => void;
  className?: string;
}

interface DropdownCoords {
  top?: number;
  bottom?: number;
  left: number;
  width: number;
  maxHeight: number;
}

export default function CategorySelect({
  selectedCategories,
  maxCategories = 3,
  onToggleCategory,
  className = "",
}: CategorySelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const [coords, setCoords] = useState<DropdownCoords | null>(null);
  const [mounted, setMounted] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const filteredCategories = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return [...JOB_CATEGORIES];
    return JOB_CATEGORIES.filter((cat) => cat.toLowerCase().includes(q));
  }, [search]);

  const isMaxReached = selectedCategories.length >= maxCategories;

  const updatePosition = useCallback(() => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;

    const openUpward = spaceBelow < 240 && spaceAbove > spaceBelow;
    const maxHeight = Math.min(260, openUpward ? spaceAbove - 24 : spaceBelow - 24);

    if (openUpward) {
      setCoords({
        bottom: window.innerHeight - rect.top + 4,
        left: Math.max(8, rect.left),
        width: rect.width,
        maxHeight: Math.max(140, maxHeight),
      });
    } else {
      setCoords({
        top: rect.bottom + 4,
        left: Math.max(8, rect.left),
        width: rect.width,
        maxHeight: Math.max(140, maxHeight),
      });
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    updatePosition();
    setTimeout(() => searchInputRef.current?.focus(), 10);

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
        setSearch("");
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
        return;
      }
      if (filteredCategories.length > 0) {
        setHighlightedIndex((prev) => (prev + 1) % filteredCategories.length);
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (isOpen && filteredCategories.length > 0) {
        setHighlightedIndex((prev) =>
          prev <= 0 ? filteredCategories.length - 1 : prev - 1
        );
      }
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (isOpen && highlightedIndex >= 0 && highlightedIndex < filteredCategories.length) {
        onToggleCategory(filteredCategories[highlightedIndex]);
      }
    } else if (e.key === "Escape") {
      setIsOpen(false);
      setSearch("");
    }
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => {
          updatePosition();
          setIsOpen((prev) => !prev);
          setHighlightedIndex(-1);
        }}
        onKeyDown={handleKeyDown}
        className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-control bg-surface-base py-2 pl-8 pr-3 text-left text-xs transition ${
          isOpen
            ? "ring-2 ring-brand/30"
            : "hover:bg-surface-subtle"
        }`}
      >
        <RiStackFill
          size={14}
          className="pointer-events-none absolute left-3 text-text-secondary"
        />
        <span
          className={
            isMaxReached ? "text-text-muted truncate" : "text-text-secondary truncate"
          }
        >
          {isMaxReached
            ? `Maximum ${maxCategories} categories selected (click to adjust)`
            : "Select a category to add..."}
        </span>
        <RiArrowDownSLine
          size={14}
          className={`shrink-0 text-text-muted transition-transform duration-150 ${
            isOpen ? "rotate-180 text-brand" : ""
          }`}
        />
      </button>

      {mounted &&
        isOpen &&
        coords &&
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
            className="flex flex-col overflow-hidden rounded-panel border border-border-default bg-surface-card shadow-lg animate-in fade-in duration-100"
          >
            {/* Search bar inside dropdown */}
            <div className="flex items-center gap-2 border-b border-border-subtle px-2.5 py-2">
              <RiSearchLine size={13} className="shrink-0 text-text-muted" />
              <input
                ref={searchInputRef}
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setHighlightedIndex(0);
                }}
                onKeyDown={handleKeyDown}
                placeholder="Filter categories..."
                className="w-full bg-transparent text-xs text-text-primary placeholder:text-text-muted focus:outline-none"
              />
            </div>

            {/* Options list */}
            <div className="overflow-y-auto p-1">
              {filteredCategories.length === 0 ? (
                <p className="px-2.5 py-3 text-center text-xs text-text-muted">
                  No matching categories
                </p>
              ) : (
                filteredCategories.map((cat, idx) => {
                  const selectedIdx = selectedCategories.indexOf(cat);
                  const isSelected = selectedIdx !== -1;
                  const isDisabled = !isSelected && isMaxReached;
                  const isHighlighted = idx === highlightedIndex;

                  return (
                    <button
                      key={cat}
                      type="button"
                      disabled={isDisabled}
                      onMouseEnter={() => setHighlightedIndex(idx)}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        if (!isDisabled) {
                          onToggleCategory(cat);
                        }
                      }}
                      className={`flex w-full items-center justify-between gap-2 rounded-control px-2.5 py-2 text-left text-xs transition ${
                        isDisabled
                          ? "cursor-not-allowed opacity-40 text-text-muted"
                          : isSelected
                            ? "cursor-pointer bg-brand-soft/35 font-medium text-brand"
                            : isHighlighted
                              ? "cursor-pointer bg-surface-subtle text-text-primary"
                              : "cursor-pointer text-text-primary hover:bg-surface-subtle"
                      }`}
                    >
                      <span className="truncate">{cat}</span>
                      <span className="flex items-center gap-1.5 shrink-0">
                        {isSelected && selectedIdx === 0 && selectedCategories.length > 1 && (
                          <span className="rounded-pill bg-brand/15 px-1.5 py-0.2 text-[10px] font-semibold text-brand">
                            Primary
                          </span>
                        )}
                        <span
                          className={`inline-flex h-4 w-4 items-center justify-center rounded-full transition-colors ${
                            isSelected
                              ? "bg-brand text-text-inverse"
                              : "bg-surface-muted text-transparent"
                          }`}
                        >
                          <RiCheckLine size={10} className="translate-y-[0.5px]" />
                        </span>
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
