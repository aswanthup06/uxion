// scripts/seedTestData.mjs
// Seeds (or cleans up) realistic dummy jobs marked with is_test_data = true and TESTJOB* IDs
// so you can test search, filters, pagination, and admin moderation safely.
//
// Usage:
//   npm run seed:test         -> Insert/upsert 24 test jobs across statuses, categories, and work modes
//   npm run seed:test:clean   -> Remove all test jobs (is_test_data = true or id like 'TESTJOB%')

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
  auth: { persistSession: false },
});

const TITLES = [
  "Senior UI/UX Designer",
  "Product Designer",
  "Frontend Engineer (React / Next.js)",
  "Full Stack Developer",
  "UX Researcher",
  "Design Systems Lead",
  "Backend Engineer (Node.js)",
  "QA Automation Engineer",
];

const COMPANIES = [
  "TestFlow Labs",
  "PixelCraft Studio",
  "CloudScale India",
  "FinPulse Tech",
  "NextWave Digital",
  "BrightPath AI",
];

const LOCATIONS = [
  { label: "Bengaluru, Karnataka", city: "Bengaluru", state: "Karnataka", mode: "Hybrid" },
  { label: "Mumbai, Maharashtra", city: "Mumbai", state: "Maharashtra", mode: "Onsite" },
  { label: "Remote · Worldwide", city: null, state: null, mode: "Remote" },
  { label: "Hyderabad, Telangana", city: "Hyderabad", state: "Telangana", mode: "Hybrid" },
  { label: "Pune, Maharashtra", city: "Pune", state: "Maharashtra", mode: "Onsite" },
  { label: "Remote · India", city: null, state: null, mode: "Remote" },
];

const CATEGORIES = [
  "Design & Creative",
  "Software & Engineering",
  "Product & Strategy",
  "QA & Testing",
];

const EXPERIENCES = ["Fresher", "1-3 years", "3-5 years", "5+ years"];

function buildTestJobs(count = 24) {
  const now = Date.now();
  const rows = [];

  for (let i = 0; i < count; i++) {
    const id = `TESTJOB${9001 + i}`;
    const loc = LOCATIONS[i % LOCATIONS.length];
    const title = TITLES[i % TITLES.length];
    const company = COMPANIES[i % COMPANIES.length];
    const category = CATEGORIES[i % CATEGORIES.length];
    const experience = EXPERIENCES[i % EXPERIENCES.length];
    const postedDate = new Date(now - i * 18 * 60 * 60 * 1000).toISOString();

    // Mix statuses: 16 published, 5 draft (pending review), 3 archived
    const status = i < 16 ? "published" : i < 21 ? "draft" : "archived";
    const requiresReview = status === "draft";

    const salaryMin = i % 3 === 0 ? undefined : (6 + (i % 8)) * 100000;
    const salaryMax = salaryMin ? salaryMin + 400000 : undefined;
    const salary = salaryMin
      ? `₹${(salaryMin / 100000).toFixed(0)}L – ₹${(salaryMax / 100000).toFixed(0)}L / year`
      : "Not Disclosed";

    rows.push({
      id,
      title: `[TEST] ${title}`,
      company,
      location: loc.label,
      primary_city: loc.city,
      primary_state: loc.state,
      primary_country: "India",
      primary_country_code: "IN",
      work_mode: loc.mode,
      employment_type: i % 5 === 0 ? "INTERN" : "FULL_TIME",
      category,
      experience,
      salary,
      salary_min: salaryMin ?? null,
      salary_max: salaryMax ?? null,
      salary_currency: "INR",
      salary_period: "YEAR",
      salary_is_disclosed: Boolean(salaryMin),
      mail: `careers+${i + 1}@test.zenoway.local`,
      company_link: "https://example.com",
      apply: "",
      description: `Test job posting #${i + 1} for QA verification of ${category} roles at ${company}.`,
      posted_date: postedDate,
      status,
      requires_review: requiresReview,
      is_test_data: true,
      views: (i * 13) % 120,
    });
  }

  return rows;
}

async function cleanTestData() {
  console.log("🧹 Cleaning up test jobs (is_test_data = true or id like TESTJOB%)...");
  const { error: err1 } = await supabase.from("jobs").delete().eq("is_test_data", true);
  if (err1) throw err1;
  const { error: err2 } = await supabase.from("jobs").delete().like("id", "TESTJOB%");
  if (err2) throw err2;
  console.log("✅ All test jobs removed.");
}

async function seedTestData() {
  const jobs = buildTestJobs(24);
  console.log(`🌱 Upserting ${jobs.length} test jobs (TESTJOB9001–TESTJOB${9000 + jobs.length})...`);

  const { error } = await supabase.from("jobs").upsert(jobs, { onConflict: "id" });
  if (error) {
    console.error("❌ Failed to seed test jobs:", error.message);
    process.exit(1);
  }

  console.log("✅ Seeded 24 test jobs (16 published, 5 draft/pending, 3 archived).");
  console.log("💡 Run `npm run seed:test:clean` anytime to remove them.");
}

const isClean = process.argv.includes("--clean");
(isClean ? cleanTestData() : seedTestData()).catch((err) => {
  console.error("❌ Error:", err);
  process.exit(1);
});
