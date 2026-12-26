# Database Architecture & Security Policies

All SQL migrations are located under `supabase/migrations/` (`0001` through `0009`).

## Normalized Tables (17)

1. **`site_settings`**: Global owner identity, contact email, portrait/resume storage references, and default theme (`dark` | `light`).
2. **`social_links`**: Published external profile channels (`instagram`, `linkedin`, `github`, `behance`, `email`, `website`).
3. **`technology_categories`**: The six portfolio toolkit groups (`frontend`, `backend`, `database`, `ai-ml`, `cloud-tools`, `design`).
4. **`technologies`**: Individual stack tools linked by foreign key `category_id -> technology_categories.id` (`ON DELETE CASCADE`).
5. **`projects`**: Portfolio projects with unique `slug`, short caption, summary, overview, highlights JSONB, tech stack JSONB, optional URLs, and `is_featured` flag.
6. **`project_media`**: Screenshots, thumbnails, diagrams, and public/private flags referencing `projects.id` (populated with verified `EdgeFNF` screenshot via `0008`).
7. **`certificates`**: Earned credentials (`slug`, `title`, `issuer`, `issuer_key`, `credential_id`, `issue_date`, `verify_url`, preview bucket/path; populated with verified `aws-clf-c01` and `servicenow-csa` credential IDs, dates, AWS verification URL, and certificate images via `0008`).
8. **`roles`**: The four selectable career tracks (`ui-ux-developer`, `full-stack-developer`, `software-developer`, `ai-engineer`).
9. **`role_skills`**: Normalized skill items mapped to each role via `role_id`.
10. **`role_projects`**: Many-to-many join associating roles with projects and resource kind (`project`, `figma`, `github`, `pdf`, `external`).
11. **`role_certificates`**: Many-to-many join associating roles with relevant verified certificates.
12. **`contact_messages`** (updated in `0006`, `0007`, and `0009`): Visitor contact submissions storing `id`, `name`/`sender_name`, `email`/`sender_email`, `subject`, `message`, `submission_status`, `email_status`, `email_provider_id`, `email_error`, `idempotency_key`, `source_ip_hash`, `read_at`, `archived_at`, and timestamps.
13. **`admin_users`**: Administrator accounts with Argon2id password hashes (zero public API access).
14. **`admin_sessions`**: SHA-256 hashed session & CSRF tokens, expiration, and revocation timestamps (zero public API access).
15. **`admin_activity_logs`**: Audit trail recording CMS authentication, CRUD mutations, and uploads.
16. **`technology_roles`**: Normalized many-to-many join associating `technologies.id` with `roles.id`.
17. **`profile_settings`**: Owner identity, hero intro, verified education (`B.Tech`, `LBRCE`, `Autonomous, JNTUK`, `CGPA 7.6`), portrait bucket/path, and interests.

## Row Level Security (`0002` – `0008`)

RLS is enabled across **every table** and never bypassed for anonymous traffic:

- **Public Catalog (`SELECT` for `anon`, `authenticated`)**: Permitted ONLY where `is_published = true` (and `is_public = true` for `project_media`).
- **Contact Submissions (`INSERT` for `anon`, `authenticated`)**: Permitted only with `status = 'new'`, `submission_status = 'received'`, `email_status = 'pending'`, and PostgreSQL field-length/email-format checks.
- **Contact Inbox (`SELECT` / `UPDATE` / `DELETE`)**: Strictly denied to public callers. Accessible only to `portfolio_admin` JWT claim or server-side `service_role`.
- **Supabase Security Advisor Status**: Zero RLS/view errors across all 12 portfolio tables and 5 storage buckets (`public.rls_auto_enable()` is the Supabase-managed event trigger left intact).
