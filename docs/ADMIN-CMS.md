# Private Portfolio Admin CMS Guide

Documentation for **Dasari Tirumala Ganesh — Private Portfolio CMS** covering provisioning, secret access, content management screens, security architecture, Supabase configuration, backups, and troubleshooting.

---

## 1. Provisioning the First Administrator Account

Administrator credentials are never hardcoded in frontend or backend source code. Passwords are hashed using **Argon2id** (`memoryCost: 65536 KiB`, `timeCost: 3`, `parallelism: 1`) via [`scripts/provision-admin.mjs`](../scripts/provision-admin.mjs).

### Interactive CLI Provisioning
Run from the monorepo root:

```bash
npm run admin:provision
```

You will be prompted for:
1. **Admin Username** (3–64 characters, lowercase letters/digits/`._-`).
2. **Display Name** (defaults to `Dasari Tirumala Ganesh`).
3. **Admin Password** (minimum 8 characters, masked terminal input + confirmation).

### Non-Interactive Provisioning (CI / Automation)
```bash
node scripts/provision-admin.mjs --username ganesh --display-name "Dasari Tirumala Ganesh" --password "YourStrongPassword!2026"
```

### How Credentials Are Stored
- **When `SUPABASE_SERVICE_ROLE_KEY` is configured** in `.env`: `npm run admin:provision` upserts the administrator directly into PostgreSQL table `public.admin_users` (`role = 'super_admin'`).
- **When `SUPABASE_SERVICE_ROLE_KEY` is not yet configured**: the script outputs:
  1. An idempotent `INSERT INTO public.admin_users ...` SQL snippet to paste into **Supabase Dashboard -> SQL Editor**, and
  2. `ADMIN_USERNAME`, `ADMIN_DISPLAY_NAME`, and `ADMIN_PASSWORD_HASH='$argon2id$...'` variables for local/backend `.env` provisioning (note single quotes around the hash so `$` is not interpolated by shells).

---

## 2. How Secret Login Works

- **No Visible Admin Links**: There are zero Admin navigation items, buttons, footer links, or public route indicators anywhere on the public website.
- **5-Tap Secret Gesture**: Tap/click the **GD** monogram logo in the navigation bar **5 consecutive times** (`useSecretLogoGesture`).
  - A rolling `1800ms` inactivity timer resets the sequence if taps pause.
  - Clicking outside the GD logo, scrolling `> 80px`, or pressing `Escape` resets the counter immediately.
  - Touch + mouse double-tap events are deduplicated cleanly (`45ms` guard).
- **Session & CSRF Protection**:
  - Submitting credentials calls `POST /api/v1/admin/auth/login` (strict sliding-window rate limit: **5 attempts per 15 minutes** -> HTTP `429`).
  - On success, the backend writes SHA-256 hashes to `public.admin_sessions` (`12h` default TTL or `7d` with *Remember session*), sets an `HttpOnly` cookie (`gd_admin_session`), rotates a double-submit `X-CSRF-Token`, and opens the lazy-loaded Admin Workspace.
  - Public API mutations require valid `gd_admin_session` + `X-CSRF-Token` + CORS origin verification. No passwords or secrets are ever stored in `localStorage`.

---

## 3. Managing Roles (`My Roles`)

1. Select **My Roles** in the left sidebar.
2. Click **Add Role** or the edit icon next to an existing role (`UI/UX Developer`, `Full Stack Developer`, `Software Developer`, `AI Engineer`).
3. Configure **Title**, **Slug**, **Short Tab Title**, **Icon/Illustration motif**, **Display Order**, **Published/Disabled** visibility, and **Role Overview Description**.
4. Enter comma-separated **Role Skills**, toggle **Assigned Technologies**, check **Assigned Projects** and **Assigned Certificates**, and attach **Work Files & External Links** (`Figma`, `GitHub`, `PDF Document`, `External Link`).
5. Click **Save Role** — updates `roles`, `role_skills`, `technology_roles`, `role_projects`, and `role_certificates` and immediately syncs the public Roles section.
6. **Reorder / Disable / Delete**: Use Up/Down arrows to reorder tabs, the Eye toggle to show/hide a role publicly, or Trash to delete a role. Deleting a role removes only the role and join rows — linked projects, certificates, and technologies remain intact.

---

## 4. Managing Projects (`Projects`)

1. Select **Projects** -> **Add Project** or Edit an existing project.
2. Use the 4-tab editor:
   - **Basic Info**: Title, Slug, Category, Display Order, Short Caption (shown on public card), **Featured** toggle, and **Published/Draft** toggle.
   - **Media & Cover**: Upload Cover Image (`PNG`, `JPG`, `WebP` -> validated by magic bytes into `project-assets`), add additional **Gallery Screenshots**, and upload **Case Study / Architecture PDF**.
   - **Links & Docs**: GitHub Repository URL, Live Demo URL, Case Study URL, and Documentation URL.
   - **Details & Roles**: Full description, line-by-line highlights, Technology tags, Skills tags, and **Related Roles** checkboxes (a project may belong to multiple roles).
3. Save to persist and reflect changes immediately on both the public **Projects** section (which keeps cards minimal: preview image, title, short caption, Open button) and linked Role workspaces.

---

## 5. Uploading & Managing Certificates (`Certificates`)

