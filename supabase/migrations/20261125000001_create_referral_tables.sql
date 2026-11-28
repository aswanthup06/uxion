-- Migration: Create referral system tables
-- File: supabase/migrations/20261125000001_create_referral_tables.sql
-- Enables Zenoway's referral partner program with 30-day attribution, verified ₹5 unlock commission, and monthly UPI payouts.

-- 1. Referral Partners
CREATE TABLE IF NOT EXISTS public.referral_partners (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  referral_code TEXT UNIQUE NOT NULL,
  upi_id TEXT,
  status TEXT NOT NULL DEFAULT 'active', -- 'active', 'suspended', 'banned'
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_referral_partners_code ON public.referral_partners(referral_code);

-- 2. Referral Conversions (credited on verified ₹5 employer-contact unlocks)
CREATE TABLE IF NOT EXISTS public.referral_conversions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  partner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  applicant_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  job_id TEXT NOT NULL,
  razorpay_payment_id TEXT NOT NULL UNIQUE,
  unlock_amount_paise INTEGER NOT NULL DEFAULT 500, -- ₹5 payment (500 paise)
  commission_amount_paise INTEGER NOT NULL DEFAULT 200, -- ₹2 launch offer (200 paise), ₹1 post-launch (100 paise)
  status TEXT NOT NULL DEFAULT 'eligible', -- 'eligible', 'under_review', 'refunded', 'rejected', 'paid'
  rejection_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT unique_partner_job_applicant UNIQUE (partner_id, job_id, applicant_user_id)
);

CREATE INDEX IF NOT EXISTS idx_ref_conv_partner_status ON public.referral_conversions(partner_id, status);
CREATE INDEX IF NOT EXISTS idx_ref_conv_job_id ON public.referral_conversions(job_id);
CREATE INDEX IF NOT EXISTS idx_ref_conv_created_at ON public.referral_conversions(created_at);

-- 3. Monthly Referral Payout Requests
CREATE TABLE IF NOT EXISTS public.referral_payouts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  partner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  amount_paise INTEGER NOT NULL, -- >= 50000 (₹500 INR)
  upi_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending', -- 'pending', 'processing', 'paid', 'rejected'
  payout_month TEXT NOT NULL, -- e.g. '2026-11'
  transaction_ref TEXT, -- UPI UTR / Transaction reference ID
  admin_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  processed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_ref_payouts_partner ON public.referral_payouts(partner_id);
CREATE INDEX IF NOT EXISTS idx_ref_payouts_status ON public.referral_payouts(status);

-- 4. Enable Row Level Security (RLS)
ALTER TABLE public.referral_partners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referral_conversions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referral_payouts ENABLE ROW LEVEL SECURITY;

-- 5. RLS Policies
DROP POLICY IF EXISTS "Partners can view own record" ON public.referral_partners;
CREATE POLICY "Partners can view own record"
  ON public.referral_partners FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "Partners can view own conversions" ON public.referral_conversions;
CREATE POLICY "Partners can view own conversions"
  ON public.referral_conversions FOR SELECT
  TO authenticated
  USING (auth.uid() = partner_id);

DROP POLICY IF EXISTS "Partners can view own payouts" ON public.referral_payouts;
CREATE POLICY "Partners can view own payouts"
  ON public.referral_payouts FOR SELECT
  TO authenticated
  USING (auth.uid() = partner_id);

-- Note: Privileged inserts and updates occur server-side with SUPABASE_SERVICE_ROLE_KEY.
