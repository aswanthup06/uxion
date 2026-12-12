-- Add optional manual total years of experience override to profiles
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS experience_years numeric(4,1);
