-- Add educations JSONB array column to candidate profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS educations JSONB NOT NULL DEFAULT '[]'::jsonb;
