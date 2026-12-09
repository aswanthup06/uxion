import { NextRequest, NextResponse } from "next/server";
import { getServiceSupabase } from "@/lib/supabase/server";
import { serverErrorResponse } from "@/lib/api/error-response";
import {
  getAuthenticatedApiUser,
  getCandidateViewerAccess,
  getNameInitials,
  isMissingDbObjectError,
  type AccessRequestType,
} from "@/lib/supabase/candidate-requests";
import { mergeProfileRowWithMeta } from "@/lib/supabase/public-candidates";
import { getPublicProfilePath } from "@/lib/validation/username";

export const dynamic = "force-dynamic";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * GET /api/candidates/requests?candidateId=<uuid>
 * Returns the authenticated viewer's request status and any approved details.
 */
export async function GET(req: NextRequest) {
  try {
    const candidateId = req.nextUrl.searchParams.get("candidateId")?.trim() || "";
    if (!UUID_RE.test(candidateId)) {
      return NextResponse.json(
        { error: "Valid candidateId is required." },
        { status: 400 }
      );
    }

    const user = await getAuthenticatedApiUser(req);
    if (!user) {
      return NextResponse.json(
        { error: "Unauthorized. Please sign in to check or send requests." },
        { status: 401 }
      );
    }

    const access = await getCandidateViewerAccess(candidateId, user.id);
    return NextResponse.json(access, { status: 200 });
  } catch (err) {
    return serverErrorResponse(
      "GET /api/candidates/requests",
      err,
      "Failed to check candidate request status."
    );
  }
}

/**
 * POST /api/candidates/requests
 * Sends a free Basic Details or Direct Contact request to a candidate and notifies them.
 */
