"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { RiMoreFill } from "react-icons/ri";

export interface RowActionItem {
  label: string;
  icon?: ReactNode;
  href?: string;
  external?: boolean;
  onClick?: () => void;
  tone?: "default" | "danger" | "brand";
  disabled?: boolean;
  dividerBefore?: boolean;
}

export interface RowPrimaryAction {
  label: string;
  href?: string;
  external?: boolean;
  onClick?: () => void;
  icon?: ReactNode;
  tone?: "brand" | "default";
  disabled?: boolean;
  ariaLabel?: string;
}

interface RowActionMenuProps {
  primary?: RowPrimaryAction;
  items: RowActionItem[];
  menuLabel?: string;
}

export default function RowActionMenu({
  primary,
  items,
  menuLabel = "Row actions",
}: RowActionMenuProps) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{
    top?: number;
    bottom?: number;
    right: number;
  } | null>(null);

  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const updateCoords = useCallback(() => {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const right = Math.max(8, window.innerWidth - rect.right);
    const spaceBelow = window.innerHeight - rect.bottom;
    if (spaceBelow < 200 && rect.top > 200) {
      setCoords({
        bottom: window.innerHeight - rect.top + 6,
        right,
      });
    } else {
      setCoords({
        top: rect.bottom + 6,
        right,
      });
    }
  }, []);

  const handleToggle = () => {
    if (!open) {
      updateCoords();
      setOpen(true);
    } else {
      setOpen(false);
    }
  };

  useEffect(() => {
    if (!open) return;

    const handleMouseDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    const handleScrollOrResize = () => {
      updateCoords();
    };

    document.addEventListener("mousedown", handleMouseDown);
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("scroll", handleScrollOrResize, true);
    window.addEventListener("resize", handleScrollOrResize);

    return () => {
      document.removeEventListener("mousedown", handleMouseDown);
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("scroll", handleScrollOrResize, true);
      window.removeEventListener("resize", handleScrollOrResize);
    };
  }, [open, updateCoords]);

  const primaryClassName = `inline-flex cursor-pointer items-center gap-1 rounded-control px-2.5 py-1 text-2xs font-semibold transition-all duration-150 active:scale-[0.98] disabled:opacity-50 ${
    primary?.tone === "brand"
      ? "text-brand hover:bg-brand-soft-hover"
      : "text-text-secondary group-hover:text-text-primary hover:bg-brand-soft hover:text-brand"
  }`;

  return (
    <div className="inline-flex items-center justify-end gap-1">
      {primary &&
        (primary.href ? (
          primary.external ? (
            <a
              href={primary.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={primary.ariaLabel || primary.label}
              className={primaryClassName}
            >
              {primary.icon}
              <span>{primary.label}</span>
            </a>
          ) : (
            <Link
              href={primary.href}
              aria-label={primary.ariaLabel || primary.label}
              className={primaryClassName}
            >
              {primary.icon}
              <span>{primary.label}</span>
            </Link>
          )
        ) : (
          <button
            type="button"
            disabled={primary.disabled}
            onClick={primary.onClick}
            aria-label={primary.ariaLabel || primary.label}
            className={primaryClassName}
          >
            {primary.icon}
            <span>{primary.label}</span>
          </button>
        ))}

      {items.length > 0 && (
        <button
          ref={triggerRef}
          type="button"
          onClick={handleToggle}
          aria-expanded={open}
          aria-haspopup="menu"
          aria-label={menuLabel}
          className={`inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-control transition-all duration-150 active:scale-95 ${
            open
              ? "bg-brand-soft text-brand"
              : "text-text-muted group-hover:text-text-secondary hover:bg-brand-soft hover:text-brand"
          }`}
        >
          <RiMoreFill size={14} />
        </button>
      )}

      {open &&
        coords &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            style={{
              position: "fixed",
              top: coords.top,
              bottom: coords.bottom,
              right: coords.right,
            }}
            className="z-50 min-w-[168px] rounded-panel bg-surface-card p-1 shadow-dropdown ring-1 ring-surface-muted"
          >
            {items.map((item) => {
              const toneClass =
                item.tone === "danger"
                  ? "text-status-error hover:bg-status-error-bg/70"
                  : item.tone === "brand"
                    ? "text-brand hover:bg-brand-soft/60"
                    : "text-text-secondary hover:bg-surface-subtle hover:text-text-primary";

              const itemClass = `flex w-full cursor-pointer items-center gap-2 rounded-control px-2.5 py-1.5 text-left text-xs font-medium transition disabled:opacity-50 ${toneClass}`;

              return (
                <div key={item.label}>
                  {item.dividerBefore && (
                    <div className="my-1 border-t border-surface-muted/70" />
                  )}
                  {item.href ? (
                    item.external ? (
                      <a
                        href={item.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        role="menuitem"
                        onClick={() => setOpen(false)}
                        className={itemClass}
                      >
                        {item.icon}
                        <span>{item.label}</span>
                      </a>
                    ) : (
                      <Link
                        href={item.href}
                        role="menuitem"
                        onClick={() => setOpen(false)}
                        className={itemClass}
                      >
                        {item.icon}
                        <span>{item.label}</span>
                      </Link>
                    )
                  ) : (
                    <button
                      type="button"
                      role="menuitem"
                      disabled={item.disabled}
                      onClick={() => {
                        setOpen(false);
                        item.onClick?.();
                      }}
                      className={itemClass}
                    >
                      {item.icon}
                      <span>{item.label}</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>,
          document.body,
        )}
    </div>
  );
}
