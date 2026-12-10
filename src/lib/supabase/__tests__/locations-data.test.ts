import { describe, it, expect } from "vitest";
import { getJobLocationMatchTier, jobMatchesLocation } from "../locations-data";

describe("getJobLocationMatchTier", () => {
  const bengaluruOnsite = {
    location: "Bengaluru, Karnataka",
    workMode: "ONSITE",
    primaryCity: "Bengaluru",
    primaryState: "Karnataka",
  };

  const panIndiaRemote = {
    location: "Remote · India",
    workMode: "REMOTE",
    remoteEligibilityType: "COUNTRIES",
    remoteEligibilityCountries: ["IN"],
  };

  const worldwideRemote = {
    location: "Remote · Worldwide",
    workMode: "REMOTE",
    remoteEligibilityType: "WORLDWIDE",
  };

  const karnatakaRemote = {
    location: "Remote · Karnataka",
    workMode: "REMOTE",
    remoteEligibilityType: "REGIONS",
    remoteEligibilityRegions: [{ region: "Karnataka" }],
  };

  it("returns tier 1 for exact city matches in both all and exact scopes", () => {
    expect(getJobLocationMatchTier(bengaluruOnsite, "Bengaluru", "all")).toBe(1);
    expect(getJobLocationMatchTier(bengaluruOnsite, "Bangalore", "exact")).toBe(1);
  });

  it("returns tier 2 for Pan-India remote when searching an Indian city in 'all' scope and null in 'exact' scope", () => {
    expect(getJobLocationMatchTier(panIndiaRemote, "Bengaluru", "all")).toBe(2);
    expect(getJobLocationMatchTier(panIndiaRemote, "Bengaluru", "exact")).toBeNull();
    expect(jobMatchesLocation(panIndiaRemote, "Bengaluru")).toBe(true);
  });

  it("returns tier 2 for Worldwide and state-wide remote in 'all' scope and null in 'exact' scope", () => {
    expect(getJobLocationMatchTier(worldwideRemote, "Bengaluru", "all")).toBe(2);
    expect(getJobLocationMatchTier(worldwideRemote, "Bengaluru", "exact")).toBeNull();

    expect(getJobLocationMatchTier(karnatakaRemote, "Bengaluru", "all")).toBe(2);
    expect(getJobLocationMatchTier(karnatakaRemote, "Bengaluru", "exact")).toBeNull();
  });
});