1. Select **Certificates** -> **Add Certificate** or Edit an existing credential.
2. Enter **Certificate Name**, **Slug**, **Issuing Organization**, **Issuer Brand Logo** preset, **Issue Date**, optional **Credential ID**, optional **Verification URL**, and **Focus Summary**.
3. Upload assets:
   - **Public Certificate Preview Image**: Stored under `certificate-assets/public/...` (or signed preview URL).
   - **Private Original Certificate PDF**: Stored strictly under `certificate-assets/private/...` (`public: false`). Public APIs never expose `pdfPath`; only authenticated admins can fetch a short-lived signed URL via **Private PDF** button (`GET /api/v1/admin/certificates/:slug/pdf`).
4. Assign **Related Roles** and toggle **Published** when ready.

---

## 6. Managing Tech Stack (`Tech Stack`)

1. Select **Tech Stack** to expand all 6 categories (`Frontend`, `Backend`, `Database`, `AI & Machine Learning`, `Cloud & DevTools`, `Design & Creative Tools`).
2. Click **Add Technology** (or category **+ Add**):
   - Choose a **Built-in Logo Asset** (`react`, `nextjs`, `typescript`, etc.) **OR** upload a custom **SVG / PNG / WebP** transparent logo (`portfolio-assets`, sanitized on server against embedded `<script>` or inline event handlers).
   - Assign **Related Roles**, **Display Order**, and **Enabled** toggle.
3. Public **Tech Stack** cards preserve transparent containerless logos without square wrapper boxes and update automatically when saved.

---

## 7. Updating Profile & Resume (`Profile`, `Resume`)

- **Profile (`Profile` tab)**: Update Full Name, Location, Hero Titles (`|`), Short Intro, Hero Description, Degree, College, Accreditation, CGPA, Interests chips, and upload your verified portrait photo (`profile-assets`, max 5 MiB JPG/PNG/WebP).
- **Resume (`Resume` tab)**: Preview the current active PDF inline, download it, or upload a replacement PDF (`resume-assets`, max 5 MiB, validated for `%PDF-` + `%%EOF` structure so empty/corrupt PDFs are always rejected). Activating a resume updates `site_settings.resume_storage_path`, making the public **Resume** download CTA use the new file immediately without rebuilding the frontend.

---

## 8. Contact Message Inbox (`Messages`)

1. Select **Messages** to view contact inquiries sorted newest/oldest.
2. Search by sender name, email, subject, or message body; filter by `All`, `Unread`, `Read`, or `Archived`.
3. Inspect full message details including **Resend email delivery status** (`sent`, `failed`, `unconfigured`, `pending`) and any backend Resend error log.
4. Use **Reply via Email**, **Mark Read / Mark Unread**, **Archive / Restore**, or **Delete** (with confirmation). Contact messages remain private behind RLS (`contact_messages` has zero public `SELECT`/`UPDATE`/`DELETE` access).

---

## 9. Configuring Supabase

1. Execute all migrations `supabase/migrations/0001` through `0009_cms_admin_schema.sql` and `supabase/seed.sql`.
2. Ensure backend-only environment variables exist on your Node host (`.env` locally, Render in production):
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (**server-only; never prefix with `VITE_`**)
   - `PORTFOLIO_ADMIN_API_KEY` (optional fallback header key for CLI automation)
3. Provision your admin account via `npm run admin:provision`.
4. Confirm Storage buckets exist: `profile-assets`, `project-assets`, `certificate-assets`, `resume-assets`, `portfolio-assets`, and `admin-uploads`.

---

## 10. Backing Up & Restoring Data

### Supabase Production Database
- Use **Supabase Dashboard -> Database -> Backups** for automated daily snapshots, or export cleanly via Supabase CLI:
  ```bash
  supabase db dump --linked -f backup-schema-and-data.sql
  ```
- Re-seed baseline catalog safely anytime via idempotent `supabase/seed.sql` (uses `ON CONFLICT` upserts and preserves existing data).

### Local Dev Mode Fallback Store
When `SUPABASE_SERVICE_ROLE_KEY` is omitted during offline local development, CMS state persists in `apps/backend/.data/dev-cms-store.json` and uploaded files in `apps/backend/.data/uploads/` (both gitignored). Back up that directory to preserve local test edits before switching to live Supabase.

---

## 11. Troubleshooting

| Issue | Likely Cause | Fix |
| :--- | :--- | :--- |
| 5 taps on `GD` does not open login modal | Pause `> 1800ms` between taps, scroll `> 80px`, or clicked outside logo | Tap the `GD` monogram 5 times rapidly in place without scrolling |
| Login returns `401 Invalid username or password` | No admin provisioned yet or wrong credentials | Run `npm run admin:provision` and verify `admin_users` / `.env` |
| Login returns `429` | 5 failed login attempts within 15 minutes | Wait for the `Retry-After` cooldown window |
| Mutating CMS requests fail with `403` | Missing/stale CSRF token or disallowed CORS origin | Refresh page to rotate CSRF token; confirm frontend origin matches `CORS_ORIGINS` |
| File upload rejected with `400` | File extension doesn't match magic bytes, empty/truncated PDF, SVG contains `<script>`, or exceeds bucket MiB limit | Re-export valid PNG/JPG/WebP/PDF or clean SVG without scripts |
| Changes only saved in local `.data/` instead of Supabase | `SUPABASE_SERVICE_ROLE_KEY` unset on backend | Set `SUPABASE_SERVICE_ROLE_KEY` in backend environment and restart |
