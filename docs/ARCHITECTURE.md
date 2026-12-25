# System Architecture

## Overview

The portfolio operates in a resilient, layered architecture designed to run seamlessly both in connected full-stack mode (Frontend -> Express Backend -> Supabase PostgreSQL & Storage) and in standalone preview mode (verified local catalog fallback without phantom network errors).

```
┌───────────────────────────┐
│     apps/frontend         │  React 19 + Vite + Motion 12 + Tailwind v4
│   (Browser / Dual Theme)  │  Anon Supabase client only (no service_role)
└─────────────┬─────────────┘
              │ HTTP/JSON (when VITE_ENABLE_API=true)
┌─────────────▼─────────────┐
│      apps/backend         │  Express 4 + Helmet + CORS + Rate Limiter
│   (Modular Domain API)    │  Validates via @portfolio/validation (Zod)
└─────────────┬─────────────┘
              │ service_role (server-only)
┌─────────────▼─────────────┐
│        Supabase           │  12 Normalized Tables + Strict RLS
│  (PostgreSQL + Storage)   │  5 Scoped Storage Buckets
└───────────────────────────┘
```

## Shared Packages

- `@portfolio/shared-types` (`packages/shared-types`): Exports canonical TypeScript DTOs (`ProjectDto`, `CertificateDto`, `RoleDto`, `RoleResourceDto`, `TechCategoryDto`, `SiteSettingsDto`, `ContactSubmissionRequest`, `ContactSubmissionResponse`).
- `@portfolio/validation` (`packages/validation`): Exports `contactSubmissionSchema`, `storageUploadRequestSchema`, and `validateContactSubmission`, ensuring identical validation rules on both the browser form and the Express API handler.

## Frontend Layers

- `app/providers/ThemeProvider.tsx`: Manages `dark` / `light` selection with `localStorage` persistence (`portfolio-theme`) and OS `prefers-color-scheme` synchronization.
- `features/*`: Self-contained section modules (`home`, `roles`, `tech-stack`, `projects`, `certificates`, `contact`).
- `components/*`: Reusable presentation cards, official SVG brand marks, device previews, and accessible modals.
- `services/api.ts`: Clean data abstraction boundary separating network calls from UI components.

## Backend Modules

Each resource domain lives in `apps/backend/src/modules/<domain>/` with separate `<domain>.router.ts` and `<domain>.service.ts` files (`settings`, `technologies`, `projects`, `certificates`, `roles`, `contact`, `storage`).
