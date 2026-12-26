# Local Setup & Environment Guide

## Prerequisites

- Node.js `>= 20` (tested locally on Node `v24.14.1` and npm `11.2.0`).
- A Supabase project (`Portfolio UI`) with migrations applied and optional Storage uploads.
- A **Resend** account (`RESEND_API_KEY` + verified sender `EMAIL_FROM`) for live contact email delivery to `tirumalaganeshd@gmail.com`.

## Environment Configuration

Copy `.env.example` to `.env` (gitignored):

- `VITE_API_BASE_URL`: Leave blank locally so Vite's `/api` proxy routes directly to `127.0.0.1:4000`; set to your deployed backend URL (e.g., `https://ganesh-portfolio-api.onrender.com`) in production.
- `VITE_ENABLE_API`: Set `"true"`.
- `VITE_SUPABASE_URL` & `VITE_SUPABASE_ANON_KEY`: Public Supabase publishable credentials.
- `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`: Backend-only Supabase credentials. **Never** expose `SUPABASE_SERVICE_ROLE_KEY` via `VITE_` variables.
- `PORTFOLIO_ADMIN_API_KEY`: Secret header (`x-admin-api-key`) for reading `GET /api/contact` and issuing storage upload tokens.
- `RESEND_API_KEY`, `EMAIL_FROM`, `CONTACT_EMAIL`: Backend-only Resend email delivery settings (`CONTACT_EMAIL=tirumalaganeshd@gmail.com`).

> **Strict Honest Delivery Policy**: If `RESEND_API_KEY` or `EMAIL_FROM` is missing, `POST /api/contact` logs a startup warning, stores the message, and returns HTTP `503` without leaking internal provider details or simulating delivery success.

## Applying Supabase Migrations

Execute sequentially in Supabase SQL Editor (or via Supabase CLI / MCP):

1. `supabase/migrations/0001_initial_portfolio_schema.sql`
2. `supabase/migrations/0002_rls_security_policies.sql`
3. `supabase/migrations/0003_storage_buckets_and_policies.sql`
4. `supabase/migrations/0004_contact_dual_notifications.sql`
5. `supabase/migrations/0005_fk_covering_indexes.sql`
6. `supabase/migrations/0006_contact_submission_status.sql`
7. `supabase/migrations/0007_remove_whatsapp_email_only.sql`
8. `supabase/migrations/0008_verified_media_and_credentials.sql`
9. `supabase/seed.sql` (idempotent seed data)

## Asset Upload Locations

| Asset | Local Static Path | Supabase Storage Bucket / Table Target |
| :--- | :--- | :--- |
| Personal Portrait (Pending Upload) | `apps/frontend/public/images/profile/portrait.jpg` | Bucket `profile-assets` (`public/portrait.jpg`) + `site_settings.portrait_storage_path` |
| Resume PDF (Replace Final CV Here) | `apps/frontend/public/assets/Dasari_Tirumala_Ganesh_Resume.pdf` | Static download + optional `resume-assets` bucket (`public/...`) |
| Project Screenshots (`EdgeFNF` verified; others pending) | `apps/frontend/public/images/projects/<slug>.png` | Bucket `project-assets` (`public/<slug>.png`) + `project_media` rows |
| Certificate Previews (`AWS`, `ServiceNow` verified; `Salesforce` pending) | `apps/frontend/public/images/certificates/<slug>.jpg` | Bucket `certificate-assets` (`public/<slug>.jpg` / `private/`) + `certificates.preview_storage_path` |

## Workspace Commands

| Command | Action |
| :--- | :--- |
| `npm run dev` / `npm run dev:all` | Starts both Express backend (`4000`) and Vite frontend (`5173`) concurrently without shell deprecation warnings. |
| `npm run dev:backend` | Starts Express backend watcher (`tsx watch`) on port `4000` with startup env validation. |
| `npm run dev:frontend` | Starts Vite dev server on port `5173` (with `/api` proxy to `4000`). |
| `npm run typecheck` | Typechecks all four workspace packages (`shared-types`, `validation`, `backend`, `frontend`). |
| `npm run lint` | Runs ESLint across backend and frontend TypeScript/React sources. |
| `npm test` | Compiles workspace packages & backend and runs integration tests (`node --test`). |
| `npm run build` | Builds shared packages, backend JS output, and Vite production bundle (`apps/frontend/dist`). |
