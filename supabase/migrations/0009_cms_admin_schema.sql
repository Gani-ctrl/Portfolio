-- ============================================================================
-- Migration: 0009_cms_admin_schema.sql
-- Purpose: Add private Admin CMS authentication, sessions, audit logs,
--   profile_settings, technology_roles, extended role/project/certificate/
--   technology/site_settings/contact_messages columns, and admin-uploads bucket.
-- Security: Preserves all existing portfolio data and enforces strict RLS.
-- ============================================================================

-- 1. Admin Users (server-only; anon/authenticated have zero Data API access)
CREATE TABLE IF NOT EXISTS public.admin_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username TEXT NOT NULL UNIQUE CHECK (char_length(username) BETWEEN 3 AND 64 AND username ~ '^[a-zA-Z0-9._-]+$'),
  display_name TEXT NOT NULL CHECK (char_length(display_name) BETWEEN 2 AND 100),
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'admin' CHECK (role IN ('super_admin', 'admin')),
  is_active BOOLEAN NOT NULL DEFAULT true,
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

DROP TRIGGER IF EXISTS trg_admin_users_updated_at ON public.admin_users;
CREATE TRIGGER trg_admin_users_updated_at
  BEFORE UPDATE ON public.admin_users
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.admin_users FROM anon, authenticated;
CREATE POLICY "Admin only access admin_users"
  ON public.admin_users FOR SELECT
  TO authenticated
  USING ((SELECT public.is_portfolio_admin()));

-- 2. Admin Sessions (token_hash & csrf_token_hash stored hashed, never raw)
CREATE TABLE IF NOT EXISTS public.admin_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_user_id UUID NOT NULL REFERENCES public.admin_users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  csrf_token_hash TEXT NOT NULL,
  remember_me BOOLEAN NOT NULL DEFAULT false,
  ip_hash TEXT,
  user_agent TEXT,
  expires_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ,
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_admin_sessions_admin_user_id
  ON public.admin_sessions (admin_user_id);
CREATE INDEX IF NOT EXISTS idx_admin_sessions_expires_at
  ON public.admin_sessions (expires_at);

ALTER TABLE public.admin_sessions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.admin_sessions FROM anon, authenticated;
CREATE POLICY "Admin only access admin_sessions"
  ON public.admin_sessions FOR SELECT
  TO authenticated
  USING ((SELECT public.is_portfolio_admin()));

