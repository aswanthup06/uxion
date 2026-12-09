-- Add unique LinkedIn-style public username slug to candidate profiles (zenoway.online/in/<username>)
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS username TEXT;

-- Enforce canonical lowercase alphanumeric + single-hyphen slug format (3-30 chars)
ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS chk_profiles_username_format;

ALTER TABLE public.profiles
  ADD CONSTRAINT chk_profiles_username_format
  CHECK (
    username IS NULL OR
    (
      username ~ '^[a-z0-9](?:[a-z0-9-]{1,28}[a-z0-9])?$'
      AND username NOT LIKE '%--%'
    )
  );

-- Enforce case-insensitive uniqueness across all profiles that have claimed a username
CREATE UNIQUE INDEX IF NOT EXISTS idx_profiles_username_lower
  ON public.profiles (LOWER(username))
  WHERE username IS NOT NULL;
