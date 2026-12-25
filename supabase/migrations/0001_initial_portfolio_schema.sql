-- ============================================================================
-- Migration: 0001_initial_portfolio_schema.sql
-- Purpose: Core normalized PostgreSQL schema for Ganesh Dasari Portfolio
-- Tables (12):
--   1. site_settings
--   2. social_links
--   3. technology_categories
--   4. technologies
--   5. projects
--   6. project_media
--   7. certificates
--   8. roles
--   9. role_skills
--  10. role_projects
--  11. role_certificates
--  12. contact_messages
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Shared updated_at trigger function (pinned empty search_path for Supabase security advisor)
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = pg_catalog.timezone('utc', pg_catalog.now());
  RETURN NEW;
END;
$$;

-- 1. site_settings
CREATE TABLE IF NOT EXISTS public.site_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  setting_key TEXT NOT NULL UNIQUE,
  owner_name TEXT NOT NULL,
  brand_monogram TEXT NOT NULL DEFAULT 'GD',
  headline TEXT NOT NULL,
  tagline TEXT NOT NULL,
  intro_copy TEXT NOT NULL,
  location_label TEXT,
  contact_email TEXT NOT NULL,
  portrait_storage_path TEXT,
  resume_storage_path TEXT NOT NULL DEFAULT '/assets/Dasari_Tirumala_Ganesh_Resume.pdf',
  default_theme TEXT NOT NULL DEFAULT 'dark' CHECK (default_theme IN ('dark', 'light')),
  copyright_year INTEGER NOT NULL DEFAULT 2026,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- 2. social_links
CREATE TABLE IF NOT EXISTS public.social_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  platform TEXT NOT NULL UNIQUE CHECK (platform IN ('linkedin', 'github', 'behance', 'email', 'website')),
  label TEXT NOT NULL,
  handle TEXT,
  url TEXT,
  display_order INTEGER NOT NULL DEFAULT 0,
  is_published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- 3. technology_categories
CREATE TABLE IF NOT EXISTS public.technology_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  icon_key TEXT NOT NULL,
  accent_tone TEXT NOT NULL DEFAULT 'gold' CHECK (accent_tone IN ('gold', 'blue', 'cyan', 'violet', 'emerald')),
  display_order INTEGER NOT NULL DEFAULT 0,
  is_published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- 4. technologies
CREATE TABLE IF NOT EXISTS public.technologies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID NOT NULL REFERENCES public.technology_categories(id) ON DELETE CASCADE,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  icon_key TEXT NOT NULL,
  brand_color TEXT,
  docs_url TEXT,
  display_order INTEGER NOT NULL DEFAULT 0,
  is_featured BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- 5. projects
CREATE TABLE IF NOT EXISTS public.projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  number_label TEXT NOT NULL,
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL,
  category_label TEXT NOT NULL,
  short_caption TEXT NOT NULL,
  summary TEXT NOT NULL,
  overview TEXT NOT NULL,
  highlights JSONB NOT NULL DEFAULT '[]'::jsonb,
  tech_stack JSONB NOT NULL DEFAULT '[]'::jsonb,
  accent_tone TEXT NOT NULL DEFAULT 'gold' CHECK (accent_tone IN ('gold', 'blue', 'cyan', 'violet', 'emerald')),
  thumbnail_storage_path TEXT,
  github_url TEXT,
  live_url TEXT,
  figma_url TEXT,
  docs_url TEXT,
  is_featured BOOLEAN NOT NULL DEFAULT false,
  is_published BOOLEAN NOT NULL DEFAULT true,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- 6. project_media
CREATE TABLE IF NOT EXISTS public.project_media (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  media_type TEXT NOT NULL CHECK (media_type IN ('thumbnail', 'screenshot', 'diagram', 'document')),
  storage_bucket TEXT NOT NULL DEFAULT 'project-assets',
  storage_path TEXT NOT NULL,
  alt_text TEXT NOT NULL,
  caption TEXT,
  width INTEGER,
  height INTEGER,
  display_order INTEGER NOT NULL DEFAULT 0,
  is_public BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- 7. certificates
CREATE TABLE IF NOT EXISTS public.certificates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  issuer TEXT NOT NULL,
  issuer_key TEXT NOT NULL CHECK (issuer_key IN ('aws', 'servicenow', 'salesforce', 'generic')),
  credential_code TEXT,
  credential_id TEXT,
  issue_date DATE,
  summary TEXT NOT NULL,
  verify_url TEXT,
  preview_storage_bucket TEXT DEFAULT 'certificate-assets',
  preview_storage_path TEXT,
  accent_tone TEXT NOT NULL DEFAULT 'gold' CHECK (accent_tone IN ('gold', 'blue', 'cyan', 'violet', 'emerald')),
  display_order INTEGER NOT NULL DEFAULT 0,
  is_published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- 8. roles
CREATE TABLE IF NOT EXISTS public.roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE CHECK (slug IN ('ui-ux-developer', 'full-stack-developer', 'software-developer', 'ai-engineer')),
  title TEXT NOT NULL,
  short_title TEXT NOT NULL,
  badge_label TEXT NOT NULL DEFAULT 'SELECTED ROLE',
  tagline TEXT NOT NULL,
  description TEXT NOT NULL,
  accent_tone TEXT NOT NULL DEFAULT 'gold' CHECK (accent_tone IN ('gold', 'blue', 'cyan', 'violet', 'emerald')),
  illustration_key TEXT NOT NULL,
  tools_config JSONB NOT NULL DEFAULT '[]'::jsonb,
  display_order INTEGER NOT NULL DEFAULT 0,
  is_published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- 9. role_skills
CREATE TABLE IF NOT EXISTS public.role_skills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role_id UUID NOT NULL REFERENCES public.roles(id) ON DELETE CASCADE,
  skill_name TEXT NOT NULL,
  category_label TEXT,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (role_id, skill_name)
);

