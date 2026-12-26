# Production Deployment, Resend Email & Asset Operations Guide

This guide covers everything needed to take the portfolio from local verification to live production hosting without assuming a custom domain.

---

## 1. Recommended Hosting Architecture

| Component | Recommended Host | Why | Initial Assigned URL Example |
| :--- | :--- | :--- | :--- |
| **Frontend (`apps/frontend`)** | **Vercel** or **Cloudflare Pages** | Native Vite static edge CDN + SPA fallback (`vercel.json`, `public/_redirects`) | `https://ganesh-portfolio.vercel.app` |
| **Backend (`apps/backend`)** | **Render** (via `render.yaml`) or Railway/Fly.io | Persistent Node.js Web Service supporting graceful shutdown, rate limiting, and backend secrets | `https://ganesh-portfolio-api.onrender.com` |
| **Database & Storage** | **Supabase** (`Portfolio UI`) | Already provisioned with 12 tables, RLS, and 5 storage buckets | `https://kfkqwxbvbmklsojxljhu.supabase.co` |
| **Email Notification** | **Resend** | Official transactional HTTP API for delivering contact form emails to `tirumalaganeshd@gmail.com` | `https://api.resend.com/emails` |

---

## 2. Step-by-Step Resend Email Setup (`tirumalaganeshd@gmail.com`)

The backend sends visitor contact inquiries using `apps/backend/src/modules/contact/emailNotification.service.ts`. Follow these steps to enable real delivery:

