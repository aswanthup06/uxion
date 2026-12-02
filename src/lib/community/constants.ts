// src/lib/community/constants.ts
// Client-safe constants, types, fallback seed data, and matching helpers for Zenoway communities.

import { JOB_CATEGORIES, type JobCategory } from "@/data/categories";

export interface CommunitySettings {
  commonInviteLink: string;
  updatesChannelName: string;
  updatesChannelDescription: string;
  updatesChannelLink: string;
}

export interface CommunityGroupRecord {
  id: string;
  category: string;
  regionKey: string;
  groupName: string;
  description: string;
  inviteLink: string | null;
  effectiveLink: string;
  isCommonFallback: boolean;
  stateMatches: string[];
  isRemote: boolean;
  isOtherStates: boolean;
  isActive: boolean;
  displayOrder: number;
}

export interface CommunityCategoryItem {
  name: string;
  description?: string;
  subs: string[];
  groups: {
    id: string;
    regionKey: string;
    name: string;
    description: string;
    link: string;
    isCommonFallback: boolean;
    stateMatches: string[];
    isRemote: boolean;
    isOtherStates: boolean;
  }[];
}

export interface RecommendedCommunityGroup {
  id: string;
  category: string;
  regionName: string;
  groupName: string;
  description: string;
  link: string;
  isCommonFallback: boolean;
}

export const DEFAULT_COMMON_INVITE_LINK =
  "https://chat.whatsapp.com/JPf5mNgzwvLAsYeZtumbgg";

export const DEFAULT_COMMUNITY_SETTINGS: CommunitySettings = {
  commonInviteLink: DEFAULT_COMMON_INVITE_LINK,
  updatesChannelName: "Zenoway Updates Channel",
  updatesChannelDescription:
    "Get job alerts, important announcements, new community launches, and platform updates in one quiet, one-way WhatsApp channel.",
  updatesChannelLink:
    "https://whatsapp.com/channel/0029VbC4AMcJpe8dy0vGfc1x",
};

export interface RegionTemplate {
  regionKey: string;
  name: string;
  description: string;
  stateMatches: string[];
  isRemote: boolean;
  isOtherStates: boolean;
  displayOrder: number;
}

export const COMMUNITY_REGIONS: RegionTemplate[] = [
  {
    regionKey: "kerala",
    name: "Kerala Jobs Group",
    description: "Kochi, Kozhikode, Thiruvananthapuram, Thrissur, Kollam",
    stateMatches: [
      "Kerala",
      "Kochi",
      "Cochin",
      "Kozhikode",
      "Calicut",
      "Thiruvananthapuram",
      "Trivandrum",
      "Thrissur",
      "Kollam",
      "Malappuram",
      "Kannur",
      "Palakkad",
      "Kottayam",
      "Alappuzha",
    ],
    isRemote: false,
    isOtherStates: false,
    displayOrder: 1,
  },
  {
    regionKey: "remote",
    name: "India Remote Jobs",
    description: "Remote openings across India",
    stateMatches: ["Remote", "Pan-India", "India", "Anywhere", "Work from home"],
    isRemote: true,
    isOtherStates: false,
    displayOrder: 2,
  },
  {
    regionKey: "tamil_nadu",
    name: "Tamil Nadu Jobs Group",
    description: "Chennai, Coimbatore, Tirunelveli, Madurai, Trichy, Salem",
    stateMatches: [
      "Tamil Nadu",
      "Tamilnadu",
      "Chennai",
      "Madras",
      "Coimbatore",
      "Tirunelveli",
      "Madurai",
      "Trichy",
      "Salem",
      "Vellore",
      "Erode",
    ],
    isRemote: false,
    isOtherStates: false,
    displayOrder: 3,
  },
  {
    regionKey: "uttar_pradesh",
    name: "Uttar Pradesh Jobs Group",
    description: "Noida, Greater Noida, Ghaziabad, Lucknow, Kanpur, Agra, Prayagraj",
    stateMatches: [
      "Uttar Pradesh",
      "UP",
      "Noida",
      "Greater Noida",
      "Ghaziabad",
      "Lucknow",
      "Kanpur",
      "Agra",
      "Prayagraj",
      "Allahabad",
      "Varanasi",
    ],
    isRemote: false,
    isOtherStates: false,
    displayOrder: 4,
  },
  {
    regionKey: "karnataka",
    name: "Karnataka Jobs Group",
    description: "Bangalore, Mangalore, Mysore, Hubli-Dharwad, Belgaum",
    stateMatches: [
      "Karnataka",
      "Bangalore",
      "Bengaluru",
      "Mangalore",
      "Mangaluru",
      "Mysore",
      "Mysuru",
      "Hubli",
      "Belgaum",
      "Belagavi",
    ],
    isRemote: false,
    isOtherStates: false,
    displayOrder: 5,
  },
  {
    regionKey: "maharashtra",
    name: "Maharashtra Jobs Group",
    description: "Pune, Mumbai, Navi Mumbai, Thane, Nagpur, Nashik",
    stateMatches: [
      "Maharashtra",
      "Pune",
      "Mumbai",
      "Bombay",
      "Navi Mumbai",
      "Thane",
      "Nagpur",
      "Nashik",
      "Aurangabad",
    ],
    isRemote: false,
    isOtherStates: false,
    displayOrder: 6,
  },
  {
    regionKey: "telangana",
    name: "Telangana Jobs Group",
    description: "Hyderabad, Warangal, Nizamabad, Khammam",
    stateMatches: [
      "Telangana",
      "Hyderabad",
      "Secunderabad",
      "Warangal",
      "Nizamabad",
      "Khammam",
    ],
    isRemote: false,
    isOtherStates: false,
    displayOrder: 7,
  },
  {
    regionKey: "delhi_ncr",
    name: "Delhi NCR Jobs Group",
    description: "Delhi, Gurgaon, Faridabad",
    stateMatches: [
      "Delhi",
      "New Delhi",
      "Delhi NCR",
      "NCR",
      "Gurgaon",
      "Gurugram",
      "Faridabad",
    ],
    isRemote: false,
    isOtherStates: false,
    displayOrder: 8,
  },
  {
    regionKey: "other_states",
    name: "Other States Jobs Group",
    description: "All other states not listed above",
    stateMatches: [],
    isRemote: false,
    isOtherStates: true,
    displayOrder: 9,
  },
];

