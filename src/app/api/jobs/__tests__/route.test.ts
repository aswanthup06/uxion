import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { GET, POST } from "../route";
import * as adminAuth from "@/lib/auth/admin";
import * as supabaseJobs from "@/lib/supabase/jobs";
import * as supabaseServer from "@/lib/supabase/server";
import * as emailValidation from "@/lib/validation/email";

vi.mock("@/lib/supabase/jobs", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/supabase/jobs")>();
  return {
    getAllJobs: vi.fn(),
    getJobById: vi.fn(),
    getPendingJobs: vi.fn(),
    approveJob: vi.fn(),
    createJob: vi.fn(),
    updateJob: vi.fn(),
    deleteJob: vi.fn(),
    getRecentJobCountByUser: vi.fn().mockResolvedValue(0),
    maskPublicJob: actual.maskPublicJob,
  };
});

vi.mock("@/lib/supabase/server", () => ({
  createServerAuthClient: vi.fn(),
  getServiceSupabase: vi.fn(),
  isSupabaseConfigured: vi.fn().mockReturnValue(true),
}));

vi.mock("@/lib/validation/email", () => ({
  validateEmailDomain: vi.fn().mockResolvedValue({ valid: true }),
}));

vi.mock("@/lib/security/rate-limit", () => ({
  checkRateLimit: vi.fn().mockReturnValue({ allowed: true }),
  checkDistributedRateLimit: vi.fn().mockResolvedValue({ allowed: true }),
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
  revalidateTag: vi.fn(),
  unstable_cache: vi.fn((fn: unknown) => fn),
}));

