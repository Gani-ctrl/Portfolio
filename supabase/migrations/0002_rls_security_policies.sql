-- ============================================================================
-- Migration: 0002_rls_security_policies.sql
-- Purpose: Enable strict Row Level Security (RLS) across all 12 tables
-- Security Model:
--   - Public (anon, authenticated): Read-only access ONLY to published catalog records.
--   - Public contact submission: Insert-only access on contact_messages with constraints.
--   - Public SELECT/UPDATE/DELETE on contact_messages: Strictly denied (service_role/admin only).
--   - Catalog writes: Strictly restricted to service_role (backend admin API).
-- ============================================================================

-- Helper check for portfolio admin JWT claim (SECURITY INVOKER + pinned search_path)
CREATE OR REPLACE FUNCTION public.is_portfolio_admin()
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY INVOKER
STABLE
SET search_path = ''
AS $$
BEGIN
  RETURN COALESCE(
    ((SELECT auth.jwt()) -> 'app_metadata' ->> 'role') = 'portfolio_admin',
    false
  );
END;
$$;

-- Data API role grants (combined with strict RLS below)
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_portfolio_admin() TO anon, authenticated;
GRANT SELECT ON
  public.site_settings,
  public.social_links,
  public.technology_categories,
  public.technologies,
  public.projects,
  public.project_media,
  public.certificates,
  public.roles,
  public.role_skills,
  public.role_projects,
  public.role_certificates
TO anon, authenticated;
GRANT INSERT ON public.contact_messages TO anon, authenticated;
REVOKE SELECT, UPDATE, DELETE ON public.contact_messages FROM anon;

-- Enable RLS on every table (never disable RLS)
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.social_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.technology_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.technologies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_media ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.certificates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.role_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.role_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.role_certificates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;

-- 1. Public Read-Only Policies on Approved Portfolio Content
CREATE POLICY "Public read site_settings"
  ON public.site_settings FOR SELECT
  TO anon, authenticated
  USING (setting_key = 'default' OR (SELECT public.is_portfolio_admin()));

CREATE POLICY "Public read published social_links"
  ON public.social_links FOR SELECT
  TO anon, authenticated
  USING (is_published = true OR (SELECT public.is_portfolio_admin()));

CREATE POLICY "Public read published technology_categories"
  ON public.technology_categories FOR SELECT
  TO anon, authenticated
  USING (is_published = true OR (SELECT public.is_portfolio_admin()));

CREATE POLICY "Public read technologies of published categories"
  ON public.technologies FOR SELECT
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.technology_categories tc
      WHERE tc.id = technologies.category_id AND tc.is_published = true
    )
    OR (SELECT public.is_portfolio_admin())
  );

CREATE POLICY "Public read published projects"
  ON public.projects FOR SELECT
  TO anon, authenticated
  USING (is_published = true OR (SELECT public.is_portfolio_admin()));

CREATE POLICY "Public read public project_media"
  ON public.project_media FOR SELECT
  TO anon, authenticated
  USING (
    (
      is_public = true
      AND EXISTS (
        SELECT 1 FROM public.projects p
        WHERE p.id = project_media.project_id AND p.is_published = true
      )
    )
    OR (SELECT public.is_portfolio_admin())
  );

CREATE POLICY "Public read published certificates"
  ON public.certificates FOR SELECT
  TO anon, authenticated
  USING (is_published = true OR (SELECT public.is_portfolio_admin()));

CREATE POLICY "Public read published roles"
  ON public.roles FOR SELECT
  TO anon, authenticated
  USING (is_published = true OR (SELECT public.is_portfolio_admin()));

CREATE POLICY "Public read role_skills"
  ON public.role_skills FOR SELECT
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.roles r
      WHERE r.id = role_skills.role_id AND r.is_published = true
    )
    OR (SELECT public.is_portfolio_admin())
  );

CREATE POLICY "Public read role_projects"
  ON public.role_projects FOR SELECT
  TO anon, authenticated
  USING (
    (
      EXISTS (
        SELECT 1 FROM public.roles r
        WHERE r.id = role_projects.role_id AND r.is_published = true
      )
      AND EXISTS (
        SELECT 1 FROM public.projects p
        WHERE p.id = role_projects.project_id AND p.is_published = true
      )
    )
    OR (SELECT public.is_portfolio_admin())
  );

CREATE POLICY "Public read role_certificates"
  ON public.role_certificates FOR SELECT
  TO anon, authenticated
  USING (
    (
      EXISTS (
        SELECT 1 FROM public.roles r
        WHERE r.id = role_certificates.role_id AND r.is_published = true
      )
      AND EXISTS (
        SELECT 1 FROM public.certificates c
        WHERE c.id = role_certificates.certificate_id AND c.is_published = true
      )
    )
    OR (SELECT public.is_portfolio_admin())
  );

-- 2. Contact Messages Policies (Write-once for public, Admin-only read/manage)
CREATE POLICY "Public insert contact_messages with validation"
  ON public.contact_messages FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    status = 'new'
    AND char_length(trim(sender_name)) >= 2
    AND sender_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'
    AND char_length(trim(subject)) >= 3
    AND char_length(trim(message)) >= 10
  );

CREATE POLICY "Admin read contact_messages"
  ON public.contact_messages FOR SELECT
  TO authenticated
  USING ((SELECT public.is_portfolio_admin()));

CREATE POLICY "Admin update contact_messages"
  ON public.contact_messages FOR UPDATE
  TO authenticated
  USING ((SELECT public.is_portfolio_admin()))
  WITH CHECK ((SELECT public.is_portfolio_admin()));

CREATE POLICY "Admin delete contact_messages"
  ON public.contact_messages FOR DELETE
  TO authenticated
  USING ((SELECT public.is_portfolio_admin()));

-- 3. Explicit Admin Write Policies (split INSERT/UPDATE/DELETE to avoid overlapping SELECT policy warnings)
CREATE POLICY "Admin insert projects"
  ON public.projects FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.is_portfolio_admin()));

CREATE POLICY "Admin update projects"
  ON public.projects FOR UPDATE TO authenticated
  USING ((SELECT public.is_portfolio_admin()))
  WITH CHECK ((SELECT public.is_portfolio_admin()));

CREATE POLICY "Admin delete projects"
  ON public.projects FOR DELETE TO authenticated
  USING ((SELECT public.is_portfolio_admin()));

CREATE POLICY "Admin insert certificates"
  ON public.certificates FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.is_portfolio_admin()));

CREATE POLICY "Admin update certificates"
  ON public.certificates FOR UPDATE TO authenticated
  USING ((SELECT public.is_portfolio_admin()))
  WITH CHECK ((SELECT public.is_portfolio_admin()));

CREATE POLICY "Admin delete certificates"
  ON public.certificates FOR DELETE TO authenticated
  USING ((SELECT public.is_portfolio_admin()));

CREATE POLICY "Admin insert site_settings"
  ON public.site_settings FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.is_portfolio_admin()));

CREATE POLICY "Admin update site_settings"
  ON public.site_settings FOR UPDATE TO authenticated
  USING ((SELECT public.is_portfolio_admin()))
  WITH CHECK ((SELECT public.is_portfolio_admin()));

CREATE POLICY "Admin delete site_settings"
  ON public.site_settings FOR DELETE TO authenticated
  USING ((SELECT public.is_portfolio_admin()));
