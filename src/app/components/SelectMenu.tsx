"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  RiArrowDownSLine,
  RiCheckLine,
  RiCloseLine,
  RiSearchLine,
} from "react-icons/ri";

export interface SelectMenuOption {
  label: string;
  value: string;
  meta?: string;
}

interface SelectMenuProps {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  options: SelectMenuOption[];
  disabled?: boolean;
  searchable?: boolean;
  searchPlaceholder?: string;
  className?: string;
  compact?: boolean;
}

const EASE = [0.22, 1, 0.36, 1] as const;

export default function SelectMenu({
  label,
  value,
  onChange,
  placeholder = "Select...",
  options,
  disabled = false,
  searchable = true,
  searchPlaceholder = "Search...",
  className = "",
  compact = false,
}: SelectMenuProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [activeIndex, setActiveIndex] = useState(-1);
  const [coords, setCoords] = useState<{
    top?: number;
    bottom?: number;
    left: number;
    width: number;
    maxHeight: number;
  } | null>(null);

  const labelId = useId();
  const listboxId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const isMenuOpen = open && !disabled;

  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === value),
    [options, value],
  );

  const filteredOptions = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return options;
    return options.filter((opt) =>
      `${opt.label} ${opt.meta ?? ""}`.toLowerCase().includes(q),
    );
  }, [options, search]);

  const updatePosition = useCallback(() => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    const openUpward = spaceBelow < 240 && spaceAbove > spaceBelow;
    const available = openUpward ? spaceAbove - 16 : spaceBelow - 16;
    const maxHeight = Math.max(160, Math.min(280, available));

    setCoords({
      ...(openUpward
        ? { bottom: window.innerHeight - rect.top + 6 }
        : { top: rect.bottom + 6 }),
      left: Math.max(12, Math.min(rect.left, window.innerWidth - rect.width - 12)),
      width: Math.max(rect.width, 220),
      maxHeight,
    });
  }, []);

  const closeMenu = useCallback(() => {
    setOpen(false);
    setSearch("");
    setActiveIndex(-1);
  }, []);

  const openMenu = useCallback(() => {
    if (disabled) return;
    updatePosition();
    const selectedIdx = options.findIndex((opt) => opt.value === value);
    setActiveIndex(selectedIdx >= 0 ? selectedIdx : 0);
    setOpen(true);
  }, [disabled, options, value, updatePosition]);

  useEffect(() => {
    if (!isMenuOpen) return;
    if (searchable && options.length > 5) {
      const id = window.setTimeout(() => searchRef.current?.focus(), 20);
      return () => window.clearTimeout(id);
    }
  }, [isMenuOpen, searchable, options.length]);

  useEffect(() => {
    if (!isMenuOpen) return;

    const handleReposition = () => updatePosition();
    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      closeMenu();
    };
    const handleCaptureKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        closeMenu();
        triggerRef.current?.focus();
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
  }, [isMenuOpen, updatePosition, closeMenu]);

  const handleSelect = (optValue: string) => {
    onChange(optValue);
    closeMenu();
    triggerRef.current?.focus();
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (disabled) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (!isMenuOpen) {
        openMenu();
        return;
      }
      if (filteredOptions.length > 0) {
        setActiveIndex((prev) => (prev + 1) % filteredOptions.length);
      }
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (!isMenuOpen) {
        openMenu();
        return;
      }
      if (filteredOptions.length > 0) {
        setActiveIndex((prev) =>
          prev <= 0 ? filteredOptions.length - 1 : prev - 1,
        );
      }
    } else if (event.key === "Enter" && isMenuOpen) {
      if (activeIndex >= 0 && activeIndex < filteredOptions.length) {
        event.preventDefault();
        handleSelect(filteredOptions[activeIndex].value);
      }
    }
  };

  return (
    <div className={`block ${className}`} onKeyDown={handleKeyDown}>
      {label && (
        <span
          id={labelId}
          className="mb-1 block text-xs font-semibold text-text-secondary"
        >
          {label}
        </span>
      )}
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={isMenuOpen}
        aria-labelledby={label ? labelId : undefined}
        aria-controls={isMenuOpen ? listboxId : undefined}
        onClick={() => (isMenuOpen ? closeMenu() : openMenu())}
        className={`flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-control text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-55 ${
          compact ? "h-9 px-3" : "px-3.5 py-2.5"
        } ${
          isMenuOpen
            ? "bg-surface-card ring-2 ring-brand/45 shadow-subtle"
            : "bg-surface-subtle hover:bg-surface-muted/80"
        }`}
      >
        <div className="min-w-0 flex-1">
          <span
            className={`block truncate text-xs ${
              selectedOption
                ? "font-semibold text-text-primary"
                : "text-text-muted"
            }`}
          >
            {selectedOption ? selectedOption.label : placeholder}
          </span>
          {!compact && selectedOption?.meta && (
            <span className="mt-0.5 block truncate text-3xs text-text-muted">
              {selectedOption.meta}
            </span>
          )}
        </div>
        <RiArrowDownSLine
          size={14}
          className={`shrink-0 text-text-muted transition-transform duration-200 ${
            isMenuOpen ? "rotate-180 text-brand" : ""
          }`}
        />
      </button>

      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {isMenuOpen && coords && (
              <motion.div
                ref={menuRef}
                initial={{ opacity: 0, y: -4, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4, scale: 0.98 }}
                transition={{ duration: 0.14, ease: EASE }}
                style={{
                  position: "fixed",
                  top: coords.top,
                  bottom: coords.bottom,
                  left: coords.left,
                  width: coords.width,
                  zIndex: 70,
                }}
                className="flex flex-col overflow-hidden rounded-panel bg-surface-card shadow-modal"
              >
                {searchable && options.length > 5 && (
                  <div className="p-2 pb-1">
                    <div className="flex items-center gap-2 rounded-control bg-surface-subtle px-2.5 py-1.5 focus-within:ring-2 focus-within:ring-brand/40">
                      <RiSearchLine size={13} className="shrink-0 text-text-muted" />
                      <input
                        ref={searchRef}
                        type="text"
                        value={search}
                        onChange={(event) => {
                          setSearch(event.target.value);
                          setActiveIndex(0);
                        }}
                        placeholder={searchPlaceholder}
                        className="min-w-0 flex-1 bg-transparent text-xs text-text-primary outline-none placeholder:text-text-muted"
                      />
                      {search && (
                        <button
                          type="button"
                          onClick={() => {
                            setSearch("");
                            searchRef.current?.focus();
                          }}
                          aria-label="Clear search"
                          className="grid h-4 w-4 shrink-0 cursor-pointer place-items-center rounded-pill text-text-muted hover:text-text-primary"
                        >
                          <RiCloseLine size={11} />
                        </button>
                      )}
                    </div>
                  </div>
                )}

                <div
                  id={listboxId}
                  role="listbox"
                  aria-labelledby={label ? labelId : undefined}
                  style={{ maxHeight: coords.maxHeight }}
                  className="overflow-y-auto overscroll-contain p-1.5 no-scrollbar"
                >
                  {filteredOptions.length === 0 ? (
                    <p className="px-3 py-4 text-center text-xs text-text-muted">
                      No matching options found.
                    </p>
                  ) : (
                    filteredOptions.map((option, index) => {
                      const isSelected = option.value === value;
                      const isActive = index === activeIndex;
                      return (
                        <button
                          key={option.value}
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          onMouseEnter={() => setActiveIndex(index)}
                          onClick={() => handleSelect(option.value)}
                          className={`flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-card px-2.5 py-2 text-left transition-colors ${
                            isSelected
                              ? "bg-brand-soft text-brand"
                              : isActive
                                ? "bg-surface-subtle text-text-primary"
                                : "text-text-primary hover:bg-surface-subtle"
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <span
                              className={`block truncate text-xs ${
                                isSelected ? "font-semibold" : "font-medium"
                              }`}
                            >
                              {option.label}
                            </span>
                            {option.meta && (
                              <span
                                className={`mt-0.5 block truncate text-3xs ${
                                  isSelected
                                    ? "text-brand/80"
                                    : "text-text-muted"
                                }`}
                              >
                                {option.meta}
                              </span>
                            )}
                          </div>
                          {isSelected && (
                            <RiCheckLine size={14} className="shrink-0 text-brand" />
                          )}
                        </button>
                      );
                    })
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </div>
  );
}
