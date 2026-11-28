// src/app/api/referral/balance/route.ts
// Fast endpoint to fetch candidate's available referral balance in rupees

import { NextResponse } from "next/server";
import { createServerAuthClient } from "@/lib/supabase/server";
import { getPartnerBalancePaise } from "@/lib/referral/referral-service";

export async function GET() {
  try {
    const authClient = await createServerAuthClient();
    const {
      data: { user },
      error: authError,
    } = await authClient.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ available: 0 }, { status: 200 });
    }

    const availablePaise = await getPartnerBalancePaise(user.id);
    return NextResponse.json(
      { success: true, available: availablePaise / 100 },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error fetching fast referral balance:", error);
    return NextResponse.json({ available: 0 }, { status: 200 });
  }
}
