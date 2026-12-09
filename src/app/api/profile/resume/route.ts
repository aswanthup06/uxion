import { NextRequest, NextResponse } from "next/server";
import { createServerAuthClient, getServiceSupabase } from "@/lib/supabase/server";
import { isAuthorizedAdminRequest } from "@/lib/auth/admin";
import { serverErrorResponse } from "@/lib/api/error-response";

export const dynamic = "force-dynamic";

const RESUMES_BUCKET = "resumes";
const MAX_FILE_SIZE_BYTES = 1 * 1024 * 1024; // 1 MB strict limit
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Ensures the resumes bucket exists and remains private.
 */
async function ensureResumesBucket(serviceSupabase: ReturnType<typeof getServiceSupabase>) {
  try {
    const { data: bucket, error } = await serviceSupabase.storage.getBucket(RESUMES_BUCKET);
    if (!bucket || error) {
      await serviceSupabase.storage.createBucket(RESUMES_BUCKET, {
        public: false,
        fileSizeLimit: MAX_FILE_SIZE_BYTES,
        allowedMimeTypes: ["application/pdf"],
      });
    }
  } catch (err) {
    console.warn("Could not check/create resumes bucket:", err);
  }
}

/**
 * Helper to authenticate user from session cookie or Bearer header
 */
async function getAuthenticatedUser(req: NextRequest) {
  try {
    const authSupabase = await createServerAuthClient();
    const { data, error } = await authSupabase.auth.getUser();
    if (!error && data?.user) return data.user;
  } catch {
    // try header
  }

  const authHeader = req.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    const token = authHeader.substring(7);
    const serviceSupabase = getServiceSupabase();
    const { data, error } = await serviceSupabase.auth.getUser(token);
    if (!error && data?.user) return data.user;
  }

  return null;
}

/**
 * GET /api/profile/resume
 * Issues a short-lived signed URL for:
 *  - the authenticated candidate's own resume,
 *  - an approved contact-request viewer via `?candidateId=`, or
 *  - an authorized admin via `?userId=`.
 */
export async function GET(req: NextRequest) {
  try {
    const requestedUserId = req.nextUrl.searchParams.get("userId")?.trim() || null;
    const requestedCandidateId =
      req.nextUrl.searchParams.get("candidateId")?.trim() || null;
    const isDownload = req.nextUrl.searchParams.get("download") === "1";

    let targetUserId: string | null = null;
    const isAdmin = await isAuthorizedAdminRequest(req);
    const serviceSupabase = getServiceSupabase();

    if (isAdmin && (requestedUserId || requestedCandidateId)) {
      const adminTarget = requestedUserId || requestedCandidateId!;
      if (!UUID_RE.test(adminTarget)) {
        return NextResponse.json({ error: "Invalid userId parameter." }, { status: 400 });
      }
      targetUserId = adminTarget;
    } else {
      const user = await getAuthenticatedUser(req);
      if (!user) {
        return NextResponse.json(
          { error: "Unauthorized. Please sign in to view this resume." },
          { status: 401 }
        );
      }
      if (requestedUserId && requestedUserId !== user.id) {
        return NextResponse.json(
          { error: "Forbidden. You may only access your own resume." },
          { status: 403 }
        );
      }

      if (requestedCandidateId && requestedCandidateId !== user.id) {
        if (!UUID_RE.test(requestedCandidateId)) {
          return NextResponse.json(
            { error: "Invalid candidateId parameter." },
            { status: 400 }
          );
        }

        const { data: approvedReq } = await serviceSupabase
          .from("candidate_access_requests")
          .select("id")
          .eq("requester_id", user.id)
          .eq("candidate_id", requestedCandidateId)
          .eq("request_type", "contact_request")
          .eq("status", "approved")
          .maybeSingle();

        if (!approvedReq) {
          return NextResponse.json(
            {
              error:
                "Forbidden. Candidate approval for Direct Contact is required to download this resume.",
            },
            { status: 403 }
          );
        }
        targetUserId = requestedCandidateId;
      } else {
        targetUserId = user.id;
      }
    }

    const { data: signedData, error: signedError } = await serviceSupabase.storage
      .from(RESUMES_BUCKET)
      .createSignedUrl(
        `${targetUserId}/resume.pdf`,
        60,
        isDownload ? { download: true } : undefined
      );

    if (signedError || !signedData?.signedUrl) {
      return NextResponse.json({ error: "Resume not found." }, { status: 404 });
    }

    const res = NextResponse.redirect(signedData.signedUrl, { status: 307 });
    res.headers.set("Cache-Control", "private, no-store");
    return res;
  } catch (err: unknown) {
    return serverErrorResponse(
      "GET /api/profile/resume",
      err,
      "Unable to retrieve resume right now."
    );
  }
}

