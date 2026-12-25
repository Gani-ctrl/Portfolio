-- ============================================================================
-- Migration: 0004_contact_dual_notifications.sql
-- Purpose: Extend social_links with Instagram & track dual email/WhatsApp
--          delivery status and idempotency keys on contact_messages.
-- ============================================================================

-- 1. Allow 'instagram' in social_links platform constraint
ALTER TABLE public.social_links
  DROP CONSTRAINT IF EXISTS social_links_platform_check;

ALTER TABLE public.social_links
  ADD CONSTRAINT social_links_platform_check
  CHECK (platform IN ('instagram', 'linkedin', 'github', 'behance', 'email', 'website'));

-- 2. Extend contact_messages for independent dual-notification telemetry & idempotency
ALTER TABLE public.contact_messages
  ADD COLUMN IF NOT EXISTS email_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (email_status IN ('pending', 'sent', 'failed', 'unconfigured')),
  ADD COLUMN IF NOT EXISTS email_provider_id TEXT,
  ADD COLUMN IF NOT EXISTS email_error TEXT,
  ADD COLUMN IF NOT EXISTS whatsapp_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (whatsapp_status IN ('pending', 'sent', 'failed', 'unconfigured')),
  ADD COLUMN IF NOT EXISTS whatsapp_message_id TEXT,
  ADD COLUMN IF NOT EXISTS whatsapp_error TEXT,
  ADD COLUMN IF NOT EXISTS idempotency_key TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS idx_contact_messages_idempotency_key
  ON public.contact_messages (idempotency_key)
  WHERE idempotency_key IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_contact_messages_delivery_status
  ON public.contact_messages (email_status, whatsapp_status, created_at DESC);

-- 3. Tighten RLS public insert rule so anonymous browser inserts cannot forge sent statuses
DROP POLICY IF EXISTS "Public insert contact_messages with validation" ON public.contact_messages;

CREATE POLICY "Public insert contact_messages with validation"
  ON public.contact_messages FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    status = 'new'
    AND email_status = 'pending'
    AND whatsapp_status = 'pending'
    AND char_length(trim(sender_name)) >= 2
    AND sender_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'
    AND char_length(trim(subject)) >= 3
    AND char_length(trim(message)) >= 10
  );
