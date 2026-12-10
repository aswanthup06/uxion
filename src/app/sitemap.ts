import { MetadataRoute } from "next";
import { getAllJobs } from "@/lib/supabase/jobs";
import { getPublicDirectoryTalents } from "@/lib/supabase/public-candidates";
import { getPublicProfilePath } from "@/lib/validation/username";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = "https://www.zenoway.online";

  const staticRoutes = [
    { path: "", priority: 1.0, changeFrequency: "daily" as const },
    { path: "/jobs", priority: 1.0, changeFrequency: "daily" as const },
    { path: "/candidates", priority: 0.8, changeFrequency: "weekly" as const },
    // { path: "/resume-builder", priority: 0.9, changeFrequency: "weekly" as const },
    { path: "/post-job", priority: 0.8, changeFrequency: "weekly" as const },
    { path: "/posting-guide", priority: 0.7, changeFrequency: "monthly" as const },
    { path: "/communities", priority: 0.8, changeFrequency: "weekly" as const },
    { path: "/about", priority: 0.5, changeFrequency: "monthly" as const },
    { path: "/contact", priority: 0.5, changeFrequency: "monthly" as const },
    { path: "/terms", priority: 0.3, changeFrequency: "monthly" as const },
    { path: "/privacy-policy", priority: 0.3, changeFrequency: "monthly" as const },
    { path: "/cancellation-and-refund", priority: 0.3, changeFrequency: "monthly" as const },
  ];

  const [jobs, talents] = await Promise.all([
    getAllJobs(),
    getPublicDirectoryTalents().catch(() => []),
  ]);
  const now = Date.now();
  const activeJobs = jobs.filter((job) => {
    if (!job.validThrough) return true;
    const expiry = new Date(job.validThrough);
    return Number.isNaN(expiry.getTime()) || expiry.getTime() >= now;
  });

  return [
    ...staticRoutes.map((route) => ({
      url: `${baseUrl}${route.path}`,
      lastModified: new Date(),
      changeFrequency: route.changeFrequency,
      priority: route.priority,
    })),
    ...activeJobs.map((job) => {
      const parsed = job.postedDate ? new Date(job.postedDate) : null;
      const isValid = parsed !== null && !isNaN(parsed.getTime());

      return {
        url: `${baseUrl}/jobs/${job.id}`,
        lastModified: isValid ? parsed : new Date(),
        changeFrequency: "daily" as const,
        priority: 0.9,
      };
    }),
    ...talents
      .filter((t) => !t.isDummy)
      .map((talent) => ({
        url: `${baseUrl}${getPublicProfilePath(talent)}`,
        lastModified: new Date(),
        changeFrequency: "weekly" as const,
        priority: 0.7,
      })),
  ];
}