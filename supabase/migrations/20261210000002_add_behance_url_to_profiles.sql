-- Add dedicated behance_url column to public.profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS behance_url TEXT;
