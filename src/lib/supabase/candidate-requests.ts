import type { NextRequest } from "next/server";
import { createServerAuthClient, getServiceSupabase } from "@/lib/supabase/server";
import { mergeProfileRowWithMeta } from "@/lib/supabase/public-candidates";

export type RequestStatus = "locked" | "pending" | "approved" | "declined";
export type AccessRequestType = "basic_request" | "contact_request";

export interface UnlockedCandidateDetails {
  expectedSalary: string | null;
  noticePeriod: string | null;
  phone: string | null;
  email: string | null;
  resumeName: string | null;
  hasResume: boolean;
}

export interface CandidateViewerAccess {
  basicStatus: RequestStatus;
  contactStatus: RequestStatus;
  unlockedDetails: UnlockedCandidateDetails | null;
}

export interface NotificationActorSummary {
  id: string | null;
  name: string;
  avatarUrl: string | null;
  initials: string;
  headline: string;
  company: string;
  location: string;
  profilePath: string | null;
}

export interface LiveNotificationItem {
  id: string;
  category: "opportunity" | "hiring" | "activity";
  type:
    | "basic_request"
    | "contact_request"
    | "basic_approved"
    | "contact_approved"
    | "request_declined"
    | "system";
  requestId: string | null;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
  requestStatus?: "pending" | "approved" | "declined" | null;
  actionRequired: boolean;
  note?: string | null;
  actor: NotificationActorSummary;
  sharedDetails?: {
    candidateId?: string | null;
    expectedSalary?: string | null;
    noticePeriod?: string | null;
    email?: string | null;
    phone?: string | null;
    hasResume?: boolean;
    resumeName?: string | null;
  } | null;
}

export type AuthUserSummary = {
  id: string;
  email?: string;
  user_metadata?: Record<string, unknown>;
};

export async function getAuthenticatedApiUser(
  req?: NextRequest
): Promise<AuthUserSummary | null> {
  try {
    const authSupabase = await createServerAuthClient();
    const { data, error } = await authSupabase.auth.getUser();
    if (!error && data?.user) {
      return data.user as AuthUserSummary;
    }
  } catch {
    // Fallback to Bearer token below
  }

  if (req) {
    const authHeader = req.headers.get("authorization");
    if (authHeader?.startsWith("Bearer ")) {
      const token = authHeader.substring(7);
      const serviceSupabase = getServiceSupabase();
      const { data, error } = await serviceSupabase.auth.getUser(token);
      if (!error && data?.user) {
        return data.user as AuthUserSummary;
      }
    }
  }

  return null;
}

export function isMissingDbObjectError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const record = err as { code?: string; message?: string };
  const code = record.code || "";
  const msg = (record.message || "").toLowerCase();
  return (
    code === "42P01" ||
    code === "PGRST205" ||
    code === "PGRST204" ||
    code === "42703" ||
    msg.includes("does not exist") ||
    msg.includes("schema cache")
  );
}

export function getNameInitials(name: string): string {
  return (
    name
      .split(" ")
      .map((part) => part[0])
      .filter(Boolean)
      .slice(0, 2)
      .join("")
      .toUpperCase() || "Z"
  );
}

/**
 * Resolves the signed-in viewer's request statuses & approved details for a candidate.
 * Never returns private contact/salary details unless the matching request is approved.
 */
export async function getCandidateViewerAccess(
  candidateId: string,
  viewerUserId?: string | null
): Promise<CandidateViewerAccess> {
  const emptyAccess: CandidateViewerAccess = {
    basicStatus: "locked",
    contactStatus: "locked",
    unlockedDetails: null,
  };

  if (!candidateId || !viewerUserId || viewerUserId === candidateId) {
    return emptyAccess;
  }

  try {
    const supabase = getServiceSupabase();
    const { data: rows, error } = await supabase
      .from("candidate_access_requests")
      .select("request_type, status")
      .eq("requester_id", viewerUserId)
      .eq("candidate_id", candidateId);

    if (error || !Array.isArray(rows) || rows.length === 0) {
      return emptyAccess;
    }

    let basicStatus: RequestStatus = "locked";
    let contactStatus: RequestStatus = "locked";

    for (const row of rows as Array<{ request_type: string; status: string }>) {
      const normalizedStatus: RequestStatus =
        row.status === "pending" ||
        row.status === "approved" ||
        row.status === "declined"
          ? row.status
          : "locked";

      if (row.request_type === "basic_request") {
        basicStatus = normalizedStatus;
      } else if (row.request_type === "contact_request") {
        contactStatus = normalizedStatus;
      }
    }

    // Approved Direct Contact automatically unlocks Basic Details too
    if (contactStatus === "approved") {
      basicStatus = "approved";
    }

    if (basicStatus !== "approved" && contactStatus !== "approved") {
      return { basicStatus, contactStatus, unlockedDetails: null };
    }

    const [profileRes, authRes] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", candidateId).maybeSingle(),
      supabase.auth.admin
        .getUserById(candidateId)
        .catch(() => ({ data: { user: null } })),
    ]);

    const merged = mergeProfileRowWithMeta(
      (profileRes.data as Record<string, unknown> | null) || null,
      authRes.data?.user || null
    );

    if (!merged) {
      return { basicStatus, contactStatus, unlockedDetails: null };
    }

    const unlockedDetails: UnlockedCandidateDetails = {
      expectedSalary: merged.expected_salary || null,
      noticePeriod: merged.notice_period || null,
      phone: contactStatus === "approved" ? merged.phone || null : null,
      email: contactStatus === "approved" ? merged.email || null : null,
      resumeName:
        contactStatus === "approved" ? merged.resume_name || "Resume.pdf" : null,
      hasResume:
        contactStatus === "approved" ? Boolean(merged.resume_url) : false,
    };

    return {
      basicStatus,
      contactStatus,
      unlockedDetails,
    };
  } catch (err) {
    if (!isMissingDbObjectError(err)) {
      console.warn("Could not load candidate viewer access:", err);
    }
    return emptyAccess;
  }
}
