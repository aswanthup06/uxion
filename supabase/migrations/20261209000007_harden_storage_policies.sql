-- Harden Supabase Storage RLS policies:
-- 1. Add WITH CHECK clauses to UPDATE policies on avatars, resumes, and project-thumbnails.
-- 2. Replace broad public SELECT directory listing on avatars and project-thumbnails with owner-only SELECT
--    (public = true on the buckets still serves direct public object URLs without exposing bucket listing).
-- 3. Add owner DELETE policy on avatars.

-- Avatars: replace public listing with owner-only listing
DROP POLICY IF EXISTS "Public avatar access" ON storage.objects;
DROP POLICY IF EXISTS "Avatar images are publicly accessible" ON storage.objects;
DROP POLICY IF EXISTS "Users can view own avatar" ON storage.objects;
CREATE POLICY "Users can view own avatar"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'avatars' AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR name LIKE auth.uid()::text || '.%'
    )
  );

-- Avatars: UPDATE with matching WITH CHECK
DROP POLICY IF EXISTS "Users can update their own avatar" ON storage.objects;
CREATE POLICY "Users can update their own avatar"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'avatars' AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR name LIKE auth.uid()::text || '.%'
    )
  )
  WITH CHECK (
    bucket_id = 'avatars' AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR name LIKE auth.uid()::text || '.%'
    )
  );

-- Avatars: allow owners to delete their own avatar
DROP POLICY IF EXISTS "Users can delete their own avatar" ON storage.objects;
CREATE POLICY "Users can delete their own avatar"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'avatars' AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR name LIKE auth.uid()::text || '.%'
    )
  );

-- Resumes: UPDATE with matching WITH CHECK
DROP POLICY IF EXISTS "Users can update their own resume" ON storage.objects;
CREATE POLICY "Users can update their own resume"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'resumes' AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR name LIKE auth.uid()::text || '/%'
    )
  )
  WITH CHECK (
    bucket_id = 'resumes' AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR name LIKE auth.uid()::text || '/%'
    )
  );

-- Project Thumbnails: replace public listing with owner-only listing
DROP POLICY IF EXISTS "Public project thumbnail access" ON storage.objects;
DROP POLICY IF EXISTS "Users can view own project thumbnails" ON storage.objects;
CREATE POLICY "Users can view own project thumbnails"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'project-thumbnails' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );

-- Project Thumbnails: UPDATE with matching WITH CHECK
DROP POLICY IF EXISTS "Users can update own project thumbnails" ON storage.objects;
CREATE POLICY "Users can update own project thumbnails"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'project-thumbnails' AND
    (storage.foldername(name))[1] = auth.uid()::text
  )
  WITH CHECK (
    bucket_id = 'project-thumbnails' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );
