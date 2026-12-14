"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

function TopNavProgressInner() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const routeKey = `${pathname}?${searchParams?.toString() ?? ""}`;

  const [navigating, setNavigating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [prevRouteKey, setPrevRouteKey] = useState(routeKey);
  const timerRef = useRef<number | null>(null);
  const safetyRef = useRef<number | null>(null);

  if (routeKey !== prevRouteKey) {
    setPrevRouteKey(routeKey);
    if (navigating) {
      setNavigating(false);
      setProgress(100);
    }
  }

  useEffect(() => {
    if (!navigating && progress === 100) {
      const doneTimer = window.setTimeout(() => setProgress(0), 180);
      return () => window.clearTimeout(doneTimer);
    }
  }, [navigating, progress]);

  useEffect(() => {
    const clearTimers = () => {
      if (timerRef.current) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      if (safetyRef.current) {
        window.clearTimeout(safetyRef.current);
        safetyRef.current = null;
      }
    };

    const startProgress = () => {
      clearTimers();
      setNavigating(true);
      setProgress(18);
      timerRef.current = window.setInterval(() => {
        setProgress((prev) => {
          if (prev >= 88) return prev;
          const step = prev < 50 ? 12 : prev < 75 ? 5 : 2;
          return Math.min(88, prev + step);
        });
      }, 200);
      safetyRef.current = window.setTimeout(() => {
        clearTimers();
        setNavigating(false);
        setProgress(0);
      }, 10000);
    };

    const handleClick = (e: MouseEvent) => {
      if (
        e.defaultPrevented ||
        e.button !== 0 ||
        e.metaKey ||
        e.ctrlKey ||
        e.shiftKey ||
        e.altKey
      ) {
        return;
      }
      const target = e.target as Element | null;
      const anchor = target?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;
      if (
        anchor.target &&
        anchor.target !== "_self"
      ) {
        return;
      }
      if (anchor.hasAttribute("download")) return;

      const rawHref = anchor.getAttribute("href");
      if (!rawHref || rawHref.startsWith("#")) return;

      try {
        const dest = new URL(anchor.href, window.location.href);
        if (dest.origin !== window.location.origin) return;
        const currentFull = window.location.pathname + window.location.search;
        const destFull = dest.pathname + dest.search;
        if (destFull === currentFull) return;
        startProgress();
      } catch {
        // Ignore malformed URLs
      }
    };

    document.addEventListener("click", handleClick);
    return () => {
      document.removeEventListener("click", handleClick);
      clearTimers();
    };
  }, []);

  if (!navigating && progress === 0) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-[120] h-[2.5px] bg-transparent"
    >
      <div
        className="h-full bg-brand shadow-[0_0_8px_var(--color-brand)] transition-all duration-200 ease-out"
        style={{
          width: `${progress}%`,
          opacity: progress === 100 ? 0 : 1,
        }}
      />
    </div>
  );
}

export default function TopNavProgress() {
  return (
    <Suspense fallback={null}>
      <TopNavProgressInner />
    </Suspense>
  );
}