-- 10. role_projects
CREATE TABLE IF NOT EXISTS public.role_projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role_id UUID NOT NULL REFERENCES public.roles(id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  resource_kind TEXT NOT NULL DEFAULT 'project' CHECK (resource_kind IN ('project', 'figma', 'github', 'pdf', 'external')),
  relevance_note TEXT,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (role_id, project_id, resource_kind)
);

-- 11. role_certificates
CREATE TABLE IF NOT EXISTS public.role_certificates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role_id UUID NOT NULL REFERENCES public.roles(id) ON DELETE CASCADE,
  certificate_id UUID NOT NULL REFERENCES public.certificates(id) ON DELETE CASCADE,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (role_id, certificate_id)
);

-- 12. contact_messages
CREATE TABLE IF NOT EXISTS public.contact_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_name TEXT NOT NULL CHECK (char_length(sender_name) BETWEEN 2 AND 100),
  sender_email TEXT NOT NULL CHECK (char_length(sender_email) BETWEEN 5 AND 160),
  subject TEXT NOT NULL CHECK (char_length(subject) BETWEEN 3 AND 150),
  message TEXT NOT NULL CHECK (char_length(message) BETWEEN 10 AND 3000),
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'read', 'replied', 'archived')),
  source_ip_hash TEXT,
  user_agent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- Indexes for query optimization
CREATE INDEX IF NOT EXISTS idx_technologies_category_id ON public.technologies(category_id, display_order);
CREATE INDEX IF NOT EXISTS idx_projects_featured_published ON public.projects(is_published, is_featured, display_order);
CREATE INDEX IF NOT EXISTS idx_project_media_project_id ON public.project_media(project_id, display_order);
CREATE INDEX IF NOT EXISTS idx_certificates_published ON public.certificates(is_published, display_order);
CREATE INDEX IF NOT EXISTS idx_role_skills_role_id ON public.role_skills(role_id, display_order);
CREATE INDEX IF NOT EXISTS idx_role_projects_role_id ON public.role_projects(role_id, display_order);
CREATE INDEX IF NOT EXISTS idx_role_certificates_role_id ON public.role_certificates(role_id, display_order);
CREATE INDEX IF NOT EXISTS idx_contact_messages_created_at ON public.contact_messages(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_contact_messages_status ON public.contact_messages(status);

-- Attach updated_at triggers
DROP TRIGGER IF EXISTS trg_site_settings_updated_at ON public.site_settings;
CREATE TRIGGER trg_site_settings_updated_at BEFORE UPDATE ON public.site_settings FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_social_links_updated_at ON public.social_links;
CREATE TRIGGER trg_social_links_updated_at BEFORE UPDATE ON public.social_links FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_technology_categories_updated_at ON public.technology_categories;
CREATE TRIGGER trg_technology_categories_updated_at BEFORE UPDATE ON public.technology_categories FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_technologies_updated_at ON public.technologies;
CREATE TRIGGER trg_technologies_updated_at BEFORE UPDATE ON public.technologies FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_projects_updated_at ON public.projects;
CREATE TRIGGER trg_projects_updated_at BEFORE UPDATE ON public.projects FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_certificates_updated_at ON public.certificates;
CREATE TRIGGER trg_certificates_updated_at BEFORE UPDATE ON public.certificates FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_roles_updated_at ON public.roles;
CREATE TRIGGER trg_roles_updated_at BEFORE UPDATE ON public.roles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_contact_messages_updated_at ON public.contact_messages;
CREATE TRIGGER trg_contact_messages_updated_at BEFORE UPDATE ON public.contact_messages FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
