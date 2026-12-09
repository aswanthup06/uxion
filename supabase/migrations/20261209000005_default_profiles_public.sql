-- Default all candidate profiles to public on Talents (users can still opt out to private)
ALTER TABLE public.profiles
  ALTER COLUMN is_public SET DEFAULT TRUE;

UPDATE public.profiles
SET is_public = TRUE
WHERE is_public = FALSE;
