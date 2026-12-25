-- ============================================================================
-- Migration: 0002_rls_security_policies.sql
-- Purpose: Enable strict Row Level Security (RLS) across all 12 tables
-- Security Model:
--   - Public (anon, authenticated): Read-only access ONLY to published catalog records.
--   - Public contact submission: Insert-only access on contact_messages with constraints.
--   - Public SELECT/UPDATE/DELETE on contact_messages: Strictly denied (service_role/admin only).
--   - Catalog writes: Strictly restricted to service_role (backend admin API).
-- ============================================================================

-- Helper check for portfolio admin JWT claim (if authenticated dashboard is added later)
CREATE OR REPLACE FUNCTION public.is_portfolio_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN COALESCE(
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'portfolio_admin',
    false
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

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
  USING (setting_key = 'default' OR public.is_portfolio_admin());

CREATE POLICY "Public read published social_links"
  ON public.social_links FOR SELECT
  TO anon, authenticated
  USING (is_published = true OR public.is_portfolio_admin());

CREATE POLICY "Public read published technology_categories"
  ON public.technology_categories FOR SELECT
  TO anon, authenticated
  USING (is_published = true OR public.is_portfolio_admin());

CREATE POLICY "Public read technologies of published categories"
  ON public.technologies FOR SELECT
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.technology_categories tc
      WHERE tc.id = technologies.category_id AND tc.is_published = true
    )
    OR public.is_portfolio_admin()
  );

CREATE POLICY "Public read published projects"
  ON public.projects FOR SELECT
  TO anon, authenticated
  USING (is_published = true OR public.is_portfolio_admin());

CREATE POLICY "Public read public project_media"
  ON public.project_media FOR SELECT
  TO anon, authenticated
  USING (
    is_public = true
    AND EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = project_media.project_id AND p.is_published = true
    )
    OR public.is_portfolio_admin()
  );

CREATE POLICY "Public read published certificates"
  ON public.certificates FOR SELECT
  TO anon, authenticated
  USING (is_published = true OR public.is_portfolio_admin());

CREATE POLICY "Public read published roles"
  ON public.roles FOR SELECT
  TO anon, authenticated
  USING (is_published = true OR public.is_portfolio_admin());

CREATE POLICY "Public read role_skills"
  ON public.role_skills FOR SELECT
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.roles r
      WHERE r.id = role_skills.role_id AND r.is_published = true
    )
    OR public.is_portfolio_admin()
  );

CREATE POLICY "Public read role_projects"
  ON public.role_projects FOR SELECT
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.roles r
      WHERE r.id = role_projects.role_id AND r.is_published = true
    )
    AND EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = role_projects.project_id AND p.is_published = true
    )
    OR public.is_portfolio_admin()
  );

CREATE POLICY "Public read role_certificates"
  ON public.role_certificates FOR SELECT
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.roles r
      WHERE r.id = role_certificates.role_id AND r.is_published = true
    )
    AND EXISTS (
      SELECT 1 FROM public.certificates c
      WHERE c.id = role_certificates.certificate_id AND c.is_published = true
    )
    OR public.is_portfolio_admin()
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
  USING (public.is_portfolio_admin());

CREATE POLICY "Admin update contact_messages"
  ON public.contact_messages FOR UPDATE
  TO authenticated
  USING (public.is_portfolio_admin())
  WITH CHECK (public.is_portfolio_admin());

CREATE POLICY "Admin delete contact_messages"
  ON public.contact_messages FOR DELETE
  TO authenticated
  USING (public.is_portfolio_admin());

-- 3. Explicit Admin Write Policies for Catalog Tables (service_role bypasses RLS natively)
CREATE POLICY "Admin write projects"
  ON public.projects FOR ALL
  TO authenticated
  USING (public.is_portfolio_admin())
  WITH CHECK (public.is_portfolio_admin());

CREATE POLICY "Admin write certificates"
  ON public.certificates FOR ALL
  TO authenticated
  USING (public.is_portfolio_admin())
  WITH CHECK (public.is_portfolio_admin());

CREATE POLICY "Admin write site_settings"
  ON public.site_settings FOR ALL
  TO authenticated
  USING (public.is_portfolio_admin())
  WITH CHECK (public.is_portfolio_admin());
