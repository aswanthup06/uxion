// scripts/seedDummyCandidates.mjs
// Seeds (or cleans up) 5 fully filled, 100%-complete public candidate profiles
// across auth.users and public.profiles for testing /candidates and /admin/candidates.
//
// Usage:
//   npm run seed:candidates         -> Create/update 5 complete public candidate profiles
//   npm run seed:candidates:clean   -> Remove all 5 seeded dummy candidates

import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, "../.env.local") });
dotenv.config({ path: path.resolve(__dirname, "../.env") });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error("❌ Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const DUMMY_CANDIDATES = [
  {
    email: "demo.talent1@zenoway.local",
    username: "aarav-mehta",
    full_name: "Aarav Mehta",
    avatar_url:
      "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80",
    headline: "Senior Product Designer & Design Systems Lead",
    location: "Bengaluru, Karnataka",
    phone: "+91 98765 11001",
    expected_salary: "₹32 – 38 LPA",
    notice_period: "30 days",
    summary:
      "Product Designer with 6+ years of experience crafting scalable design systems and zero-to-one B2B SaaS workflows across fintech and developer tools. Focused on accessible UI architecture and crisp micro-interactions.",
    skills: ["Figma", "Design Systems", "Design Tokens", "Prototyping", "UX Research"],
    categories: ["UI/UX & Product Design"],
    target_roles: ["Product Designer", "Design System Specialist"],
    target_locations: ["Bengaluru, Karnataka", "Remote · Pan-India"],
    work_modes: ["Remote", "Hybrid"],
    linkedin_url: "https://linkedin.com/in/demo-aarav-mehta",
    portfolio_url: "https://aaravmehta.design",
    github_url: "https://github.com/demo-aarav",
    resume_url: "demo/aarav-mehta-resume.pdf",
    resume_name: "Aarav_Mehta_Resume.pdf",
    educations: [
      {
        id: "demo-edu-1a",
        degree: "B.Des. Interaction Design",
        institution: "National Institute of Design (NID)",
        field_of_study: "Digital Product & Systems",
        start_year: "2015",
        end_year: "2019",
        is_current: false,
        grade: "8.9 CGPA",
      },
    ],
    experiences: [
      {
        id: "demo-exp-1a",
        role: "Senior Product Designer",
        company: "KiteScale Labs",
        company_url: "https://example.com",
        start_date: "2023-02",
        end_date: null,
        is_current: true,
        description:
          "Led the Chroma multi-brand design system across 85+ components and improved sprint delivery speed by 40%.",
      },
      {
        id: "demo-exp-1b",
        role: "Product Designer",
        company: "ZetaFlow Commerce",
        company_url: null,
        start_date: "2020-04",
        end_date: "2023-01",
        is_current: false,
        description:
          "Redesigned merchant checkout and analytics workflows for 100k+ SMB storefronts.",
      },
    ],
    projects: [
      {
        id: "demo-proj-1a",
        title: "Chroma Design System 2.0",
        category: "Multi-brand UI & token system",
        role: "Lead Designer",
        year: "2025",
        thumbnail_url: "/projects/chroma-design-system.svg",
        description:
          "Scalable design system spanning 85+ accessible React components, automated Figma token sync, and light/dark theme architecture.",
        impact: "Used by 60+ engineers · 42% faster sprint delivery",
        tags: ["Figma Tokens", "Tailwind CSS", "Radix UI", "Storybook"],
        demo_url: "https://example.com/chroma",
        is_featured: true,
      },
      {
        id: "demo-proj-1b",
        title: "SwiftPay Merchant POS",
        category: "Mobile payment UX",
        role: "Senior UI/UX Designer",
        year: "2023",
        thumbnail_url: "/projects/swiftpay-pos.svg",
        description:
          "Streamlined QR reconciliation and instant settlement notifications for retail merchants.",
        impact: "65% faster reconciliation · 4.9 rating",
        tags: ["Mobile UX", "Prototyping", "User Research"],
        demo_url: "https://example.com/swiftpay",
        is_featured: false,
      },
    ],
  },
  {
    email: "demo.talent2@zenoway.local",
    username: "diya-nair",
    full_name: "Diya Nair",
    avatar_url:
      "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=400&q=80",
    headline: "Staff Frontend Engineer (React & Next.js)",
    location: "Kochi, Kerala",
    phone: "+91 98765 11002",
    expected_salary: "₹28 – 34 LPA",
    notice_period: "15 days",
    summary:
      "Frontend & Design Engineer specializing in high-performance Next.js App Router applications, Core Web Vitals optimization, and accessible UI component libraries using TypeScript and Tailwind CSS.",
    skills: ["Next.js", "TypeScript", "React", "Tailwind CSS", "Web Vitals"],
    categories: ["Frontend & UI Engineering"],
    target_roles: ["Frontend Developer", "Next.js Developer", "UI Engineer"],
    target_locations: ["Kochi, Kerala", "Bengaluru, Karnataka", "Remote · Worldwide"],
    work_modes: ["Remote", "Hybrid"],
    linkedin_url: "https://linkedin.com/in/demo-diya-nair",
    portfolio_url: "https://diyanair.dev",
    github_url: "https://github.com/demo-diya",
    resume_url: "demo/diya-nair-resume.pdf",
    resume_name: "Diya_Nair_Resume.pdf",
    educations: [
      {
        id: "demo-edu-2a",
        degree: "B.Tech Computer Science",
        institution: "Model Engineering College, Kochi",
        field_of_study: "Software Engineering",
        start_year: "2015",
        end_year: "2019",
        is_current: false,
        grade: "8.7 CGPA",
      },
    ],
    experiences: [
      {
        id: "demo-exp-2a",
        role: "Staff Frontend Engineer",
        company: "FinPulse Cloud",
        company_url: "https://example.com",
        start_date: "2022-06",
        end_date: null,
        is_current: true,
        description:
          "Architected real-time analytics dashboards in Next.js & TypeScript, cutting LCP from 3.4s to 1.1s.",
      },
      {
        id: "demo-exp-2b",
        role: "Senior Frontend Developer",
        company: "PixelCraft Studio",
        company_url: null,
        start_date: "2019-05",
        end_date: "2022-05",
        is_current: false,
        description:
          "Delivered 12+ responsive SaaS web apps with 98+ Lighthouse scores.",
      },
    ],
    projects: [
      {
        id: "demo-proj-2a",
        title: "PulseAnalytics Enterprise Suite",
        category: "Real-time B2B dashboard",
        role: "Staff Frontend Engineer",
        year: "2025",
        thumbnail_url: "/projects/pulse-analytics.svg",
        description:
          "High-throughput financial telemetry and anomaly detection interface built with Next.js, TypeScript, and streaming Server Components.",
        impact: "38% faster anomaly triage · 1.1s LCP",
        tags: ["Next.js", "TypeScript", "Tailwind CSS", "WebSockets"],
        demo_url: "https://example.com/pulse",
        is_featured: true,
      },
      {
        id: "demo-proj-2b",
        title: "Chroma React Primitives",
        category: "Open-source UI kit",
        role: "Core Maintainer",
        year: "2024",
        thumbnail_url: "/projects/chroma-design-system.svg",
        description:
          "Zero-runtime accessible primitive library built on Radix and Tailwind CSS v4.",
        impact: "2.4k GitHub stars · 100% keyboard accessible",
        tags: ["React", "Accessibility", "TypeScript"],
        demo_url: "https://example.com/primitives",
        is_featured: false,
      },
    ],
  },
  {
    email: "demo.talent3@zenoway.local",
    username: "rohan-kulkarni",
    full_name: "Rohan Kulkarni",
    avatar_url:
      "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80",
    headline: "Full Stack Engineer (Next.js, Node.js, Postgres)",
    location: "Pune, Maharashtra",
    phone: "+91 98765 11003",
    expected_salary: "₹24 – 30 LPA",
    notice_period: "Immediate",
    summary:
      "Full Stack Developer with 5 years of experience building multi-tenant B2B platforms with Supabase, PostgreSQL, Node.js, and Next.js. Comfortable owning features from database schema design to polished UI.",
    skills: ["Next.js", "Node.js", "PostgreSQL", "Supabase", "TypeScript"],
    categories: ["Full Stack Development"],
    target_roles: ["Full Stack Developer", "Backend Developer"],
    target_locations: ["Pune, Maharashtra", "Bengaluru, Karnataka", "Remote · Pan-India"],
    work_modes: ["Hybrid", "On-site", "Remote"],
    linkedin_url: "https://linkedin.com/in/demo-rohan-kulkarni",
    portfolio_url: "https://rohankulkarni.dev",
    github_url: "https://github.com/demo-rohan",
    resume_url: "demo/rohan-kulkarni-resume.pdf",
    resume_name: "Rohan_Kulkarni_Resume.pdf",
    educations: [
      {
        id: "demo-edu-3a",
        degree: "B.E. Information Technology",
        institution: "Pune Institute of Computer Technology",
        field_of_study: "Distributed Systems",
        start_year: "2016",
        end_year: "2020",
        is_current: false,
        grade: "8.4 CGPA",
      },
    ],
    experiences: [
      {
        id: "demo-exp-3a",
        role: "Senior Full Stack Engineer",
        company: "NextWave Digital",
        company_url: "https://example.com",
        start_date: "2021-08",
        end_date: null,
        is_current: true,
        description:
          "Built billing, Razorpay webhook idempotency, and role-based RLS data models on Supabase Postgres.",
      },
    ],
    projects: [
      {
        id: "demo-proj-3a",
        title: "SwiftPay Ledger & Settlement API",
        category: "Fintech infrastructure",
        role: "Lead Full Stack Engineer",
        year: "2025",
        thumbnail_url: "/projects/swiftpay-pos.svg",
        description:
          "Atomic PostgreSQL ledger with idempotent webhook processing and real-time merchant reconciliation dashboard.",
        impact: "99.99% settlement accuracy · 50k+ daily txns",
        tags: ["PostgreSQL", "Next.js", "Supabase", "Razorpay"],
        demo_url: "https://example.com/ledger",
        is_featured: true,
      },
    ],
  },
  {
    email: "demo.talent4@zenoway.local",
    username: "ananya-iyer",
    full_name: "Ananya Iyer",
    avatar_url:
      "https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=400&q=80",
    headline: "Visual & Brand Designer (Design Systems & Motion)",
    location: "Mumbai, Maharashtra",
    phone: "+91 98765 11004",
    expected_salary: "₹18 – 24 LPA",
    notice_period: "30 days",
    summary:
      "Visual & Brand Designer crafting cohesive product identities, marketing systems, and interactive web experiences for fast-growing SaaS startups across India and Europe.",
    skills: ["Brand Identity", "Figma", "Visual Design", "Illustration", "Motion Design"],
    categories: ["Graphic & Visual Design", "UI/UX & Product Design"],
    target_roles: ["Visual Designer", "Brand Designer", "UI/UX Designer"],
    target_locations: ["Mumbai, Maharashtra", "Remote · Pan-India"],
    work_modes: ["Hybrid", "Remote"],
    linkedin_url: "https://linkedin.com/in/demo-ananya-iyer",
    portfolio_url: "https://ananyaiyer.studio",
    github_url: null,
    resume_url: "demo/ananya-iyer-resume.pdf",
    resume_name: "Ananya_Iyer_Resume.pdf",
    educations: [
      {
        id: "demo-edu-4a",
        degree: "B.Des. Communication Design",
        institution: "IDC School of Design, IIT Bombay",
        field_of_study: "Visual & Brand Identity",
        start_year: "2017",
        end_year: "2021",
        is_current: false,
        grade: "9.1 CPI",
      },
    ],
    experiences: [
      {
        id: "demo-exp-4a",
        role: "Senior Brand & Visual Designer",
        company: "BrightPath AI",
        company_url: "https://example.com",
        start_date: "2022-03",
        end_date: null,
        is_current: true,
        description:
          "Directed product rebrand, custom icon library, and interactive launch pages that lifted signups by 31%.",
      },
    ],
    projects: [
      {
        id: "demo-proj-4a",
        title: "Chroma Brand & Iconography System",
        category: "Brand & Visual Identity",
        role: "Lead Visual Designer",
        year: "2025",
        thumbnail_url: "/projects/chroma-design-system.svg",
        description:
          "Designed a 240-icon bespoke system, editorial typography scale, and dark/light brand guidelines.",
        impact: "+31% landing conversion · Adopted across 4 products",
        tags: ["Brand Identity", "Figma", "Typography", "Iconography"],
        demo_url: "https://example.com/brand",
        is_featured: true,
      },
    ],
  },
  {
    email: "demo.talent5@zenoway.local",
    username: "karthik-reddy",
    full_name: "Karthik Reddy",
    avatar_url:
      "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=400&q=80",
    headline: "Product Growth & Technical SEO Lead",
    location: "Hyderabad, Telangana",
    phone: "+91 98765 11005",
    expected_salary: "₹22 – 28 LPA",
    notice_period: "30 days",
    summary:
      "Growth and Technical SEO Lead with 4+ years scaling organic acquisition, programmatic SEO landing pages, and lifecycle activation funnels for developer-first SaaS products.",
    skills: ["Technical SEO", "Product Analytics", "Content Strategy", "A/B Testing", "SQL"],
    categories: ["Marketing, SEO & Growth"],
    target_roles: ["Growth Marketer", "SEO Specialist"],
    target_locations: ["Hyderabad, Telangana", "Bengaluru, Karnataka", "Remote · Pan-India"],
    work_modes: ["Remote", "On-site"],
    linkedin_url: "https://linkedin.com/in/demo-karthik-reddy",
    portfolio_url: "https://karthikgrowth.in",
    github_url: null,
    resume_url: "demo/karthik-reddy-resume.pdf",
    resume_name: "Karthik_Reddy_Resume.pdf",
    educations: [
      {
        id: "demo-edu-5a",
        degree: "B.Tech Electronics & Communication",
        institution: "IIIT Hyderabad",
        field_of_study: "Product & Analytics",
        start_year: "2017",
        end_year: "2021",
        is_current: false,
        grade: "8.5 CGPA",
      },
    ],
    experiences: [
      {
        id: "demo-exp-5a",
        role: "Product Growth Lead",
        company: "CloudScale India",
        company_url: "https://example.com",
        start_date: "2021-11",
        end_date: null,
        is_current: true,
        description:
          "Scaled organic search traffic 4x via programmatic Next.js landing pages and structured schema markup.",
      },
    ],
    projects: [
      {
        id: "demo-proj-5a",
        title: "PulseAnalytics Growth & SEO Engine",
        category: "Programmatic SEO & Funnel",
        role: "Growth Lead",
        year: "2025",
        thumbnail_url: "/projects/pulse-analytics.svg",
        description:
          "Built 600+ programmatic comparison pages and activation cohort tracking in PostHog + Postgres.",
        impact: "4x organic signups · 28% Day-7 retention lift",
        tags: ["Technical SEO", "Analytics", "Conversion Optimization"],
        demo_url: "https://example.com/growth",
        is_featured: true,
      },
    ],
  },
];

