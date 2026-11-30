export type CandidateCategory =
  | "UI/UX & Product Design"
  | "Frontend & UI Engineering"
  | "Full Stack Development"
  | "Graphic & Visual Design"
  | "Marketing, SEO & Growth";

export type WorkMode = "Remote" | "Hybrid" | "On-site";
export type Availability = "Immediate" | "2 Weeks" | "1 Month" | "Freelance";
export type ExperienceLevel = "Junior" | "Mid-Level" | "Senior" | "Lead";

export interface DemoCandidate {
  id: string;
  name: string;
  role: string;
  category: CandidateCategory;
  avatarUrl: string;
  location: string;
  preferredLocations: string[];
  readyToRelocate: boolean;
  workMode: WorkMode;
  availability: Availability;
  experienceYears: number;
  experienceLevel: ExperienceLevel;
  rateOrSalary: string;
  bio: string;
  skills: string[];
  verified: boolean;
  featured: boolean;
  lastActive: string;
  activeDaysAgo: number;
}

export const CANDIDATE_CATEGORIES: CandidateCategory[] = [
  "UI/UX & Product Design",
  "Frontend & UI Engineering",
  "Full Stack Development",
  "Graphic & Visual Design",
  "Marketing, SEO & Growth",
];

export const WORK_MODES: WorkMode[] = ["Remote", "Hybrid", "On-site"];
export const AVAILABILITIES: Availability[] = [
  "Immediate",
  "2 Weeks",
  "1 Month",
  "Freelance",
];
export const EXPERIENCE_LEVELS: ExperienceLevel[] = [
  "Junior",
  "Mid-Level",
  "Senior",
  "Lead",
];

