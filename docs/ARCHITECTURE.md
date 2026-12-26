# System Architecture

## Overview

The portfolio operates in a resilient, layered architecture designed to run seamlessly both in connected full-stack mode (Frontend -> Express Backend -> Supabase PostgreSQL, Storage & Resend) and in standalone preview mode (verified local catalog fallback without phantom network errors).

```
┌───────────────────────────┐
│     apps/frontend         │  React 19 + Vite + Motion 12 + Tailwind v4
│   (Browser / Dual Theme)  │  Talks strictly to apps/backend over HTTP
└─────────────┬─────────────┘
              │ HTTP/JSON (when VITE_ENABLE_API=true)
┌─────────────▼─────────────┐
│      apps/backend         │  Express 4 + Helmet + CORS + Rate Limiter
│   (Modular Domain API)    │  Validates via @portfolio/validation (Zod)
└───────┬───────────┬───────┘
        │           │
        │           └──────────────┐
        ▼ (service_role)           ▼ (HTTPS API)
┌───────────────────────┐   ┌─────────────────┐
│       Supabase        │   │     Resend      │
│ 12 Tables + Strict RLS│   │ Contact Emails  │
│ 5 Storage Buckets     │   │ (tirumalaganeshd│
└───────────────────────┘   │   @gmail.com)   │
                            └─────────────────┘
```

## Shared Packages

- `@portfolio/shared-types` (`packages/shared-types`): Exports canonical TypeScript DTOs (`ProjectDto`, `CertificateDto`, `RoleDto`, `RoleResourceDto`, `TechCategoryDto`, `SiteSettingsDto`, `ContactSubmissionRequest`, `ContactSubmissionResponse`).
- `@portfolio/validation` (`packages/validation`): Exports `contactSubmissionSchema`, `storageUploadRequestSchema`, and `validateContactSubmission`, ensuring identical validation rules on both the browser form and the Express API handler.

## Frontend Layers

- `app/providers/ThemeProvider.tsx`: Manages `dark` / `light` selection with `localStorage` persistence (`portfolio-theme`) and OS `prefers-color-scheme` synchronization.
- `features/*`: Self-contained section modules (`home`, `roles`, `tech-stack`, `projects`, `certificates`, `contact`).
- `components/*`: Reusable presentation cards, official SVG brand marks, device previews, and accessible modals.
- `services/api.ts`: Clean HTTP boundary isolating network calls (`VITE_API_BASE_URL` or `/api` proxy) from UI components.

## Backend Modules

Each resource domain lives in `apps/backend/src/modules/<domain>/` with separate `<domain>.router.ts` and `<domain>.service.ts` files (`settings`, `technologies`, `projects`, `certificates`, `roles`, `contact`, `storage`), plus `config/env.ts` (`validateBackendStartupEnv`) and `common/storageUrl.ts`.
