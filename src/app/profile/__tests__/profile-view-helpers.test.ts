import { describe, it, expect } from "vitest";
import type { User } from "@supabase/supabase-js";
import type { CandidateProfile, CandidateProject } from "@/context/AuthContext";
import {
  computeProfileCompletion,
  extractCandidateViewData,
  sanitizeProjectThumbnailUrl,
  splitFeaturedProject,
} from "../profile-view-helpers";

function makeProject(overrides: Partial<CandidateProject> = {}): CandidateProject {
  return {
    id: overrides.id ?? "p1",
    title: overrides.title ?? "Project One",
    category: overrides.category ?? "Design Systems",
    role: overrides.role ?? "Lead Designer",
    year: overrides.year ?? "2025",
    thumbnail_url: overrides.thumbnail_url ?? null,
    description: overrides.description ?? "Built a reusable component library.",
    impact: overrides.impact ?? null,
    tags: overrides.tags ?? ["Figma", "React"],
    demo_url: overrides.demo_url ?? null,
    is_featured: overrides.is_featured,
  };
}

describe("profile-view-helpers (projects)", () => {
  describe("splitFeaturedProject", () => {
    it("returns null featuredProject and empty list when projects array is empty", () => {
      expect(splitFeaturedProject([])).toEqual({
        featuredProject: null,
        otherProjects: [],
      });
    });

    it("falls back to first project when none is explicitly marked featured", () => {
      const p1 = makeProject({ id: "p1", title: "First" });
      const p2 = makeProject({ id: "p2", title: "Second" });
      const res = splitFeaturedProject([p1, p2]);
      expect(res.featuredProject?.id).toBe("p1");
      expect(res.otherProjects.map((p) => p.id)).toEqual(["p2"]);
    });

    it("picks the explicitly marked featured project and excludes it from otherProjects", () => {
      const p1 = makeProject({ id: "p1", title: "First", is_featured: false });
      const p2 = makeProject({ id: "p2", title: "Featured", is_featured: true });
      const p3 = makeProject({ id: "p3", title: "Third" });
      const res = splitFeaturedProject([p1, p2, p3]);
      expect(res.featuredProject?.id).toBe("p2");
      expect(res.otherProjects.map((p) => p.id)).toEqual(["p1", "p3"]);
    });
  });

  describe("sanitizeProjectThumbnailUrl", () => {
    it("allows relative /projects/ paths and valid http(s) URLs", () => {
      expect(sanitizeProjectThumbnailUrl("/projects/chroma.svg")).toBe(
        "/projects/chroma.svg"
      );
      expect(sanitizeProjectThumbnailUrl("https://cdn.example.com/cover.webp")).toBe(
        "https://cdn.example.com/cover.webp"
      );
    });

    it("rejects protocol-relative paths and dangerous URI schemes", () => {
      expect(sanitizeProjectThumbnailUrl("//evil.com/x.png")).toBeNull();
      expect(sanitizeProjectThumbnailUrl("/\\evil.com/x.png")).toBeNull();
      expect(sanitizeProjectThumbnailUrl("javascript:alert(1)")).toBeNull();
      expect(sanitizeProjectThumbnailUrl("data:image/svg+xml,<svg/>")).toBeNull();
    });
  });

  describe("extractCandidateViewData", () => {
    it("prefers profile.projects over user_metadata.projects and falls back when empty", () => {
      const dbProj = makeProject({ id: "db-1", title: "From DB", is_featured: true });
      const metaProj = makeProject({ id: "meta-1", title: "From Meta" });

      const user = {
        id: "u1",
        email: "test@example.com",
        user_metadata: { projects: [metaProj] },
      } as unknown as User;

      const profileWithProjects = {
        id: "u1",
        email: "test@example.com",
        full_name: "Aarav",
        avatar_url: null,
        headline: null,
        phone: null,
        location: null,
        summary: null,
        resume_url: null,
        resume_name: null,
        skills: [],
        linkedin_url: null,
        github_url: null,
        portfolio_url: null,
        role: "candidate",
        projects: [dbProj],
      } as CandidateProfile;

      expect(extractCandidateViewData(profileWithProjects, user).projects).toEqual([
        dbProj,
      ]);
      expect(
        extractCandidateViewData({ ...profileWithProjects, projects: [] }, user).projects
      ).toEqual([metaProj]);
    });
  });

  describe("computeProfileCompletion", () => {
    const completeProfile: CandidateProfile = {
      id: "u1",
      email: "aswanth@example.com",
      full_name: "Aswanth",
      avatar_url: "https://cdn.example.com/avatar.webp",
      headline: "UI Developer & Designer",
      phone: null,
      location: "Kozhikode, Kerala",
      summary:
        "I turn Figma design systems into fast, accessible React and Next.js applications.",
      resume_url: "u1/resume.pdf",
      resume_name: "resume.pdf",
      skills: ["React", "Next.js", "Figma"],
      experiences: [
        {
          id: "e1",
          role: "UI Developer",
          company: "Uxion",
          start_date: "2023-01",
          is_current: true,
        },
      ],
      projects: [makeProject({ id: "p1", is_featured: true })],
      categories: ["Frontend & UI Engineering"],
      target_roles: ["UI Developer"],
      target_locations: ["Remote"],
      work_modes: ["Remote"],
      linkedin_url: "https://linkedin.com/in/aswanth",
      github_url: null,
      portfolio_url: null,
      role: "candidate",
      is_public: true,
    };

    it("returns 100% and isComplete=true when all 10 steps are present", () => {
      const res = computeProfileCompletion(completeProfile);
      expect(res).toEqual({
        completed: 10,
        total: 10,
        pct: 100,
        isComplete: true,
      });
    });

    it("returns isComplete=false when a required step such as projects or bio length is missing", () => {
      const missingProj = computeProfileCompletion({
        ...completeProfile,
        projects: [],
      });
      expect(missingProj.isComplete).toBe(false);
      expect(missingProj.pct).toBe(90);

      const shortBio = computeProfileCompletion({
        ...completeProfile,
        summary: "Too short",
      });
      expect(shortBio.isComplete).toBe(false);
      expect(shortBio.pct).toBe(90);
    });
  });
});
