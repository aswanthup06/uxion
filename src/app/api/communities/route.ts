import { NextRequest, NextResponse } from "next/server";
import { getCachedCommunityData } from "@/lib/supabase/communities";
import { matchGroupsForCandidate } from "@/lib/community/constants";

export async function GET(req: NextRequest) {
  try {
    const data = await getCachedCommunityData();

    const categoriesParam = req.nextUrl.searchParams.get("categories") || "";
    const locationsParam = req.nextUrl.searchParams.get("locations") || "";
    const workModesParam = req.nextUrl.searchParams.get("workModes") || "";

    const categoriesFilter = categoriesParam
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const locationsFilter = locationsParam
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const workModesFilter = workModesParam
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const recommended =
      categoriesFilter.length > 0
        ? matchGroupsForCandidate(
            {
              categories: categoriesFilter,
              targetLocations: locationsFilter,
              workModes: workModesFilter,
            },
            data.groups,
            4,
          )
        : [];

    return NextResponse.json({
      settings: data.settings,
      categories: data.categories,
      recommended,
      fromDatabase: data.fromDatabase,
    });
  } catch (err) {
    console.error("GET /api/communities failed:", err);
    return NextResponse.json(
      { error: "Failed to load communities" },
      { status: 500 },
    );
  }
}
