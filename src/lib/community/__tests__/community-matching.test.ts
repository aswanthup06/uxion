import { describe, it, expect } from "vitest";
import {
  buildFallbackCommunityGroups,
  DEFAULT_COMMON_INVITE_LINK,
  groupRecordsByCategory,
  matchGroupsForCandidate,
  UI_UX_LIVE_LINKS,
} from "../constants";
import { matchCommunityGroup } from "../match-group";
import { JOB_CATEGORIES } from "@/data/categories";
import type { Job } from "@/app/types/job";

describe("community matching and fallback resolution", () => {
  it("builds 15 JOB_CATEGORIES x 9 regions with dedicated UI/UX links and common fallback for others", () => {
    const customCommon = "https://chat.whatsapp.com/CommonFallbackTest";
    const groups = buildFallbackCommunityGroups(customCommon);
    const grouped = groupRecordsByCategory(groups);

    expect(grouped).toHaveLength(JOB_CATEGORIES.length);
    expect(groups).toHaveLength(JOB_CATEGORIES.length * 9);

    const uiuxKerala = groups.find(
      (g) => g.category === "UI/UX & Product Design" && g.regionKey === "kerala",
    );
    expect(uiuxKerala?.effectiveLink).toBe(UI_UX_LIVE_LINKS.kerala);
    expect(uiuxKerala?.isCommonFallback).toBe(false);

    const frontendKerala = groups.find(
      (g) => g.category === "Frontend & UI Engineering" && g.regionKey === "kerala",
    );
    expect(frontendKerala?.inviteLink).toBeNull();
    expect(frontendKerala?.effectiveLink).toBe(customCommon);
    expect(frontendKerala?.isCommonFallback).toBe(true);
  });

  it("matches candidate categories and locations while deduplicating shared common links", () => {
    const groups = buildFallbackCommunityGroups(DEFAULT_COMMON_INVITE_LINK);

    const matches = matchGroupsForCandidate(
      {
        categories: [
          "UI/UX & Product Design",
          "Frontend & UI Engineering",
          "Backend & Systems Engineering",
        ],
        targetLocations: ["Kochi, Kerala", "Remote"],
        workModes: ["Remote"],
      },
      groups,
      4,
    );

    // UI/UX Kerala + UI/UX Remote have unique links; Frontend & Backend share 1 common link -> deduplicated
    const links = matches.map((m) => m.link);
    expect(new Set(links).size).toBe(links.length);
    expect(matches[0].category).toBe("UI/UX & Product Design");
    expect(matches[0].groupName).toBe("Kerala Jobs Group");
    expect(matches.some((m) => m.isCommonFallback)).toBe(true);
  });

  it("matches job listing category and state/remote region to community group", () => {
    const groups = buildFallbackCommunityGroups(DEFAULT_COMMON_INVITE_LINK);

    const uiuxJob: Job = {
      id: "job-1",
      title: "Senior Product Designer",
      company: "Zenoway",
      location: "Bengaluru, Karnataka",
      primaryCity: "Bengaluru",
      primaryState: "Karnataka",
      workMode: "Hybrid",
      category: "UI/UX & Product Design",
      experience: "2–4 years",
      salary: "18 LPA",
      mail: "hr@zenoway.com",
      companyLink: "https://zenoway.online",
      description: "Design role",
      postedDate: "2026-12-01",
      apply: "",
      views: 0,
    };

    const matchedUiUx = matchCommunityGroup(uiuxJob, groups);
    expect(matchedUiUx.categoryName).toBe("UI/UX & Product Design");
    expect(matchedUiUx.groupName).toBe("Karnataka Jobs Group");
    expect(matchedUiUx.link).toBe(UI_UX_LIVE_LINKS.karnataka);
    expect(matchedUiUx.isCommonFallback).toBe(false);

    const backendJob: Job = {
      ...uiuxJob,
      id: "job-2",
      title: "Backend Engineer",
      location: "Remote",
      primaryCity: "",
      primaryState: "",
      workMode: "Remote",
      category: "Backend & Systems Engineering",
    };

    const matchedBackend = matchCommunityGroup(backendJob, groups);
    expect(matchedBackend.categoryName).toBe("Backend & Systems Engineering");
    expect(matchedBackend.groupName).toBe("India Remote Jobs");
    expect(matchedBackend.link).toBe(DEFAULT_COMMON_INVITE_LINK);
    expect(matchedBackend.isCommonFallback).toBe(true);
  });
});
