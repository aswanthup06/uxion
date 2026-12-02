import { NextRequest, NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { createServerAuthClient, getServiceSupabase, isSupabaseConfigured } from "@/lib/supabase/server";
import { mapDbJobToJob } from "@/lib/supabase/jobs";
import type { DbJob } from "@/lib/supabase/types";
import { serverErrorResponse } from "@/lib/api/error-response";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    if (!isSupabaseConfigured()) {
      return NextResponse.json({ jobs: [] }, { status: 200 });
    }

    const authClient = await createServerAuthClient();
    const {
      data: { user },
      error: authError,
    } = await authClient.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Please sign in to view your posted jobs." },
        { status: 401 }
      );
    }

    const supabase = getServiceSupabase();
    const { data, error } = await supabase
      .from("jobs")
      .select("*")
      .eq("user_id", user.id)
      .order("posted_date", { ascending: false });

    if (error) {
      return serverErrorResponse(
        "GET /api/jobs/my-posts",
        error,
        "Unable to load your posted jobs right now. Please try again."
      );
    }

    const jobs = ((data || []) as DbJob[]).map(mapDbJobToJob);
    return NextResponse.json(
      { jobs },
      {
        status: 200,
        headers: { "Cache-Control": "no-store, max-age=0" },
      }
    );
  } catch (err) {
    return serverErrorResponse(
      "GET /api/jobs/my-posts",
      err,
      "Unable to load your posted jobs right now. Please try again."
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        { error: "Database is not configured." },
        { status: 503 }
      );
    }

    const authClient = await createServerAuthClient();
    const {
      data: { user },
      error: authError,
    } = await authClient.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Please sign in to delete a job posting." },
        { status: 401 }
      );
    }

    const body = await req.json().catch(() => null);
    const id = typeof body?.id === "string" ? body.id.trim() : "";

    if (!id) {
      return NextResponse.json(
        { error: "Job ID is required." },
        { status: 400 }
      );
    }

    const supabase = getServiceSupabase();

    // Verify ownership before deleting
    const { data: existing, error: lookupError } = await supabase
      .from("jobs")
      .select("id")
      .eq("id", id)
      .eq("user_id", user.id)
      .maybeSingle();

    if (lookupError) {
      return serverErrorResponse(
        "DELETE /api/jobs/my-posts (lookup)",
        lookupError,
        "Unable to delete this job right now. Please try again."
      );
    }

    if (!existing) {
      return NextResponse.json(
        { error: "Job not found or you do not have permission to delete it." },
        { status: 404 }
      );
    }

    const { error: deleteError } = await supabase
      .from("jobs")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (deleteError) {
      return serverErrorResponse(
        "DELETE /api/jobs/my-posts (delete)",
        deleteError,
        "Unable to delete this job right now. Please try again."
      );
    }

    try {
      revalidateTag("jobs", { expire: 0 });
      revalidateTag(`job-${id}`, { expire: 0 });
      revalidatePath("/jobs");
      revalidatePath("/");
      revalidatePath(`/jobs/${id}`);
      revalidatePath("/jobs/[id]", "page");
      revalidatePath("/sitemap.xml");
    } catch (revalErr) {
      console.warn("Cache revalidation warning after user job delete:", revalErr);
    }

    return NextResponse.json(
      { success: true, message: "Job deleted successfully." },
      { status: 200 }
    );
  } catch (err) {
    return serverErrorResponse(
      "DELETE /api/jobs/my-posts",
      err,
      "Unable to delete this job right now. Please try again."
    );
  }
}
