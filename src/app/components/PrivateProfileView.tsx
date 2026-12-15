import Link from "next/link";
import { RiArrowRightUpLine, RiLockFill } from "react-icons/ri";

interface PrivateProfileViewProps {
  isSignedIn: boolean;
}

/**
 * Generic screen shown when a candidate profile exists but is set to Private.
 * Intentionally omits all candidate details (name, avatar, headline, etc.).
 */
export default function PrivateProfileView({
  isSignedIn,
}: PrivateProfileViewProps) {
  return (
    <div className="flex flex-1 w-full items-center justify-center bg-surface-base px-4 py-16 text-text-primary">
      <div className="w-full max-w-md text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand-soft text-brand">
          <RiLockFill size={20} />
        </div>

        <h1 className="mt-4 text-lg font-bold tracking-tight text-text-primary sm:text-xl">
          This profile is private
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-text-secondary sm:text-sm">
          This candidate has locked their profile to Private. Only the profile
          owner or approved recruiters can view it.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
          <Link
            href="/candidates"
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-control bg-brand px-4 text-xs font-semibold text-text-inverse transition hover:bg-brand-hover"
          >
            <span>Browse Talents</span>
            <RiArrowRightUpLine size={14} />
          </Link>

          {!isSignedIn ? (
            <Link
              href="/login"
              className="inline-flex h-9 items-center justify-center rounded-control bg-surface-subtle px-4 text-xs font-semibold text-text-primary transition hover:bg-brand-soft hover:text-brand"
            >
              Sign in
            </Link>
          ) : (
            <Link
              href="/jobs"
              className="inline-flex h-9 items-center justify-center rounded-control bg-surface-subtle px-4 text-xs font-semibold text-text-primary transition hover:bg-brand-soft hover:text-brand"
            >
              Explore jobs
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
