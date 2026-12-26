# Backend REST API Reference

Served by `apps/backend` (default port `4000`, mounted at `/api/v1/*` and `/api/contact`).

On startup, `validateBackendStartupEnv()` verifies `PORT`/`BACKEND_PORT`, `CONTACT_EMAIL`, and `SUPABASE_URL` format (failing fast on malformed values) and logs non-secret warnings when optional integration credentials (`SUPABASE_SERVICE_ROLE_KEY`, `PORTFOLIO_ADMIN_API_KEY`, `RESEND_API_KEY`, `EMAIL_FROM`) are not yet configured.

## Security Middlewares

- `helmet`: Configures protective HTTP security headers with `crossOriginResourcePolicy: "cross-origin"`.
- `cors`: Restricts browser origins to the configured `CORS_ORIGINS` allowlist.
- `express.json({ limit: "32kb" })`: Prevents oversized JSON request body abuse.
- `createRateLimiter`: Sliding window IP rate limit (`5 requests / 60s`) on `POST /api/contact`.
- `createAdminAuthMiddleware`: Constant-time (`crypto.timingSafeEqual`) verification of `x-admin-api-key` for privileged inbox/storage routes (`401` on invalid/missing header; `503` if server key unset).

## Endpoints

| Method | Path | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/health` | Public | Reports service health (`ok`, `service`, `supabaseConfigured`, `supabaseAnonConfigured`, `emailConfigured`, `timestamp`). |
| `GET` | `/api/v1/settings` | Public | Returns owner settings (`site_settings`) and configured `social_links` (Instagram, LinkedIn, GitHub). |
| `GET` | `/api/v1/technologies` | Public | Returns the 6 technology categories and 34 ordered technologies. |
| `GET` | `/api/v1/projects` | Public | Returns published projects (`?featured=true` filters to featured works) with public `project_media` URLs. |
| `GET` | `/api/v1/projects/:slug` | Public | Returns full details for a single project or `404`. |
| `GET` | `/api/v1/certificates` | Public | Returns published certifications with verified `credentialId`, `issueDate`, `verifyUrl`, and preview URLs when present. |
| `GET` | `/api/v1/roles` | Public | Returns the 4 interactive roles and unified resource items. |
| `GET` | `/api/v1/roles/:slug` | Public | Returns a single role with its filtered skills, tools, and resources. |
| `POST` | `/api/contact` (alias `/api/v1/contact`) | Public (Rate-limited) | Validates payload via Zod, checks honeypot, deduplicates via `Idempotency-Key`, stores submission in Supabase `contact_messages`, and sends an HTML notification email via **Resend** (`reply_to` = visitor email). |
| `GET` | `/api/contact` | Admin Key (`x-admin-api-key`) | Lists up to 50 recent contact submissions including internal `emailError` diagnostics; returns `401` publicly. |
| `POST` | `/api/v1/storage/signed-upload` | Admin Key (`x-admin-api-key`) | Issues a Supabase Storage signed upload URL after Zod schema validation. |

## Visitor-Safe Error Sanitization & Idempotency

- **Independent Persistence & Email Delivery**: `contact_messages` persistence executes before invoking Resend.
- **No Secret / Provider Leakage**: Full Resend HTTP error messages are logged on the server (`[contact/resend]`) and saved in `contact_messages.email_error` for admin inspection via `GET /api/contact`, while public `POST /api/contact` error payloads (`502` / `503`) return sanitized user-facing messages with `emailDelivery.error = null`.
- **Safe Retry Idempotency**: Re-submitting with the same `Idempotency-Key` retries email delivery if `email_status !== 'sent'` or returns the already-sent result (`idempotentReplay: true`) without dispatching duplicate emails.
