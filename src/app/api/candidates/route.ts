import { NextResponse } from "next/server";
import { getPublicDirectoryTalents } from "@/lib/supabase/public-candidates";

export async function GET() {
  try {
    const talents = await getPublicDirectoryTalents();
    return NextResponse.json(
      { talents },
      {
        headers: {
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120",
        },
      }
    );
  } catch (err) {
    console.error("Failed to fetch public candidates:", err);
    return NextResponse.json(
      { error: "Failed to load talents" },
      { status: 500 }
    );
  }
}
