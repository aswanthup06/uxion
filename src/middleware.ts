// src/middleware.ts
// Next.js Edge Middleware — guards /admin routes and redirects mobile root visits to /jobs
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { verifyAdminToken } from "@/lib/auth/admin";

const MOBILE_UA_REGEX =
  /Android.*Mobile|webOS|iPhone|iPod|BlackBerry|IEMobile|Opera Mini/i;
const BOT_UA_REGEX =
  /Googlebot|bingbot|Slurp|DuckDuckBot|Baiduspider|YandexBot|facebookexternalhit|Twitterbot|LinkedInBot|WhatsApp/i;

function isMobileRequest(request: NextRequest): boolean {
  const userAgent = request.headers.get("user-agent") ?? "";
  if (BOT_UA_REGEX.test(userAgent)) {
    return false;
  }

  if (request.headers.get("sec-ch-ua-mobile") === "?1") {
    return true;
  }

  return MOBILE_UA_REGEX.test(userAgent);
}

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  if (pathname === "/" && isMobileRequest(request)) {
    const jobsUrl = request.nextUrl.clone();
    jobsUrl.pathname = "/jobs";
    return NextResponse.redirect(jobsUrl);
  }

  // Protect admin routes (exclude login page and public assets)
  if (pathname.startsWith("/admin") && !pathname.startsWith("/admin/login")) {
    const authCookie = request.cookies.get("admin-auth");
    const isValidAdmin = await verifyAdminToken(authCookie?.value);

    if (!isValidAdmin) {
      const loginUrl = new URL("/admin/login", request.url);
      loginUrl.searchParams.set("from", pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/admin/:path*"],
};
