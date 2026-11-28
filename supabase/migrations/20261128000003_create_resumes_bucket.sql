-- Create resumes public storage bucket
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'resumes',
  'resumes',
  true,
  1048576, -- 1MB strict limit
  ARRAY['application/pdf']
)
ON CONFLICT (id) DO UPDATE SET
  public = true,
  file_size_limit = 1048576,
  allowed_mime_types = ARRAY['application/pdf'];

-- Allow public access to read candidate resumes
DROP POLICY IF EXISTS "Public resume access" ON storage.objects;
CREATE POLICY "Public resume access"
ON storage.objects FOR SELECT
USING (bucket_id = 'resumes');

-- Allow authenticated users to upload their own resume
DROP POLICY IF EXISTS "Users can upload their own resume" ON storage.objects;
CREATE POLICY "Users can upload their own resume"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'resumes' AND
  (storage.foldername(name))[1] = auth.uid()::text OR name LIKE auth.uid()::text || '/%'
);

-- Allow authenticated users to update their own resume
DROP POLICY IF EXISTS "Users can update their own resume" ON storage.objects;
CREATE POLICY "Users can update their own resume"
ON storage.objects FOR UPDATE
TO authenticated
USING (
  bucket_id = 'resumes' AND
  (storage.foldername(name))[1] = auth.uid()::text OR name LIKE auth.uid()::text || '/%'
);

-- Allow authenticated users to delete their own resume
DROP POLICY IF EXISTS "Users can delete their own resume" ON storage.objects;
CREATE POLICY "Users can delete their own resume"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'resumes' AND
  (storage.foldername(name))[1] = auth.uid()::text OR name LIKE auth.uid()::text || '/%'
);
