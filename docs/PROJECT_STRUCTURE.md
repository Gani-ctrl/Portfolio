# Project Structure & Content Management Guide

## Directory Overview

```
Portfolio/
├── apps/
│   ├── frontend/
│   │   ├── public/assets/           # Resume PDF & favicon
│   │   └── src/
│   │       ├── app/                 # App shell, MainLayout, ThemeProvider
│   │       ├── components/          # animations, cards, common, forms, modals, navigation
│   │       ├── data/                # portfolioFallback.ts (verified baseline data)
│   │       ├── features/            # home, roles, tech-stack, projects, certificates, contact
│   │       ├── hooks/               # useTheme, useActiveSection, useEscapeKey, usePortfolioData
│   │       ├── services/            # api.ts & browser anon supabaseClient.ts
│   │       └── styles/              # tokens.css & global.css
│   └── backend/
│       └── src/
│           ├── __tests__/           # Node native integration tests
│           ├── common/              # Storage public URL resolution
│           ├── config/              # Typed environment loader
│           ├── data/                # Verified server catalog fallback
│           ├── database/            # service_role Supabase client factory
│           ├── middleware/          # adminAuth, errorHandler, rateLimiter
│           └── modules/             # certificates, contact, projects, roles, settings, storage, technologies
├── packages/
│   ├── shared-types/                # Canonical DTO definitions
│   └── validation/                  # Shared Zod validation schemas
├── supabase/
│   ├── migrations/                  # 0001 schema, 0002 RLS, 0003 storage
│   ├── seed.sql                     # Idempotent initial portfolio data
│   └── config.toml                  # Local Supabase CLI config
└── docs/                            # Technical documentation
```

## How to Update Portfolio Content

1. **Add or edit a project**: Insert/update the row in `supabase/seed.sql` (or Supabase Dashboard `projects` + `role_projects`) and mirror in `FALLBACK_PROJECTS` if keeping offline fallback synchronized. Add screenshots to `project-assets/public/...` and link in `project_media`.
2. **Add a certificate**: Add the record in `certificates` and optional `role_certificates`, and upload preview imagery under `certificate-assets/public/...` (keeping private verification PDFs under `private/`).
3. **Add a technology**: Add a row in `technologies` mapped to its `technology_categories.id`, and register its SVG glyph in `apps/frontend/src/components/common/TechLogo.tsx`.
4. **Update roles or skills**: Modify `roles`, `role_skills`, `role_projects`, or `role_certificates` — `RoleDetails.tsx` renders skills, tools, and unified resources automatically without component changes.
5. **Configure portrait photo or social URLs**: Set `portrait_storage_path` on `site_settings` and populate `url` on `social_links`.
