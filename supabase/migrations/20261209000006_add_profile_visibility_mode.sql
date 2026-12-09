-- Add 3-state profile visibility:
--   'public'   -> Listed in /candidates directory & accessible via direct link
--   'unlisted' -> Hidden from /candidates directory, accessible via direct resume/profile link
--   'private'  -> Locked; only visible to the profile owner
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS visibility TEXT NOT NULL DEFAULT 'public';

ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_visibility_check;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_visibility_check
  CHECK (visibility IN ('public', 'unlisted', 'private'));

-- Preserve existing hidden profiles as 'unlisted' so resume links continue working
UPDATE public.profiles
SET visibility = 'unlisted'
WHERE is_public = FALSE AND visibility = 'public';
