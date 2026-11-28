import { NextRequest, NextResponse } from "next/server";
import { createServerAuthClient, getServiceSupabase } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const RESUMES_BUCKET = "resumes";
const MAX_FILE_SIZE_BYTES = 1 * 1024 * 1024; // 1 MB strict limit

/**
 * Ensures the resumes bucket exists and is public.
 */
async function ensureResumesBucket(serviceSupabase: any) {
  try {
    const { data: bucket, error } = await serviceSupabase.storage.getBucket(RESUMES_BUCKET);
    if (!bucket || error) {
      await serviceSupabase.storage.createBucket(RESUMES_BUCKET, {
        public: true,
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

    // Upload to Supabase Storage
    const { error: uploadError } = await serviceSupabase.storage
      .from(RESUMES_BUCKET)
      .upload(storagePath, buffer, {
        contentType: "application/pdf",
        upsert: true,
        cacheControl: "3600",
      });

    if (uploadError) {
      console.error("Resume storage upload error:", uploadError);
      return NextResponse.json(
        { error: uploadError.message || "Failed to store resume in cloud storage." },
        { status: 500 }
      );
    }

    // Get public URL with timestamp query to bust browser cache
    const { data: publicData } = serviceSupabase.storage
      .from(RESUMES_BUCKET)
      .getPublicUrl(storagePath);

    const publicUrl = `${publicData.publicUrl}?t=${Date.now()}`;

    // Update public.profiles
    const { error: profileError } = await serviceSupabase
      .from("profiles")
      .update({
        resume_url: publicUrl,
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
          resume_url: publicUrl,
          resume_name: cleanFileName,
        },
      });
    } catch (metaErr) {
      console.warn("Could not sync resume to user metadata:", metaErr);
    }

    return NextResponse.json({
      success: true,
      resumeUrl: publicUrl,
      resumeName: cleanFileName,
    });
  } catch (err: unknown) {
    console.error("Resume upload error:", err);
    const message = err instanceof Error ? err.message : "Internal error uploading resume";
    return NextResponse.json({ error: message }, { status: 500 });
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
    console.error("Resume removal error:", err);
    const message = err instanceof Error ? err.message : "Internal error removing resume";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
