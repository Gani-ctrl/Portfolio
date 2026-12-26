-- ============================================================================
-- Migration: 0006_contact_submission_status.sql
-- Purpose: Track explicit submission_status alongside email_status & whatsapp_status
--          and expose stored generated name/email columns matching sender_name/sender_email.
-- ============================================================================

ALTER TABLE public.contact_messages
  ADD COLUMN IF NOT EXISTS submission_status TEXT NOT NULL DEFAULT 'received'
    CHECK (submission_status IN ('received', 'completed', 'partial_failure', 'failed')),
  ADD COLUMN IF NOT EXISTS name TEXT GENERATED ALWAYS AS (sender_name) STORED,
  ADD COLUMN IF NOT EXISTS email TEXT GENERATED ALWAYS AS (sender_email) STORED;

CREATE INDEX IF NOT EXISTS idx_contact_messages_submission_status
  ON public.contact_messages (submission_status, created_at DESC);

DROP POLICY IF EXISTS "Public insert contact_messages with validation" ON public.contact_messages;

CREATE POLICY "Public insert contact_messages with validation"
  ON public.contact_messages FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    status = 'new'
    AND submission_status = 'received'
    AND email_status = 'pending'
    AND whatsapp_status = 'pending'
    AND char_length(trim(sender_name)) >= 2
    AND sender_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'
    AND char_length(trim(subject)) >= 3
    AND char_length(trim(message)) >= 10
  );
