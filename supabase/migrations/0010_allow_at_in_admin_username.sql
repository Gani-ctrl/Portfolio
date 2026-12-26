-- ============================================================================
-- Migration: 0010_allow_at_in_admin_username.sql
-- Purpose: Allow '@' in admin_users.username (for handles such as Ganesh@1038)
--          and enforce case-insensitive uniqueness via lower(username).
-- ============================================================================

ALTER TABLE public.admin_users
  DROP CONSTRAINT IF EXISTS admin_users_username_check;

ALTER TABLE public.admin_users
  ADD CONSTRAINT admin_users_username_check
  CHECK (char_length(username) BETWEEN 3 AND 64 AND username ~ '^[a-zA-Z0-9.@_-]+$');

CREATE UNIQUE INDEX IF NOT EXISTS idx_admin_users_username_lower
  ON public.admin_users (lower(username));