// Live UI/UX & Product Design links (ordered matching COMMUNITY_REGIONS)
export const UI_UX_LIVE_LINKS: Record<string, string> = {
  kerala: "https://chat.whatsapp.com/KZos56C8RXIAs1PsvwMeH4",
  remote: "https://chat.whatsapp.com/KQh0RqyGEZY44sVhxikzX6",
  tamil_nadu: "https://chat.whatsapp.com/I8UpuixA5g27hFnISqPFo1",
  uttar_pradesh: "https://chat.whatsapp.com/Had2rAA9b7eDMC3nvMktW7",
  karnataka: "https://chat.whatsapp.com/Foelmp0RLPWAEHw7YEygUJ",
  maharashtra: "https://chat.whatsapp.com/EkscWFIRJ0iIlsuH20zQY3",
  telangana: "https://chat.whatsapp.com/E2OPbNEiDJbEzJ8EsmKkHb",
  delhi_ncr: "https://chat.whatsapp.com/K9IrBwMERm2LSnFYU7YvAT",
  other_states: "https://chat.whatsapp.com/CAuqFrENQ91D05Ha42m4SQ",
};

export const CATEGORY_SUBS: Record<JobCategory, string[]> = {
  "UI/UX & Product Design": [
    "UI Designer",
    "UX Designer",
    "Product Designer",
    "UX Researcher",
    "Design System Specialist",
  ],
  "Graphic & Visual Design": [
    "Graphic Designer",
    "Visual Designer",
    "Brand Designer",
    "Illustrator",
  ],
  "Motion & 3D Design": [
    "Motion Designer",
    "3D Artist",
    "Video Editor",
    "Animator",
  ],
  "Frontend & UI Engineering": [
    "Frontend Developer",
    "React / Next.js Developer",
    "UI Engineer",
    "Design Engineer",
  ],
  "Backend & Systems Engineering": [
    "Backend Developer",
    "Node.js / Python / Go",
    "API Engineer",
    "Systems Architect",
  ],
  "Full Stack Development": [
    "Full Stack Developer",
    "MERN Stack Developer",
    "Software Engineer",
    "Mobile App Developer",
  ],
  "DevOps, Cloud & Infrastructure": [
    "DevOps Engineer",
    "Cloud Engineer",
    "Site Reliability Engineer",
    "Cybersecurity & Infra",
  ],
  "QA & Automation Testing": [
    "QA Engineer",
    "Automation Tester",
    "SDET",
    "Manual & Performance Tester",
  ],
  "Data Science & AI / ML": [
    "Data Analyst",
    "Data Scientist",
    "ML / AI Engineer",
    "Data Engineer",
  ],
  "Product Management": [
    "Product Manager",
    "Associate PM",
    "Scrum Master",
    "Product Owner",
  ],
  "Marketing, SEO & Growth": [
    "Digital Marketing",
    "SEO Specialist",
    "Performance Marketing",
    "Content & Brand",
  ],
  "HR, Recruitment & Talent": [
    "HR Executive",
    "Talent Acquisition",
    "Technical Recruiter",
    "People Operations",
  ],
  "Sales & Business Development": [
    "Business Development",
    "Account Executive",
    "SDR / BDR",
    "Technical Sales",
  ],
  "Customer Success & Support": [
    "Customer Success Manager",
    "Customer Support",
    "Technical Support",
    "Solutions Specialist",
  ],
  "Other Tech & Creative": [
    "Operations & Strategy",
    "Hardware & Embedded",
    "Technical Writing",
    "Emerging Roles",
  ],
};

