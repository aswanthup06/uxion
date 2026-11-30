-- Add categories array column to candidate profiles (supports multi-discipline candidates)
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS categories TEXT[] NOT NULL DEFAULT '{}';

-- Create GIN index for fast category-based candidate filtering
CREATE INDEX IF NOT EXISTS idx_profiles_categories ON public.profiles USING GIN (categories);
