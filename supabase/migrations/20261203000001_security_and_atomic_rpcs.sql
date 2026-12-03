-- Zenoway Security Hardening, Privacy RLS, & Atomic Transactional RPCs
-- Date: 2026-12-03

-- ============================================================================
-- 1. PROFILES & JOBS: Lock down public PII/email reads via direct PostgREST
-- ============================================================================
-- Prevent direct anon/authenticated PostgREST queries from scraping jobs.mail;
-- Next.js server routes read via service_role and mask mail before responding.
DROP POLICY IF EXISTS "Public users can view published jobs" ON public.jobs;

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS is_public BOOLEAN NOT NULL DEFAULT FALSE;

DROP POLICY IF EXISTS "Anyone can view candidate profiles" ON public.profiles;
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE OR REPLACE FUNCTION public.prevent_profile_role_escalation()
RETURNS TRIGGER AS $$
BEGIN
  -- Authenticated browser sessions cannot set or elevate their own role
  IF auth.uid() IS NOT NULL THEN
    IF TG_OP = 'INSERT' THEN
      NEW.role := 'candidate';
    ELSIF NEW.role IS DISTINCT FROM OLD.role THEN
      RAISE EXCEPTION 'Modifying profile role is not permitted';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_prevent_profile_role_escalation ON public.profiles;
CREATE TRIGGER trg_prevent_profile_role_escalation
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_profile_role_escalation();

-- ============================================================================
-- 2. STORAGE BUCKETS: Fix SQL OR precedence & make candidate resumes private
-- ============================================================================
DROP POLICY IF EXISTS "Users can upload their own avatar" ON storage.objects;
CREATE POLICY "Users can upload their own avatar"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'avatars' AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR name LIKE auth.uid()::text || '.%'
    )
  );

DROP POLICY IF EXISTS "Users can update their own avatar" ON storage.objects;
CREATE POLICY "Users can update their own avatar"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'avatars' AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR name LIKE auth.uid()::text || '.%'
    )
  );

-- Make resumes bucket private so unauthenticated users cannot list or download all CVs
UPDATE storage.buckets
SET public = false
WHERE id = 'resumes';

DROP POLICY IF EXISTS "Public resume access" ON storage.objects;
DROP POLICY IF EXISTS "Users can view own resume" ON storage.objects;
CREATE POLICY "Users can view own resume"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'resumes' AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR name LIKE auth.uid()::text || '/%'
    )
  );

DROP POLICY IF EXISTS "Users can upload their own resume" ON storage.objects;
CREATE POLICY "Users can upload their own resume"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'resumes' AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR name LIKE auth.uid()::text || '/%'
    )
  );

DROP POLICY IF EXISTS "Users can update their own resume" ON storage.objects;
CREATE POLICY "Users can update their own resume"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'resumes' AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR name LIKE auth.uid()::text || '/%'
    )
  );

DROP POLICY IF EXISTS "Users can delete their own resume" ON storage.objects;
CREATE POLICY "Users can delete their own resume"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'resumes' AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR name LIKE auth.uid()::text || '/%'
    )
  );

-- ============================================================================
-- 3. PAYMENTS & REFERRALS: Prevent payment replay & preserve partner ledger
-- ============================================================================
CREATE UNIQUE INDEX IF NOT EXISTS idx_unlocked_unique_razorpay_payment_id
  ON public.unlocked_job_emails (razorpay_payment_id)
  WHERE razorpay_payment_id IS NOT NULL
    AND razorpay_payment_id <> ''
    AND razorpay_payment_id NOT LIKE 'free_%';

-- Preserve partner conversion records even if an applicant later deletes their account
ALTER TABLE public.referral_conversions
  ALTER COLUMN applicant_user_id DROP NOT NULL;

DO $$
DECLARE
  fk_name TEXT;
BEGIN
  SELECT tc.constraint_name INTO fk_name
  FROM information_schema.table_constraints tc
  JOIN information_schema.key_column_usage kcu
    ON tc.constraint_name = kcu.constraint_name
   AND tc.table_schema = kcu.table_schema
  WHERE tc.table_schema = 'public'
    AND tc.table_name = 'referral_conversions'
    AND tc.constraint_type = 'FOREIGN KEY'
    AND kcu.column_name = 'applicant_user_id'
  LIMIT 1;

  IF fk_name IS NOT NULL THEN
    EXECUTE format('ALTER TABLE public.referral_conversions DROP CONSTRAINT %I', fk_name);
  END IF;
