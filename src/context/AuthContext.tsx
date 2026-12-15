"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useCallback,
  ReactNode,
} from "react";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import { clearUserSwrCache } from "@/lib/swr/user";
import { parseExperienceYears } from "@/lib/validation/profile";

export type WorkExperience = {
  employment_type?: string | null;
  id: string;
  role: string;
  company: string;
  company_url?: string | null;
  start_date: string; // YYYY-MM
  end_date?: string | null; // YYYY-MM
  is_current: boolean;
  description?: string | null;
};

export type CandidateProject = {
  id: string;
  title: string;
  category: string;
  role: string;
  year: string;
  thumbnail_url?: string | null;
  description: string;
  impact?: string | null;
  tags: string[];
  demo_url?: string | null;
  is_featured?: boolean;
};

export type CandidateEducation = {
  id: string;
  degree: string;
  institution: string;
  field_of_study?: string | null;
  start_year: string;
  end_year?: string | null;
  is_current: boolean;
  grade?: string | null;
};

import {
  resolveProfileVisibility,
  type ProfileVisibilityMode,
} from "@/lib/validation/visibility";
export { resolveProfileVisibility, type ProfileVisibilityMode };

export type CandidateCustomLink = {
  id: string;
  label: string;
  url: string;
};

export type CandidateProfile = {
  id: string;
  username?: string | null;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  headline: string | null;
  phone: string | null;
  location: string | null;
  expected_salary?: string | null;
  notice_period?: string | null;
  show_immediate_badge?: boolean | null;
  experience_years?: number | null;
  summary: string | null;
  resume_url: string | null;
  resume_name: string | null;
  skills: string[] | null;
  experiences?: WorkExperience[] | null;
  educations?: CandidateEducation[] | null;
  projects?: CandidateProject[] | null;
  categories?: string[] | null;
  target_roles?: string[] | null;
  target_locations?: string[] | null;
  work_modes?: string[] | null;
  linkedin_url: string | null;
  github_url: string | null;
  behance_url?: string | null;
  portfolio_url: string | null;
  custom_links?: CandidateCustomLink[] | null;
  role: string | null;
  is_public?: boolean | null;
  visibility?: ProfileVisibilityMode | null;
  created_at?: string;
  updated_at?: string;
};

export type NavUserHint = {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
};

const NAV_HINT_STORAGE_KEY = "zw_auth_nav_hint";

