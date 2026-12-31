-- ============================================================================
-- Migration 021: Make email and message optional on public.feedback & public.enquiries
-- Safely drops existing email/message CHECK constraints (including auto-named
-- inline CHECKs) and replaces them with optional constraints.
-- ============================================================================

DO $$
DECLARE
  rec record;
BEGIN
  -- Drop existing email/message CHECK constraints on public.enquiries
  FOR rec IN
    SELECT con.conname
    FROM pg_constraint con
    JOIN pg_class rel ON rel.oid = con.conrelid
    JOIN pg_namespace nsp ON nsp.oid = rel.relnamespace
    WHERE nsp.nspname = 'public'
      AND rel.relname = 'enquiries'
      AND con.contype = 'c'
      AND (
        pg_get_constraintdef(con.oid) ILIKE '%email%'
        OR pg_get_constraintdef(con.oid) ILIKE '%message%'
      )
  LOOP
    EXECUTE format('ALTER TABLE public.enquiries DROP CONSTRAINT %I', rec.conname);
  END LOOP;

  -- Drop existing email/message CHECK constraints on public.feedback
  FOR rec IN
    SELECT con.conname
    FROM pg_constraint con
    JOIN pg_class rel ON rel.oid = con.conrelid
    JOIN pg_namespace nsp ON nsp.oid = rel.relnamespace
    WHERE nsp.nspname = 'public'
      AND rel.relname = 'feedback'
      AND con.contype = 'c'
      AND (
        pg_get_constraintdef(con.oid) ILIKE '%email%'
        OR pg_get_constraintdef(con.oid) ILIKE '%message%'
      )
  LOOP
    EXECUTE format('ALTER TABLE public.feedback DROP CONSTRAINT %I', rec.conname);
  END LOOP;
END $$;

-- Update public.enquiries columns & optional checks
ALTER TABLE public.enquiries
  ALTER COLUMN email SET DEFAULT '',
  ALTER COLUMN email DROP NOT NULL,
  ALTER COLUMN message SET DEFAULT '',
  ALTER COLUMN message DROP NOT NULL;

ALTER TABLE public.enquiries
  ADD CONSTRAINT chk_enquiries_email_optional
    CHECK (
      coalesce(trim(email), '') = ''
      OR (
        char_length(trim(email)) BETWEEN 3 AND 160
        AND email ~* '^[^\s@]+@[^\s@]+\.[^\s@]+$'
      )
    ),
  ADD CONSTRAINT chk_enquiries_message_optional
    CHECK (char_length(coalesce(message, '')) <= 3000);

-- Update public.feedback columns & optional checks
ALTER TABLE public.feedback
  ALTER COLUMN email SET DEFAULT '',
  ALTER COLUMN email DROP NOT NULL,
  ALTER COLUMN message SET DEFAULT '',
  ALTER COLUMN message DROP NOT NULL;

ALTER TABLE public.feedback
  ADD CONSTRAINT chk_feedback_email_optional
    CHECK (
      coalesce(trim(email), '') = ''
      OR (
        char_length(trim(email)) BETWEEN 3 AND 160
        AND email ~* '^[^\s@]+@[^\s@]+\.[^\s@]+$'
      )
    ),
  ADD CONSTRAINT chk_feedback_message_optional
    CHECK (char_length(coalesce(message, '')) <= 2000);
