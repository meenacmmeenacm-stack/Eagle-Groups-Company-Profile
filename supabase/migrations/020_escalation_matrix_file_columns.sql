-- ============================================================================
-- Migration 020: Optional Escalation File Columns on escalation_matrices
-- Allows attaching a PDF, DOC, DOCX, JPG, PNG, or WebP escalation file to
-- each matrix directly from the Admin Panel (Drag & Drop or Browse File).
-- Reuses the existing 'site-media' bucket under brochures/escalation-matrix/.
-- ============================================================================

ALTER TABLE public.escalation_matrices
  ADD COLUMN IF NOT EXISTS file_path text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS public_url text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS original_file_name text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS file_size_bytes bigint NOT NULL DEFAULT 0;
