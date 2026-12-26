# Render Backend Environment Variables

- **Target Service:** Node.js Web Service (`apps/backend`)
- **Production URL:** `https://portfolio-y29l.onrender.com`
- **Health Check Endpoint:** `GET /api/v1/health`
- **Build Command:** `npm ci --include=dev && npm run build:backend`
- **Start Command:** `npm --workspace=@portfolio/backend start` (`node dist/main.js --production`)

> [!CAUTION]
> Enter all secret values directly inside **Render Dashboard -> Service -> Environment** (or a Render Secret File at `/etc/secrets/.env`). **Never** commit real keys to Git, and **never** duplicate any of these variables into Vercel (`VITE_*`).

---

## 1. Runtime & Network Binding

| Variable | Required | Value for Render Production | Notes |
| :--- | :---: | :--- | :--- |
| `NODE_ENV` | Yes | `production` | Enables strict production checks, `Secure; SameSite=None` cookies, and blocks dev fallbacks. `render.yaml` pre-sets this. |
| `PORT` | Auto (Render) | *(Leave unset — injected by Render)* | Render injects `PORT` dynamically at runtime. `apps/backend/src/main.ts` binds directly to `env.port`. |
| `BACKEND_HOST` | Yes | `0.0.0.0` | Required so Render's reverse proxy can reach Express (never `127.0.0.1`). `render.yaml` pre-sets this. |
| `ALLOW_DEV_LOCAL_FALLBACK` | Yes | `false` | Hard-enforced `false` in production; ensures writes fail loudly instead of writing ephemeral local JSON. `render.yaml` pre-sets this. |

---

## 2. CORS & Origin Allowlist

| Variable | Required | Value for Render Production | Notes |
| :--- | :---: | :--- | :--- |
| `CORS_ORIGINS` | Yes | `https://<your-vercel-app>.vercel.app` | Comma-separated exact HTTPS browser origins (`https://...`, **no trailing slash**). Must include every live Vercel production domain (and custom domain if attached) so public reads, contact submissions, and cross-origin `Admin CMS` cookies/CSRF checks succeed. |

---

## 3. Supabase PostgreSQL & Storage

| Variable | Required | Value Source | Notes |
| :--- | :---: | :--- | :--- |
| `SUPABASE_URL` | Yes | `https://kfkqwxbvbmklsojxljhu.supabase.co` | Existing Supabase production project URL. |
| `SUPABASE_ANON_KEY` | Yes | Supabase Project Settings -> API -> `anon` `public` | Used for RLS-scoped fallback/read client (`apps/backend/src/database/supabaseAdmin.ts`). |
| `SUPABASE_SERVICE_ROLE_KEY` | **CRITICAL (Secret)** | Supabase Project Settings -> API -> `service_role` | **Backend-only secret.** Required by Express Admin CMS, Storage uploads (`profile-assets`, `project-assets`, `certificate-assets`, `resume-assets`, `portfolio-assets`, `admin-uploads`), private certificate signed URLs, and contact message persistence/inbox. |

---

## 4. Admin API Key & Private Admin CMS Authentication

| Variable | Required | Value Source | Notes |
| :--- | :---: | :--- | :--- |
| `PORTFOLIO_ADMIN_API_KEY` | **CRITICAL (Secret)** | High-entropy random secret (32+ chars) | Checked by `validateBackendStartupEnv()` in `apps/backend/src/config/env.ts`; startup exits if empty in `production`. Generate with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`. |
| `ADMIN_USERNAME` | Yes | `Ganesh@1038` | Exact owner admin username validated at startup (`apps/backend/src/modules/auth/auth.service.ts`). |
| `ADMIN_DISPLAY_NAME` | Recommended | `Dasari Tirumala Ganesh` | Displayed inside the private Admin CMS session header (`render.yaml` pre-sets this). |
| `ADMIN_PASSWORD_HASH` | **CRITICAL (Secret)** | `$argon2id$...` hash | Preferred in Render over plaintext `ADMIN_PASSWORD`. Stored and compared cleanly by `ensureInitialAdminFromEnv()` via Argon2id. Local `.env` already has a verified `$argon2id$` hash generated; copy that exact hash (or regenerate cleanly with `npm run admin:provision`) into Render. |
| `ADMIN_PASSWORD` | Leave Empty | *(Leave blank once `ADMIN_PASSWORD_HASH` is set)* | Only needed during first-time plaintext seeding if `ADMIN_PASSWORD_HASH` is omitted. Keeping only `ADMIN_PASSWORD_HASH` avoids storing any plaintext password in Render env config. |

> [!IMPORTANT]
> Render blueprint vs. live URL note: [`render.yaml`](file:///d:/Ganesh/Portfolio/render.yaml) declares `name: ganesh-portfolio-api`, whereas your deployed service URL is `https://portfolio-y29l.onrender.com`. Keep using your existing Render Web Service dashboard and verify every `sync: false` variable above (`CORS_ORIGINS`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `PORTFOLIO_ADMIN_API_KEY`, `ADMIN_USERNAME`, `ADMIN_PASSWORD_HASH`, `RESEND_API_KEY`, `EMAIL_FROM`) is non-empty before triggering a deploy.

---

## 5. Contact Form Email Notifications (Resend)

| Variable | Required | Value for Render Production | Notes |
| :--- | :---: | :--- | :--- |
| `RESEND_API_KEY` | **Required for Email** | `re_...` (Resend Sending API key) | Currently **not configured** in local `.env`; create in Resend -> API Keys -> Sending access. Without it, `GET /api/v1/health` reports `"emailConfigured": false` and `POST /api/contact` records the message in Supabase with `email_status: "failed"` cleanly (no fake success). |
| `EMAIL_FROM` | **Required for Email** | `Ganesh Portfolio <contact@yourdomain.com>` | Must be an email address on a **Resend DNS-verified domain** (SPF + DKIM). Currently **not configured**. Resend's `onboarding@resend.dev` works only for owner self-tests to the Resend account email. |
| `CONTACT_EMAIL` | Yes | `tirumalaganeshd@gmail.com` | Recipient inbox for visitor contact submissions (`render.yaml` pre-sets this). |

---

## 6. Deprecated / Removed Variables (Do NOT Add)

- `WHATSAPP_*` / Meta WhatsApp Cloud API tokens / private phone number: WhatsApp notifications were removed in [`0007_remove_whatsapp_email_only.sql`](file:///d:/Ganesh/Portfolio/supabase/migrations/0007_remove_whatsapp_email_only.sql). Do **not** add any private phone numbers to frontend or public config.
- `DATABASE_URL` / Prisma variables: Not used. This backend uses `@supabase/supabase-js` v2 against Supabase REST + Storage APIs.
