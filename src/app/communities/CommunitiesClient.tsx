"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { FaWhatsapp } from "react-icons/fa";
import { HiOutlineSpeakerphone } from "react-icons/hi";
import { IoCheckmark, IoShareSocial } from "react-icons/io5";
import { BiSolidCopy } from "react-icons/bi";
import {
  FiArrowRight,
  FiArrowUpRight,
  FiBell,
  FiBriefcase,
  FiMessageCircle,
  FiCompass,
  FiCheckCircle,
  FiChevronDown,
  FiMapPin,
  FiSearch,
  FiUsers,
  FiX,
} from "react-icons/fi";
import type { CommunityCategoryItem } from "@/lib/community/constants";
import SiteFooter from "../components/home/SiteFooter";

type Group = CommunityCategoryItem["groups"][number];
type Category = CommunityCategoryItem;

interface CommunitiesClientProps {
  initialCategories: CommunityCategoryItem[];
  channel: {
    name: string;
    description: string;
    link: string;
  };
}
import SharedModal from "../components/Modal";

const EASE = [0.22, 1, 0.36, 1] as const;

function Modal({
  open,
  onClose,
  children,
  labelledBy,
}: {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  labelledBy: string;
}) {
  return (
    <SharedModal
      isOpen={open}
      onClose={onClose}
      labelledBy={labelledBy}
      maxWidth="md"
      showCloseButton={true}
      bodyClassName="px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-4 sm:p-6"
    >
      {children}
    </SharedModal>
  );
}

type SelectOption = {
  label: string;
  value: string;
  meta?: string;
};

