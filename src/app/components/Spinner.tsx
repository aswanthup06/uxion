import * as React from "react";
import { RiLoader4Line } from "react-icons/ri";
import { cn } from "@/lib/utils";

export interface SpinnerProps extends React.HTMLAttributes<HTMLDivElement> {
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  label?: string;
  color?: "brand" | "muted" | "current" | "white";
  labelClassName?: string;
}

const SIZES = {
  xs: 12,
  sm: 14,
  md: 20,
  lg: 24,
  xl: 32,
} as const;

const COLORS = {
  brand: "text-brand",
  muted: "text-text-muted",
  current: "text-current",
  white: "text-white",
} as const;

export function Spinner({
  size = "md",
  label,
  color = "brand",
  className,
  labelClassName,
  ...props
}: SpinnerProps) {
  const pixelSize = SIZES[size];
  const colorClass = COLORS[color];

  if (!label) {
    return (
      <div
        role="status"
        aria-label="Loading"
        className={cn("inline-flex items-center justify-center shrink-0", className)}
        {...props}
      >
        <RiLoader4Line size={pixelSize} className={cn("animate-spin", colorClass)} />
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-label={label}
      className={cn("flex flex-col items-center justify-center gap-3 w-full", className)}
      {...props}
    >
      <RiLoader4Line size={pixelSize} className={cn("animate-spin shrink-0", colorClass)} />
      <p className={cn("text-xs font-medium tracking-wide text-text-muted", labelClassName)}>
        {label}
      </p>
    </div>
  );
}

export default Spinner;
