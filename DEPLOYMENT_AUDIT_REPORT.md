# Production Deployment & Integration Audit Report

- **Repository:** `Gani-ctrl/Portfolio` (`d:\Ganesh\Portfolio`)
- **Target Architecture:** Frontend (`apps/frontend`, Vercel) -> Backend API (`apps/backend`, Render at `https://portfolio-y29l.onrender.com`) -> Database & Storage (`@supabase/supabase-js` v2 against Supabase project `Portfolio UI`, `kfkqwxbvbmklsojxljhu`) + Resend Email API (`tirumalaganeshd@gmail.com`)
- **Scope:** Full-stack integration, environment configuration, security, bundle verification, Supabase persistence, and deployment readiness (no UI/theme redesign; no destructive DB changes).

---

## Executive Summary

The codebase architecture, Supabase PostgreSQL database (`17` RLS-enabled tables, `6` Storage buckets), Admin CMS Argon2id/cookie/CSRF security model, and automated backend test suite (`14/14` passing) are solid.

During audit and bundle inspection, three critical issues were uncovered and handled or documented cleanly:
1. **FIXED — Local Vite `NODE_ENV=development` Build Poisoning & Bundle URL Audit:** Root `.env` supplies `NODE_ENV=development` for the backend. Because [`apps/frontend/vite.config.ts`](file:///d:/Ganesh/Portfolio/apps/frontend/vite.config.ts) pointed `envDir` at `../..` during `vite build`, Vite evaluated `import.meta.env.PROD` as `false`, emitted JSX dev metadata (`lineNumber`), and dead-code-eliminated `https://portfolio-y29l.onrender.com` from compiled [`apiBase.ts`](file:///d:/Ganesh/Portfolio/apps/frontend/src/services/apiBase.ts)! Scoped `envDir` to `apps/frontend` on `command === "build"`, forced `process.env.NODE_ENV = "production"` safely, forwarded `VITE_*` via `node:util` `parseEnv`, and verified in the fresh production bundle that `https://portfolio-y29l.onrender.com` is compiled cleanly and bundle sizes shrank cleanly (`AdminWorkspace`: `232.15 kB` -> `114.96 kB`; `index`: `289.21 kB` -> `169.00 kB`; zero `lineNumber` or secrets).
2. **FAILED (Live Deployment / Removed Feature):**
   - Live probe `GET https://portfolio-y29l.onrender.com/api/v1/health` and `GET https://portfolio-y29l.onrender.com/` returned **`HTTP 404 Not Found`** with headers `server: cloudflare`, `x-render-routing: no-server`. The Render backend service is **not currently live/running** on that domain and must be deployed with required production env vars.
   - **WhatsApp contact notifications** do **not** exist (`0007_remove_whatsapp_email_only.sql` removed WhatsApp columns/logic per prior email-only instruction; zero Meta Cloud API integration or `WHATSAPP_*` variables exist).
3. **NEEDS CONFIGURATION:** Resend credentials (`RESEND_API_KEY` and DNS-verified `EMAIL_FROM`) are empty in local `.env` and required on Render for live contact email delivery to `tirumalaganeshd@gmail.com`. Vercel frontend deployment and Render `CORS_ORIGINS` sync also await production deployment.

---

## Audit Findings by Status

## PASS

- **Monorepo Workspace Build, Typecheck, Lint & Tests:**
  - Verified cleanly after all final code edits:
    - `npm run typecheck` passed across `@portfolio/shared-types`, `@portfolio/validation`, `@portfolio/backend`, and `@portfolio/frontend`.
    - `npm run lint` passed cleanly in `@portfolio/backend` and `@portfolio/frontend`.
    - `npm test` passed **`14 / 14`** tests (`0` failed, `0` skipped) in [`apps/backend/src/__tests__/api.test.ts`](file:///d:/Ganesh/Portfolio/apps/backend/src/__tests__/api.test.ts).
    - `npm run build` compiled shared packages, Express backend (`apps/backend/dist`), and Vite frontend (`apps/frontend/dist`) in `8.85s`.
- **Database Architecture Correction (Supabase, Not Prisma/Neon):**
  - Inspected `apps/backend/package.json` and `apps/backend/src/database/supabaseAdmin.ts`. There is **no** Prisma ORM or Neon `DATABASE_URL` in this codebase; persistence uses `@supabase/supabase-js` v2.49.1 over HTTPS against Supabase project `https://kfkqwxbvbmklsojxljhu.supabase.co`.
  - Live read-only catalog verification via compiled [`apps/backend/dist/`](file:///d:/Ganesh/Portfolio/apps/backend/package.json) services against live Supabase returned **`source: "supabase"`** across every public resource:
    - `roles`: `4` roles (`4` with `imageUrl` stored in Supabase Storage), `15` resources
    - `projects`: `6` published projects
    - `certificates`: `13` published certificates
    - `technologies`: `6` categories, `34` items
    - `settings`: `source: "supabase"`
    - `profile`: `source: "supabase"`
    - `resume`: `source: "supabase"`, `hasUrl: true` (`Dasari_Tirumala_Ganesh_Resume.pdf`)
- **Supabase RLS & Storage Security:**
  - Verified all `17` `public` tables have `rowsecurity: true` and `supabase_mcp:get_advisors` (`security`) returned zero lints.
  - All `6` buckets (`profile-assets`, `project-assets`, `certificate-assets`, `resume-assets`, `portfolio-assets`, `admin-uploads`) have size and MIME-type restrictions enforced both in Storage policies and backend magic-byte validation (`validateUploadedBinary` in [`storage.service.ts`](file:///d:/Ganesh/Portfolio/apps/backend/src/modules/storage/storage.service.ts)).
- **Backend Server Binding & Production Safety ([`env.ts`](file:///d:/Ganesh/Portfolio/apps/backend/src/config/env.ts), [`main.ts`](file:///d:/Ganesh/Portfolio/apps/backend/src/main.ts), [`app.ts`](file:///d:/Ganesh/Portfolio/apps/backend/src/app.ts)):**
  - Production start runs `node dist/main.js --production` on `0.0.0.0` using dynamic `process.env.PORT`.
  - `ALLOW_DEV_LOCAL_FALLBACK=false` is enforced when `NODE_ENV=production`; `requireSupabaseAdminClient()` raises HTTP `503` if `SUPABASE_SERVICE_ROLE_KEY` is absent rather than writing to ephemeral disk JSON.
  - `trust proxy: 1` supports cross-site `HttpOnly; Secure; SameSite=None` Admin cookies behind Render TLS, and `/api/*` sets `Cache-Control: no-store`.
- **Admin CMS Security ([`auth.service.ts`](file:///d:/Ganesh/Portfolio/apps/backend/src/modules/auth/auth.service.ts)):**
  - Discreet 5-tap `GD` logo trigger (zero visible public admin routes or links).
  - Password verification uses **Argon2id** (`argon2`), sessions store SHA-256 token & CSRF hashes in `public.admin_sessions`, state-changing admin routes require double-submit `X-CSRF-Token`, and sensitive upload/inbox endpoints check `PORTFOLIO_ADMIN_API_KEY`.
- **Frontend Security & Secret Scan:**
  - Scanned every `.js` asset in compiled `apps/frontend/dist/assets`: confirmed zero occurrences of `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, `PORTFOLIO_ADMIN_API_KEY`, `ADMIN_PASSWORD`, `argon2id`, `service_role`, the owner's private phone number, `WHATSAPP`, `:4000`, `5173`, or `lineNumber`.
  - Confirmed via `git ls-files '*env*'` that zero real `.env` files are tracked in Git.
- **Contact Form Anti-Spoofing & Attachment Safety ([`contact.router.ts`](file:///d:/Ganesh/Portfolio/apps/backend/src/modules/contact/contact.router.ts), [`contact.service.ts`](file:///d:/Ganesh/Portfolio/apps/backend/src/modules/contact/contact.service.ts)):**
  - Enforces rate limiting (`5` requests/minute), `Idempotency-Key` safe retry deduplication, up to `3` validated attachments (`<= 10 MB` each via magic-byte verification), and sanitized public responses that **never** claim email delivery succeeded unless Resend returned a real message ID.

---

## FIXED

1. **Centralized Production API URL Resolution ([`apiBase.ts`](file:///d:/Ganesh/Portfolio/apps/frontend/src/services/apiBase.ts), [`api.ts`](file:///d:/Ganesh/Portfolio/apps/frontend/src/services/api.ts), [`adminApi.ts`](file:///d:/Ganesh/Portfolio/apps/frontend/src/services/adminApi.ts)):**
   - Added [`apiBase.ts`](file:///d:/Ganesh/Portfolio/apps/frontend/src/services/apiBase.ts) so `VITE_API_BASE_URL` overrides cleanly, production non-localhost hosts automatically default to `https://portfolio-y29l.onrender.com`, and local dev/preview (`localhost`, `127.0.0.1`) preserves relative `/api/*` requests for Vite's proxy (`http://127.0.0.1:4000`).
   - Added `cache: "no-store"` to [`api.ts`](file:///d:/Ganesh/Portfolio/apps/frontend/src/services/api.ts) public portfolio fetches so Admin CMS updates appear immediately without stale browser caching.
   - Typed `VITE_API_BASE_URL`, `VITE_DISCORD_URL`, and `VITE_X_URL` in [`vite-env.d.ts`](file:///d:/Ganesh/Portfolio/apps/frontend/src/vite-env.d.ts).
2. **Vite Production Mode Guard ([`apps/frontend/vite.config.ts`](file:///d:/Ganesh/Portfolio/apps/frontend/vite.config.ts)):**
   - Fixed a critical monorepo build issue where `envDir: ../..` caused local `vite build` runs to inherit `NODE_ENV=development` from root `.env`, compiling a dev React bundle (`jsxDEV`) and stripping `import.meta.env.PROD` branches (`https://portfolio-y29l.onrender.com`).
   - Scoped `envDir` on `command === "build"` to `apps/frontend`, forced `process.env.NODE_ENV = "production"`, cleared `VITE_USER_NODE_ENV`, and loaded only `VITE_*` variables from root `.env` using `node:util` `parseEnv`. Re-verified compiled `apps/frontend/dist/assets/index-DwO4rZYE.js` contains `https://portfolio-y29l.onrender.com`.
3. **Gitignore Hardening & Clean Env Templates:**
   - Updated [`.gitignore`](file:///d:/Ganesh/Portfolio/.gitignore) to ignore `.env` and `.env.*` cleanly while un-ignoring `!.env.example`.
   - Updated [`.env.example`](file:///d:/Ganesh/Portfolio/.env.example) and [`docs/DEPLOYMENT.md`](file:///d:/Ganesh/Portfolio/docs/DEPLOYMENT.md) to reflect `https://portfolio-y29l.onrender.com` and remove obsolete `VITE_ENABLE_API` / `VITE_SUPABASE_*` placeholders.
   - Created workspace-specific templates [`apps/backend/.env.example`](file:///d:/Ganesh/Portfolio/apps/backend/.env.example) and [`apps/frontend/.env.example`](file:///d:/Ganesh/Portfolio/apps/frontend/.env.example) (verified un-ignored by `git check-ignore`).

---

## NEEDS CONFIGURATION

1. **Resend Email Credentials & Verified Domain (`RESEND_API_KEY`, `EMAIL_FROM`):**
   - [`emailNotification.service.ts`](file:///d:/Ganesh/Portfolio/apps/backend/src/modules/contact/emailNotification.service.ts) is fully implemented and unit-tested with HTML+text templates, `Reply-To` visitor email, 3-attempt retry logic, attachment forwarding, and Supabase status tracking (`contact_messages.email_status`).
   - However, checking local `.env` confirmed `RESEND_API_KEY` and `EMAIL_FROM` are currently **unset** (`CONTACT_EMAIL=tirumalaganeshd@gmail.com` is set). Real email delivery cannot execute in local or production environments until Resend API key + verified DNS domain (`EMAIL_FROM`) are provisioned on Render.
2. **Render Dashboard Production Environment Variables (`https://portfolio-y29l.onrender.com`):**
   - Render `sync: false` secrets documented in [`RENDER_ENV_VARIABLES.md`](file:///d:/Ganesh/Portfolio/RENDER_ENV_VARIABLES.md) must be set in the Render service dashboard: `CORS_ORIGINS`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `PORTFOLIO_ADMIN_API_KEY`, `ADMIN_USERNAME`, `ADMIN_PASSWORD_HASH`, `RESEND_API_KEY`, and `EMAIL_FROM`.
   - Also note Blueprint service name (`ganesh-portfolio-api` in [`render.yaml`](file:///d:/Ganesh/Portfolio/render.yaml)) vs. existing Render URL (`https://portfolio-y29l.onrender.com`). Manage environment settings directly on the existing `portfolio-y29l` Render service unless creating a brand-new Blueprint service.
3. **Vercel Environment Variables & Initial Production Deploy:**
   - Set `VITE_API_BASE_URL=https://portfolio-y29l.onrender.com` (and optional `VITE_DISCORD_URL`, `VITE_X_URL`) with Root Directory `.` per [`VERCEL_ENV_VARIABLES.md`](file:///d:/Ganesh/Portfolio/VERCEL_ENV_VARIABLES.md), deploy Vercel, and copy the resulting exact `https://...vercel.app` origin into Render's `CORS_ORIGINS`.

---

## FAILED

1. **Live Render Production Backend Probe (`https://portfolio-y29l.onrender.com`):**
   - **Observed Result:** External HTTP probe to `GET https://portfolio-y29l.onrender.com/api/v1/health` and `GET https://portfolio-y29l.onrender.com/` returned **`404 Not Found`** with headers `server: cloudflare` and `x-render-routing: no-server`.
   - **Root Cause:** No live Express backend instance is currently serving requests on `https://portfolio-y29l.onrender.com` (either Render deployment exited earlier, was spun down/disconnected, or awaits configuration and redeployment from `main`).
   - **Resolution:** Complete Step 4 & Step 6 in [`DEPLOYMENT_CHECKLIST.md`](file:///d:/Ganesh/Portfolio/DEPLOYMENT_CHECKLIST.md) and confirm `GET https://portfolio-y29l.onrender.com/api/v1/health` returns HTTP `200` with `"ok": true`.
2. **Contact Form WhatsApp Notifications (Removed Feature / Not Implemented):**
   - **Observed Result:** WhatsApp contact alerts are **not** operational. Migration [`0007_remove_whatsapp_email_only.sql`](file:///d:/Ganesh/Portfolio/supabase/migrations/0007_remove_whatsapp_email_only.sql) explicitly dropped `whatsapp_status`, `whatsapp_message_id`, and `whatsapp_error` from `public.contact_messages`, and there is zero Meta WhatsApp Cloud API service or `WHATSAPP_*` configuration in `apps/backend`.
   - **Privacy Status:** Private phone numbers are **verified absent** from all frontend bundle assets and public API responses.
   - **If Required Again:** Re-enabling WhatsApp notifications requires adding a new additive DB migration restoring `whatsapp_*` tracking columns, implementing a backend-only Meta WhatsApp Cloud API client, adding `WHATSAPP_*` Render secrets, and updating `POST /api/contact` tests and UI telemetry.

---

## Deliverable Index

1. [`RENDER_ENV_VARIABLES.md`](file:///d:/Ganesh/Portfolio/RENDER_ENV_VARIABLES.md)
2. [`VERCEL_ENV_VARIABLES.md`](file:///d:/Ganesh/Portfolio/VERCEL_ENV_VARIABLES.md)
3. [`apps/backend/.env.example`](file:///d:/Ganesh/Portfolio/apps/backend/.env.example)
4. [`apps/frontend/.env.example`](file:///d:/Ganesh/Portfolio/apps/frontend/.env.example)
5. [`DEPLOYMENT_CHECKLIST.md`](file:///d:/Ganesh/Portfolio/DEPLOYMENT_CHECKLIST.md)
6. [`DEPLOYMENT_AUDIT_REPORT.md`](file:///d:/Ganesh/Portfolio/DEPLOYMENT_AUDIT_REPORT.md)