export const DEMO_CANDIDATES: DemoCandidate[] = [
  {
    id: "cand-1",
    name: "Aarav Mehta",
    role: "Senior Product Designer & Design Systems Lead",
    category: "UI/UX & Product Design",
    avatarUrl:
      "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80",
    location: "Bengaluru, Karnataka",
    preferredLocations: ["Bengaluru", "Mumbai", "Remote"],
    readyToRelocate: false,
    workMode: "Remote",
    availability: "Immediate",
    experienceYears: 6,
    experienceLevel: "Senior",
    rateOrSalary: "₹28L – ₹34L / yr",
    bio: "Crafted multi-brand design systems and zero-to-one SaaS workflows across fintech and developer tools. Obsessed with crisp micro-interactions and accessibility.",
    skills: ["Figma", "Design Systems", "Prototyping", "User Research", "Tokens"],
    verified: true,
    featured: true,
    lastActive: "Active today",
    activeDaysAgo: 0,
  },
  {
    id: "cand-2",
    name: "Diya Nair",
    role: "Staff Frontend Engineer (React & Next.js)",
    category: "Frontend & UI Engineering",
    avatarUrl:
      "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=400&q=80",
    location: "Kochi, Kerala",
    preferredLocations: ["Bengaluru", "Hyderabad", "Remote"],
    readyToRelocate: true,
    workMode: "Remote",
    availability: "2 Weeks",
    experienceYears: 7,
    experienceLevel: "Lead",
    rateOrSalary: "₹36L – ₹44L / yr",
    bio: "Specializes in high-performance Next.js applications, Core Web Vitals optimization, and accessible UI component libraries with TypeScript and Tailwind.",
    skills: ["Next.js", "TypeScript", "React", "Tailwind CSS", "Web Vitals"],
    verified: true,
    featured: true,
    lastActive: "Active today",
    activeDaysAgo: 0,
  },
  {
    id: "cand-3",
    name: "Rohan Kulkarni",
    role: "Full Stack Engineer (Node.js, Postgres, Next.js)",
    category: "Full Stack Development",
    avatarUrl:
      "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80",
    location: "Pune, Maharashtra",
    preferredLocations: ["Pune", "Bengaluru"],
    readyToRelocate: true,
    workMode: "Hybrid",
    availability: "Immediate",
    experienceYears: 5,
    experienceLevel: "Senior",
    rateOrSalary: "₹24L – ₹30L / yr",
    bio: "Built scalable multi-tenant B2B platforms with Supabase, PostgreSQL, and serverless APIs. Comfortable owning features from schema design to polished UI.",
    skills: ["Next.js", "Node.js", "PostgreSQL", "Supabase", "Docker"],
    verified: true,
    featured: false,
    lastActive: "Active 1d ago",
    activeDaysAgo: 1,
  },
  {
    id: "cand-4",
    name: "Meera Krishnan",
    role: "Brand & Visual Identity Designer",
    category: "Graphic & Visual Design",
    avatarUrl:
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80",
    location: "Chennai, Tamil Nadu",
    preferredLocations: ["Chennai", "Remote"],
    readyToRelocate: false,
    workMode: "Remote",
    availability: "Freelance",
    experienceYears: 4,
    experienceLevel: "Mid-Level",
    rateOrSalary: "₹2,200 / hr",
    bio: "Helps early-stage startups stand out with cohesive brand identities, editorial typography, pitch decks, and conversion-focused marketing visuals.",
    skills: ["Brand Identity", "Illustrator", "Figma", "Motion Graphics", "Typography"],
    verified: true,
    featured: true,
    lastActive: "Active 2d ago",
    activeDaysAgo: 2,
  },
  {
    id: "cand-5",
    name: "Kabir Malhotra",
    role: "Product & Growth Marketer (B2B SaaS)",
    category: "Marketing, SEO & Growth",
    avatarUrl:
      "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=400&q=80",
    location: "Gurugram, Haryana",
    preferredLocations: ["Delhi NCR", "Bengaluru", "Mumbai"],
    readyToRelocate: true,
    workMode: "Hybrid",
    availability: "2 Weeks",
    experienceYears: 5,
    experienceLevel: "Senior",
    rateOrSalary: "₹22L – ₹27L / yr",
    bio: "Scaled organic traffic 4x for two B2B SaaS products through programmatic SEO, lifecycle onboarding experiments, and high-intent content funnels.",
    skills: ["Technical SEO", "PLG", "Analytics", "Paid Acquisition", "Copywriting"],
    verified: false,
    featured: false,
    lastActive: "Active 3d ago",
    activeDaysAgo: 3,
  },
  {
    id: "cand-6",
    name: "Ananya Verma",
    role: "UI/UX Designer (Mobile & Consumer Apps)",
    category: "UI/UX & Product Design",
    avatarUrl:
      "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=400&q=80",
    location: "Mumbai, Maharashtra",
    preferredLocations: ["Mumbai", "Pune"],
    readyToRelocate: false,
    workMode: "On-site",
    availability: "1 Month",
    experienceYears: 3,
    experienceLevel: "Mid-Level",
    rateOrSalary: "₹16L – ₹20L / yr",
    bio: "Designed iOS and Android consumer experiences for 2M+ monthly active users. Strong focus on onboarding activation, usability testing, and motion.",
    skills: ["Figma", "Mobile UX", "User Flows", "Usability Testing", "Rive"],
    verified: true,
    featured: false,
    lastActive: "Active today",
    activeDaysAgo: 0,
  },
  {
    id: "cand-7",
    name: "Siddharth Rao",
    role: "Creative Frontend Developer (WebGL & Motion)",
    category: "Frontend & UI Engineering",
    avatarUrl:
      "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=400&q=80",
    location: "Hyderabad, Telangana",
    preferredLocations: ["Hyderabad", "Bengaluru", "Remote"],
    readyToRelocate: true,
    workMode: "Remote",
    availability: "Freelance",
    experienceYears: 4,
    experienceLevel: "Mid-Level",
    rateOrSalary: "₹2,800 / hr",
    bio: "Bridges design and engineering with fluid Framer Motion choreography, GSAP scroll narratives, and interactive product showcases.",
    skills: ["React", "Framer Motion", "Three.js", "CSS Grid", "TypeScript"],
    verified: true,
    featured: false,
    lastActive: "Active 1d ago",
    activeDaysAgo: 1,
  },
  {
    id: "cand-8",
    name: "Neha Deshmukh",
    role: "Senior Full Stack Developer (AI & SaaS)",
    category: "Full Stack Development",
    avatarUrl:
      "https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=400&q=80",
    location: "Bengaluru, Karnataka",
    preferredLocations: ["Bengaluru", "Pune"],
    readyToRelocate: false,
    workMode: "Hybrid",
    availability: "2 Weeks",
    experienceYears: 6,
    experienceLevel: "Senior",
    rateOrSalary: "₹32L – ₹38L / yr",
    bio: "Builds LLM-powered workflows, streaming chat interfaces, and reliable Postgres/Redis backends. Loves shipping clean, well-tested product iterations.",
    skills: ["TypeScript", "Next.js", "Python", "PostgreSQL", "AI SDK"],
    verified: true,
    featured: true,
    lastActive: "Active today",
    activeDaysAgo: 0,
  },
  {
    id: "cand-9",
    name: "Vikramaditya Sen",
    role: "3D & Visual Marketing Designer",
    category: "Graphic & Visual Design",
    avatarUrl:
      "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=400&q=80",
    location: "Kolkata, West Bengal",
    preferredLocations: ["Bengaluru", "Mumbai", "Remote"],
    readyToRelocate: true,
    workMode: "Remote",
    availability: "Immediate",
    experienceYears: 5,
    experienceLevel: "Senior",
    rateOrSalary: "₹18L – ₹23L / yr",
    bio: "Creates tactile 3D product renders, launch films, and dark-mode SaaS hero visuals using Blender, Spline, and Figma.",
    skills: ["Blender", "Spline", "Figma", "After Effects", "Art Direction"],
    verified: false,
    featured: false,
    lastActive: "Active 4d ago",
    activeDaysAgo: 4,
  },
  {
    id: "cand-10",
    name: "Ishita Banerjee",
    role: "Junior Product Designer",
    category: "UI/UX & Product Design",
    avatarUrl:
      "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=400&q=80",
    location: "New Delhi, Delhi",
    preferredLocations: ["Delhi NCR", "Gurugram", "Noida", "Bengaluru"],
    readyToRelocate: true,
    workMode: "Hybrid",
    availability: "Immediate",
    experienceYears: 1.5,
    experienceLevel: "Junior",
    rateOrSalary: "₹8L – ₹11L / yr",
    bio: "Detail-oriented designer transitioning from architecture into digital products. Strong visual hierarchy, wireframing, and component documentation skills.",
    skills: ["Figma", "Wireframing", "UI Design", "Design QA", "Notion"],
    verified: true,
    featured: false,
    lastActive: "Active 2d ago",
    activeDaysAgo: 2,
  },
  {
    id: "cand-11",
    name: "Arjun Pillai",
    role: "Frontend Architect & Accessibility Specialist",
    category: "Frontend & UI Engineering",
    avatarUrl:
      "https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&w=400&q=80",
    location: "Thiruvananthapuram, Kerala",
    preferredLocations: ["Kochi", "Bengaluru", "Remote"],
    readyToRelocate: false,
    workMode: "Remote",
    availability: "1 Month",
    experienceYears: 8,
    experienceLevel: "Lead",
    rateOrSalary: "₹40L – ₹48L / yr",
    bio: "Led frontend platform teams of 12+ engineers. Deep expertise in WCAG 2.2 compliance, monorepo tooling, and design-to-code automation.",
    skills: ["React", "Accessibility", "TypeScript", "Playwright", "Turborepo"],
    verified: true,
    featured: false,
    lastActive: "Active 5d ago",
    activeDaysAgo: 5,
  },
  {
    id: "cand-12",
    name: "Sanya Kapoor",
    role: "Content & Lifecycle Growth Strategist",
    category: "Marketing, SEO & Growth",
    avatarUrl:
      "https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?auto=format&fit=crop&w=400&q=80",
    location: "Jaipur, Rajasthan",
    preferredLocations: ["Delhi NCR", "Remote"],
    readyToRelocate: true,
    workMode: "Remote",
    availability: "Freelance",
    experienceYears: 3.5,
    experienceLevel: "Mid-Level",
    rateOrSalary: "₹1,800 / hr",
    bio: "Partners with founder-led teams to build high-converting landing pages, email sequences, and product-led case studies.",
    skills: ["Lifecycle Email", "SEO", "Conversion Copy", "HubSpot", "GA4"],
    verified: false,
    featured: false,
    lastActive: "Active 1d ago",
    activeDaysAgo: 1,
  },
];
