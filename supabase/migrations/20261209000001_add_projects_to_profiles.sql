-- Add projects JSONB array column to candidate profiles
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS projects JSONB NOT NULL DEFAULT '[]'::jsonb;

-- Create project-thumbnails public storage bucket
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'project-thumbnails',
  'project-thumbnails',
  true,
  2097152, -- 2MB limit (compressed 16:10 WebP thumbnails are typically ~40-120KB)
  ARRAY['image/webp', 'image/jpeg', 'image/png', 'image/avif']
)
ON CONFLICT (id) DO UPDATE SET
  public = true,
  file_size_limit = 2097152,
  allowed_mime_types = ARRAY['image/webp', 'image/jpeg', 'image/png', 'image/avif'];

-- Allow public read access to project thumbnails
DROP POLICY IF EXISTS "Public project thumbnail access" ON storage.objects;
CREATE POLICY "Public project thumbnail access"
ON storage.objects FOR SELECT
USING (bucket_id = 'project-thumbnails');

-- Allow authenticated users to upload their own project thumbnails under <uid>/<file>
DROP POLICY IF EXISTS "Users can upload own project thumbnails" ON storage.objects;
CREATE POLICY "Users can upload own project thumbnails"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'project-thumbnails' AND
  (storage.foldername(name))[1] = auth.uid()::text
);

-- Allow authenticated users to update their own project thumbnails
DROP POLICY IF EXISTS "Users can update own project thumbnails" ON storage.objects;
CREATE POLICY "Users can update own project thumbnails"
ON storage.objects FOR UPDATE
TO authenticated
USING (
  bucket_id = 'project-thumbnails' AND
  (storage.foldername(name))[1] = auth.uid()::text
);

-- Allow authenticated users to delete their own project thumbnails
DROP POLICY IF EXISTS "Users can delete own project thumbnails" ON storage.objects;
CREATE POLICY "Users can delete own project thumbnails"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'project-thumbnails' AND
  (storage.foldername(name))[1] = auth.uid()::text
);