function FieldSelect({
  label,
  value,
  onChange,
  placeholder,
  options,
  disabled = false,
  searchable = true,
  searchPlaceholder = "Search...",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  options: SelectOption[];
  disabled?: boolean;
  searchable?: boolean;
  searchPlaceholder?: string;
}) {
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
      width: rect.width,
      maxHeight,
    });
  }, []);

  const closeMenu = useCallback(() => {
    setOpen(false);
    setSearch("");
    setActiveIndex(-1);
  }, []);

  const isMenuOpen = open && !disabled;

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
    <div className="block" onKeyDown={handleKeyDown}>
      <span
        id={labelId}
        className="mb-1.5 block text-xs font-semibold text-text-secondary"
      >
        {label}
      </span>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={isMenuOpen}
        aria-labelledby={labelId}
        aria-controls={isMenuOpen ? listboxId : undefined}
        onClick={() => (isMenuOpen ? closeMenu() : openMenu())}
        className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-card px-3.5 py-2.5 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-55 ${
          isMenuOpen
            ? "bg-surface-subtle ring-2 ring-brand/45"
            : "bg-surface-subtle hover:bg-surface-muted/80"
        }`}
      >
        <div className="min-w-0 flex-1">
          <span
            className={`block truncate text-sm ${
              selectedOption
                ? "font-medium text-text-primary"
                : "text-text-muted"
            }`}
          >
            {selectedOption ? selectedOption.label : placeholder}
          </span>
          {selectedOption?.meta && (
            <span className="mt-0.5 block truncate text-3xs text-text-muted">
              {selectedOption.meta}
            </span>
          )}
        </div>
        <FiChevronDown
          className={`h-4 w-4 shrink-0 text-text-muted transition-transform duration-200 ${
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
                      <FiSearch className="h-3.5 w-3.5 shrink-0 text-text-muted" />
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
                          <FiX className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </div>
                )}

                <div
                  id={listboxId}
                  role="listbox"
                  aria-labelledby={labelId}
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
                              className={`block truncate text-xs-compact ${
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
                            <IoCheckmark className="h-4 w-4 shrink-0 text-brand" />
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

function GroupResult({
  group,
  category,
  onCopy,
  copied,
  onShare,
}: {
  group: Group;
  category: string;
  onCopy: (link: string) => void;
  copied: boolean;
  onShare: (group: Group) => void;
}) {
  return (
    <motion.article
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="mt-5 pt-1"
    >
      <div className="flex items-start gap-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-control bg-brand-soft text-brand">
          <FaWhatsapp className="h-6 w-6" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex text-2xs font-bold uppercase tracking-[0.14em] text-brand">
              {category}
            </span>
            {group.isCommonFallback && (
              <span className="rounded-pill bg-surface-subtle px-2 py-0.5 text-3xs font-medium text-text-muted">
                General Zenoway group
              </span>
            )}
          </div>
          <h3 className="mt-1 break-words text-base font-semibold leading-6 text-text-primary">
            {group.name}
          </h3>
          <p className="mt-1 break-words text-sm leading-6 text-text-secondary">
            {group.description}
          </p>
        </div>
      </div>
      <a
        href={group.link}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-4 inline-flex h-9 w-full cursor-pointer items-center justify-center gap-2 rounded-control bg-brand px-3 text-xs font-semibold text-text-inverse shadow-subtle transition-colors hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2"
      >
        <FaWhatsapp className="h-4 w-4" /> Join WhatsApp group{" "}
        <FiArrowUpRight className="h-4 w-4" />
      </a>
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={() => onCopy(group.link)}
          className="flex h-9 flex-1 cursor-pointer items-center justify-center gap-2 rounded-control bg-surface-subtle px-3 text-xs font-semibold text-text-primary transition hover:bg-brand-soft hover:text-brand"
        >
          {copied ? (
            <IoCheckmark className="h-4 w-4 text-brand" />
          ) : (
            <BiSolidCopy className="h-4 w-4" />
          )}
          {copied ? "Copied" : "Copy link"}
        </button>
        <button
          type="button"
          onClick={() => onShare(group)}
          className="flex h-9 flex-1 cursor-pointer items-center justify-center gap-2 rounded-control bg-surface-subtle px-3 text-xs font-semibold text-text-primary transition hover:bg-brand-soft hover:text-brand"
        >
          <IoShareSocial className="h-4 w-4" /> Share
        </button>
      </div>
    </motion.article>
  );
}

export default function CommunitiesClient({
  initialCategories,
  channel,
}: CommunitiesClientProps) {
  const reduce = useReducedMotion();
  const categories = initialCategories;
  const [groupModalOpen, setGroupModalOpen] = useState(false);
  const [channelModalOpen, setChannelModalOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedGroupName, setSelectedGroupName] = useState("");
  const [copied, setCopied] = useState<string | null>(null);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const availableGroups = useMemo(() => {
    return categories.find((c) => c.name === selectedCategory)?.groups ?? [];
  }, [categories, selectedCategory]);

  const selectedGroup = availableGroups.find(
    (group) => group.name === selectedGroupName,
  );

  useEffect(
    () => () => {
      if (copyTimer.current) clearTimeout(copyTimer.current);
    },
    [],
  );

  const openGroupModal = () => {
    setGroupModalOpen(true);
    setChannelModalOpen(false);
    setSelectedCategory("");
    setSelectedGroupName("");
  };

  const openGroupModalForCategory = (categoryName: string) => {
    setGroupModalOpen(true);
    setChannelModalOpen(false);
    setSelectedCategory(categoryName);
    setSelectedGroupName("");
  };
  const closeGroupModal = () => setGroupModalOpen(false);
  const closeChannelModal = () => setChannelModalOpen(false);

  const copyLink = async (link: string) => {
    let success = false;
    try {
      await navigator.clipboard.writeText(link);
      success = true;
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = link;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      try {
        success = document.execCommand("copy");
      } catch {
        success = false;
      }
      document.body.removeChild(textarea);
    }
    if (success) {
      setCopied(link);
      if (copyTimer.current) clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(null), 1800);
    }
  };

  const shareLink = async (group: Group) => {
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: group.name,
          text: group.description,
          url: group.link,
        });
      } catch {
        /* Share dismissed. */
      }
    } else {
      window.open(
        `https://wa.me/?text=${encodeURIComponent(`${group.name}\n${group.link}`)}`,
        "_blank",
        "noopener,noreferrer",
      );
    }
  };

  const featuredCommunities = useMemo(() => {
    const preferred = [
      "UI/UX & Product Design",
      "Frontend & UI Engineering",
      "Data Science & AI / ML",
      "Product Management",
    ];
    const selected = preferred
      .map((name) => categories.find((c) => c.name === name))
      .filter((c): c is Category => Boolean(c));
    return selected.length === 4 ? selected : categories.slice(0, 4);
  }, [categories]);

  const totalGroups = useMemo(
    () => categories.reduce((sum, cat) => sum + cat.groups.length, 0),
    [categories],
  );

  const regionCount = useMemo(() => {
    const keys = new Set<string>();
    for (const cat of categories) {
      for (const g of cat.groups) {
        keys.add(g.regionKey || g.name.toLowerCase());
      }
    }
    return keys.size;
  }, [categories]);

  return (
    <>
      <div className="w-full bg-surface-page text-text-primary selection:bg-brand-soft">
        <div className="mx-auto w-full max-w-7xl px-5 sm:px-8 lg:px-10">
          <header className="relative isolate overflow-hidden bg-surface-base py-4 text-text-primary sm:py-6 lg:py-8">
            <div className="grid items-center gap-8 lg:min-h-[420px] lg:grid-cols-[1.12fr_0.88fr] lg:gap-8">
              <div className="relative z-10 min-w-0 py-3 lg:py-5">
                <span className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.12em] text-text-muted">
                  <FiUsers className="h-3.5 w-3.5 text-brand" /> ZENOWAY COMMUNITY
                </span>
                <h1 className="mt-4 max-w-[680px] text-[40px] font-medium leading-[1.12] tracking-[-0.045em] sm:text-[48px] lg:text-[54px] text-text-primary">
                  Your next opportunity starts{" "}
                  <span className="text-brand">with community.</span>
                </h1>
                <p className="mt-4 max-w-[510px] text-base-compact leading-7 text-text-secondary sm:text-base">
                  Find job communities by category and state, or follow the channel
                  for important alerts and updates.
                </p>
                <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
                  <button
                    type="button"
                    onClick={openGroupModal}
                    className="group inline-flex h-9 cursor-pointer items-center justify-center gap-2 self-start rounded-control bg-brand px-4 text-xs font-semibold text-text-inverse shadow-subtle transition-colors hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                  >
                    <FaWhatsapp className="h-4 w-4" />
                    <span>WhatsApp Groups</span>
                    <FiArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setChannelModalOpen(true)}
                    className="group inline-flex h-9 cursor-pointer items-center justify-center gap-2 self-start rounded-control border border-border-default bg-surface-card px-4 text-xs font-semibold text-text-primary transition-colors hover:border-brand hover:bg-brand-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                  >
                    <HiOutlineSpeakerphone className="h-4 w-4 text-brand" />
                    <span>WhatsApp Channel</span>
                    <FiArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </button>
                </div>
                <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-text-secondary">
                  <span className="inline-flex items-center gap-2"><FiCheckCircle className="h-4 w-4 text-brand" /> Direct WhatsApp links</span>
                  <span className="inline-flex items-center gap-2"><FiCheckCircle className="h-4 w-4 text-brand" /> Pick your field</span>
                  <span className="inline-flex items-center gap-2"><FiCheckCircle className="h-4 w-4 text-brand" /> Easy to join</span>
                </div>
              </div>

              {/* Compact Community Network Bento */}
              <motion.div
                initial={reduce ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: EASE }}
                className="relative mx-auto w-full max-w-[430px] py-2"
              >
                {/* Soft emerald ambient backdrop + structural grid */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-4 -z-10 overflow-hidden"
                >
                  <div className="absolute right-4 top-6 h-44 w-44 rounded-pill bg-brand-soft/80 blur-3xl" />
                  <div className="absolute bottom-4 left-4 h-36 w-36 rounded-pill bg-surface-muted/70 blur-2xl" />
                  <svg
                    viewBox="0 0 430 340"
                    fill="none"
                    className="h-full w-full opacity-55"
                  >
                    <path
                      d="M24 44 H406 M24 170 H406 M24 296 H406"
                      stroke="var(--color-text-muted)"
                      strokeOpacity="0.12"
                      strokeDasharray="3 6"
                    />
                    <path
                      d="M72 16 V324 M215 16 V324 M358 16 V324"
                      stroke="var(--color-text-muted)"
                      strokeOpacity="0.12"
                      strokeDasharray="3 6"
                    />
                    <circle cx="72" cy="44" r="3" fill="var(--color-brand)" fillOpacity="0.5" />
                    <circle cx="358" cy="170" r="3" fill="var(--color-brand)" fillOpacity="0.5" />
                    <circle cx="215" cy="296" r="3" fill="var(--color-brand)" fillOpacity="0.5" />
                  </svg>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
                  {/* Top-left: Updates Channel Tile */}
                  <motion.button
                    type="button"
                    onClick={() => setChannelModalOpen(true)}
                    initial={reduce ? false : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35, delay: reduce ? 0 : 0.05, ease: EASE }}
                    className="group flex cursor-pointer flex-col justify-between rounded-panel bg-surface-card p-3.5 text-left shadow-[0_14px_34px_-24px_rgba(17,26,21,0.18)] ring-1 ring-surface-muted transition-all hover:-translate-y-0.5 hover:ring-brand/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring sm:col-span-8"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 text-3xs font-semibold uppercase tracking-[0.14em] text-brand">
                        <span className="relative flex h-2 w-2">
                          {!reduce && (
                            <span className="absolute inline-flex h-full w-full animate-ping rounded-pill bg-brand opacity-75" />
                          )}
                          <span className="relative inline-flex h-2 w-2 rounded-pill bg-brand" />
                        </span>
                        Updates Channel
                      </span>
                      <FiArrowUpRight className="h-3.5 w-3.5 text-text-muted transition-colors group-hover:text-brand" />
                    </div>
                    <div className="mt-2.5 flex items-center gap-2.5">
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-control bg-brand-soft text-brand">
                        <HiOutlineSpeakerphone className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-text-primary">
                          Job alerts without chat noise
                        </p>
                        <p className="mt-0.5 truncate text-3xs text-text-muted">
                          One-way openings &amp; announcements
                        </p>
                      </div>
                    </div>
                  </motion.button>

                  {/* Top-right: High-contrast Emerald Stat Tile */}
                  <motion.button
                    type="button"
                    onClick={openGroupModal}
                    initial={reduce ? false : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35, delay: reduce ? 0 : 0.1, ease: EASE }}
                    className="group relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-panel bg-brand p-3.5 text-left text-text-inverse shadow-[0_16px_36px_-22px_rgba(8,127,80,0.45)] transition-all hover:-translate-y-0.5 hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring sm:col-span-4"
                  >
                    <FaWhatsapp
                      aria-hidden="true"
                      className="pointer-events-none absolute -bottom-2.5 -right-2.5 h-14 w-14 opacity-15 transition-transform duration-300 group-hover:scale-110"
                    />
                    <span className="text-3xs font-semibold uppercase tracking-[0.14em] opacity-85">
                      Groups
                    </span>
                    <div className="mt-1.5">
                      <p className="text-2xl font-semibold leading-none tracking-tight">
                        {totalGroups}
                      </p>
                      <p className="mt-1 text-3xs font-medium opacity-90">
                        {regionCount} {regionCount === 1 ? "region" : "regions"}
                      </p>
                    </div>
                  </motion.button>

                  {/* Main: Compact 2x2 Field Selector Card */}
                  <motion.div
                    initial={reduce ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: reduce ? 0 : 0.15, ease: EASE }}
                    className="rounded-panel bg-surface-card p-4 shadow-[0_18px_45px_-28px_rgba(17,26,21,0.18)] ring-1 ring-surface-muted sm:col-span-12"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="text-2xs font-semibold uppercase tracking-[0.12em] text-brand">
                          Pick your field
                        </p>
                        <p className="mt-0.5 text-2xs text-text-muted">
                          Tap a field to choose your state group
                        </p>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-pill bg-brand-soft px-2 py-0.5 text-3xs font-semibold text-brand">
                        <FiMapPin className="h-3 w-3" />
                        India + Remote
                      </span>
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-2">
                      {featuredCommunities.map((cat) => (
                        <button
                          key={cat.name}
                          type="button"
                          onClick={() => openGroupModalForCategory(cat.name)}
                          className="group flex cursor-pointer items-center gap-2.5 rounded-card bg-surface-subtle/80 p-2.5 text-left transition-colors hover:bg-brand-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                        >
                          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-control bg-surface-card text-2xs font-bold text-brand ring-1 ring-surface-muted">
                            {cat.name.charAt(0)}
                          </span>
                          <div className="min-w-0 flex-1">
                            <span className="block truncate text-xs font-semibold text-text-primary">
                              {cat.name}
                            </span>
                            <span className="block text-3xs text-text-muted">
                              {cat.groups.length} groups
                            </span>
                          </div>
                          <FiArrowUpRight className="h-3.5 w-3.5 shrink-0 text-text-muted transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-brand" />
                        </button>
                      ))}
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-surface-muted pt-3">
                      <span className="truncate text-3xs text-text-muted">
                        Kerala · Bengaluru · Remote{regionCount > 3 ? ` · +${regionCount - 3} more` : ""}
                      </span>
                      <button
                        type="button"
                        onClick={openGroupModal}
                        className="inline-flex shrink-0 cursor-pointer items-center gap-1 text-xs font-semibold text-brand transition-colors hover:text-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                      >
                        <span>All {categories.length} fields</span>
                        <FiArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </motion.div>
                </div>
              </motion.div>
            </div>
          </header>

          <section className="mt-7 grid grid-cols-1 divide-y divide-border-default border-y border-border-default sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            <div className="flex items-center gap-4 py-5 sm:px-5 sm:first:pl-0">
              <span className="text-2xl font-semibold tracking-tight text-text-primary">
                {categories.length}
              </span>
              <span className="text-sm text-text-secondary">Job categories</span>
            </div>
            <div className="flex items-center gap-4 py-5 sm:px-5">
              <FiMapPin className="h-5 w-5 text-brand" />
              <span className="text-sm text-text-secondary">
                State-based communities
              </span>
            </div>
            <div className="flex items-center gap-4 py-5 sm:px-5">
              <FaWhatsapp className="h-5 w-5 text-brand" />
              <span className="text-sm text-text-secondary">
                Direct WhatsApp access
              </span>
            </div>
          </section>

          {/* Community benefits */}
          <section className="py-14 sm:py-16 lg:py-20" aria-labelledby="benefits-title">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand">A community that moves you forward</p>
              <h2 id="benefits-title" className="mt-3 text-2xl font-medium tracking-tight text-text-primary sm:text-3xl">
                More than job links. A place to find your next step.
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-7 text-text-secondary sm:text-base">
                Find relevant opportunities and stay connected with updates that match your career interests.
              </p>
            </div>

            <div className="mt-8 grid gap-7 border-y border-border-default py-7 sm:grid-cols-3 sm:gap-8">
              <div className="flex gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-control bg-brand-soft text-brand"><FiBriefcase className="h-5 w-5" /></span>
                <div><h3 className="text-sm font-semibold text-text-primary">Relevant opportunities</h3><p className="mt-1.5 text-sm leading-6 text-text-secondary">Explore job communities connected to your field and interests.</p></div>
              </div>
              <div className="flex gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-control bg-brand-soft text-brand"><FiBell className="h-5 w-5" /></span>
                <div><h3 className="text-sm font-semibold text-text-primary">Useful updates</h3><p className="mt-1.5 text-sm leading-6 text-text-secondary">Follow the channel for job alerts and important Zenoway announcements.</p></div>
              </div>
              <div className="flex gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-control bg-brand-soft text-brand"><FiMessageCircle className="h-5 w-5" /></span>
                <div><h3 className="text-sm font-semibold text-text-primary">A focused community</h3><p className="mt-1.5 text-sm leading-6 text-text-secondary">Choose a group by category and state, then join directly on WhatsApp.</p></div>
              </div>
            </div>
          </section>

          {/* Find your community */}
          <section className="pb-14 sm:pb-16 lg:pb-20" aria-labelledby="categories-title">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand">Explore by interest</p>
                <h2 id="categories-title" className="mt-3 text-2xl font-medium tracking-tight text-text-primary sm:text-3xl">Find your community</h2>
                <p className="mt-3 text-sm leading-7 text-text-secondary sm:text-base">Start with a field that fits you. You can choose an available state or group next.</p>
              </div>
              <button type="button" onClick={openGroupModal} className="cursor-pointer inline-flex h-9 shrink-0 items-center justify-center gap-2 self-start rounded-control border border-border-default px-4 text-xs font-semibold text-text-primary transition hover:border-brand hover:text-brand sm:self-auto">
                View all communities <FiArrowUpRight className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-7 grid gap-0 border-y border-border-default sm:grid-cols-2 sm:border-b-0 lg:grid-cols-3">
              {categories.slice(0, 6).map((category, index) => (
                <button
                  key={category.name}
                  type="button"
                  onClick={() => openGroupModalForCategory(category.name)}
                  className={`group flex min-h-[126px] cursor-pointer items-start gap-4 border-b border-border-default py-5 text-left transition-colors hover:bg-brand-subtle ${
                    index % 2 === 0
                      ? "sm:pl-0 sm:pr-4 sm:border-r"
                      : "sm:pl-4 sm:pr-0"
                  } ${
                    index % 3 === 0
                      ? "lg:pl-0 lg:pr-4 lg:border-r"
                      : index % 3 === 2
                        ? "lg:pl-4 lg:pr-0 lg:border-r-0"
                        : "lg:px-4 lg:border-r"
                  }`}
                >
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-control bg-brand-soft text-brand transition-colors group-hover:bg-brand-soft-hover"><FiCompass className="h-5 w-5" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-text-primary">{category.name}</span>
                    <span className="mt-1.5 block text-sm leading-6 text-text-secondary">{category.description || `Explore ${category.name.toLowerCase()} communities and available groups.`}</span>
                    <span className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-brand">Explore community <FiArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" /></span>
                  </span>
                </button>
              ))}
            </div>
            {categories.length > 6 && <p className="mt-4 text-xs text-text-muted">Showing a selection of categories. Use “View all communities” to browse every available option.</p>}
          </section>

          {/* Groups vs channel */}
          <section className="border-y border-border-default py-12 sm:py-14" aria-labelledby="choose-title">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand">Choose what works for you</p>
              <h2 id="choose-title" className="mt-3 text-2xl font-medium tracking-tight text-text-primary sm:text-3xl">WhatsApp group or channel?</h2>
              <p className="mt-3 text-sm leading-7 text-text-secondary sm:text-base">Both keep you connected to Zenoway. Pick the experience you prefer.</p>
            </div>
            <div className="mt-7 grid gap-8 md:grid-cols-2 md:gap-12">
              <div>
                <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-control bg-brand-soft text-brand"><FaWhatsapp className="h-5 w-5" /></span><h3 className="text-base font-semibold text-text-primary">Community groups</h3></div>
                <p className="mt-3 text-sm leading-6 text-text-secondary">Best when you want to find a community for a particular job category or state.</p>
                <button type="button" onClick={openGroupModal} className="cursor-pointer mt-4 inline-flex items-center gap-2 text-sm font-semibold text-brand hover:text-brand-hover">Find a group <FiArrowRight className="h-4 w-4" /></button>
              </div>
              <div>
                <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-control bg-brand-soft text-brand"><HiOutlineSpeakerphone className="h-6 w-6" /></span><h3 className="text-base font-semibold text-text-primary">Updates channel</h3></div>
                <p className="mt-3 text-sm leading-6 text-text-secondary">Best for one-way job alerts, platform announcements, and new community updates without group chat noise.</p>
                <button type="button" onClick={() => setChannelModalOpen(true)} className="cursor-pointer mt-4 inline-flex items-center gap-2 text-sm font-semibold text-brand hover:text-brand-hover">Explore the channel <FiArrowRight className="h-4 w-4" /></button>
              </div>
            </div>
          </section>

          {/* How to get started */}
          <section className="py-14 sm:py-16 lg:py-20" aria-labelledby="steps-title">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand">Simple to join</p>
              <h2 id="steps-title" className="mt-3 text-2xl font-medium tracking-tight text-text-primary sm:text-3xl">Your community is three steps away</h2>
            </div>
            <div className="mt-8 grid gap-7 sm:grid-cols-3 sm:gap-8">
              {[
                { number: "01", title: "Choose your field", description: "Pick the career category that best matches your interests." },
                { number: "02", title: "Select a group", description: "Choose an available state or community from the list." },
                { number: "03", title: "Join on WhatsApp", description: "Open the direct invite link and join the community." },
              ].map((step) => (
                <div key={step.number} className="border-t border-border-default pt-4">
                  <span className="text-xs font-semibold tracking-[0.12em] text-brand">{step.number}</span>
                  <h3 className="mt-3 text-base font-semibold text-text-primary">{step.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-text-secondary">{step.description}</p>
                </div>
              ))}
            </div>
            <div className="mt-8 flex flex-col gap-4 border-t border-border-default pt-6 sm:flex-row sm:items-center sm:justify-between">
              <p className="max-w-xl text-sm leading-6 text-text-secondary">Ready to find your people? Explore the available groups and choose the one that fits.</p>
              <button type="button" onClick={openGroupModal} className="cursor-pointer inline-flex h-9 items-center justify-center gap-2 self-start rounded-control bg-brand px-4 text-xs font-semibold text-text-inverse shadow-subtle transition hover:bg-brand-hover">Find a community <FiArrowRight className="h-4 w-4" /></button>
            </div>
          </section>

          <footer className="mt-2 mb-8 flex flex-col items-center justify-between gap-3 border-t border-border-default pt-5 text-center sm:flex-row sm:text-left">
            <p className="text-sm text-text-muted">More job communities and state groups are being added regularly.</p>
            <span className="text-xs font-medium text-text-muted">Built for your next step</span>
          </footer>
        </div>
      </div>

      <Modal
        open={groupModalOpen}
        onClose={closeGroupModal}
        labelledBy="group-modal-title"
      >
        <div className="mx-auto max-w-md">
          <div className="flex items-center gap-3 pb-2 pr-10">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-control bg-brand-soft text-brand">
              <FaWhatsapp className="h-6 w-6" />
            </span>
            <div className="min-w-0">
              <p className="text-3xs font-bold uppercase tracking-[0.14em] text-brand">Find your community</p>
              <h2 id="group-modal-title" className="mt-1 text-lg font-semibold tracking-tight text-text-primary sm:text-xl">Join a WhatsApp group</h2>
            </div>
          </div>
          <p className="mt-3 text-sm leading-5 text-text-muted">
            Choose a job category and state to find the right group.
          </p>
          <div className="mt-5 space-y-4">
            <FieldSelect
              label="1. Choose a job category"
              value={selectedCategory}
              onChange={(value) => {
                setSelectedCategory(value);
                setSelectedGroupName("");
              }}
              placeholder="Select category"
              searchPlaceholder="Search job category..."
              options={categories.map((category) => ({
                label: category.name,
                value: category.name,
                meta: `${category.groups.length} state & remote groups`,
              }))}
            />
            <FieldSelect
              label="2. Choose a state / group"
              value={selectedGroupName}
              onChange={setSelectedGroupName}
              placeholder={
                selectedCategory
                  ? "Select state or group"
                  : "Choose a category first"
              }
              searchPlaceholder="Search state or city..."
              disabled={!selectedCategory}
              options={availableGroups.map((group) => ({
                label: group.name,
                value: group.name,
                meta: group.description,
              }))}
            />
          </div>
          {selectedCategory && selectedGroup && (
            <GroupResult
              group={selectedGroup}
              category={selectedCategory}
              onCopy={copyLink}
              copied={copied === selectedGroup.link}
              onShare={shareLink}
            />
          )}
          {selectedCategory && !selectedGroup && (
            <div className="mt-5">
              {availableGroups.length > 0 ? (
                <>
                  <p className="flex items-center gap-1.5 text-xs text-text-muted">
                    <FiMapPin className="h-3.5 w-3.5 shrink-0 text-brand" />
                    <span>Pick a region above or quick-select below:</span>
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {availableGroups.map((group) => (
                      <button
                        key={group.name}
                        type="button"
                        onClick={() => setSelectedGroupName(group.name)}
                        className="cursor-pointer rounded-pill bg-surface-subtle px-2.5 py-1 text-2xs font-medium text-text-secondary transition-colors hover:bg-brand-soft hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                      >
                        {group.name.replace(/\s*(?:Jobs\s*Group|Jobs)$/i, "")}
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <p className="text-xs text-text-muted">
                  No groups have been added to this category yet.
                </p>
              )}
            </div>
          )}
        </div>
      </Modal>

      <Modal
        open={channelModalOpen}
        onClose={closeChannelModal}
        labelledBy="channel-modal-title"
      >
        <div className="mx-auto max-w-md text-center">
          <span className="mx-auto grid h-10 w-10 place-items-center rounded-pill bg-brand-soft text-brand">
            <HiOutlineSpeakerphone className="h-8 w-8" />
          </span>
          <p className="mt-5 text-xs font-bold uppercase tracking-[0.18em] text-brand">
            Stay in the loop
          </p>
          <h2
            id="channel-modal-title"
            className="mt-2 text-2xl font-bold tracking-tight text-text-primary sm:text-3xl"
          >
            {channel.name}
          </h2>
          <p className="mt-3 text-sm leading-7 text-text-secondary">
            {channel.description}
          </p>
          <div className="mt-6 rounded-panel bg-surface-subtle p-4 text-left">
            <p className="text-sm font-semibold text-text-primary">
              What you’ll get
            </p>
            <ul className="mt-3 space-y-2 text-sm text-text-secondary">
              <li className="flex gap-2">
                <FiCheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-brand" />{" "}
                Job alerts and announcements
              </li>
              <li className="flex gap-2">
                <FiCheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-brand" />{" "}
                New category and community updates
              </li>
              <li className="flex gap-2">
                <FiCheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-brand" />{" "}
                One-way updates without group chat noise
              </li>
            </ul>
          </div>
          <a
            href={channel.link}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6 inline-flex h-9 w-full cursor-pointer items-center justify-center gap-2 rounded-control bg-brand px-4 text-xs font-semibold text-text-inverse shadow-subtle transition hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2"
          >
            <FaWhatsapp className="h-4 w-4" /> Join WhatsApp Channel{" "}
            <FiArrowUpRight className="h-4 w-4" />
          </a>
        </div>
      </Modal>

      <SiteFooter />
    </>
  );
}
