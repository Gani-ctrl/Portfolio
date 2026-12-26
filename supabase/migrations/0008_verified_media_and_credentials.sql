-- ============================================================================
-- Migration: 0008_verified_media_and_credentials.sql
-- Purpose: Populate verified project media (EdgeFNF) and verified certificate
--   credential metadata & previews (AWS CLF-C01, ServiceNow CSA).
-- ============================================================================

UPDATE public.certificates
SET
  credential_id = 'e7bfe3140fc24518a41e82ede1e4863d',
  issue_date = '2025-02-14',
  verify_url = 'https://aws.amazon.com/verification',
  preview_storage_bucket = 'certificate-assets',
  preview_storage_path = '/images/certificates/aws-clf-c01.jpg'
WHERE slug = 'aws-clf-c01';

UPDATE public.certificates
SET
  credential_id = '27333675',
  issue_date = '2026-02-06',
  verify_url = NULL,
  preview_storage_bucket = 'certificate-assets',
  preview_storage_path = '/images/certificates/servicenow-csa.jpg'
WHERE slug = 'servicenow-csa';

INSERT INTO public.project_media (
  project_id,
  media_type,
  storage_bucket,
  storage_path,
  alt_text,
  caption,
  display_order,
  is_public
)
SELECT
  p.id,
  'screenshot',
  'project-assets',
  '/images/projects/edgefnf.png',
  'EdgeFNF fake news detection showcase preview',
  'EdgeFNF — Edge-based Fake News Detection using TinyBERT, Federated Learning & XAI',
  1,
  true
FROM public.projects p
WHERE p.slug = 'edgefnf'
  AND NOT EXISTS (
    SELECT 1
    FROM public.project_media pm
    WHERE pm.project_id = p.id
      AND pm.storage_path = '/images/projects/edgefnf.png'
  );
