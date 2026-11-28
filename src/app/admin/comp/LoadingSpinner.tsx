"use client";

import Spinner from "@/app/components/Spinner";

type Props = {
  label?: string;
  className?: string;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
};

export default function LoadingSpinner({
  label = "Loading...",
  className = "py-16",
  size = "lg",
}: Props) {
  return <Spinner size={size} label={label} className={className} />;
}
