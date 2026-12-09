"use client";

import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";
import { RiMoonFill, RiSunFill } from "react-icons/ri";

const emptySubscribe = () => () => {};

interface ThemeToggleProps {
  className?: string;
  size?: "sm" | "md";
}

export function ThemeToggle({ className = "", size = "md" }: ThemeToggleProps) {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const iconSize = size === "sm" ? 17 : 19;
  const buttonDimensions = size === "sm" ? "h-8 w-8" : "h-9 w-9";

  if (!mounted) {
    return (
      <div
        className={`inline-flex items-center justify-center rounded-control bg-transparent text-text-muted opacity-40 ${buttonDimensions} ${className}`}
        aria-hidden="true"
      >
        <span className="h-4 w-4" />
      </div>
    );
  }

  const isDark = resolvedTheme === "dark";

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
      title={isDark ? "Switch to light theme" : "Switch to dark theme"}
      className={`relative inline-flex items-center justify-center rounded-control bg-transparent text-text-secondary transition-colors duration-150 hover:bg-surface-subtle hover:text-text-primary cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${buttonDimensions} ${className}`}
    >
      <span className="flex items-center justify-center transition-transform duration-150 motion-reduce:transition-none">
        {isDark ? <RiMoonFill size={iconSize} /> : <RiSunFill size={iconSize} />}
      </span>
    </button>
  );
}
