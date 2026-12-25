# Database Architecture & Security Policies

All SQL migrations are located under `supabase/migrations/`.

## Normalized Tables (12)

1. **`site_settings`**: Global owner identity, contact email, portrait/resume storage references, and default theme (`dark` | `light`).
2. **`social_links`**: Published external profile channels (`instagram`, `linkedin`, `github`, `behance`, `email`, `website`).
3. **`technology_categories`**: The six portfolio toolkit groups (`frontend`, `backend`, `database`, `ai-ml`, `cloud-tools`, `design`).
4. **`technologies`**: Individual stack tools linked by foreign key `category_id -> technology_categories.id` (`ON DELETE CASCADE`).
5. **`projects`**: Portfolio projects with unique `slug`, short caption, summary, overview, highlights JSONB, tech stack JSONB, optional URLs, and `is_featured` flag.
6. **`project_media`**: Screenshots, thumbnails, diagrams, and public/private flags referencing `projects.id`.
7. **`certificates`**: Earned credentials (`slug`, `title`, `issuer`, `issuer_key`, `credential_id`, `issue_date`, `verify_url`, preview bucket/path).
8. **`roles`**: The four selectable career tracks (`ui-ux-developer`, `full-stack-developer`, `software-developer`, `ai-engineer`).
9. **`role_skills`**: Normalized skill items mapped to each role via `role_id`.
10. **`role_projects`**: Many-to-many join associating roles with projects and resource kind (`project`, `figma`, `github`, `pdf`, `external`).
11. **`role_certificates`**: Many-to-many join associating roles with relevant verified certificates.
12. **`contact_messages`** (extended in `0004_contact_dual_notifications.sql`): Visitor contact submissions storing `id`, `sender_name`, `sender_email`, `subject`, `message`, `email_status`, `email_provider_id`, `email_error`, `whatsapp_status`, `whatsapp_message_id`, `whatsapp_error`, `idempotency_key`, `source_ip_hash`, and timestamps.

## Row Level Security (`0002` & `0004`)

RLS is enabled across **every table** and never bypassed for anonymous traffic:

- **Public Catalog (`SELECT` for `anon`, `authenticated`)**: Permitted ONLY where `is_published = true` (and `is_public = true` for `project_media`).
- **Contact Submissions (`INSERT` for `anon`, `authenticated`)**: Permitted only with `status = 'new'`, `email_status = 'pending'`, `whatsapp_status = 'pending'`, and PostgreSQL field-length/email-format checks.
- **Contact Inbox (`SELECT` / `UPDATE` / `DELETE`)**: Strictly denied to public callers. Accessible only to `portfolio_admin` JWT claim or server-side `service_role`.
