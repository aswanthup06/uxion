"use client";

import { useState } from "react";
import { ZenowayFeatureBanner } from "@/app/components/ZenowayFeatureBanner";

export default function AdBannerPreviewPage() {
  const [isOpen, setIsOpen] = useState(true);

  return (
    <main className="flex min-h-screen items-center justify-center bg-surface-page p-6 text-text-primary">
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="inline-flex h-9 items-center rounded-control bg-brand px-4 text-xs font-semibold text-text-inverse transition-colors hover:bg-brand-hover"
      >
        Open Zenoway Feature Modal
      </button>

      <ZenowayFeatureBanner
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
      />
    </main>
  );
}
