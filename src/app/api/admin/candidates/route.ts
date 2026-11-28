import { NextRequest, NextResponse } from "next/server";
import { getServiceSupabase } from "@/lib/supabase/server";
import { isAuthorizedAdminRequest } from "@/lib/auth/admin";

export async function GET(req: NextRequest) {
  const isAuthorized = await isAuthorizedAdminRequest(req);
  if (!isAuthorized) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const supabase = getServiceSupabase();
    const { data: candidates, error } = await supabase
      .from("profiles")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      // If table does not exist yet in dev, return empty array gracefully
      if (error.code === "42P01" || error.message.includes("does not exist")) {
        return NextResponse.json({ candidates: [] }, { status: 200 });
      }
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    let enrichedCandidates = candidates || [];
    try {
      const missingAvatar = enrichedCandidates.some((c) => !c.avatar_url);
      if (missingAvatar) {
        const { data: authData } = await supabase.auth.admin.listUsers({ perPage: 1000 });
        if (authData?.users?.length) {
          const userMap = new Map(authData.users.map((u) => [u.id, u]));
          enrichedCandidates = enrichedCandidates.map((candidate) => {
            if (!candidate.avatar_url) {
              const authUser = userMap.get(candidate.id);
              const avatar =
                authUser?.user_metadata?.avatar_url ||
                authUser?.user_metadata?.picture ||
                null;
              if (avatar) {
                // Background update so DB is kept in sync
                Promise.resolve(
                  supabase
                    .from("profiles")
                    .update({ avatar_url: avatar })
                    .eq("id", candidate.id)
                ).catch(() => {});
                return { ...candidate, avatar_url: avatar };
              }
            }
            return candidate;
          });
        }
      }
    } catch (enrichErr) {
      console.warn("Could not enrich candidate avatars from auth:", enrichErr);
    }

    return NextResponse.json({ candidates: enrichedCandidates }, { status: 200 });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Internal Server Error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
