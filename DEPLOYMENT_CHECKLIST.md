# Production Deployment Checklist (Vercel + Render + Supabase + Resend)

Follow these **7 steps in exact order** to take `Gani-ctrl/Portfolio` live cleanly with zero exposed secrets and verified end-to-end persistence.

---

## STEP 1 — Verify Supabase Database, RLS & Storage (`kfkqwxbvbmklsojxljhu`)

1. Confirm migrations `0001` through `0014` in [`supabase/migrations/`](file:///d:/Ganesh/Portfolio/supabase/migrations) are applied (already verified live: all 17 `public` tables have `rowsecurity: true` and `0` security advisor lints).
2. Confirm Storage buckets exist (`profile-assets`, `project-assets`, `certificate-assets`, `resume-assets`, `portfolio-assets`, `admin-uploads`) and role illustrations (`public/roles/*.png`), project images, 13 certificates, and resume PDF resolve properly.
3. Confirm the owner admin row (`Ganesh@1038`) exists in `public.admin_users` with an Argon2id hash (if rotating credentials later, run `npm run admin:provision` without exposing plaintext passwords in Git).

---

## STEP 2 — Configure Resend Domain Verification & API Key (`tirumalaganeshd@gmail.com`)

> Currently **unconfigured** locally (`RESEND_API_KEY` and `EMAIL_FROM` are empty).

1. Sign in to [Resend](https://resend.com) using or owning your sender domain (and ensure `tirumalaganeshd@gmail.com` is the target inbox).
2. In **Resend -> Domains -> Add Domain**, add your domain (e.g., `mail.yourdomain.com`), publish the required **SPF (`TXT`)** and **DKIM (`TXT`)** DNS records, and wait until status shows **Verified**.
   *(For temporary owner-only tests before domain verification, `EMAIL_FROM=Portfolio <onboarding@resend.dev>` only delivers to the Resend account owner's verified email address.)*
3. In **Resend -> API Keys**, create a **Sending access** key (`re_...`) for use in Step 4.

---

## STEP 3 — Push Verified Local Code to GitHub (`Gani-ctrl/Portfolio`)

1. Confirm no `.env` files are tracked or staged:
   ```powershell
   git status --short
   git ls-files "*env*"
   ```
   Ensure only `.env.example`, `apps/backend/.env.example`, `apps/frontend/.env.example`, `apps/backend/src/config/env.ts`, and `apps/frontend/src/vite-env.d.ts` appear — **never** `.env`.
2. Verify all local quality gates pass after your last edit:
   ```powershell
   npm run typecheck
   npm run lint
   npm test
   npm run build
   ```
3. Commit and push `main` to GitHub (`Gani-ctrl/Portfolio`).

---

## STEP 4 — Configure & Deploy Backend on Render (`https://portfolio-y29l.onrender.com`)

> Currently **not live**: probing `https://portfolio-y29l.onrender.com/api/v1/health` returned `HTTP 404 Not Found` (`x-render-routing: no-server`).

1. Open your Render Dashboard Web Service connected to `Gani-ctrl/Portfolio`.
2. Verify Render service settings match [`render.yaml`](file:///d:/Ganesh/Portfolio/render.yaml):
   - **Build Command:** `npm ci --include=dev && npm run build:backend`
   - **Start Command:** `npm --workspace=@portfolio/backend start`
   - **Health Check Path:** `/api/v1/health`
3. Add every variable from [`RENDER_ENV_VARIABLES.md`](file:///d:/Ganesh/Portfolio/RENDER_ENV_VARIABLES.md) under **Environment**:
   - `NODE_ENV=production`, `BACKEND_HOST=0.0.0.0`, `ALLOW_DEV_LOCAL_FALLBACK=false`
   - `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
   - `PORTFOLIO_ADMIN_API_KEY` (32+ char random secret)
   - `ADMIN_USERNAME=Ganesh@1038`, `ADMIN_DISPLAY_NAME=Dasari Tirumala Ganesh`, `ADMIN_PASSWORD_HASH=<argon2id hash>` (leave `ADMIN_PASSWORD` unset)
   - `RESEND_API_KEY`, `EMAIL_FROM`, `CONTACT_EMAIL=tirumalaganeshd@gmail.com`
   - Temporary `CORS_ORIGINS` (updated with final Vercel URL in Step 6)
4. Trigger **Manual Deploy -> Clear build cache & deploy** from `main`.
5. Wait for startup logs to report:
   `[portfolio-backend] Server started | Environment: production | Host: 0.0.0.0 | PORT: <port> | fallback=false`
   and verify `GET https://portfolio-y29l.onrender.com/api/v1/health` returns `HTTP 200` with `"ok": true` and `"emailConfigured": true`.

---

## STEP 5 — Configure & Deploy Frontend on Vercel

1. Open Vercel -> Project Settings -> **Build & Deployment**:
   - **Framework Preset:** `Other`
   - **Root Directory:** `.` (clear `apps/frontend` so Vercel builds from repository root)
   - **Install Command:** `npm ci --include=dev`
   - **Build Command:** `npm run build:frontend`
   - **Output Directory:** `apps/frontend/dist`
2. Set Environment Variables per [`VERCEL_ENV_VARIABLES.md`](file:///d:/Ganesh/Portfolio/VERCEL_ENV_VARIABLES.md):
   - `VITE_API_BASE_URL=https://portfolio-y29l.onrender.com`
   - Optional: `VITE_DISCORD_URL`, `VITE_X_URL`
   - Confirm **zero** backend secrets or `NODE_ENV=development` exist in Vercel env vars.
3. Deploy `main` on Vercel and note the assigned production origin (e.g. `https://<project>.vercel.app`, plus any custom domain).

---

## STEP 6 — Sync Render `CORS_ORIGINS` with Live Vercel Domain(s)

1. In Render Dashboard -> **Environment**, set `CORS_ORIGINS` to a comma-separated list of the exact HTTPS origins from Step 5 (no trailing slash, e.g. `https://<project>.vercel.app,https://<custom-domain>`).
2. Save and redeploy the Render backend so Express `cors` and Admin cookie/CSRF `Origin` checks allow requests from the live Vercel frontend with `credentials: true`.

---

## STEP 7 — End-to-End Production Verification

1. **Public Health & Catalog:** Open the live Vercel URL in a clean incognito window; inspect DevTools **Network** tab and confirm:
   - `GET https://portfolio-y29l.onrender.com/api/v1/settings`, `technologies`, `projects`, `certificates`, and `roles` all return `200 OK`.
   - Zero requests fail with CORS errors, `localhost`, or `fallback` snapshot mode when Render is awake.
   - All 4 role illustrations, 6 projects, 13 certificates, 34 technologies, portrait, and resume PDF load cleanly over HTTPS.
2. **Private Admin CMS:** Tap the `GD` logo **5 consecutive times** in the navbar, log in with `Ganesh@1038`, verify `POST /api/v1/admin/auth/login` sets `HttpOnly; Secure; SameSite=None` cookies, confirm **Database Status** shows **Connected (Supabase)**, make a test update + revert (or test reload across devices) to confirm persistence after refresh/logout.
3. **Contact Form & Real Email Delivery:** Submit a test inquiry on the live Contact section (optionally with an attachment), verify `POST https://portfolio-y29l.onrender.com/api/contact` returns `201 Created` with `"emailDelivery": { "status": "sent" }`, confirm the UI shows real delivery confirmation, and verify the email + `Reply-To` + attachment arrive in `tirumalaganeshd@gmail.com`.