export function buildFallbackCommunityGroups(
  commonLink: string = DEFAULT_COMMON_INVITE_LINK,
): CommunityGroupRecord[] {
  const records: CommunityGroupRecord[] = [];

  JOB_CATEGORIES.forEach((category, catIdx) => {
    COMMUNITY_REGIONS.forEach((region, regIdx) => {
      const dedicatedLink =
        category === "UI/UX & Product Design"
          ? UI_UX_LIVE_LINKS[region.regionKey] || null
          : null;
      const effectiveLink = dedicatedLink || commonLink;

      records.push({
        id: `fallback-${catIdx}-${region.regionKey}`,
        category,
        regionKey: region.regionKey,
        groupName: region.name,
        description: region.description,
        inviteLink: dedicatedLink,
        effectiveLink,
        isCommonFallback: !dedicatedLink,
        stateMatches: region.stateMatches,
        isRemote: region.isRemote,
        isOtherStates: region.isOtherStates,
        isActive: true,
        displayOrder: (catIdx + 1) * 100 + regIdx + 1,
      });
    });
  });

  return records;
}

export function groupRecordsByCategory(
  groups: CommunityGroupRecord[],
): CommunityCategoryItem[] {
  const byCategory = new Map<string, CommunityGroupRecord[]>();

  for (const group of groups) {
    if (!group.isActive) continue;
    const existing = byCategory.get(group.category) ?? [];
    existing.push(group);
    byCategory.set(group.category, existing);
  }

  // Keep canonical JOB_CATEGORIES ordering first, then any custom categories created in admin
  const orderedCategories: string[] = [
    ...JOB_CATEGORIES.filter((cat) => byCategory.has(cat)),
    ...Array.from(byCategory.keys()).filter(
      (cat) => !(JOB_CATEGORIES as readonly string[]).includes(cat),
    ),
  ];

  return orderedCategories.map((categoryName) => {
    const items = (byCategory.get(categoryName) ?? []).sort(
      (a, b) => a.displayOrder - b.displayOrder,
    );
    const subs =
      CATEGORY_SUBS[categoryName as JobCategory] ?? [categoryName];

    return {
      name: categoryName,
      subs,
      groups: items.map((g) => ({
        id: g.id,
        regionKey: g.regionKey,
        name: g.groupName,
        description: g.description,
        link: g.effectiveLink,
        isCommonFallback: g.isCommonFallback,
        stateMatches: g.stateMatches,
        isRemote: g.isRemote,
        isOtherStates: g.isOtherStates,
      })),
    };
  });
}

function textMatchesToken(haystack: string, token: string): boolean {
  const normalizedToken = token.trim().toLowerCase();
  if (!normalizedToken) return false;
  const escaped = normalizedToken.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`\\b${escaped}\\b`, "i").test(haystack);
}

/**
 * Matches community groups for a candidate's selected categories, target locations, and work modes.
 * Deduplicates results by effective invite link so a shared common fallback link only appears once.
 */
export function matchGroupsForCandidate(
  params: {
    categories: string[];
    targetLocations?: string[];
    workModes?: string[];
  },
  groups: CommunityGroupRecord[],
  limit = 4,
): RecommendedCommunityGroup[] {
  const activeGroups = groups.filter((g) => g.isActive);
  if (activeGroups.length === 0 || params.categories.length === 0) {
    return [];
  }

  const normalizedLocs = (params.targetLocations ?? [])
    .map((l) => l.trim().toLowerCase())
    .filter(Boolean);
  const locHaystack = normalizedLocs.join(" ");
  const prefersRemote =
    normalizedLocs.some((l) => l.includes("remote")) ||
    (params.workModes ?? []).some((m) => m.toLowerCase() === "remote");

  const candidates: Array<{ score: number; group: CommunityGroupRecord }> = [];

  for (const cat of params.categories) {
    const catGroups = activeGroups.filter(
      (g) => g.category.toLowerCase() === cat.trim().toLowerCase(),
    );
    if (catGroups.length === 0) continue;

    for (const group of catGroups) {
      let score = group.isCommonFallback ? 1 : 10;

      if (locHaystack && group.stateMatches.some((s) => textMatchesToken(locHaystack, s))) {
        score += 25;
      } else if (prefersRemote && group.isRemote) {
        score += 20;
      } else if (group.isRemote && normalizedLocs.length === 0) {
        score += 12;
      } else if (group.isOtherStates && normalizedLocs.length > 0) {
        score += 4;
      }

      candidates.push({ score, group });
    }
  }

  candidates.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.group.displayOrder - b.group.displayOrder;
  });

  const results: RecommendedCommunityGroup[] = [];
  const seenLinks = new Set<string>();
  const seenIds = new Set<string>();

  for (const { group } of candidates) {
    if (seenIds.has(group.id)) continue;
    if (seenLinks.has(group.effectiveLink)) continue;

    seenIds.add(group.id);
    seenLinks.add(group.effectiveLink);

    results.push({
      id: group.id,
      category: group.category,
      regionName: group.groupName.replace(/\s+Jobs(\s+Group)?$/i, "").trim(),
      groupName: group.groupName,
      description: group.description,
      link: group.effectiveLink,
      isCommonFallback: group.isCommonFallback,
    });

    if (results.length >= limit) break;
  }

  return results;
}
