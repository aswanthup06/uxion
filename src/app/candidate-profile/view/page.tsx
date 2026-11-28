"use client";

import { useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Spinner from "@/app/components/Spinner";

function RedirectHandler() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const id = searchParams.get("id");
    if (id) {
      router.replace(`/candidates/${id}`);
    } else {
      router.replace("/profile");
    }
  }, [router, searchParams]);

  return (
    <div className="flex min-h-[60vh] w-full items-center justify-center bg-surface-page">
      <Spinner size="lg" />
    </div>
  );
}

export default function CandidateProfileViewRedirect() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-surface-page" />}>
      <RedirectHandler />
    </Suspense>
  );
}
