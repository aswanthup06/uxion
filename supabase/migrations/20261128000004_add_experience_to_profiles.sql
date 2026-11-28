-- Add experiences JSONB array column to candidate profiles
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS experiences JSONB NOT NULL DEFAULT '[]'::jsonb;
