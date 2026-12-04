"use client";

import type { InputHTMLAttributes } from "react";
import { RiCheckLine } from "react-icons/ri";

interface CheckboxProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "size"> {
  /** Optional size preset matching compact or standard rows. */
  boxSize?: "sm" | "md";
}

export default function Checkbox({
  checked = false,
  disabled = false,
  className = "",
  boxSize = "md",
  ...props
}: CheckboxProps) {
  const dimensions = boxSize === "sm" ? "h-3.5 w-3.5" : "h-4 w-4";
  const iconSize = boxSize === "sm" ? 9 : 10;

  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center ${className}`}
    >
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        {...props}
        className="peer sr-only"
      />
      <span
        aria-hidden="true"
        className={`inline-flex ${dimensions} items-center justify-center rounded-full transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-focus-ring peer-disabled:opacity-50 ${
          checked
            ? "bg-brand text-text-inverse"
            : "bg-surface-muted text-transparent hover:bg-brand-soft"
        }`}
      >
        <RiCheckLine
          size={iconSize}
          className="translate-y-[0.5px]"
        />
      </span>
    </span>
  );
}
