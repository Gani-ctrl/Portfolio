# Supabase Storage & Access Control

Configured in `supabase/migrations/0003_storage_buckets_and_policies.sql`.

## Storage Buckets (5)

| Bucket ID | Visibility | Max File Size | Allowed MIME Types | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `profile-assets` | Public under `public/` | 5 MiB | `image/jpeg`, `image/png`, `image/webp` | Owner portrait & hero visuals |
| `project-assets` | Public under `public/` | 8 MiB | `image/jpeg`, `image/png`, `image/webp`, `image/svg+xml` | Project thumbnails & screenshots |
| `certificate-assets` | Private default; previews under `public/` | 10 MiB | `image/jpeg`, `image/png`, `image/webp`, `application/pdf` | Verification scans & credential PDFs |
| `resume-assets` | Public under `public/` | 5 MiB | `application/pdf` | Downloadable resume PDF |
| `portfolio-assets` | Public under `public/` | 8 MiB | Images + `application/pdf` | Shared approved portfolio assets |

## Storage Policies

1. **Scoped Public Read**: `anon` and `authenticated` callers can read ONLY objects placed under the `public/` folder prefix within approved buckets. Private files (such as raw certificate originals in `private/`) cannot be read publicly.
2. **No Anonymous Uploads**: All `INSERT`, `UPDATE`, and `DELETE` operations require `public.is_portfolio_admin()` (`app_metadata.role = 'portfolio_admin'`) or signed server upload tokens issued via the protected `/api/v1/storage/signed-upload` backend endpoint.
3. **Upload Constraints**: Enforced at bucket level (`file_size_limit`, `allowed_mime_types`) and verified before signing by `@portfolio/validation`'s `storageUploadRequestSchema`.
