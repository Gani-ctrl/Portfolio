# Setup & Deployment Guide

## Prerequisites

- Node.js `>= 20` (verified on Node `v24.14.1` and npm `11.2.0`).
- A Supabase project for PostgreSQL + Storage persistence.
- Resend API account (with a verified sender domain) for email alerts.
- Meta Developers app with approved WhatsApp Cloud API phone number ID & approved message template for private WhatsApp alerts.

## Environment Configuration

Copy `.env.example` to `.env` (gitignored):

- `VITE_ENABLE_API`: Set `"true"` to route catalog & dual contact notifications through `apps/backend`.
- `VITE_API_BASE_URL`: URL of the Express backend (e.g., `http://127.0.0.1:4000`).
- `VITE_SUPABASE_URL` & `VITE_SUPABASE_ANON_KEY`: Public Supabase anon credentials for browser only.
- `SUPABASE_URL` & `SUPABASE_SERVICE_ROLE_KEY`: Backend-only credentials. **Never** prefix service keys with `VITE_`.
- `PORTFOLIO_ADMIN_API_KEY`: Secret header (`x-admin-api-key`) for reading `GET /api/contact` and issuing storage upload tokens.
- `RESEND_API_KEY`, `EMAIL_FROM`, `CONTACT_EMAIL`: Backend-only Resend configuration (`CONTACT_EMAIL=tirumalaganeshd@gmail.com`).
- `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_RECIPIENT_NUMBER`, `WHATSAPP_TEMPLATE_NAME`, `WHATSAPP_TEMPLATE_LANG`, `WHATSAPP_API_VERSION`: Backend-only Meta WhatsApp Cloud API settings. **Privacy Rule**: Never place private recipient phone numbers in frontend code or `VITE_` variables.

> **Important Provider Note**: If `RESEND_API_KEY`/`EMAIL_FROM` or `WHATSAPP_*` / `WHATSAPP_TEMPLATE_NAME` are missing or unapproved by Meta/Resend, `POST /api/contact` honestly reports `unconfigured`/`failed` status per channel and returns HTTP `503`/`502` rather than fabricating delivery confirmation.

## Applying Supabase Migrations

1. Execute `supabase/migrations/0001_initial_portfolio_schema.sql`
2. Execute `supabase/migrations/0002_rls_security_policies.sql`
3. Execute `supabase/migrations/0003_storage_buckets_and_policies.sql`
4. Execute `supabase/migrations/0004_contact_dual_notifications.sql`
5. Execute `supabase/migrations/0005_fk_covering_indexes.sql`
6. Execute `supabase/seed.sql`

## Workspace Commands

| Command | Action |
| :--- | :--- |
| `npm run typecheck` | Typechecks all four workspace packages (`shared-types`, `validation`, `backend`, `frontend`). |
| `npm run lint` | Runs ESLint across backend and frontend TypeScript/React sources. |
| `npm test` | Compiles shared packages & backend and runs integration tests (`node --test`). |
| `npm run build` | Builds shared packages, backend JS output, and Vite frontend production bundle. |
| `npm run dev:frontend` | Starts Vite dev server on port `5173`. |
| `npm run dev:backend` | Starts Express backend watcher on port `4000`. |
