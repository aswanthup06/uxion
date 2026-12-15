"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { motion, AnimatePresence, useReducedMotion, type Variants } from "framer-motion";
import { RiCloseLine } from "react-icons/ri";
import { cn } from "@/lib/utils";

export type ModalMaxWidth =
  | "sm"
  | "md"
  | "lg"
  | "xl"
  | "2xl"
  | "3xl"
  | "full";

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  maxWidth?: ModalMaxWidth;
  showCloseButton?: boolean;
  closeOnBackdropClick?: boolean;
  closeOnEscape?: boolean;
  variant?: "centered" | "sheet" | "auto";
  className?: string;
  bodyClassName?: string;
  headerClassName?: string;
  labelledBy?: string;
  describedBy?: string;
}

const maxWidthMap: Record<ModalMaxWidth, string> = {
  sm: "max-w-sm",
  md: "max-w-md",
  lg: "max-w-lg",
  xl: "max-w-xl",
  "2xl": "max-w-2xl",
  "3xl": "max-w-3xl",
  full: "max-w-5xl",
};

const MODAL_LOCK_CLASS = "modal-scroll-locked";
let activeModalLockCount = 0;

export default function Modal({
  isOpen,
  onClose,
  title,
  description,
  children,
  maxWidth = "lg",
  showCloseButton = true,
  closeOnBackdropClick = true,
  closeOnEscape = true,
  variant = "auto",
  className = "",
  bodyClassName = "",
  headerClassName = "",
  labelledBy,
  describedBy,
}: ModalProps) {
  const autoId = useId();
  const titleId = labelledBy || `modal-title-${autoId}`;
  const descId = describedBy || `modal-desc-${autoId}`;
  const shouldReduceMotion = useReducedMotion();

  // Focus management & scroll-safe lock (never mutates html/body overflow, preventing scrollbar hiding & layout shake)
  const dialogRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  const closeOnEscapeRef = useRef(closeOnEscape);
  onCloseRef.current = onClose;
  closeOnEscapeRef.current = closeOnEscape;

  // Block background wheel/touch scrolling while keeping the page scrollbar intact
  useEffect(() => {
    if (!isOpen) return;

    const canScrollInDialog = (target: EventTarget | null, deltaY: number): boolean => {
      const dialog = dialogRef.current;
      if (!dialog || !(target instanceof Node) || !dialog.contains(target)) {
        return false;
      }

      let el: HTMLElement | null =
        target instanceof HTMLElement ? target : target.parentElement;
      while (el && el !== dialog.parentElement) {
        if (el.scrollHeight > el.clientHeight + 1) {
          const overflowY = window.getComputedStyle(el).overflowY;
          if (overflowY === "auto" || overflowY === "scroll") {
            if (deltaY === 0) return true;
            if (deltaY < 0 && el.scrollTop > 0) return true;
            if (deltaY > 0 && el.scrollTop + el.clientHeight < el.scrollHeight - 1) {
              return true;
            }
          }
        }
        el = el.parentElement;
      }
      return false;
    };

    const handleWheel = (event: WheelEvent) => {
      if (!canScrollInDialog(event.target, event.deltaY)) {
        event.preventDefault();
      }
    };

    const handleTouchMove = (event: TouchEvent) => {
      if (!canScrollInDialog(event.target, 0)) {
        event.preventDefault();
      }
    };

    activeModalLockCount += 1;
    document.documentElement.classList.add(MODAL_LOCK_CLASS);
    window.addEventListener("wheel", handleWheel, { passive: false });
    window.addEventListener("touchmove", handleTouchMove, { passive: false });
    return () => {
      activeModalLockCount = Math.max(0, activeModalLockCount - 1);
      if (activeModalLockCount === 0) {
        document.documentElement.classList.remove(MODAL_LOCK_CLASS);
      }
      window.removeEventListener("wheel", handleWheel);
      window.removeEventListener("touchmove", handleTouchMove);
    };
  }, [isOpen]);

  // Focus management (runs ONLY when isOpen changes)
  useEffect(() => {
    if (isOpen) {
      previousFocusRef.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
      requestAnimationFrame(() => {
        const container = dialogRef.current;
        if (!container) return;
        // Focus first form field if present, otherwise the dialog container itself
        const firstInput = container.querySelector<HTMLElement>(
          "input:not([disabled]), textarea:not([disabled]), select:not([disabled])"
        );
        if (firstInput) {
          firstInput.focus();
        } else {
          container.focus();
        }
      });
    } else if (previousFocusRef.current) {
      previousFocusRef.current.focus();
      previousFocusRef.current = null;
    }
  }, [isOpen]);

  // Escape key & Tab focus-trap listener (uses refs so parent re-renders never steal focus)
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (closeOnEscapeRef.current && event.key === "Escape") {
        event.stopPropagation();
        onCloseRef.current();
        return;
      }

      if (event.key === "Tab" && dialogRef.current) {
        const focusable = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        );
        if (focusable.length === 0) {
          event.preventDefault();
          dialogRef.current.focus();
          return;
        }
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const isSheet = variant === "sheet";
  const isAuto = variant === "auto";

  // Animation variants
  const backdropVariants: Variants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { duration: shouldReduceMotion ? 0.05 : 0.2, ease: "easeOut" },
    },
    exit: {
      opacity: 0,
      transition: { duration: shouldReduceMotion ? 0.05 : 0.15, ease: "easeIn" },
    },
  };

  const modalVariants: Variants = shouldReduceMotion
    ? {
      hidden: { opacity: 0 },
      visible: { opacity: 1, transition: { duration: 0.1 } },
      exit: { opacity: 0, transition: { duration: 0.08 } },
    }
    : isSheet
      ? {
        hidden: { y: "100%", opacity: 0.6 },
        visible: {
          y: 0,
          opacity: 1,
          transition: { type: "spring", damping: 30, stiffness: 350 },
        },
        exit: {
          y: "100%",
          opacity: 0,
          transition: { duration: 0.2, ease: [0.32, 0.72, 0, 1] },
        },
      }
      : {
        hidden: { opacity: 0, scale: 0.96, y: isAuto ? 16 : 8 },
        visible: {
          opacity: 1,
          scale: 1,
          y: 0,
          transition: { type: "spring", damping: 28, stiffness: 340 },
        },
        exit: {
          opacity: 0,
          scale: 0.97,
          y: isAuto ? 10 : 4,
          transition: { duration: 0.16, ease: [0.36, 0, 0.66, -0.56] },
        },
      };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="modal-portal-wrapper"
          role="presentation"
          className={`fixed inset-0 z-50 flex overflow-y-auto overscroll-contain no-scrollbar ${isSheet
            ? "items-end justify-center p-0"
            : isAuto
              ? "items-end justify-center p-0 sm:items-center sm:p-4"
              : "items-center justify-center p-4"
            }`}
        >
          {/* Backdrop */}
          <motion.div
            variants={backdropVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            onClick={closeOnBackdropClick ? onClose : undefined}
            aria-hidden="true"
            className="fixed inset-0 bg-black/60 backdrop-blur-[6px]"
          />

          {/* Dialog Card */}
          <motion.div
            ref={dialogRef}
            tabIndex={-1}
            variants={modalVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            role="dialog"
            aria-modal="true"
            aria-labelledby={title ? titleId : labelledBy}
            aria-describedby={description ? descId : describedBy}
            onClick={(e) => e.stopPropagation()}
            className={`relative z-10 flex w-full flex-col overflow-hidden  bg-surface-card shadow-modal focus:outline-none ${maxWidthMap[maxWidth]
              } ${isSheet
                ? "max-h-[90dvh] rounded-t-2xl"
                : isAuto
                  ? "max-h-[calc(100dvh-1.5rem)] rounded-t-2xl sm:max-h-[calc(100dvh-3rem)] sm:rounded-modal"
                  : "max-h-[calc(100dvh-3rem)] rounded-modal"
              } ${className}`}
          >
            {/* Header (when title is provided) */}
            {title ? (
              <div
                className={cn(
                  "flex shrink-0 items-start justify-between gap-4 border-b border-border-subtle px-5 py-3.5 sm:px-6 sm:py-4",
                  headerClassName
                )}
              >
                <div className="min-w-0 flex-1">
                  <h2
                    id={titleId}
                    className="text-lg font-semibold tracking-tight text-text-primary sm:text-xl"
                  >
                    {title}
                  </h2>
                  {description && (
                    <p
                      id={descId}
                      className="mt-1 text-sm text-text-muted"
                    >
                      {description}
                    </p>
                  )}
                </div>

                {showCloseButton && (
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close dialog"
                    className="grid h-8 w-8 shrink-0 cursor-pointer place-items-center rounded-control text-text-muted transition-colors hover:bg-surface-subtle hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                  >
                    <RiCloseLine className="h-4 w-4" />
                  </button>
                )}
              </div>
            ) : (
              showCloseButton && (
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close dialog"
                  className="absolute right-4 top-4 z-20 grid h-8 w-8 shrink-0 cursor-pointer place-items-center rounded-control text-text-muted transition-colors hover:bg-surface-subtle hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                >
                  <RiCloseLine className="h-4 w-4" />
                </button>
              )
            )}

            {/* Modal Body */}
            <div
              className={cn(
                "min-h-0 flex-1 overscroll-contain no-scrollbar",
                bodyClassName.includes("overflow-") ? "" : "overflow-y-auto",
                bodyClassName || "px-5 pb-5 pt-4 sm:px-6 sm:pb-6 sm:pt-4"
              )}
            >
              {children}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
