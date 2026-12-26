-- ============================================================================
-- Migration: 0013_harden_functions_and_grants.sql
-- Purpose:
--   1. Revoke public/anon/authenticated RPC execution on SECURITY DEFINER
--      event-trigger helper `public.rls_auto_enable()`.
--   2. Strip unused TRUNCATE/TRIGGER/REFERENCES privileges from Data API roles.
-- ============================================================================

REVOKE ALL ON FUNCTION public.rls_auto_enable() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rls_auto_enable() TO postgres, service_role;

REVOKE TRUNCATE, TRIGGER, REFERENCES ON ALL TABLES IN SCHEMA public FROM anon, authenticated;