export async function POST(req: NextRequest) {
  try {
    const user = await getAuthenticatedApiUser(req);
    if (!user) {
      return NextResponse.json(
        { error: "Please sign in to request details from this candidate." },
        { status: 401 }
      );
    }

    const body = await req.json().catch(() => null);
    const candidateId =
      typeof body?.candidateId === "string" ? body.candidateId.trim() : "";
    const requestType = body?.requestType as AccessRequestType | undefined;

    if (!UUID_RE.test(candidateId)) {
      return NextResponse.json(
        { error: "Invalid candidateId." },
        { status: 400 }
      );
    }

    if (requestType !== "basic_request" && requestType !== "contact_request") {
      return NextResponse.json(
        {
          error:
            "Invalid requestType. Expected 'basic_request' or 'contact_request'.",
        },
        { status: 400 }
      );
    }

    if (candidateId === user.id) {
      return NextResponse.json(
        { error: "You cannot send a request to your own profile." },
        { status: 400 }
      );
    }

    const company =
      typeof body?.company === "string" ? body.company.trim().slice(0, 120) : "";
    const role =
      typeof body?.role === "string" ? body.role.trim().slice(0, 120) : "";
    const note =
      typeof body?.note === "string" ? body.note.trim().slice(0, 400) : "";

    const serviceSupabase = getServiceSupabase();

    // Verify target candidate exists and check requester's own profile in parallel
    const [targetProfileRes, targetAuthRes, requesterProfileRes] =
      await Promise.all([
        serviceSupabase
          .from("profiles")
          .select("id, full_name")
          .eq("id", candidateId)
          .maybeSingle(),
        serviceSupabase.auth.admin
          .getUserById(candidateId)
          .catch(() => ({ data: { user: null } })),
        serviceSupabase
          .from("profiles")
          .select("*")
          .eq("id", user.id)
          .maybeSingle(),
      ]);

    if (!targetProfileRes.data && !targetAuthRes.data?.user) {
      return NextResponse.json(
        { error: "Candidate profile not found." },
        { status: 404 }
      );
    }

    // Check existing requests between this pair
    const { data: existingRows, error: existingErr } = await serviceSupabase
      .from("candidate_access_requests")
      .select("id, request_type, status")
      .eq("requester_id", user.id)
      .eq("candidate_id", candidateId);

    if (existingErr) {
      if (isMissingDbObjectError(existingErr)) {
        return NextResponse.json(
          {
            error:
              "Database setup incomplete: please run migration 20261209000003_requests_and_notifications.sql in Supabase.",
          },
          { status: 503 }
        );
      }
      return serverErrorResponse(
        "POST /api/candidates/requests check existing",
        existingErr,
        "Unable to verify existing request."
      );
    }

    const existingList = (existingRows || []) as Array<{
      id: string;
      request_type: string;
      status: string;
    }>;

    const contactRow = existingList.find(
      (r) => r.request_type === "contact_request"
    );
    const sameTypeRow = existingList.find(
      (r) => r.request_type === requestType
    );

    if (contactRow?.status === "approved") {
      return NextResponse.json(
        { error: "Direct Contact is already unlocked on this profile." },
        { status: 409 }
      );
    }

    if (sameTypeRow?.status === "approved") {
      return NextResponse.json(
        { error: "This request has already been approved." },
        { status: 409 }
      );
    }

    if (sameTypeRow?.status === "pending") {
      return NextResponse.json(
        { error: "Request already sent and waiting for candidate approval." },
        { status: 409 }
      );
    }

    const requesterProfile = mergeProfileRowWithMeta(
      (requesterProfileRes.data as Record<string, unknown> | null) || null,
      user
    );
    const requesterName =
      requesterProfile?.full_name?.trim() ||
      (typeof user.user_metadata?.full_name === "string"
        ? user.user_metadata.full_name
        : "") ||
      user.email?.split("@")[0] ||
      "Zenoway Member";

    const requesterHeadline =
      role || requesterProfile?.headline || "Hiring on Zenoway";
    const requesterCompany = company || "Zenoway Network";
    const requesterPath = getPublicProfilePath({
      id: user.id,
      username: requesterProfile?.username,
    });

    const nowIso = new Date().toISOString();
    const { data: savedReq, error: upsertErr } = await serviceSupabase
      .from("candidate_access_requests")
      .upsert(
        {
          requester_id: user.id,
          candidate_id: candidateId,
          request_type: requestType,
          status: "pending",
          requester_name: requesterName,
          requester_company: company || null,
          requester_role: role || null,
          requester_note: note || null,
          responded_at: null,
          updated_at: nowIso,
        },
        { onConflict: "requester_id,candidate_id,request_type" }
      )
      .select("id")
      .single();

    if (upsertErr || !savedReq?.id) {
      return serverErrorResponse(
        "POST /api/candidates/requests upsert",
        upsertErr,
        "Unable to send request."
      );
    }

    const isContact = requestType === "contact_request";
    const senderContext = [requesterName, company ? `@ ${company}` : ""]
      .filter(Boolean)
      .join(" ");
    const roleContext = role ? ` for ${role}` : "";

    const title = isContact
      ? "Direct Contact Request"
      : "Salary & Notice Period Request";
    const message = isContact
      ? `${senderContext} requested to connect and view your direct phone, personal email, ATS resume PDF, and hiring expectations${roleContext}.`
      : `${senderContext} requested to view your expected CTC and notice period${roleContext}.`;

    const { error: notifErr } = await serviceSupabase
      .from("notifications")
      .insert({
        user_id: candidateId,
        actor_id: user.id,
        request_id: savedReq.id,
        category: "opportunity",
        type: requestType,
        title,
        message,
        metadata: {
          note: note || null,
          actor: {
            id: user.id,
            name: requesterName,
            avatarUrl: requesterProfile?.avatar_url || null,
            initials: getNameInitials(requesterName),
            headline: requesterHeadline,
            company: requesterCompany,
            location: requesterProfile?.location || "Remote / India",
            profilePath: requesterPath,
          },
        },
        is_read: false,
      });

    if (notifErr && !isMissingDbObjectError(notifErr)) {
      console.warn("Could not create inbound request notification:", notifErr);
    }

    const updatedAccess = await getCandidateViewerAccess(candidateId, user.id);

    return NextResponse.json(
      {
        success: true,
        requestId: savedReq.id,
        access: updatedAccess,
      },
      { status: 200 }
    );
  } catch (err) {
    return serverErrorResponse(
      "POST /api/candidates/requests",
      err,
      "Failed to submit request."
    );
  }
}
