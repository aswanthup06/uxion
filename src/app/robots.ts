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
          "/candidates",
          "/candidates/*",
          "/candidate-profile",
          "/candidate-profile/*",
          "/jobs/manage",
          "/jobs/manage/*",
          "/profile",
          "/profile/*",
          "/notifications/dummy",
          "/settings",
          "/settings/*",
          "/referral-dashboard",
          "/referral-dashboard/*",
          "/dummy-profile",
          "/dummy-profile/*",
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
    host: baseUrl,
  };
}