function readNavHint(userId?: string): NavUserHint | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(NAV_HINT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as NavUserHint | null;
    if (!parsed || typeof parsed.id !== "string") return null;
    if (userId && parsed.id !== userId) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeNavHint(hint: NavUserHint | null) {
  if (typeof window === "undefined") return;
  try {
    if (!hint) {
      window.localStorage.removeItem(NAV_HINT_STORAGE_KEY);
    } else {
      window.localStorage.setItem(NAV_HINT_STORAGE_KEY, JSON.stringify(hint));
    }
  } catch {
    // Ignore storage errors (e.g. private browsing restrictions)
  }
}

function syncAuthAttribute(isAuthenticated: boolean) {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.zwAuth = isAuthenticated ? "in" : "out";
}

type AuthContextType = {
  user: User | null;
  profile: CandidateProfile | null;
  navHint: NavUserHint | null;
  isLoading: boolean;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType>({
  user: null,
  profile: null,
  navHint: null,
  isLoading: true,
  signOut: async () => {},
  refreshProfile: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<CandidateProfile | null>(null);
  const [navHint, setNavHint] = useState<NavUserHint | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const activeFetchUserIdRef = useRef<string | null>(null);

  // Stable profile fetcher - no dependencies to prevent re-subscription loops
  const fetchProfile = useCallback(async (userId: string, currentUser?: User | null) => {
    try {
      const supabase = createClient();
      const { data } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .maybeSingle();

      if (data) {
        const profileRecord = data as any;
        const meta = currentUser?.user_metadata || {};
        const nextProfile = {
          ...profileRecord,
          username:
            profileRecord.username ||
            (typeof meta.username === "string" ? meta.username : null),
          expected_salary:
            profileRecord.expected_salary ||
            (typeof meta.expected_salary === "string" ? meta.expected_salary : null),
          notice_period:
            profileRecord.notice_period ||
            (typeof meta.notice_period === "string" ? meta.notice_period : null),
          show_immediate_badge:
            typeof profileRecord.show_immediate_badge === "boolean"
              ? profileRecord.show_immediate_badge
              : typeof meta.show_immediate_badge === "boolean"
                ? meta.show_immediate_badge
                : true,
          experience_years:
            parseExperienceYears(profileRecord.experience_years) ??
            parseExperienceYears(meta.experience_years),
          resume_url: profileRecord.resume_url || meta.resume_url || null,
          resume_name: profileRecord.resume_name || meta.resume_name || null,
          categories:
            Array.isArray(profileRecord.categories) && profileRecord.categories.length > 0
              ? profileRecord.categories
              : Array.isArray(meta.categories)
                ? meta.categories
                : [],
          target_roles:
            profileRecord.target_roles && profileRecord.target_roles.length > 0
              ? profileRecord.target_roles
              : meta.target_roles || [],
          target_locations:
            profileRecord.target_locations && profileRecord.target_locations.length > 0
              ? profileRecord.target_locations
              : meta.target_locations || [],
          work_modes:
            profileRecord.work_modes && profileRecord.work_modes.length > 0
              ? profileRecord.work_modes
              : meta.work_modes || [],
          experiences:
            Array.isArray(profileRecord.experiences) && profileRecord.experiences.length > 0
              ? profileRecord.experiences
              : Array.isArray(meta.experiences)
                ? meta.experiences
                : [],
          educations:
            Array.isArray(profileRecord.educations) && profileRecord.educations.length > 0
              ? profileRecord.educations
              : Array.isArray(meta.educations)
                ? meta.educations
                : [],
          projects:
            Array.isArray(profileRecord.projects) && profileRecord.projects.length > 0
              ? profileRecord.projects
              : Array.isArray(meta.projects)
                ? meta.projects
                : [],
          behance_url:
            typeof profileRecord.behance_url === "string" && profileRecord.behance_url
              ? profileRecord.behance_url
              : typeof meta.behance_url === "string"
                ? meta.behance_url
                : null,
          custom_links:
            Array.isArray(profileRecord.custom_links) && profileRecord.custom_links.length > 0
              ? profileRecord.custom_links
              : Array.isArray(meta.custom_links)
                ? meta.custom_links
                : [],
          is_public:
            typeof profileRecord.is_public === "boolean"
              ? profileRecord.is_public
              : typeof meta.is_public === "boolean"
                ? meta.is_public
                : true,
          visibility: resolveProfileVisibility(
            profileRecord.visibility ?? meta.visibility,
            typeof profileRecord.is_public === "boolean"
              ? profileRecord.is_public
              : meta.is_public
          ),
        } as CandidateProfile;
        setProfile(nextProfile);

        const nextHint: NavUserHint = {
          id: userId,
          full_name: nextProfile.full_name || meta.full_name || meta.name || null,
          avatar_url: nextProfile.avatar_url || meta.avatar_url || meta.picture || null,
        };
        setNavHint(nextHint);
        writeNavHint(nextHint);
      } else if (currentUser) {
        // Fallback profile generated from user metadata
        const meta = currentUser.user_metadata || {};
        const fallbackProfile: CandidateProfile = {
          id: currentUser.id,
          username: typeof meta.username === "string" ? meta.username : null,
          email: currentUser.email || "",
          full_name:
            currentUser.user_metadata?.full_name ||
            currentUser.user_metadata?.name ||
            currentUser.email?.split("@")[0] ||
            "Candidate",
          avatar_url:
            currentUser.user_metadata?.avatar_url ||
            currentUser.user_metadata?.picture ||
            null,
          headline: null,
          phone: null,
          location: null,
          expected_salary:
            typeof meta.expected_salary === "string" ? meta.expected_salary : null,
          notice_period:
            typeof meta.notice_period === "string" ? meta.notice_period : null,
          show_immediate_badge:
            typeof meta.show_immediate_badge === "boolean"
              ? meta.show_immediate_badge
              : true,
          experience_years: parseExperienceYears(meta.experience_years),
          summary: null,
          resume_url: meta.resume_url || null,
          resume_name: meta.resume_name || null,
          skills: [],
          experiences: Array.isArray(meta.experiences) ? meta.experiences : [],
          educations: Array.isArray(meta.educations) ? meta.educations : [],
          projects: Array.isArray(meta.projects) ? meta.projects : [],
          categories: Array.isArray(meta.categories) ? meta.categories : [],
          target_roles: meta.target_roles || [],
          target_locations: meta.target_locations || [],
          work_modes: meta.work_modes || [],
          linkedin_url: null,
          github_url: null,
          behance_url:
            typeof meta.behance_url === "string" ? meta.behance_url : null,
          portfolio_url: null,
          custom_links: Array.isArray(meta.custom_links) ? meta.custom_links : [],
          role: "candidate",
          is_public:
            typeof meta.is_public === "boolean" ? meta.is_public : true,
          visibility: resolveProfileVisibility(meta.visibility, meta.is_public),
        };
        setProfile(fallbackProfile);

        const nextHint: NavUserHint = {
          id: currentUser.id,
          full_name: fallbackProfile.full_name,
          avatar_url: fallbackProfile.avatar_url,
        };
        setNavHint(nextHint);
        writeNavHint(nextHint);
      }
    } catch (err) {
      console.warn("Could not fetch user profile:", err);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    const supabase = createClient();

    const hydrateUserSession = (sessionUser: User) => {
      syncAuthAttribute(true);
      setUser(sessionUser);
      const cached = readNavHint(sessionUser.id);
      if (cached) {
        setNavHint(cached);
      }
      if (activeFetchUserIdRef.current !== sessionUser.id) {
        activeFetchUserIdRef.current = sessionUser.id;
        fetchProfile(sessionUser.id, sessionUser);
      }
    };

    // 1. Initial check using getSession
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!isMounted) return;
      const initialUser = session?.user ?? null;
      if (initialUser) {
        hydrateUserSession(initialUser);
      } else {
        syncAuthAttribute(false);
        setNavHint(null);
        writeNavHint(null);
      }
      setIsLoading(false);
    });

    // 2. Listen to auth state transitions
    const { data: authListener } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (!isMounted) return;

        if (event === "SIGNED_OUT") {
          activeFetchUserIdRef.current = null;
          syncAuthAttribute(false);
          setUser(null);
          setProfile(null);
          setNavHint(null);
          writeNavHint(null);
          void clearUserSwrCache();
          setIsLoading(false);
          return;
        }

        if (session?.user) {
          if (event === "SIGNED_IN" || event === "USER_UPDATED") {
            activeFetchUserIdRef.current = null;
          }
          hydrateUserSession(session.user);
          setIsLoading(false);
        } else if (event === "INITIAL_SESSION" && !session) {
          // If no initial session, mark loading as finished
          syncAuthAttribute(false);
          setNavHint(null);
          writeNavHint(null);
          setIsLoading(false);
        }
      }
    );

    return () => {
      isMounted = false;
      authListener.subscription.unsubscribe();
    };
  }, [fetchProfile]);

  const signOut = useCallback(async () => {
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      activeFetchUserIdRef.current = null;
      syncAuthAttribute(false);
      setUser(null);
      setProfile(null);
      setNavHint(null);
      writeNavHint(null);
      await clearUserSwrCache();
      window.location.reload();
    } catch (err) {
      console.error("Sign out error:", err);
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    try {
      const supabase = createClient();
      const {
        data: { user: freshUser },
      } = await supabase.auth.getUser();
      if (freshUser) {
        setUser(freshUser);
        await fetchProfile(freshUser.id, freshUser);
      } else if (user?.id) {
        await fetchProfile(user.id, user);
      }
    } catch {
      if (user?.id) {
        await fetchProfile(user.id, user);
      }
    }
  }, [user, fetchProfile]);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        navHint,
        isLoading,
        signOut,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
