-- Migration to add Job Preferences (target_roles, target_locations, work_modes) to candidate profiles
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS target_roles TEXT[] DEFAULT '{}',
ADD COLUMN IF NOT EXISTS target_locations TEXT[] DEFAULT '{}',
ADD COLUMN IF NOT EXISTS work_modes TEXT[] DEFAULT '{}';
