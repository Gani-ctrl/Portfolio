-- ============================================================================
-- Migration: 0005_fk_covering_indexes.sql
-- Purpose: Add covering indexes for join foreign keys flagged by Performance Advisor
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_role_projects_project_id
  ON public.role_projects (project_id);

CREATE INDEX IF NOT EXISTS idx_role_certificates_certificate_id
  ON public.role_certificates (certificate_id);
