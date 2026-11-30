// scripts/testSupabase.mjs
// Test script for Supabase connection, querying, and schema/migration verification.

import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, "../.env.local") });
dotenv.config({ path: path.resolve(__dirname, "../.env") });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

console.log("🔍 Checking Supabase Configuration...");
console.log(`URL: ${supabaseUrl || "❌ Not configured"}`);
console.log(`Key available: ${supabaseKey ? "✅ Yes" : "❌ No"}`);

if (!supabaseUrl || !supabaseKey) {
  console.error("❌ Supabase environment variables are missing.");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

const SCHEMA_CHECKS = [
  { label: "jobs (core)", table: "jobs", columns: "id, title, company, location, salary, posted_date, status, is_test_data" },
  { label: "jobs (location fields)", table: "jobs", columns: "primary_city, primary_state, work_mode_notes, remote_eligibility_type, hq_location_id" },
  { label: "jobs (category)", table: "jobs", columns: "category", migration: "20261030000001_add_job_category.sql" },
  { label: "jobs (email_copy_count)", table: "jobs", columns: "email_copy_count", migration: "20261112000001_add_job_email_copy_count.sql" },
  { label: "jobs (user_id)", table: "jobs", columns: "user_id", migration: "20261115000001_add_jobs_user_id.sql" },
  { label: "jobs (salary fields)", table: "jobs", columns: "salary_min, salary_max, salary_currency, salary_period, salary_is_disclosed", migration: "20261121000001_add_structured_salary_fields.sql" },
  { label: "jobs (requires_review)", table: "jobs", columns: "requires_review" },
  { label: "locations table", table: "locations", columns: "id", migration: "20261027000001_create_locations_tables.sql" },
  { label: "resumes table", table: "resumes", columns: "id", migration: "20261110000001_create_resumes_table.sql" },
  { label: "unlocked_job_emails table", table: "unlocked_job_emails", columns: "id", migration: "20261119_create_unlocked_job_emails.sql" },
  { label: "referral_partners table", table: "referral_partners", columns: "id", migration: "20261125000001_create_referral_tables.sql" },
  { label: "referral_conversions table", table: "referral_conversions", columns: "id", migration: "20261125000001_create_referral_tables.sql" },
  { label: "profiles (candidate preferences)", table: "profiles", columns: "target_locations, target_roles, work_modes, experiences", migration: "20261128000001_add_candidate_preferences.sql & 20261128000004_add_experience_to_profiles.sql" },
];

async function runTest() {
  try {
    console.log("\n📡 Fetching jobs from Supabase...");
    const { data, error, count } = await supabase
      .from("jobs")
      .select("id, title, company, location, salary, posted_date, status, is_test_data", {
        count: "exact",
      })
      .order("posted_date", { ascending: false })
      .limit(5);

    if (error) {
      console.error("❌ Supabase query failed:", error.message);
      process.exit(1);
    }

    console.log(`✅ Total jobs in database: ${count}`);
    console.log("📋 Recent jobs sample:");
    console.table(data);

    console.log("\n🧪 Verifying migrated tables and columns...");
    const missing = [];
    for (const check of SCHEMA_CHECKS) {
      const { error: checkError } = await supabase
        .from(check.table)
        .select(check.columns)
        .limit(1);

      if (checkError) {
        missing.push({ ...check, error: checkError.message });
        console.log(`❌ MISSING: ${check.label} -> ${checkError.message}${check.migration ? ` (migration: ${check.migration})` : ""}`);
      } else {
        console.log(`✅ OK: ${check.label}`);
      }
    }

    if (missing.length > 0) {
      console.log(`\n⚠️ ${missing.length} schema check(s) failed. Apply the listed migrations in supabase/migrations/ to resolve.`);
      process.exitCode = 1;
    } else {
      console.log("\n🎉 All Supabase connection and schema checks passed!");
    }
  } catch (err) {
    console.error("❌ Unexpected error:", err);
    process.exit(1);
  }
}

runTest();