async function findAuthUserByEmail(email) {
  const { data, error } = await supabase.auth.admin.listUsers({ perPage: 1000 });
  if (error) throw error;
  return (data?.users || []).find(
    (u) => (u.email || "").toLowerCase() === email.toLowerCase()
  );
}

async function cleanDummyCandidates() {
  console.log("🧹 Removing seeded dummy candidates...");
  const { data, error } = await supabase.auth.admin.listUsers({ perPage: 1000 });
  if (error) throw error;

  const dummyEmails = new Set(DUMMY_CANDIDATES.map((c) => c.email.toLowerCase()));
  const toDelete = (data?.users || []).filter((u) =>
    dummyEmails.has((u.email || "").toLowerCase())
  );

  for (const user of toDelete) {
    await supabase.from("profiles").delete().eq("id", user.id);
    const { error: delErr } = await supabase.auth.admin.deleteUser(user.id);
    if (delErr) {
      console.warn(`⚠️ Failed to delete auth user ${user.email}:`, delErr.message);
    } else {
      console.log(`🗑️ Deleted ${user.email}`);
    }
  }

  console.log(`✅ Removed ${toDelete.length} dummy candidate(s).`);
}

async function seedDummyCandidates() {
  console.log(`🌱 Seeding ${DUMMY_CANDIDATES.length} 100%-complete public dummy candidates...`);

  for (const cand of DUMMY_CANDIDATES) {
    const metadataPayload = {
      username: cand.username,
      full_name: cand.full_name,
      expected_salary: cand.expected_salary,
      notice_period: cand.notice_period,
      avatar_url: cand.avatar_url,
      resume_url: cand.resume_url,
      resume_name: cand.resume_name,
      skills: cand.skills,
      experiences: cand.experiences,
      educations: cand.educations,
      projects: cand.projects,
      categories: cand.categories,
      target_roles: cand.target_roles,
      target_locations: cand.target_locations,
      work_modes: cand.work_modes,
      linkedin_url: cand.linkedin_url,
      portfolio_url: cand.portfolio_url,
      github_url: cand.github_url,
      is_public: true,
      is_dummy: true,
    };

    let authUser = await findAuthUserByEmail(cand.email);
    if (!authUser) {
      const { data: created, error: createErr } =
        await supabase.auth.admin.createUser({
          email: cand.email,
          password: `DemoPass_${Math.random().toString(36).slice(2, 12)}!`,
          email_confirm: true,
          user_metadata: metadataPayload,
        });
      if (createErr) throw createErr;
      authUser = created.user;
    } else {
      const { error: updAuthErr } = await supabase.auth.admin.updateUserById(
        authUser.id,
        { user_metadata: metadataPayload }
      );
      if (updAuthErr) throw updAuthErr;
    }

    const profileRow = {
      id: authUser.id,
      username: cand.username,
      email: cand.email,
      full_name: cand.full_name,
      avatar_url: cand.avatar_url,
      headline: cand.headline,
      phone: cand.phone,
      expected_salary: cand.expected_salary,
      notice_period: cand.notice_period,
      location: cand.location,
      summary: cand.summary,
      resume_url: cand.resume_url,
      resume_name: cand.resume_name,
      skills: cand.skills,
      experiences: cand.experiences,
      educations: cand.educations,
      projects: cand.projects,
      categories: cand.categories,
      target_roles: cand.target_roles,
      target_locations: cand.target_locations,
      work_modes: cand.work_modes,
      linkedin_url: cand.linkedin_url,
      portfolio_url: cand.portfolio_url,
      github_url: cand.github_url,
      role: "candidate",
      is_public: true,
      updated_at: new Date().toISOString(),
    };

    const compatRow = { ...profileRow };
    let upsertSuccess = false;
    while (!upsertSuccess) {
      const { error: upsertErr } = await supabase
        .from("profiles")
        .upsert(compatRow, { onConflict: "id" });

      if (!upsertErr) {
        upsertSuccess = true;
        break;
      }

      if (upsertErr.message.includes("column")) {
        let stripped = false;
        for (const col of [
          "projects",
          "educations",
          "username",
          "is_public",
          "expected_salary",
          "notice_period",
        ]) {
          if (upsertErr.message.includes(col) && col in compatRow) {
            delete compatRow[col];
            stripped = true;
          }
        }
        if (!stripped) throw upsertErr;
      } else {
        throw upsertErr;
      }
    }

    console.log(`✅ Seeded ${cand.full_name} (${cand.email})`);
  }

  console.log("🎉 Done! Visit /candidates or /admin/candidates to view them.");
  console.log("💡 Run `npm run seed:candidates:clean` anytime to remove them.");
}

const isClean = process.argv.includes("--clean");
(isClean ? cleanDummyCandidates() : seedDummyCandidates()).catch((err) => {
  console.error("❌ Error:", err);
  process.exit(1);
});
