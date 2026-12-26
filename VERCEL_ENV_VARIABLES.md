# Vercel Frontend Environment Variables

- **Target Project:** Static SPA (`apps/frontend`)
- **Framework Preset:** `Other` (`"framework": null` in [`vercel.json`](file:///d:/Ganesh/Portfolio/vercel.json))
- **Root Directory:** `.` (monorepo root — **required** so workspace packages `@portfolio/shared-types` and `@portfolio/validation` resolve)
- **Install Command:** `npm ci --include=dev`
- **Build Command:** `npm run build:frontend`
- **Output Directory:** `apps/frontend/dist`

> [!WARNING]
> **Client Bundle Security Rule:** Every `VITE_*` variable is embedded directly into public browser JavaScript at build time. **NEVER** set `SUPABASE_SERVICE_ROLE_KEY`, `PORTFOLIO_ADMIN_API_KEY`, `RESEND_API_KEY`, `ADMIN_PASSWORD`, `ADMIN_PASSWORD_HASH`, or personal phone numbers in Vercel.
>
> **Do NOT set `NODE_ENV=development` in Vercel** — Vercel production builds must run with `NODE_ENV=production` so Vite emits a production React runtime and `import.meta.env.PROD === true`. ([`vite.config.ts`](file:///d:/Ganesh/Portfolio/apps/frontend/vite.config.ts) now also enforces `NODE_ENV=production` during `vite build`.)

---

## Frontend Environment Variables

| Variable | Required | Production Value | Purpose |
| :--- | :---: | :--- | :--- |
| `VITE_API_BASE_URL` | **Recommended** | `https://portfolio-y29l.onrender.com` | Base URL used by [`apiBase.ts`](file:///d:/Ganesh/Portfolio/apps/frontend/src/services/apiBase.ts) for all public API fetches and Admin CMS endpoints. Must have **no trailing slash**. Note: if omitted during a production Vercel build on a non-localhost domain, [`apiBase.ts`](file:///d:/Ganesh/Portfolio/apps/frontend/src/services/apiBase.ts) already defaults safely to `https://portfolio-y29l.onrender.com`; setting it explicitly in Vercel makes configuration transparent across Preview and Production deployments. |
| `VITE_DISCORD_URL` | Optional | *(Full `https://...` URL or blank)* | Optional fallback Discord invite/profile URL rendered by Contact/Footer if not overridden in Admin CMS `social_links`. |
| `VITE_X_URL` | Optional | *(Full `https://x.com/...` URL or blank)* | Optional fallback X (Twitter) profile URL rendered by Contact/Footer if not overridden in Admin CMS `social_links`. |

---

## Local Development vs. Production Behavior

- **Local Development (`npm run dev`):** Leave `VITE_API_BASE_URL` unset or empty in local `.env` / `apps/frontend/.env`. [`apiBase.ts`](file:///d:/Ganesh/Portfolio/apps/frontend/src/services/apiBase.ts) resolves to `""` (`relative /api/...`), allowing Vite's dev proxy in [`apps/frontend/vite.config.ts`](file:///d:/Ganesh/Portfolio/apps/frontend/vite.config.ts) to forward `/api/*` to `http://127.0.0.1:4000`.
- **Removed / Unused Variables:** `VITE_ENABLE_API`, `VITE_SUPABASE_URL`, and `VITE_SUPABASE_ANON_KEY` are **not** referenced anywhere in `apps/frontend/src/` and do **not** need to be configured on Vercel. The frontend fetches all dynamic portfolio catalog content, Storage URLs, and contact delivery status through the Render Express API (`https://portfolio-y29l.onrender.com`).
