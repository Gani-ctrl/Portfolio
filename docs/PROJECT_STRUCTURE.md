# Project Structure & Content Management Guide

## Directory Overview

```
Portfolio/
├── render.yaml                      # Backend Render deployment blueprint
├── vercel.json                      # Vercel monorepo root build, SPA fallback & cache headers
├── apps/
│   ├── frontend/
│   │   ├── public/
│   │   │   ├── _redirects           # Cloudflare Pages / Netlify SPA rewrite rule
│   │   │   ├── assets/              # Resume PDF & favicon
│   │   │   └── images/              # Verified local project/certificate imagery
│   │   └── src/
│   │       ├── app/                 # App shell, MainLayout, ThemeProvider
│   │       ├── components/          # animations, cards, common, forms, modals, navigation
│   │       ├── data/                # portfolioFallback.ts (verified baseline data)
│   │       ├── features/            # home, roles, tech-stack, projects, certificates, contact
│   │       ├── hooks/               # useTheme, useActiveSection, useEscapeKey, usePortfolioData
│   │       ├── services/            # api.ts (backend HTTP client + snapshot loader)
│   │       └── styles/              # tokens.css & global.css
│   └── backend/
│       └── src/
│           ├── __tests__/           # Node native integration tests
│           ├── common/              # Storage public URL resolution
│           ├── config/              # Typed environment loader & startup validation
│           ├── data/                # Verified server catalog fallback
│           ├── database/            # Supabase Admin (service_role) & Anon client factories
│           ├── middleware/          # adminAuth, errorHandler, rateLimiter
│           └── modules/             # certificates, contact, projects, roles, settings, storage, technologies
├── packages/
│   ├── shared-types/                # Canonical DTO definitions
│   └── validation/                  # Shared Zod validation schemas
├── scripts/
│   └── dev.mjs                      # Cross-platform Windows-safe concurrent dev launcher
├── supabase/
│   ├── migrations/                  # 0001 through 0008 SQL migrations
│   ├── seed.sql                     # Idempotent portfolio data seed
│   └── config.toml                  # Local Supabase CLI config
└── docs/                            # Technical & deployment documentation
```

## How to Update Portfolio Content

1. **Add or edit a project**: Insert/update the row in `supabase/seed.sql` (or Supabase Dashboard `projects` + `role_projects`) and mirror in `FALLBACK_PROJECTS` (`apps/backend/src/data/fallbackCatalog.ts` and `apps/frontend/src/data/portfolioFallback.ts`). Place verified screenshots in `project-assets/public/...` (linking via `project_media`) or `apps/frontend/public/images/projects/`.
2. **Add a certificate**: Add the record in `certificates` and `role_certificates`, and upload verified preview imagery under `certificate-assets/public/...` or `apps/frontend/public/images/certificates/` (keeping private originals under `private/`).
3. **Add a technology**: Add a row in `technologies` mapped to `technology_categories.id`, and register its SVG mark in `apps/frontend/src/components/common/TechLogo.tsx`.
4. **Update roles or skills**: Modify `roles`, `role_skills`, `role_projects`, or `role_certificates` — `RoleDetails.tsx` renders skills, tools, and unified resources automatically without UI changes.
5. **Upload portrait photo or update resume**: Place your portrait in Supabase `profile-assets` (`public/portrait.jpg`) and set `site_settings.portrait_storage_path`, and replace `apps/frontend/public/assets/Dasari_Tirumala_Ganesh_Resume.pdf` with your finalized CV PDF.
