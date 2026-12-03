import { NextResponse } from "next/server";
import { createServerAuthClient, getServiceSupabase } from "@/lib/supabase/server";
import { serverErrorResponse } from "@/lib/api/error-response";

export const dynamic = "force-dynamic";

export async function DELETE() {
  try {
    // 1. Authenticate user from session cookies
    const supabase = await createServerAuthClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Unauthorized. Please sign in to delete your account." },
        { status: 401 }
      );
    }

    const userId = user.id;
    const serviceSupabase = getServiceSupabase();

    // 1b. Clean up storage objects (best-effort; do not block account deletion if absent)
    await Promise.allSettled([
      serviceSupabase.storage.from("avatars").remove([`${userId}.webp`]),
      serviceSupabase.storage.from("resumes").remove([`${userId}/resume.pdf`]),
    ]);

    // 2. Delete candidate profile data
    const { error: profileDeleteError } = await serviceSupabase
      .from("profiles")
      .delete()
      .eq("id", userId);

    if (profileDeleteError) {
      console.error("Error deleting candidate profile row:", profileDeleteError);
    }

    // 3. Delete user from auth.users via service role
    const { error: authDeleteError } = await serviceSupabase.auth.admin.deleteUser(
      userId
    );

    if (authDeleteError) {
      return serverErrorResponse(
        "DELETE /api/auth/delete-account (auth.admin.deleteUser)",
        authDeleteError,
        "Unable to delete your account right now. Please try again."
      );
    }

    // 4. Invalidate session
    await supabase.auth.signOut();

    const response = NextResponse.json({
      success: true,
      message: "Account and profile data deleted successfully.",
    });

    // Expire common Supabase cookies on response
    response.cookies.set("sb-access-token", "", { maxAge: 0, path: "/" });
    response.cookies.set("sb-refresh-token", "", { maxAge: 0, path: "/" });

    return response;
  } catch (error: unknown) {
    return serverErrorResponse(
      "DELETE /api/auth/delete-account",
      error,
      "Unable to delete your account right now. Please try again."
    );
  }
}

