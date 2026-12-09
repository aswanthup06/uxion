-- Add candidate hiring expectation fields + candidate access requests & notifications tables

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS expected_salary TEXT,
  ADD COLUMN IF NOT EXISTS notice_period TEXT;

-- Track recruiter/visitor requests to view candidate Basic Details (CTC/Notice) or Direct Contact (Phone/Email/Resume)
CREATE TABLE IF NOT EXISTS public.candidate_access_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  requester_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  candidate_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  request_type TEXT NOT NULL CHECK (request_type IN ('basic_request', 'contact_request')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'declined')),
  requester_name TEXT,
  requester_company TEXT,
  requester_role TEXT,
  requester_note TEXT,
  responded_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_requester_not_candidate CHECK (requester_id <> candidate_id)
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_candidate_access_unique_pair
  ON public.candidate_access_requests (requester_id, candidate_id, request_type);

CREATE INDEX IF NOT EXISTS idx_candidate_access_candidate_status
  ON public.candidate_access_requests (candidate_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_candidate_access_requester
  ON public.candidate_access_requests (requester_id, candidate_id);

ALTER TABLE public.candidate_access_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view involved candidate access requests" ON public.candidate_access_requests;
CREATE POLICY "Users can view involved candidate access requests"
  ON public.candidate_access_requests FOR SELECT
  TO authenticated
  USING (auth.uid() = requester_id OR auth.uid() = candidate_id);

-- Unified live notifications inbox per user
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  request_id UUID REFERENCES public.candidate_access_requests(id) ON DELETE CASCADE,
  category TEXT NOT NULL CHECK (category IN ('opportunity', 'hiring', 'activity')),
  type TEXT NOT NULL CHECK (
    type IN (
      'basic_request',
      'contact_request',
      'basic_approved',
      'contact_approved',
      'request_declined',
      'system'
    )
  ),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_created
  ON public.notifications (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_notifications_user_unread
  ON public.notifications (user_id, is_read)
  WHERE is_read = FALSE;

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own notifications" ON public.notifications;
CREATE POLICY "Users can view own notifications"
  ON public.notifications FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own notifications" ON public.notifications;
CREATE POLICY "Users can update own notifications"
  ON public.notifications FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
