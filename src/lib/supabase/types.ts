// src/lib/supabase/types.ts
// Supabase database row definition and conversion types for Zenoway.

export type RemoteEligibilityType =
  | "WORLDWIDE"
  | "COUNTRIES"
  | "REGIONS"
  | "CITIES"
  | "UNSPECIFIED";

export interface DbLocation {
  id: string;
  country_code: string;
  country: string;
  state_code: string | null;
  state: string;
  city: string | null;
  aliases: string[];
  is_state_wide: boolean;
  is_active: boolean;
  created_at: string;
}

export interface DbJobLocation {
  id: string;
  job_id: string;
  location_id: string | null;
  city: string | null;
  state: string | null;
  country_code: string;
  locality: string | null;
  postal_code: string | null;
  is_primary: boolean;
  display_order: number;
  created_at: string;
}

export interface DbJob {
  id: string;
  title: string;
  company: string;
  location: string;
  experience: string;
  posted_date: string;
  salary: string | null;
  salary_min?: number | null;
  salary_max?: number | null;
  salary_currency?: string | null;
  salary_period?: string | null;
  salary_is_disclosed?: boolean | null;
  mail: string | null;
  company_link: string | null;
  apply: string | null;
  description: string;
  views: number;
  email_copy_count?: number;
  employment_type: string | null;
  work_mode: string | null;
  category: string | null;
  applicant_country: string | null;
  valid_through: string | null;
  is_test_data: boolean;
  status: "published" | "draft" | "archived";

  // Global structured location fields
  primary_city?: string | null;
  primary_state?: string | null;
  primary_state_code?: string | null;
  primary_country?: string | null;
  primary_country_code?: string | null;
  locality?: string | null;
  postal_code?: string | null;
  is_multi_location?: boolean;

  // Remote applicant eligibility (decoupled from office location)
  remote_eligibility_type?: RemoteEligibilityType | null;
  remote_eligibility_countries?: string[] | null;
  remote_eligibility_regions?: Array<{ countryCode: string; region: string; regionCode?: string }> | null;
  remote_eligibility_cities?: Array<{ countryCode: string; region: string; city: string }> | null;

  // Headquarters / Office reference
  hq_location_id?: string | null;

  // Audit and review flags
  raw_location?: string | null;
  work_mode_notes?: string | null;
  requires_review?: boolean;
  user_id?: string | null;

  created_at: string;
  updated_at: string;
}

export type DbJobInsert = Partial<Omit<DbJob, "created_at" | "updated_at">> & {
  title: string;
  company: string;
  location: string;
  description: string;
};

export type DbJobUpdate = Partial<Omit<DbJob, "id" | "created_at" | "updated_at">>;

export interface DbReferralPartner {
  id: string;
  referral_code: string;
  upi_id: string | null;
  status: "active" | "suspended" | "banned";
  created_at: string;
  updated_at: string;
}

export interface DbReferralConversion {
  id: string;
  partner_id: string;
  applicant_user_id: string;
  job_id: string;
  razorpay_payment_id: string;
  unlock_amount_paise: number;
  commission_amount_paise: number;
  status: "eligible" | "under_review" | "refunded" | "rejected" | "paid";
  rejection_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface DbReferralPayout {
  id: string;
  partner_id: string;
  amount_paise: number;
  upi_id: string;
  status: "pending" | "processing" | "paid" | "rejected";
  payout_month: string;
  transaction_ref: string | null;
  admin_notes: string | null;
  created_at: string;
  processed_at: string | null;
}