1. **Create / Access Resend Account**: Sign in at [resend.com](https://resend.com).
2. **Verify a Sending Domain (Required for Production Visitor Submissions)**:
   - Open **Domains -> Add Domain** in Resend (for example `mail.yourdomain.com` or `yourdomain.com`).
   - Add the **SPF (`TXT`)** and **DKIM (`TXT`)** DNS records provided by Resend in your DNS registrar (Cloudflare, Namecheap, Route53, etc.).
   - Click **Verify DNS Records** and wait for status = **Verified**.
   - Set `EMAIL_FROM` using an address on that verified domain, e.g.:
     ```env
     EMAIL_FROM=Ganesh Portfolio <contact@yourdomain.com>
     ```
3. **Resend Sandbox / Testing Limitation (When No Domain Is Verified Yet)**:
   - Without a verified custom domain, Resend permits testing **only** with `EMAIL_FROM=Portfolio <onboarding@resend.dev>` and **only** delivers to the exact email address that owns your Resend account.
   - Make sure your Resend account email matches `tirumalaganeshd@gmail.com` when testing with `onboarding@resend.dev`, or verify your own domain before opening the live site to public visitors.
4. **Generate API Key & Configure Backend**:
   - In Resend -> **API Keys -> Create API Key** (permission: **Sending access**).
   - Set backend-only variables (local `.env` or Render Environment Variables — **never** in `VITE_*`):
     ```env
     RESEND_API_KEY=re_xxxxxxxxxxxxxxxxx
     EMAIL_FROM=Ganesh Portfolio <contact@yourdomain.com>
     CONTACT_EMAIL=tirumalaganeshd@gmail.com
     ```
5. **Verify Live Inbox Delivery**:
   - Restart the backend (`npm run dev:backend`). Confirm `GET /api/v1/health` returns `"emailConfigured": true`.
   - Submit a test message through the Contact form and confirm:
     1. HTTP response is `201 Created` (`emailDelivery.status: "sent"`).
     2. UI displays **Message Received — Email Sent**.
     3. Email arrives in `tirumalaganeshd@gmail.com` with subject `New Portfolio Contact — <Visitor Name>` and `Reply-To` pointing to the visitor's email.
     4. A row is recorded in Supabase `contact_messages` with `email_status = 'sent'` and `email_provider_id` populated.

---

## 3. Completing Remaining Portfolio Assets

Upload missing real assets only (do not generate synthetic faces or fabricate credentials):

### A. Personal Portrait Photograph
1. Option 1 (Supabase Storage — Recommended): Upload your crisp portrait photo (`image/jpeg`, `image/png`, or `image/webp`, <= 5 MiB) to Supabase Storage bucket **`profile-assets`** under path **`public/portrait.jpg`**.
2. Option 2 (Static Public Asset): Save at `apps/frontend/public/images/profile/portrait.jpg`.
3. Connect it in Supabase table `public.site_settings`:
   ```sql
   UPDATE public.site_settings
   SET portrait_storage_path = 'public/portrait.jpg'
   WHERE setting_key = 'default';
   ```
   *(If placing statically in `apps/frontend/public/images/...`, use `'/images/profile/portrait.jpg'` and mirror it in `DEFAULT_SNAPSHOT.settings.portraitUrl` inside `apps/frontend/src/services/api.ts`.)*

### B. Final Resume PDF
- Inspect/replace `apps/frontend/public/assets/Dasari_Tirumala_Ganesh_Resume.pdf` with your finalized academic & internship CV PDF (LBRCE B.Tech CSE details, projects, internships, verified formatting).
- The Hero `Resume` button automatically opens/downloads `/assets/Dasari_Tirumala_Ganesh_Resume.pdf`.

### C. Remaining Project Screenshots & Repository/Demo URLs
Verified `EdgeFNF` screenshot (`/images/projects/edgefnf.png`) is already connected. When ready to attach real screenshots or URLs for **`UNVERSE`**, **`SmartInsight`**, **`TaskFlow`**, **`Memory Hunt`**, or **`MERN Job Portal`**:
- Place screenshots in `project-assets/public/<slug>.png` (or `apps/frontend/public/images/projects/<slug>.png`) and insert rows into `public.project_media`.
- Update `github_url`, `live_url`, and `docs_url` in `public.projects` (and mirror in `apps/backend/src/data/fallbackCatalog.ts` + `apps/frontend/src/data/portfolioFallback.ts`).

### D. Salesforce Agentblazer Champion & ServiceNow Verification URL
- **`AWS CLF-C01`** (`e7bfe3140fc24518a41e82ede1e4863d`, issued `2025-02-14`, verified URL `https://aws.amazon.com/verification`) and **`ServiceNow CSA`** (Certification No. `27333675`, issued `2026-02-06`) already have authentic previews & metadata connected.
- Add `credential_id`, `issue_date`, `verify_url`, and `preview_storage_path` on **`salesforce-agentblazer`** (and `verify_url` on **`servicenow-csa`** if desired) when your official Trailhead / ServiceNow links are ready.

---

## 4. Deploying the Backend (Render)

The root repository includes [`render.yaml`](../render.yaml):

1. Push your repository to GitHub (make sure `.env` stays gitignored!).
2. In Render Dashboard -> **New -> Blueprint** -> connect your repo (`render.yaml` auto-configures):
   - **Build Command**: `npm ci --include=dev && npm run build:backend`
   - **Start Command**: `npm --workspace=@portfolio/backend start`
   - **Health Check Path**: `/api/v1/health`
3. Set these **secret** environment variables in Render (`sync: false` in `render.yaml`):
   - `SUPABASE_URL=https://kfkqwxbvbmklsojxljhu.supabase.co`
   - `SUPABASE_ANON_KEY=<your Supabase publishable/anon key>`
   - `SUPABASE_SERVICE_ROLE_KEY=<your Supabase service_role key>`
   - `PORTFOLIO_ADMIN_API_KEY=<strong random 32+ char secret>`
   - `ADMIN_USERNAME=Ganesh@1038`
   - `ADMIN_PASSWORD_HASH=<your existing Argon2id $argon2id$... hash from admin_users / .env>`
   - `RESEND_API_KEY=<your Resend API key>`
   - `EMAIL_FROM=<verified sender e.g. Ganesh Portfolio <contact@yourdomain.com>>`
   - `CONTACT_EMAIL=tirumalaganeshd@gmail.com`
   - `CORS_ORIGINS=https://<your-assigned-frontend-domain>.vercel.app`
4. Verify your deployed backend responds cleanly at `https://<your-backend-service>.onrender.com/api/v1/health`.

---

## 5. Deploying the Frontend (Vercel or Cloudflare Pages)

The repository uses a single authoritative root [`vercel.json`](../vercel.json) for Vercel deployments (and [`apps/frontend/public/_redirects`](../apps/frontend/public/_redirects) for Cloudflare/static SPA hosting) with SPA routing fallback, non-immutable PDF headers, and immutable hashing on `/assets/*.js|css`.

### Option A: Vercel
1. Create a new Vercel project connected to your repository and keep **Root Directory** set to `.` (repository root).
2. Because this is an npm monorepo where `@portfolio/frontend` imports `@portfolio/shared-types` and `@portfolio/validation`, [`vercel.json`](../vercel.json) configures:
   - **Install Command**: `npm ci`
   - **Build Command**: `npm run build:frontend`
   - **Output Directory**: `apps/frontend/dist`
3. Set Frontend Environment Variables in Vercel:
   - `VITE_ENABLE_API=true`
   - `VITE_API_BASE_URL=https://<your-backend-service>.onrender.com`
   - `VITE_SUPABASE_URL=https://kfkqwxbvbmklsojxljhu.supabase.co`
   - `VITE_SUPABASE_ANON_KEY=<your Supabase publishable/anon key>`
4. Deploy over HTTPS and copy your assigned `*.vercel.app` domain back into Render's `CORS_ORIGINS` (comma-separated, no trailing slash).
5. Note on cross-origin cookies: the backend sets `HttpOnly; Secure; SameSite=None` cookies behind Render's TLS proxy (`trust proxy: 1`). For Safari/strict third-party-cookie browsers, prefer either configuring a custom subdomain pair (`yourdomain.com` + `api.yourdomain.com`) so cookies become same-site, or proxying `/api/*` under the same domain.

### Option B: Cloudflare Pages
- **Build command**: `npm ci && npm run build:frontend`
- **Build output directory**: `apps/frontend/dist`
- **Environment variables**: same `VITE_*` variables above (`NODE_VERSION=20`).

---

## 6. Connecting a Custom Domain Later (Optional)

When you obtain a custom domain (without assuming one today):
1. Point apex/www (`@` / `www`) to Vercel (`CNAME` `cname.vercel-dns.com` or `A` `76.76.21.21`).
2. Optionally point `api.yourdomain.com` (`CNAME`) to `<your-service>.onrender.com` and update `VITE_API_BASE_URL=https://api.yourdomain.com`.
3. Update `CORS_ORIGINS` on the backend to include `https://yourdomain.com,https://www.yourdomain.com` and verify TLS certificates provision automatically.
4. Ensure your Resend sending domain (`EMAIL_FROM`) is DNS-verified under the same domain or subdomain.

---

## 7. Production Troubleshooting

| Symptom | Root Cause | Resolution |
| :--- | :--- | :--- |
| Contact form returns `503` ("email delivery is currently unavailable") | `RESEND_API_KEY` or `EMAIL_FROM` is unset on backend | Set both in Render/backend `.env` and restart; use **Safe Retry** on existing submission |
| Contact form returns `502` on submit | Resend rejected sender domain (`403`) or temporary network outage | Check backend logs `[contact/resend]` or `contact_messages.email_error` via admin `GET /api/contact` |
| Browser shows CORS error calling `/api/...` | Deployed frontend URL missing from `CORS_ORIGINS` | Add exact HTTPS origin (no trailing slash) to backend `CORS_ORIGINS` |
| Contact writes work only in memory (`persisted: "memory-dev"`) | `SUPABASE_SERVICE_ROLE_KEY` unset | Add server-only `SUPABASE_SERVICE_ROLE_KEY` to backend environment |
| `404` on browser refresh in production | Missing SPA fallback rule | Confirm root [`vercel.json`](../vercel.json) (Vercel) or `_redirects` (Cloudflare/Netlify) is deployed |
