import { NextRequest, NextResponse } from "next/server";
import { getServiceSupabase } from "@/lib/supabase/server";
import { serverErrorResponse } from "@/lib/api/error-response";
import {
  getAuthenticatedApiUser,
  getNameInitials,
  isMissingDbObjectError,
} from "@/lib/supabase/candidate-requests";
import { mergeProfileRowWithMeta } from "@/lib/supabase/public-candidates";
import { getPublicProfilePath } from "@/lib/validation/username";

export const dynamic = "force-dynamic";

/**
 * POST /api/notifications/respond
 * Lets a candidate approve or decline an incoming access request and notifies the requester.
 */
export async function POST(req: NextRequest) {
  try {
    const user = await getAuthenticatedApiUser(req);
    if (!user) {
      return NextResponse.json(
        { error: "Unauthorized. Please sign in to respond to requests." },
        { status: 401 }
      );
    }

    const body = await req.json().catch(() => null);
    const requestId =
      typeof body?.requestId === "string" ? body.requestId.trim() : "";
    const action = body?.action;

    if (!requestId || (action !== "approve" && action !== "decline")) {
      return NextResponse.json(
        { error: "Invalid request payload. Expected requestId and action ('approve' | 'decline')." },
        { status: 400 }
      );
    }

    const serviceSupabase = getServiceSupabase();

    const { data: requestRow, error: reqErr } = await serviceSupabase
      .from("candidate_access_requests")
      .select("*")
      .eq("id", requestId)
      .maybeSingle();

    if (reqErr) {
      if (isMissingDbObjectError(reqErr)) {
        return NextResponse.json(
          { error: "Notifications database migration has not been applied yet." },
          { status: 503 }
        );
      }
      return serverErrorResponse(
        "POST /api/notifications/respond fetch",
        reqErr,
        "Unable to load request."
      );
    }

    if (!requestRow) {
      return NextResponse.json({ error: "Request not found." }, { status: 404 });
    }

    if (requestRow.candidate_id !== user.id) {
      return NextResponse.json(
        { error: "Forbidden. Only the recipient candidate can respond." },
        { status: 403 }
      );
    }

    // Load candidate's profile & auth metadata
    const { data: candidateProfileRow } = await serviceSupabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .maybeSingle();

    const candidate = mergeProfileRowWithMeta(
      (candidateProfileRow as Record<string, unknown> | null) || null,
      user
    );

    const candidateName = candidate?.full_name?.trim() || "Candidate";
    const candidatePath = getPublicProfilePath({
      id: user.id,
      username: candidate?.username,
    });

    const candidateActorPayload = {
      id: user.id,
      name: candidateName,
      avatarUrl: candidate?.avatar_url || null,
      initials: getNameInitials(candidateName),
      headline: candidate?.headline || "Candidate on Zenoway",
      company: candidate?.headline || "Zenoway Talent",
      location: candidate?.location || "India",
      profilePath: candidatePath,
    };

    const nowIso = new Date().toISOString();

    if (action === "decline") {
      const { error: declineErr } = await serviceSupabase
        .from("candidate_access_requests")
        .update({
          status: "declined",
          responded_at: nowIso,
          updated_at: nowIso,
        })
        .eq("id", requestId);

      if (declineErr) {
        return serverErrorResponse(
          "POST /api/notifications/respond (decline)",
          declineErr,
          "Failed to decline request."
        );
      }

      const { error: readErr } = await serviceSupabase
        .from("notifications")
        .update({ is_read: true })
        .eq("request_id", requestId)
        .eq("user_id", user.id);

      if (readErr && !isMissingDbObjectError(readErr)) {
        console.warn("Could not mark notification as read on decline:", readErr);
      }

      const { error: notifErr } = await serviceSupabase.from("notifications").insert({
        user_id: requestRow.requester_id,
        actor_id: user.id,
        request_id: requestId,
        category: "hiring",
        type: "request_declined",
        title: "Request Declined",
        message: `${candidateName} declined your request for ${
          requestRow.request_type === "contact_request"
            ? "direct contact details"
            : "hiring expectations"
        }.`,
        metadata: { actor: candidateActorPayload },
        is_read: false,
      });

      if (notifErr && !isMissingDbObjectError(notifErr)) {
        return serverErrorResponse(
          "POST /api/notifications/respond (decline notify)",
          notifErr,
          "Failed to send decline notification."
        );
      }

      return NextResponse.json(
        { success: true, status: "declined" },
        { status: 200 }
      );
    }

    // action === "approve"
    const isContact = requestRow.request_type === "contact_request";
    const inputSalary =
      typeof body?.expectedSalary === "string"
        ? body.expectedSalary.trim().slice(0, 120)
        : "";
    const inputNotice =
      typeof body?.noticePeriod === "string"
        ? body.noticePeriod.trim().slice(0, 80)
        : "";
    const inputPhone =
      typeof body?.phone === "string"
        ? body.phone.trim().slice(0, 30)
        : "";

    const finalExpectedSalary =
      inputSalary || candidate?.expected_salary?.trim() || "";
    const finalNoticePeriod =
      inputNotice || candidate?.notice_period?.trim() || "";
    const finalPhone = inputPhone || candidate?.phone?.trim() || "";
    const missingPhone = isContact && !finalPhone;
    const hasResume = Boolean(candidate?.resume_url?.trim());
    const missingResume = isContact && !hasResume;

    if (!finalExpectedSalary || !finalNoticePeriod || missingPhone || missingResume) {
      return NextResponse.json(
        {
          code: "MISSING_HIRING_DETAILS",
          error: isContact
            ? "Please fill your Expected CTC, Notice Period, Phone Number, and upload your Resume PDF before sharing contact details."
            : "Please fill your Expected CTC and Notice Period before sharing details.",
          missingExpectedSalary: !finalExpectedSalary,
          missingNoticePeriod: !finalNoticePeriod,
          missingPhone,
          missingResume,
          expectedSalary: finalExpectedSalary,
          noticePeriod: finalNoticePeriod,
          phone: finalPhone,
          hasResume,
        },
        { status: 422 }
      );
    }

    // If user provided salary/notice/phone inline during approval, save back to Profile Basics
    if (inputSalary || inputNotice || (isContact && inputPhone)) {
      const profileUpdatePayload: Record<string, unknown> = {
        id: user.id,
        email: candidate?.email || user.email || "",
        expected_salary: finalExpectedSalary,
        notice_period: finalNoticePeriod,
        updated_at: nowIso,
      };
      const metadataUpdatePayload: Record<string, unknown> = {
        ...(user.user_metadata || {}),
        expected_salary: finalExpectedSalary,
        notice_period: finalNoticePeriod,
      };
      if (isContact && finalPhone) {
        profileUpdatePayload.phone = finalPhone;
        metadataUpdatePayload.phone = finalPhone;
      }

      const { error: profUpdateErr } = await serviceSupabase
        .from("profiles")
        .upsert(profileUpdatePayload, { onConflict: "id" });

      if (profUpdateErr && !isMissingDbObjectError(profUpdateErr)) {
        console.warn("Could not save expected salary/notice/phone to profiles:", profUpdateErr);
      }

      await serviceSupabase.auth.admin.updateUserById(user.id, {
        user_metadata: metadataUpdatePayload,
      });
    }

    // Approve request row
    const { error: approveErr } = await serviceSupabase
      .from("candidate_access_requests")
      .update({
        status: "approved",
        responded_at: nowIso,
        updated_at: nowIso,
      })
      .eq("id", requestId);

    if (approveErr) {
      return serverErrorResponse(
        "POST /api/notifications/respond (approve)",
        approveErr,
        "Failed to approve request."
      );
    }

    // Direct Contact approval also auto-unlocks any pending Basic Details request for the same requester
    if (requestRow.request_type === "contact_request") {
      const { error: basicApproveErr } = await serviceSupabase
        .from("candidate_access_requests")
        .update({
          status: "approved",
          responded_at: nowIso,
          updated_at: nowIso,
        })
        .eq("requester_id", requestRow.requester_id)
        .eq("candidate_id", user.id)
        .eq("request_type", "basic_request");

      if (basicApproveErr) {
        return serverErrorResponse(
          "POST /api/notifications/respond (approve basic)",
          basicApproveErr,
          "Failed to approve related basic request."
        );
      }

      const { error: readErr } = await serviceSupabase
        .from("notifications")
        .update({ is_read: true })
        .eq("user_id", user.id)
        .eq("actor_id", requestRow.requester_id)
        .in("type", ["basic_request", "contact_request"]);

      if (readErr && !isMissingDbObjectError(readErr)) {
        console.warn("Could not mark notifications as read on approve:", readErr);
      }
    } else {
      const { error: readErr } = await serviceSupabase
        .from("notifications")
        .update({ is_read: true })
        .eq("request_id", requestId)
        .eq("user_id", user.id);

      if (readErr && !isMissingDbObjectError(readErr)) {
        console.warn("Could not mark notification as read on approve:", readErr);
      }
    }

    const candidateEmail = candidate?.email || user.email || "";
    const candidatePhone = finalPhone || null;

    const summaryParts = [
      `Expected CTC: ${finalExpectedSalary}`,
      `Notice: ${finalNoticePeriod}`,
    ];
    if (isContact) {
      if (candidatePhone) summaryParts.push(`Phone: ${candidatePhone}`);
      if (candidateEmail) summaryParts.push(`Email: ${candidateEmail}`);
    }

    const { error: notifErr } = await serviceSupabase.from("notifications").insert({
      user_id: requestRow.requester_id,
      actor_id: user.id,
      request_id: requestId,
      category: "hiring",
      type: isContact ? "contact_approved" : "basic_approved",
      title: isContact
        ? "Candidate Contact & Resume Unlocked!"
        : "Hiring Expectations Shared!",
      message: `${candidateName} approved your request! ${summaryParts.join(" · ")}${
        isContact && hasResume ? " · Resume PDF download is now active." : ""
      }`,
      metadata: {
        actor: candidateActorPayload,
        sharedDetails: {
          candidateId: user.id,
          expectedSalary: finalExpectedSalary,
          noticePeriod: finalNoticePeriod,
          email: isContact ? candidateEmail : null,
          phone: isContact ? candidatePhone : null,
          hasResume: isContact ? hasResume : false,
          resumeName: isContact ? candidate?.resume_name || "Resume.pdf" : null,
        },
      },
      is_read: false,
    });

    if (notifErr && !isMissingDbObjectError(notifErr)) {
      return serverErrorResponse(
        "POST /api/notifications/respond (approve notify)",
        notifErr,
        "Failed to send approval notification."
      );
    }

    return NextResponse.json(
      { success: true, status: "approved" },
      { status: 200 }
    );
  } catch (err) {
    return serverErrorResponse(
      "POST /api/notifications/respond",
      err,
      "Failed to process response."
    );
  }
}
