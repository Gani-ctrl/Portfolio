-- ============================================================================
-- Migration: 0007_remove_whatsapp_email_only.sql
-- Purpose: Remove all WhatsApp notification columns/policies from contact_messages
--          and transition to Email-only notification lifecycle tracking.
-- ============================================================================

-- 1. Drop RLS policy and index referencing whatsapp_status
DROP POLICY IF EXISTS "Public insert contact_messages with validation" ON public.contact_messages;
DROP INDEX IF EXISTS public.idx_contact_messages_delivery_status;

-- 2. Normalize any non-email statuses cleanly before tightening constraint
UPDATE public.contact_messages
SET submission_status = CASE
  WHEN email_status = 'sent' THEN 'completed'
  WHEN submission_status = 'partial_failure' THEN 'failed'
  ELSE submission_status
END;

ALTER TABLE public.contact_messages
  DROP CONSTRAINT IF EXISTS contact_messages_submission_status_check;

ALTER TABLE public.contact_messages
  ADD CONSTRAINT contact_messages_submission_status_check
  CHECK (submission_status IN ('received', 'completed', 'failed'));

-- 3. Remove WhatsApp tracking columns
ALTER TABLE public.contact_messages
  DROP COLUMN IF EXISTS whatsapp_status,
  DROP COLUMN IF EXISTS whatsapp_message_id,
  DROP COLUMN IF EXISTS whatsapp_error;

-- 4. Index email_status + recreated Email-only public insert RLS policy
CREATE INDEX IF NOT EXISTS idx_contact_messages_email_status
  ON public.contact_messages (email_status, created_at DESC);

CREATE POLICY "Public insert contact_messages with validation"
  ON public.contact_messages FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    status = 'new'
    AND submission_status = 'received'
    AND email_status = 'pending'
    AND char_length(trim(sender_name)) >= 2
    AND sender_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'
    AND char_length(trim(subject)) >= 3
    AND char_length(trim(message)) >= 10
  );