-- 3. Admin Activity Logs (audit trail for CMS mutations)
CREATE TABLE IF NOT EXISTS public.admin_activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_user_id UUID REFERENCES public.admin_users(id) ON DELETE SET NULL,
  actor_username TEXT NOT NULL DEFAULT 'system',
  action TEXT NOT NULL CHECK (char_length(action) BETWEEN 2 AND 80),
  entity_type TEXT NOT NULL CHECK (
    entity_type IN ('auth', 'role', 'project', 'certificate', 'technology', 'profile', 'resume', 'message', 'settings', 'storage')
  ),
  entity_id TEXT,
  summary TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_admin_activity_logs_created_at
  ON public.admin_activity_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_admin_activity_logs_entity
  ON public.admin_activity_logs (entity_type, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_admin_activity_logs_admin_user_id
  ON public.admin_activity_logs (admin_user_id);

ALTER TABLE public.admin_activity_logs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.admin_activity_logs FROM anon, authenticated;
CREATE POLICY "Admin only access admin_activity_logs"
  ON public.admin_activity_logs FOR SELECT
  TO authenticated
  USING ((SELECT public.is_portfolio_admin()));

-- 4. Relax roles slug constraint so admins can create/rename custom roles & store external links
ALTER TABLE public.roles
  DROP CONSTRAINT IF EXISTS roles_slug_check;

ALTER TABLE public.roles
  ADD CONSTRAINT roles_slug_format_check
  CHECK (char_length(slug) BETWEEN 2 AND 80 AND slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$');

ALTER TABLE public.roles
  ADD COLUMN IF NOT EXISTS external_links JSONB NOT NULL DEFAULT '[]'::jsonb;

-- 5. Extend technologies (published toggle + custom uploaded logo storage) + technology_roles join table
ALTER TABLE public.technologies
  ADD COLUMN IF NOT EXISTS is_published BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS logo_storage_bucket TEXT DEFAULT 'portfolio-assets',
  ADD COLUMN IF NOT EXISTS logo_storage_path TEXT;

DROP POLICY IF EXISTS "Public read technologies of published categories" ON public.technologies;
CREATE POLICY "Public read technologies of published categories"
  ON public.technologies FOR SELECT
  TO anon, authenticated
  USING (
    (
      is_published = true
      AND EXISTS (
        SELECT 1 FROM public.technology_categories tc
        WHERE tc.id = technologies.category_id AND tc.is_published = true
      )
    )
    OR (SELECT public.is_portfolio_admin())
  );

CREATE TABLE IF NOT EXISTS public.technology_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  technology_id UUID NOT NULL REFERENCES public.technologies(id) ON DELETE CASCADE,
  role_id UUID NOT NULL REFERENCES public.roles(id) ON DELETE CASCADE,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (technology_id, role_id)
);

CREATE INDEX IF NOT EXISTS idx_technology_roles_technology_id
  ON public.technology_roles (technology_id, display_order);
CREATE INDEX IF NOT EXISTS idx_technology_roles_role_id
  ON public.technology_roles (role_id, display_order);

ALTER TABLE public.technology_roles ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.technology_roles TO anon, authenticated;

CREATE POLICY "Public read technology_roles"
  ON public.technology_roles FOR SELECT
  TO anon, authenticated
  USING (
    (
      EXISTS (
        SELECT 1 FROM public.roles r
        WHERE r.id = technology_roles.role_id AND r.is_published = true
      )
      AND EXISTS (
        SELECT 1 FROM public.technologies t
        WHERE t.id = technology_roles.technology_id AND t.is_published = true
      )
    )
    OR (SELECT public.is_portfolio_admin())
  );

-- Seed technology_roles from existing roles.tools_config without duplicating or losing mappings
INSERT INTO public.technology_roles (technology_id, role_id, display_order)
SELECT
  t.id,
  r.id,
  (tool_entry.ord - 1)::integer
FROM public.roles r
CROSS JOIN LATERAL jsonb_array_elements(r.tools_config) WITH ORDINALITY AS tool_entry(val, ord)
JOIN public.technologies t
  ON t.icon_key = (tool_entry.val ->> 'iconKey')
   OR lower(t.name) = lower(tool_entry.val ->> 'name')
ON CONFLICT (technology_id, role_id) DO NOTHING;

-- 6. Extend projects & project_media (skills list, case study URL/PDF, case_study media_type)
ALTER TABLE public.projects
  ADD COLUMN IF NOT EXISTS skills JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS case_study_url TEXT;

ALTER TABLE public.project_media
  DROP CONSTRAINT IF EXISTS project_media_media_type_check;

ALTER TABLE public.project_media
  ADD CONSTRAINT project_media_media_type_check
  CHECK (media_type IN ('thumbnail', 'screenshot', 'diagram', 'document', 'case_study'));

-- 7. Extend certificates (private certificate PDF storage + expanded issuer_key support)
ALTER TABLE public.certificates
  DROP CONSTRAINT IF EXISTS certificates_issuer_key_check;

ALTER TABLE public.certificates
  ADD CONSTRAINT certificates_issuer_key_check
  CHECK (issuer_key IN ('aws', 'servicenow', 'salesforce', 'google', 'microsoft', 'meta', 'custom', 'generic'));

ALTER TABLE public.certificates
  ADD COLUMN IF NOT EXISTS pdf_storage_bucket TEXT DEFAULT 'certificate-assets',
  ADD COLUMN IF NOT EXISTS pdf_storage_path TEXT;

-- 8. profile_settings table (owner education, interests, hero bio, portrait reference)
CREATE TABLE IF NOT EXISTS public.profile_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  setting_key TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  headline_titles JSONB NOT NULL DEFAULT '["Developer","Designer","Technology Enthusiast"]'::jsonb,
  short_intro TEXT NOT NULL,
  hero_description TEXT NOT NULL,
  photo_storage_bucket TEXT DEFAULT 'profile-assets',
  photo_storage_path TEXT,
  degree TEXT NOT NULL DEFAULT 'B.Tech in Computer Science & Engineering',
  college TEXT NOT NULL DEFAULT 'Lakireddy Bali Reddy College of Engineering',
  university_status TEXT NOT NULL DEFAULT 'Autonomous, JNTUK',
  cgpa TEXT NOT NULL DEFAULT '7.6',
  location_label TEXT DEFAULT 'Andhra Pradesh, India',
  interests JSONB NOT NULL DEFAULT '["Product Design","Full Stack Development","UI/UX Design","Artificial Intelligence","Problem Solving","Technology & Innovation"]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

DROP TRIGGER IF EXISTS trg_profile_settings_updated_at ON public.profile_settings;
CREATE TRIGGER trg_profile_settings_updated_at
  BEFORE UPDATE ON public.profile_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.profile_settings ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.profile_settings TO anon, authenticated;

CREATE POLICY "Public read profile_settings"
  ON public.profile_settings FOR SELECT
  TO anon, authenticated
  USING (setting_key = 'default' OR (SELECT public.is_portfolio_admin()));

INSERT INTO public.profile_settings (
  setting_key,
  full_name,
  headline_titles,
  short_intro,
  hero_description,
  photo_storage_bucket,
  photo_storage_path,
  degree,
  college,
  university_status,
  cgpa,
  location_label
)
SELECT
  'default',
  s.owner_name,
  '["Developer","Designer","Technology Enthusiast"]'::jsonb,
  s.tagline,
  s.intro_copy,
  'profile-assets',
  s.portrait_storage_path,
  'B.Tech in Computer Science & Engineering',
  'Lakireddy Bali Reddy College of Engineering',
  'Autonomous, JNTUK',
  '7.6',
  COALESCE(s.location_label, 'Andhra Pradesh, India')
FROM public.site_settings s
WHERE s.setting_key = 'default'
ON CONFLICT (setting_key) DO NOTHING;

-- 9. Extend site_settings (SEO, Open Graph, Resume metadata, Public visibility flags)
ALTER TABLE public.site_settings
  ADD COLUMN IF NOT EXISTS seo_title TEXT NOT NULL DEFAULT 'Dasari Tirumala Ganesh — Developer | Designer | Technology Enthusiast',
  ADD COLUMN IF NOT EXISTS seo_description TEXT NOT NULL DEFAULT 'Portfolio of Dasari Tirumala Ganesh — Computer Science graduate specializing in UI/UX Design, Full-Stack Development, Software Engineering, and Applied AI.',
  ADD COLUMN IF NOT EXISTS og_image_bucket TEXT DEFAULT 'portfolio-assets',
  ADD COLUMN IF NOT EXISTS og_image_path TEXT,
  ADD COLUMN IF NOT EXISTS resume_file_name TEXT DEFAULT 'Dasari_Tirumala_Ganesh_Resume.pdf',
  ADD COLUMN IF NOT EXISTS resume_uploaded_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS public_sections JSONB NOT NULL DEFAULT '{"roles":true,"techStack":true,"projects":true,"certificates":true,"contact":true,"resume":true}'::jsonb;

-- 10. Extend contact_messages (inbox read/archived timestamps)
ALTER TABLE public.contact_messages
  ADD COLUMN IF NOT EXISTS read_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS archived_at TIMESTAMPTZ;

-- 11. Storage Buckets & Policies (add private admin-uploads + allow case study PDF in project-assets)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  (
    'project-assets',
    'project-assets',
    true,
    10485760,
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml', 'application/pdf']
  ),
  (
    'admin-uploads',
    'admin-uploads',
    false,
    10485760,
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml', 'application/pdf']
  )
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Portfolio storage read policy" ON storage.objects;
CREATE POLICY "Portfolio storage read policy"
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (
    (
      bucket_id IN ('profile-assets', 'project-assets', 'certificate-assets', 'resume-assets', 'portfolio-assets')
      AND (storage.foldername(name))[1] = 'public'
    )
    OR (
      bucket_id IN ('profile-assets', 'project-assets', 'certificate-assets', 'resume-assets', 'portfolio-assets', 'admin-uploads')
      AND (SELECT public.is_portfolio_admin())
    )
  );

DROP POLICY IF EXISTS "Admin insert portfolio storage" ON storage.objects;
CREATE POLICY "Admin insert portfolio storage"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id IN ('profile-assets', 'project-assets', 'certificate-assets', 'resume-assets', 'portfolio-assets', 'admin-uploads')
    AND (SELECT public.is_portfolio_admin())
  );

DROP POLICY IF EXISTS "Admin update portfolio storage" ON storage.objects;
CREATE POLICY "Admin update portfolio storage"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id IN ('profile-assets', 'project-assets', 'certificate-assets', 'resume-assets', 'portfolio-assets', 'admin-uploads')
    AND (SELECT public.is_portfolio_admin())
  )
  WITH CHECK (
    bucket_id IN ('profile-assets', 'project-assets', 'certificate-assets', 'resume-assets', 'portfolio-assets', 'admin-uploads')
    AND (SELECT public.is_portfolio_admin())
  );

DROP POLICY IF EXISTS "Admin delete portfolio storage" ON storage.objects;
CREATE POLICY "Admin delete portfolio storage"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id IN ('profile-assets', 'project-assets', 'certificate-assets', 'resume-assets', 'portfolio-assets', 'admin-uploads')
    AND (SELECT public.is_portfolio_admin())
  );
