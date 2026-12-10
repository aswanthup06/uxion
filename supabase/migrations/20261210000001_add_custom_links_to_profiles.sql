-- Add custom_links JSONB array column for additional candidate portfolio/social links
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS custom_links JSONB DEFAULT '[]'::jsonb;

ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_custom_links_is_array;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_custom_links_is_array
  CHECK (custom_links IS NULL OR jsonb_typeof(custom_links) = 'array');
