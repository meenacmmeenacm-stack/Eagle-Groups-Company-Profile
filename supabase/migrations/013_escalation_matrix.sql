-- ============================================================================
-- Migration 013: Allow DOC / DOCX for Escalation Matrix Document Upload
--
-- No new database table is needed! Escalation Matrix reuses `public.brochures`
-- with `company_slug = 'escalation-matrix'` and `show_on_homepage = false`.
--
-- PDF, JPG, PNG, and WebP already work immediately with zero SQL.
-- Run this statement ONLY if you want to upload .doc or .docx files as well.
-- ============================================================================

UPDATE storage.buckets
SET
  allowed_mime_types = ARRAY[
    'image/jpeg',
    'image/png',
    'image/webp',
    'video/mp4',
    'video/webm',
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation'
  ]
WHERE id = 'site-media';

NOTIFY pgrst, 'reload schema';
