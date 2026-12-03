import { redirect, notFound } from "next/navigation";
import type { Metadata } from "next";
import { getServiceSupabase } from "@/lib/supabase/server";
import type { CandidateProfile } from "@/context/AuthContext";
import CandidatePublicClient from "./CandidatePublicClient";

/**
 * FEATURE FLAG: Set to `true` whenever you are ready to make public candidate
 * profiles active and accessible to visitors and recruiters.
 * When `false`, all direct visits automatically redirect to the homepage.
 */
const ENABLE_PUBLIC_CANDIDATE_PROFILES = false;

interface CandidatePageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({
  params,
}: CandidatePageProps): Promise<Metadata> {
  if (!ENABLE_PUBLIC_CANDIDATE_PROFILES) {
    return {
      title: "Zenoway | Design & Tech Jobs",
      robots: { index: false, follow: false },
    };
  }

  const { id } = await params;
  const supabase = getServiceSupabase();
  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, headline")
    .eq("id", id)
    .maybeSingle();

  if (!profile) {
    return {
      title: "Candidate Profile | Zenoway",
    };
  }

  const name = profile.full_name || "Candidate";
  const title = profile.headline ? `${name} — ${profile.headline}` : `${name} — Candidate Profile`;

  return {
    title: `${title} | Zenoway`,
    description: `View ${name}'s verified design and development credentials, portfolio, and resume on Zenoway.`,
  };
}

export default async function CandidatePublicProfilePage({
  params,
}: CandidatePageProps) {
  // Candidate profiles are currently paused; redirect safely to home
  if (!ENABLE_PUBLIC_CANDIDATE_PROFILES) {
    redirect("/");
  }

  const { id } = await params;

  const supabase = getServiceSupabase();
  let { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (!profile) {
    try {
      const { data: authUser } = await supabase.auth.admin.getUserById(id);
      if (authUser?.user) {
        const u = authUser.user;
        profile = {
          id: u.id,
          email: u.email || "",
          full_name:
            u.user_metadata?.full_name ||
            u.user_metadata?.name ||
            u.email?.split("@")[0] ||
            "Candidate",
          avatar_url:
            u.user_metadata?.avatar_url ||
            u.user_metadata?.picture ||
            null,
          headline: null,
          phone: null,
          location: null,
          summary: null,
          resume_url: null,
          resume_name: null,
          skills: [],
          linkedin_url: null,
          github_url: null,
          portfolio_url: null,
          role: "candidate",
        };
      }
    } catch {
      // ignore
    }
  } else if (!profile.avatar_url) {
    try {
      const { data: authUser } = await supabase.auth.admin.getUserById(id);
      if (authUser?.user) {
        profile.avatar_url =
          authUser.user.user_metadata?.avatar_url ||
          authUser.user.user_metadata?.picture ||
          null;
      }
    } catch {
      // ignore
    }
  }

  if (!profile) {
    notFound();
  }

  return <CandidatePublicClient candidate={profile as CandidateProfile} />;
}