describe("API /api/jobs", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(emailValidation, "validateEmailDomain").mockResolvedValue({ valid: true });
  });

  describe("GET /api/jobs", () => {
    it("returns 401 when check_limit=true is requested without authentication", async () => {
      vi.spyOn(supabaseServer, "createServerAuthClient").mockResolvedValue({
        auth: { getUser: vi.fn().mockResolvedValue({ data: { user: null } }) },
      } as unknown as Awaited<ReturnType<typeof supabaseServer.createServerAuthClient>>);

      const req = new NextRequest("http://localhost:3000/api/jobs?check_limit=true");
      const res = await GET(req);

      expect(res.status).toBe(401);
      const data = await res.json();
      expect(data.error).toContain("Authentication required");
    });

    it("masks application email and internal fields on public GET", async () => {
      const mockJobs = [
        {
          id: "1",
          title: "Frontend Engineer",
          company: "Zenoway",
          status: "published",
          mail: "secret-hr@company.com",
          userId: "user-999",
          requiresReview: false,
        },
      ];
      vi.spyOn(adminAuth, "isAuthorizedAdminRequest").mockResolvedValue(false);
      vi.spyOn(supabaseJobs, "getAllJobs").mockResolvedValue(
        mockJobs as unknown as Awaited<ReturnType<typeof supabaseJobs.getAllJobs>>
      );

      const req = new NextRequest("http://localhost:3000/api/jobs");
      const res = await GET(req);

      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data).toHaveLength(1);
      expect(data[0].mail).toBe("******************");
      expect(data[0].mail).not.toContain("secret-hr@company.com");
      expect(data[0].userId).toBeUndefined();
      expect(data[0].requiresReview).toBeUndefined();
    });

    it("returns 404 for unpublished job on public GET ?id=", async () => {
      vi.spyOn(adminAuth, "isAuthorizedAdminRequest").mockResolvedValue(false);
      vi.spyOn(supabaseJobs, "getJobById").mockResolvedValue(null);

      const req = new NextRequest("http://localhost:3000/api/jobs?id=draft-1");
      const res = await GET(req);

      expect(res.status).toBe(404);
      expect(supabaseJobs.getJobById).toHaveBeenCalledWith("draft-1", {
        includeUnpublished: false,
      });
    });

    it("returns jobs list with full fields for authorized admin GET", async () => {
      const mockJobs = [
        { id: "1", title: "Frontend Engineer", company: "Zenoway", status: "published", mail: "hr@zenoway.online" },
      ];
      vi.spyOn(adminAuth, "isAuthorizedAdminRequest").mockResolvedValue(true);
      vi.spyOn(supabaseJobs, "getAllJobs").mockResolvedValue(
        mockJobs as unknown as Awaited<ReturnType<typeof supabaseJobs.getAllJobs>>
      );

      const req = new NextRequest("http://localhost:3000/api/jobs");
      const res = await GET(req);

      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data).toEqual(mockJobs);
    });
  });

  describe("POST /api/jobs", () => {
    it("rejects unauthorized public requests without logged-in session", async () => {
      vi.spyOn(adminAuth, "isAuthorizedAdminRequest").mockResolvedValue(false);
      vi.spyOn(supabaseServer, "createServerAuthClient").mockResolvedValue({
        auth: { getUser: vi.fn().mockResolvedValue({ data: { user: null } }) },
      } as unknown as Awaited<ReturnType<typeof supabaseServer.createServerAuthClient>>);

      const req = new NextRequest("http://localhost:3000/api/jobs", {
        method: "POST",
        body: JSON.stringify({ title: "New Job" }),
      });

      const res = await POST(req);
      expect(res.status).toBe(401);
      const data = await res.json();
      expect(data.error).toContain("Authentication required");
    });

    it("returns 400 when missing required fields (title, company, description)", async () => {
      // Simulate authenticated admin
      vi.spyOn(adminAuth, "isAuthorizedAdminRequest").mockResolvedValue(true);

      const req = new NextRequest("http://localhost:3000/api/jobs", {
        method: "POST",
        body: JSON.stringify({
          title: "Senior UI Designer",
          company: "", // Missing company
          description: "Sample description",
        }),
      });

      const res = await POST(req);
      expect(res.status).toBe(400);
      const data = await res.json();
      expect(data.error).toContain("Missing required fields");
    });

    it("returns 400 when title exceeds max length of 120 characters", async () => {
      vi.spyOn(adminAuth, "isAuthorizedAdminRequest").mockResolvedValue(true);

      const req = new NextRequest("http://localhost:3000/api/jobs", {
        method: "POST",
        body: JSON.stringify({
          title: "A".repeat(125),
          company: "Zenoway",
          description: "Valid description",
          mail: "jobs@zenoway.com",
        }),
      });

      const res = await POST(req);
      expect(res.status).toBe(400);
      const data = await res.json();
      expect(data.error).toContain("Job title cannot exceed 120 characters");
    });

    it("returns 400 when application email is invalid", async () => {
      vi.spyOn(adminAuth, "isAuthorizedAdminRequest").mockResolvedValue(true);
      vi.spyOn(emailValidation, "validateEmailDomain").mockResolvedValue({
        valid: false,
        reason: "Invalid MX domain records",
      });

      const req = new NextRequest("http://localhost:3000/api/jobs", {
        method: "POST",
        body: JSON.stringify({
          title: "UI Developer",
          company: "Zenoway",
          description: "Valid description",
          mail: "fake@invalid-nonexistent-domain.xyz",
          location: "Bengaluru",
          workMode: "Onsite",
        }),
      });

      const res = await POST(req);
      expect(res.status).toBe(400);
      const data = await res.json();
      expect(data.error).toBe("Invalid MX domain records");
    });

    it("returns 400 for on-site/hybrid job with missing physical location", async () => {
      vi.spyOn(adminAuth, "isAuthorizedAdminRequest").mockResolvedValue(true);

      const req = new NextRequest("http://localhost:3000/api/jobs", {
        method: "POST",
        body: JSON.stringify({
          title: "UI Developer",
          company: "Zenoway",
          description: "Valid description",
          mail: "careers@zenoway.com",
          workMode: "Onsite",
          location: "",
        }),
      });

      const res = await POST(req);
      expect(res.status).toBe(400);
      const data = await res.json();
      expect(data.error).toContain("Physical work location");
    });

    it("attributes public submissions to the signed-in user and enforces review even when an admin session cookie is active", async () => {
      vi.spyOn(adminAuth, "isAuthorizedAdminRequest").mockResolvedValue(true);
      vi.spyOn(supabaseServer, "createServerAuthClient").mockResolvedValue({
        auth: {
          getUser: vi.fn().mockResolvedValue({ data: { user: { id: "user-123" } } }),
        },
      } as unknown as Awaited<ReturnType<typeof supabaseServer.createServerAuthClient>>);
      vi.spyOn(supabaseJobs, "getRecentJobCountByUser").mockResolvedValue(2);
      const createJobSpy = vi.spyOn(supabaseJobs, "createJob").mockResolvedValue({
        id: "JOB1003",
        title: "Product Designer",
        company: "Zenoway",
        status: "draft",
        requiresReview: true,
        userId: "user-123",
      } as unknown as Awaited<ReturnType<typeof supabaseJobs.createJob>>);

      const req = new NextRequest("http://localhost:3000/api/jobs", {
        method: "POST",
        body: JSON.stringify({
          title: "Product Designer",
          company: "Zenoway",
          description: "Valid description",
          mail: "careers@zenoway.com",
          workMode: "Onsite",
          location: "Bengaluru, Karnataka",
          status: "published", // should be ignored/overridden for public submissions
          requiresReview: false,
          submissionSource: "public",
        }),
      });

      const res = await POST(req);
      expect(res.status).toBe(201);
      const data = await res.json();
      expect(data.pendingReview).toBe(true);
      expect(data.remainingDailyPosts).toBe(17);

      expect(createJobSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: "user-123",
          status: "draft",
          requiresReview: true,
        })
      );
      expect(createJobSpy.mock.calls[0][0]).not.toHaveProperty("submissionSource");
    });

    it("rejects public submission with 401 when admin session is active but no user is signed in", async () => {
      vi.spyOn(adminAuth, "isAuthorizedAdminRequest").mockResolvedValue(true);
      vi.spyOn(supabaseServer, "createServerAuthClient").mockResolvedValue({
        auth: { getUser: vi.fn().mockResolvedValue({ data: { user: null } }) },
      } as unknown as Awaited<ReturnType<typeof supabaseServer.createServerAuthClient>>);

      const req = new NextRequest("http://localhost:3000/api/jobs", {
        method: "POST",
        body: JSON.stringify({
          title: "Product Designer",
          company: "Zenoway",
          description: "Valid description",
          submissionSource: "public",
        }),
      });

      const res = await POST(req);
      expect(res.status).toBe(401);
    });

    it("publishes directly without userId or review for admin panel posts", async () => {
      vi.spyOn(adminAuth, "isAuthorizedAdminRequest").mockResolvedValue(true);
      const createJobSpy = vi.spyOn(supabaseJobs, "createJob").mockResolvedValue({
        id: "JOB1004",
        title: "Staff Engineer",
        company: "Zenoway",
        status: "published",
        requiresReview: false,
      } as unknown as Awaited<ReturnType<typeof supabaseJobs.createJob>>);

      const req = new NextRequest("http://localhost:3000/api/jobs", {
        method: "POST",
        body: JSON.stringify({
          title: "Staff Engineer",
          company: "Zenoway",
          description: "Valid description",
          mail: "careers@zenoway.com",
          workMode: "Onsite",
          location: "Bengaluru, Karnataka",
        }),
      });

      const res = await POST(req);
      expect(res.status).toBe(201);
      const data = await res.json();
      expect(data.message).toBe("Job added successfully");
      expect(data.pendingReview).toBeUndefined();

      expect(createJobSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: undefined,
          status: "published",
          requiresReview: false,
        })
      );
    });

    it("rejects javascript: URLs in companyLink on POST", async () => {
      vi.spyOn(adminAuth, "isAuthorizedAdminRequest").mockResolvedValue(true);

      const req = new NextRequest("http://localhost:3000/api/jobs", {
        method: "POST",
        body: JSON.stringify({
          title: "Staff Engineer",
          company: "Zenoway",
          description: "Valid description",
          mail: "careers@zenoway.com",
          companyLink: "javascript:alert(1)",
        }),
      });

      const res = await POST(req);
      expect(res.status).toBe(400);
      const data = await res.json();
      expect(data.error).toContain("Company website must be a valid http/https URL");
    });
  });
});