/**
 * POST /api/profile/resume
 * Uploads a candidate resume PDF (max 1MB) and links it to candidate profile.
 */
export async function POST(req: NextRequest) {
  try {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      return NextResponse.json(
        { error: "Unauthorized. Please sign in to upload your resume." },
        { status: 401 }
      );
    }

    const formData = await req.formData();
    const file = formData.get("resume") as File | null;

    if (!file) {
      return NextResponse.json(
        { error: "No resume PDF file was provided." },
        { status: 400 }
      );
    }

    // Strict 1MB file size limit check
    if (file.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        {
          error: `File size exceeds the 1 MB limit. Your file is ${(file.size / (1024 * 1024)).toFixed(2)} MB. Please upload a PDF under 1 MB.`,
        },
        { status: 400 }
      );
    }

    // Format & extension validation
    const fileName = file.name || "Resume.pdf";
    const isPdf =
      file.type === "application/pdf" ||
      fileName.toLowerCase().endsWith(".pdf");

    if (!isPdf) {
      return NextResponse.json(
        { error: "Invalid file format. Only PDF files (.pdf) are supported." },
        { status: 400 }
      );
    }

    const serviceSupabase = getServiceSupabase();
    await ensureResumesBucket(serviceSupabase);

    // Sanitize file name for display and storage
    const cleanFileName = fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
    const storagePath = `${user.id}/resume.pdf`;
    const buffer = Buffer.from(await file.arrayBuffer());

    // Verify PDF magic header (%PDF-) to reject spoofed MIME types / extensions
    if (buffer.length < 5 || buffer.subarray(0, 5).toString("ascii") !== "%PDF-") {
      return NextResponse.json(
        { error: "Invalid PDF file content. Please upload a valid PDF document." },
        { status: 400 }
      );
    }

    // Upload to Supabase Storage
    const { error: uploadError } = await serviceSupabase.storage
      .from(RESUMES_BUCKET)
      .upload(storagePath, buffer, {
        contentType: "application/pdf",
        upsert: true,
        cacheControl: "3600",
      });

    if (uploadError) {
      return serverErrorResponse(
        "POST /api/profile/resume (upload)",
        uploadError,
        "Unable to upload your resume right now. Please try again."
      );
    }

    // Store authenticated/signed proxy route rather than a public bucket URL
    const resumeEndpointUrl = `/api/profile/resume?t=${Date.now()}`;

    // Update public.profiles
    const { error: profileError } = await serviceSupabase
      .from("profiles")
      .update({
        resume_url: resumeEndpointUrl,
        resume_name: cleanFileName,
        updated_at: new Date().toISOString(),
      })
      .eq("id", user.id);

    if (profileError) {
      console.warn("Could not update resume in profiles table:", profileError);
    }

    // Sync to user.user_metadata
    try {
      await serviceSupabase.auth.admin.updateUserById(user.id, {
        user_metadata: {
          resume_url: resumeEndpointUrl,
          resume_name: cleanFileName,
        },
      });
    } catch (metaErr) {
      console.warn("Could not sync resume to user metadata:", metaErr);
    }

    return NextResponse.json({
      success: true,
      resumeUrl: resumeEndpointUrl,
      resumeName: cleanFileName,
    });
  } catch (err: unknown) {
    return serverErrorResponse(
      "POST /api/profile/resume",
      err,
      "Unable to upload your resume right now. Please try again."
    );
  }
}

/**
 * DELETE /api/profile/resume
 * Removes the candidate's resume PDF from storage and clears database fields.
 */
export async function DELETE(req: NextRequest) {
  try {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      return NextResponse.json(
        { error: "Unauthorized. Please sign in to remove your resume." },
        { status: 401 }
      );
    }

    const serviceSupabase = getServiceSupabase();

    // 1. Remove file from storage
    try {
      await serviceSupabase.storage
        .from(RESUMES_BUCKET)
        .remove([`${user.id}/resume.pdf`]);
    } catch (storageErr) {
      console.warn("Could not delete resume from storage bucket:", storageErr);
    }

    // 2. Clear from profiles table
    const { error: profileError } = await serviceSupabase
      .from("profiles")
      .update({
        resume_url: null,
        resume_name: null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", user.id);

    if (profileError) {
      console.warn("Could not clear resume in profiles table:", profileError);
    }

    // 3. Clear from user metadata
    try {
      await serviceSupabase.auth.admin.updateUserById(user.id, {
        user_metadata: {
          resume_url: null,
          resume_name: null,
        },
      });
    } catch (metaErr) {
      console.warn("Could not clear resume in user metadata:", metaErr);
    }

    return NextResponse.json({
      success: true,
      message: "Resume removed successfully.",
    });
  } catch (err: unknown) {
    return serverErrorResponse(
      "DELETE /api/profile/resume",
      err,
      "Unable to remove your resume right now. Please try again."
    );
  }
}