END $$;

ALTER TABLE public.referral_conversions
  ADD CONSTRAINT referral_conversions_applicant_user_id_fkey
  FOREIGN KEY (applicant_user_id)
  REFERENCES auth.users(id)
  ON DELETE SET NULL;

-- ============================================================================
-- 4. ATOMIC RPCs: Job ID generation, view/copy counters, referral payouts/unlocks
-- ============================================================================
CREATE SEQUENCE IF NOT EXISTS public.job_id_seq START WITH 1000;

CREATE OR REPLACE FUNCTION public.next_job_id()
RETURNS TEXT AS $$
DECLARE
  max_existing BIGINT;
  seq_val BIGINT;
BEGIN
  -- Serialize sequence sync + allocation so concurrent inserts never reset backwards
  PERFORM pg_advisory_xact_lock(hashtext('public.next_job_id'));

  -- Ensure sequence is never behind manually inserted JOB{number} rows
  SELECT COALESCE(MAX((substring(id FROM '^JOB(\d+)$'))::BIGINT), 999)
  INTO max_existing
  FROM public.jobs
  WHERE id ~ '^JOB\d+$'
    AND length(substring(id FROM '^JOB(\d+)$')) <= 7;

  PERFORM setval(
    'public.job_id_seq',
    GREATEST(max_existing, (SELECT last_value FROM public.job_id_seq)),
    true
  );

  seq_val := nextval('public.job_id_seq');
  RETURN 'JOB' || seq_val::TEXT;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.increment_job_counter(
  p_job_id TEXT,
  p_column TEXT
)
RETURNS VOID AS $$
BEGIN
  IF p_column = 'views' THEN
    UPDATE public.jobs
    SET views = COALESCE(views, 0) + 1
    WHERE id = p_job_id;
  ELSIF p_column = 'email_copy_count' THEN
    UPDATE public.jobs
    SET email_copy_count = COALESCE(email_copy_count, 0) + 1
    WHERE id = p_job_id;
  ELSE
    RAISE EXCEPTION 'Unsupported counter column: %', p_column;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.request_referral_payout(
  p_user_id UUID,
  p_upi_id TEXT,
  p_min_payout_paise INTEGER,
  p_payout_month TEXT
)
RETURNS JSONB AS $$
DECLARE
  v_earned INTEGER;
  v_deducted INTEGER;
  v_available INTEGER;
  v_payout_id UUID;
