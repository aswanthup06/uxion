"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  RiCheckLine,
  RiSettings3Fill,
  RiUser3Fill,
  RiWallet3Fill,
} from "react-icons/ri";
import { useAuth } from "@/context/AuthContext";
import { validateUsername } from "@/lib/validation/username";
import ProfileSkeleton from "@/app/components/ProfileSkeleton";
import { CandidateDetailSkeleton } from "@/app/components/CandidateDetailSkeleton";
import FullCandidateProfile from "./FullCandidateProfile";

/**
 * FEATURE FLAG: Set to `true` whenever you are ready to switch back
 * to the full editorial candidate profile with resume, portfolio, and skills.
 */
const ENABLE_FULL_CANDIDATE_PROFILE = true;

export default function ProfilePage() {
  const router = useRouter();
  const { user, profile } = useAuth();
  const usernameCheck = validateUsername(profile?.username);
  const targetUsernamePath =
    user && usernameCheck.valid ? `/in/${usernameCheck.normalized}` : null;

  useEffect(() => {
    if (ENABLE_FULL_CANDIDATE_PROFILE && targetUsernamePath) {
      const search = typeof window !== "undefined" ? window.location.search : "";
      router.replace(`${targetUsernamePath}${search}`);
    }
  }, [router, targetUsernamePath]);

  if (ENABLE_FULL_CANDIDATE_PROFILE) {
    if (targetUsernamePath) {
      return <CandidateDetailSkeleton />;
    }
    return <FullCandidateProfile />;
  }

  return <MinimalAccountView />;
}

function MinimalAccountView() {
  const { user, profile, isLoading } = useAuth();
  const [avatarError, setAvatarError] = useState(false);

  // Loading state
  if (isLoading) {
    return <ProfileSkeleton />;
  }

  // Unauthenticated state
  if (!user) {
    return (
      <div className="flex min-h-[60vh] w-full items-center justify-center bg-surface-base px-4">
        <div className="w-full max-w-sm text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-surface-subtle text-text-muted">
            <RiUser3Fill size={22} />
          </div>
          <h2 className="mt-4 text-base font-semibold text-text-primary">
            Sign in to view your account
          </h2>
          <p className="mt-1 text-xs text-text-muted">
            Manage your sign-in details and preferences.
          </p>
          <Link
            href="/login?redirect=/profile"
            className="mt-5 inline-flex h-9 w-full cursor-pointer items-center justify-center rounded-control bg-brand text-xs font-semibold text-text-inverse transition hover:bg-brand-hover active:scale-[0.99]"
          >
            Sign In
          </Link>
        </div>
      </div>
    );
  }

  // Account identity data
  const name =
    profile?.full_name ||
    user.user_metadata?.full_name ||
    user.user_metadata?.name ||
    user.email?.split("@")[0] ||
    "Candidate";

  const email = user.email || profile?.email || "";

  const avatarUrl =
    profile?.avatar_url ||
    user.user_metadata?.avatar_url ||
    user.user_metadata?.picture ||
    "";

  const initials =
    name
      .split(" ")
      .map((n: string) => n[0])
      .filter(Boolean)
      .slice(0, 2)
      .join("")
      .toUpperCase() || "C";

  const memberSince = user.created_at
    ? new Date(user.created_at).toLocaleDateString("en-US", {
        month: "long",
        year: "numeric",
      })
    : "";

  return (
    <div className="w-full px-4 py-8 antialiased sm:py-12">
      <div className="mx-auto w-full max-w-sm text-center">
        {/* Avatar with Verified Icon */}
        <div className="relative mx-auto h-20 w-20">
          {avatarUrl && !avatarError ? (
            <Image
              src={avatarUrl}
              alt={name}
              width={80}
              height={80}
              priority
              unoptimized
              referrerPolicy="no-referrer"
              onError={() => setAvatarError(true)}
              className="h-20 w-20 rounded-full object-cover ring-2 ring-border-default shadow-subtle"
            />
          ) : (
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-brand text-2xl font-bold text-text-inverse shadow-subtle">
              {initials}
            </div>
          )}

          {/* Verified icon badge on avatar */}
          <span
            className="absolute -bottom-0.5 -right-0.5 grid h-6 w-6 place-items-center rounded-full bg-brand text-text-inverse ring-2 ring-surface-base shadow-subtle"
            title="Verified"
          >
            <RiCheckLine size={12} />
          </span>
        </div>

        {/* Name */}
        <h1 className="mt-4 text-xl font-bold tracking-tight text-text-primary sm:text-2xl">
          {name}
        </h1>

        {/* Email */}
        <p className="mt-1 text-xs text-text-muted sm:text-sm">
          {email}
        </p>

        {/* Member Since */}
        {memberSince && (
          <p className="mt-1.5 text-2xs text-text-muted">
            Joined {memberSince}
          </p>
        )}

        {/* Actions */}
        <div className="mt-7 space-y-3">
          <Link
            href="/referral-dashboard"
            className="inline-flex h-9 w-full cursor-pointer items-center justify-center gap-2 rounded-control bg-brand-soft px-4 text-xs font-semibold text-brand shadow-subtle transition hover:bg-brand-soft/80 active:scale-[0.99]"
          >
            <RiWallet3Fill size={14} />
            <span>Partner Program Dashboard</span>
          </Link>

          <Link
            href="/settings"
            className="inline-flex h-9 w-full cursor-pointer items-center justify-center gap-2 rounded-control bg-surface-subtle px-4 text-xs font-semibold text-text-primary transition-colors hover:bg-brand-soft hover:text-brand active:scale-[0.99]"
          >
            <RiSettings3Fill size={14} />
            <span>Account Settings</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
