import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = "https://www.zenoway.online";

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/admin",
          "/admin/*",
          "/api/*",
          "/profile",
          "/profile/*",
          "/notifications",
          "/notifications/*",
          "/settings",
          "/settings/*",
          "/referral-dashboard",
          "/referral-dashboard/*",
          "/login",
          "/my-jobs",
          "/new",
          "/email",
          "/resume-builder",
          "/resume-builder/*",
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
    host: baseUrl,
  };
}