BEGIN
  -- Ensure partner row exists and lock it for the duration of this transaction
  INSERT INTO public.referral_partners (id, referral_code, status)
  VALUES (p_user_id, 'zen_' || substr(replace(gen_random_uuid()::TEXT, '-', ''), 1, 6), 'active')
  ON CONFLICT (id) DO NOTHING;

  PERFORM 1
  FROM public.referral_partners
  WHERE id = p_user_id
  FOR UPDATE;

  SELECT COALESCE(SUM(commission_amount_paise), 0)
  INTO v_earned
  FROM public.referral_conversions
  WHERE partner_id = p_user_id
    AND status IN ('eligible', 'paid');

  SELECT COALESCE(SUM(amount_paise), 0)
  INTO v_deducted
  FROM public.referral_payouts
  WHERE partner_id = p_user_id
    AND status IN ('paid', 'pending', 'processing');

  v_available := GREATEST(v_earned - v_deducted, 0);

  IF v_available < p_min_payout_paise THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', format('Minimum payout threshold is ₹%s. Current available balance is ₹%s.', p_min_payout_paise / 100, v_available / 100)
    );
  END IF;

  UPDATE public.referral_partners
  SET upi_id = p_upi_id,
      updated_at = now()
  WHERE id = p_user_id;

  INSERT INTO public.referral_payouts (
    partner_id,
    amount_paise,
    upi_id,
    status,
    payout_month
  )
  VALUES (
    p_user_id,
    v_available,
    p_upi_id,
    'pending',
    p_payout_month
  )
  RETURNING id INTO v_payout_id;

  RETURN jsonb_build_object(
    'success', true,
    'payout_id', v_payout_id
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.redeem_referral_balance_for_job_unlock(
  p_user_id UUID,
  p_job_id TEXT,
  p_unlock_cost_paise INTEGER,
  p_payout_month TEXT
)
RETURNS JSONB AS $$
DECLARE
  v_job RECORD;
  v_already_unlocked BOOLEAN;
  v_earned INTEGER;
  v_deducted INTEGER;
  v_available INTEGER;
  v_payout_id UUID;
BEGIN
  SELECT id, title, company, mail, status
  INTO v_job
  FROM public.jobs
  WHERE id = p_job_id
    AND (status = 'published' OR status IS NULL);

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'Job opportunity not found.');
  END IF;

  IF v_job.mail IS NULL OR btrim(v_job.mail) = '' THEN
    RETURN jsonb_build_object('success', false, 'error', 'Recruiter contact email not available for this role.');
  END IF;

  SELECT EXISTS (
    SELECT 1
    FROM public.unlocked_job_emails
    WHERE user_id = p_user_id
      AND job_id = p_job_id
      AND status = 'paid'
  ) INTO v_already_unlocked;

  IF v_already_unlocked THEN
    RETURN jsonb_build_object(
      'success', true,
      'already_unlocked', true,
      'email', btrim(v_job.mail)
    );
  END IF;

  -- Lock partner row before checking and deducting balance
  PERFORM 1
  FROM public.referral_partners
  WHERE id = p_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', format('Insufficient referral balance. You have ₹0, but ₹%s is required.', p_unlock_cost_paise / 100)
    );
  END IF;

  SELECT COALESCE(SUM(commission_amount_paise), 0)
  INTO v_earned
  FROM public.referral_conversions
  WHERE partner_id = p_user_id
    AND status IN ('eligible', 'paid');

  SELECT COALESCE(SUM(amount_paise), 0)
  INTO v_deducted
  FROM public.referral_payouts
  WHERE partner_id = p_user_id
    AND status IN ('paid', 'pending', 'processing');

  v_available := GREATEST(v_earned - v_deducted, 0);

  IF v_available < p_unlock_cost_paise THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', format('Insufficient referral balance. You have ₹%s, but ₹%s is required.', v_available / 100, p_unlock_cost_paise / 100)
    );
  END IF;

  INSERT INTO public.referral_payouts (
    partner_id,
    amount_paise,
    upi_id,
    status,
    payout_month,
    transaction_ref,
    admin_notes,
    processed_at
  )
  VALUES (
    p_user_id,
    p_unlock_cost_paise,
    'internal_job_unlock',
    'paid',
    p_payout_month,
    'job_' || v_job.id,
    format('Redeemed ₹%s referral balance to unlock job: %s (%s)', p_unlock_cost_paise / 100, COALESCE(v_job.title, 'Job'), COALESCE(v_job.company, '')),
    now()
  )
  RETURNING id INTO v_payout_id;

  INSERT INTO public.unlocked_job_emails (
    user_id,
    job_id,
    amount,
    currency,
    razorpay_order_id,
    razorpay_payment_id,
    status,
    updated_at
  )
  VALUES (
    p_user_id,
    v_job.id,
    p_unlock_cost_paise,
    'INR',
    'ref_balance_' || v_payout_id::TEXT,
    'ref_balance_' || v_payout_id::TEXT,
    'paid',
    now()
  )
  ON CONFLICT (user_id, job_id) DO UPDATE SET
    amount = EXCLUDED.amount,
    currency = EXCLUDED.currency,
    razorpay_order_id = EXCLUDED.razorpay_order_id,
    razorpay_payment_id = EXCLUDED.razorpay_payment_id,
    status = 'paid',
    updated_at = now();

  RETURN jsonb_build_object(
    'success', true,
    'already_unlocked', false,
    'email', btrim(v_job.mail),
    'remaining_balance', GREATEST((v_available - p_unlock_cost_paise) / 100.0, 0)
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Restrict privileged RPC execution to service_role only
REVOKE ALL ON FUNCTION public.next_job_id() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.next_job_id() TO service_role;

REVOKE ALL ON FUNCTION public.increment_job_counter(TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.increment_job_counter(TEXT, TEXT) TO service_role;

REVOKE ALL ON FUNCTION public.request_referral_payout(UUID, TEXT, INTEGER, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.request_referral_payout(UUID, TEXT, INTEGER, TEXT) TO service_role;

REVOKE ALL ON FUNCTION public.redeem_referral_balance_for_job_unlock(UUID, TEXT, INTEGER, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.redeem_referral_balance_for_job_unlock(UUID, TEXT, INTEGER, TEXT) TO service_role;
