# Backend REST API Reference

Served by `apps/backend` (default port `4000`, mounted at `/api/v1/*` and `/api/contact`).

## Security Middlewares

- `helmet`: Configures protective HTTP security headers.
- `cors`: Restricts browser origins to `CORS_ORIGINS`.
- `express.json({ limit: "32kb" })`: Prevents oversized JSON body abuse.
- `createRateLimiter`: Sliding window IP rate limit (`5 requests / 60s`) on `POST /api/contact`.
- `createAdminAuthMiddleware`: Constant-time (`crypto.timingSafeEqual`) verification of `x-admin-api-key` for privileged inbox/storage routes.

## Endpoints

| Method | Path | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/health` | Public | Reports service status and active provider flags (never returns keys or phone numbers). |
| `GET` | `/api/v1/settings` | Public | Returns owner settings (`site_settings`) and configured `social_links` (Instagram, LinkedIn, GitHub). |
| `GET` | `/api/v1/technologies` | Public | Returns the 6 technology categories and 34 ordered technologies. |
| `GET` | `/api/v1/projects` | Public | Returns published projects (`?featured=true` filters to featured works). |
| `GET` | `/api/v1/projects/:slug` | Public | Returns full details for a single project or `404`. |
| `GET` | `/api/v1/certificates` | Public | Returns published certifications. |
| `GET` | `/api/v1/roles` | Public | Returns the 4 interactive roles and unified resource items. |
| `GET` | `/api/v1/roles/:slug` | Public | Returns a single role with its filtered skills, tools, and resources. |
| `POST` | `/api/contact` (alias `/api/v1/contact`) | Public (Rate-limited) | Validates payload via Zod, checks honeypot, deduplicates via `Idempotency-Key`, stores in Supabase `contact_messages`, and runs independent Resend email + Meta WhatsApp Cloud API delivery. |
| `GET` | `/api/contact` | Admin Key (`x-admin-api-key`) | Lists recent contact submissions including per-channel delivery telemetry; returns `401` publicly. |
| `POST` | `/api/v1/storage/signed-upload` | Admin Key (`x-admin-api-key`) | Issues a Supabase Storage signed upload URL after schema checks. |

## Dual Notification Configuration Warning

- **Resend Email**: Requires `RESEND_API_KEY` and a verified sender domain in `EMAIL_FROM`. If missing, the API records `email_status = 'unconfigured'` rather than claiming delivery.
- **Meta WhatsApp Cloud API**: Requires `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, private backend-only `WHATSAPP_RECIPIENT_NUMBER`, and an approved template name in `WHATSAPP_TEMPLATE_NAME`. Unapproved templates or missing credentials record `whatsapp_status = 'unconfigured'` or `'failed'`.
- **Idempotent Retry Behavior**: Re-submitting with the same `Idempotency-Key` only retries channels that have not yet reached `sent`, preventing duplicate notifications.
