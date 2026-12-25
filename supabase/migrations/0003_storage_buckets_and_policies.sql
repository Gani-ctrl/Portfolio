-- ============================================================================
-- Migration: 0003_storage_buckets_and_policies.sql
-- Purpose: Configure Supabase Storage buckets & least-privilege policies
-- Buckets (5):
--   1. profile-assets     (Public read only for published portrait/hero images)
--   2. project-assets     (Public read only for project screenshots/thumbnails)
--   3. certificate-assets (Private by default; public read ONLY under 'public/' prefix)
--   4. resume-assets      (Public read for approved resume PDF under 'public/' prefix)
--   5. portfolio-assets   (Public read only for approved editorial media under 'public/')
-- ============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  (
    'profile-assets',
    'profile-assets',
    true,
    5242880, -- 5 MiB
    ARRAY['image/jpeg', 'image/png', 'image/webp']
  ),
  (
    'project-assets',
    'project-assets',
    true,
    8388608, -- 8 MiB
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml']
  ),
  (
    'certificate-assets',
    'certificate-assets',
    false, -- Private bucket: sensitive originals require signed URLs; public previews live under public/
    10485760, -- 10 MiB
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
  ),
  (
    'resume-assets',
    'resume-assets',
    true,
    5242880, -- 5 MiB
    ARRAY['application/pdf']
  ),
  (
    'portfolio-assets',
    'portfolio-assets',
    true,
    8388608, -- 8 MiB
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml', 'application/pdf']
  )
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Public Read Policies (restricted strictly to approved buckets and safe prefixes)
CREATE POLICY "Public read profile and project assets"
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (
    bucket_id IN ('profile-assets', 'project-assets', 'resume-assets', 'portfolio-assets')
    AND (storage.foldername(name))[1] = 'public'
  );

CREATE POLICY "Public read approved certificate previews only"
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (
    bucket_id = 'certificate-assets'
    AND (storage.foldername(name))[1] = 'public'
  );

-- Authenticated Portfolio Admin Read (for private originals & verification PDFs)
CREATE POLICY "Admin read all portfolio storage"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id IN ('profile-assets', 'project-assets', 'certificate-assets', 'resume-assets', 'portfolio-assets')
    AND public.is_portfolio_admin()
  );

-- Authorized Upload Policy (no anonymous uploads)
CREATE POLICY "Admin insert portfolio storage"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id IN ('profile-assets', 'project-assets', 'certificate-assets', 'resume-assets', 'portfolio-assets')
    AND public.is_portfolio_admin()
  );

-- Authorized Update Policy
CREATE POLICY "Admin update portfolio storage"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id IN ('profile-assets', 'project-assets', 'certificate-assets', 'resume-assets', 'portfolio-assets')
    AND public.is_portfolio_admin()
  )
  WITH CHECK (
    bucket_id IN ('profile-assets', 'project-assets', 'certificate-assets', 'resume-assets', 'portfolio-assets')
    AND public.is_portfolio_admin()
  );

-- Authorized Delete Policy
CREATE POLICY "Admin delete portfolio storage"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id IN ('profile-assets', 'project-assets', 'certificate-assets', 'resume-assets', 'portfolio-assets')
    AND public.is_portfolio_admin()
  );
