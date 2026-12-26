-- ============================================================================
-- Migration: 0012_contact_attachments_and_social_platforms.sql
-- Purpose:
--   1. Allow Discord & X in public.social_links cleanly without removing existing platforms.
--   2. Seed configurable NULL URLs for Discord & X (never fabricated) if not present.
--   3. Add attachments JSONB column to public.contact_messages for uploaded file metadata.
--   4. Allow DOC/DOCX mime types inside private admin-uploads storage bucket.
-- ============================================================================

ALTER TABLE public.social_links
  DROP CONSTRAINT IF EXISTS social_links_platform_check;

ALTER TABLE public.social_links
  ADD CONSTRAINT social_links_platform_check
  CHECK (
    platform IN (
      'instagram',
      'linkedin',
      'github',
      'discord',
      'x',
      'behance',
      'email',
      'website'
    )
  );

INSERT INTO public.social_links (platform, label, handle, url, display_order, is_published)
VALUES
  ('discord', 'Discord', 'Discord', NULL, 5, true),
  ('x', 'X', 'X', NULL, 6, true)
ON CONFLICT (platform) DO NOTHING;

ALTER TABLE public.contact_messages
  ADD COLUMN IF NOT EXISTS attachments JSONB NOT NULL DEFAULT '[]'::jsonb;

UPDATE storage.buckets
SET allowed_mime_types = ARRAY[
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/svg+xml',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
]
WHERE id = 'admin-uploads';
