-- ============================================================================
-- Migration: 0014_role_images.sql
-- Purpose: Add persistent Supabase Storage image reference columns to public.roles
--   without duplicating tables or modifying unrelated records.
-- ============================================================================

ALTER TABLE public.roles
  ADD COLUMN IF NOT EXISTS image_storage_bucket TEXT NOT NULL DEFAULT 'portfolio-assets',
  ADD COLUMN IF NOT EXISTS image_storage_path TEXT;
