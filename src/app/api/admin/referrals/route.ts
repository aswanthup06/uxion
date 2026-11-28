// src/app/api/admin/referrals/route.ts
// Admin endpoint to view referral partners, conversions summary, and pending payouts.

import { NextRequest, NextResponse } from "next/server";
import { verifyAdminToken } from "@/lib/auth/admin";
import { getServiceSupabase } from "@/lib/supabase/server";

export async function GET(req: NextRequest) {
  try {
    const authCookie = req.cookies.get("admin-auth");
    const isAdmin = await verifyAdminToken(authCookie?.value);

    if (!isAdmin) {
      return NextResponse.json({ error: "Unauthorized admin access" }, { status: 401 });
    }

    const supabase = getServiceSupabase();

    // 1. Fetch pending & recent payouts
    const { data: payoutsRaw, error: payoutsErr } = await supabase
      .from("referral_payouts")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(50);

    if (payoutsErr) {
      console.error("Error fetching payouts in admin:", payoutsErr);
    }

    const payouts = payoutsRaw || [];

    // 2. Fetch top partners
    const { data: partners } = await supabase
      .from("referral_partners")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(50);

    // Map partner referral codes and profiles to payouts
    const partnerIds = Array.from(new Set(payouts.map((p) => p.partner_id)));
    let partnerCodeMap = new Map<string, string>();
    let profileMap = new Map<string, { full_name: string | null; email: string | null }>();

    const allUserIds = Array.from(
      new Set([
        ...partnerIds,
        ...(partners || []).map((p) => p.id),
      ])
    );

    if (allUserIds.length > 0) {
      const [partnerCodesRes, profilesRes] = await Promise.all([
        supabase
          .from("referral_partners")
          .select("id, referral_code")
          .in("id", partnerIds),
        supabase
          .from("profiles")
          .select("id, full_name, email")
          .in("id", allUserIds),
      ]);

      partnerCodeMap = new Map((partnerCodesRes.data || []).map((p) => [p.id, p.referral_code]));
      profileMap = new Map(
        (profilesRes.data || []).map((p) => [
          p.id,
          { full_name: p.full_name, email: p.email },
        ])
      );
    }

    const enrichedPayouts = payouts.map((p) => {
      const profile = profileMap.get(p.partner_id);
      return {
        ...p,
        referral_partners: partnerCodeMap.has(p.partner_id)
          ? { referral_code: partnerCodeMap.get(p.partner_id)! }
          : null,
        candidate: {
          id: p.partner_id,
          full_name: profile?.full_name || null,
          email: profile?.email || null,
        },
      };
    });

    const enrichedPartners = (partners || []).map((p) => {
      const profile = profileMap.get(p.id);
      return {
        ...p,
        candidate: {
          id: p.id,
          full_name: profile?.full_name || null,
          email: profile?.email || null,
        },
      };
    });

    // 3. Count total conversions
    const { count: totalConversions } = await supabase
      .from("referral_conversions")
      .select("*", { count: "exact", head: true });

    return NextResponse.json({
      success: true,
      payouts: enrichedPayouts,
      partners: enrichedPartners,
      totalConversions: totalConversions || 0,
    });
  } catch (error: unknown) {
    console.error("Admin referrals fetch error:", error);
    const message = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
