-- ============================================================================
-- Migration 010: Raise brochure PDF limit to 50 MB while preserving existing
-- per-type limits (5 MB images, 15 MB videos & visiting cards, 15 MB other PDFs)
-- inside the shared `site-media` bucket.
--
-- IMPORTANT: DO NOT run automatically without review.
-- Also verify in Supabase Dashboard:
--   1. Storage -> Settings -> Global file size limit = 50 MB (max on Free plan)
--   2. Storage -> Buckets -> site-media -> Edit -> File size limit = 50 MB
-- ============================================================================

-- 1. Ensure `public.brochures` CHECK constraint allows up to 50 MiB (52,428,800 bytes).
ALTER TABLE public.brochures
  DROP CONSTRAINT IF EXISTS brochures_file_size_check;

ALTER TABLE public.brochures
  ADD CONSTRAINT brochures_file_size_check
  CHECK (file_size_bytes > 0 AND file_size_bytes <= 52428800);

-- 2. Raise the shared `site-media` bucket ceiling to 50 MiB so brochure PDFs fit.
--    Per-type limits below prevent images, videos, visiting cards, and other PDFs
--    from exceeding their existing limits.
UPDATE storage.buckets
SET
  file_size_limit = 52428800,
  allowed_mime_types = ARRAY[
    'image/jpeg',
    'image/png',
    'image/webp',
    'video/mp4',
    'video/webm',
    'application/pdf'
  ]
WHERE id = 'site-media';

-- 3. Enforce per-type & per-folder size limits on `storage.objects`.
CREATE OR REPLACE FUNCTION public.validate_brochure_storage_object()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, storage
AS $$
DECLARE
  object_size bigint;
  object_mimetype text;
  max_brochure_pdf_bytes constant bigint := 52428800; -- 50 MB
  max_image_bytes constant bigint := 5242880;         --  5 MB
  max_video_bytes constant bigint := 15728640;        -- 15 MB
  max_visiting_card_bytes constant bigint := 15728640;-- 15 MB
  max_other_pdf_bytes constant bigint := 15728640;    -- 15 MB
BEGIN
  IF NEW.bucket_id <> 'site-media' THEN
    RETURN NEW;
  END IF;

  IF position('..' in NEW.name) > 0 THEN
    RAISE EXCEPTION 'Invalid upload path.';
  END IF;

  object_mimetype := NEW.metadata ->> 'mimetype';
  object_size := NULLIF(NEW.metadata ->> 'size', '')::bigint;

  -- Skip size check only while a TUS resumable placeholder row has no finalized size yet.
  -- Finalized uploads always carry metadata->>'size'.
  IF NEW.name LIKE 'brochures/%' THEN
    IF lower(NEW.name) NOT LIKE '%.pdf' THEN
      RAISE EXCEPTION 'Brochure uploads must be PDF files under brochures/.';
    END IF;
    IF object_mimetype IS NOT NULL AND object_mimetype IS DISTINCT FROM 'application/pdf' THEN
      RAISE EXCEPTION 'Brochure uploads must use the application/pdf content type.';
    END IF;
    IF object_size IS NOT NULL AND (object_size <= 0 OR object_size > max_brochure_pdf_bytes) THEN
      RAISE EXCEPTION 'Brochure PDF must be between 1 byte and 50 MB.';
    END IF;
    RETURN NEW;
  END IF;

  -- Keep existing 15 MB limit for visiting card assets.
  IF NEW.name LIKE 'visiting-cards/%' THEN
    IF object_size IS NOT NULL AND (object_size <= 0 OR object_size > max_visiting_card_bytes) THEN
      RAISE EXCEPTION 'Visiting card files must be 15 MB or smaller.';
    END IF;
    RETURN NEW;
  END IF;

  -- Keep existing 5 MB limit for images.
  IF object_mimetype IN ('image/jpeg', 'image/png', 'image/webp') THEN
    IF object_size IS NOT NULL AND (object_size <= 0 OR object_size > max_image_bytes) THEN
      RAISE EXCEPTION 'Image uploads must be 5 MB or smaller.';
    END IF;
    RETURN NEW;
  END IF;

  -- Keep existing 15 MB limit for videos.
  IF object_mimetype IN ('video/mp4', 'video/webm') THEN
    IF object_size IS NOT NULL AND (object_size <= 0 OR object_size > max_video_bytes) THEN
      RAISE EXCEPTION 'Video uploads must be 15 MB or smaller.';
    END IF;
    RETURN NEW;
  END IF;

  -- Keep existing 15 MB limit for non-brochure PDFs.
  IF object_mimetype = 'application/pdf' THEN
    IF object_size IS NOT NULL AND (object_size <= 0 OR object_size > max_other_pdf_bytes) THEN
      RAISE EXCEPTION 'Non-brochure PDF uploads must be 15 MB or smaller.';
    END IF;
    RETURN NEW;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_validate_brochure_storage_object ON storage.objects;
CREATE TRIGGER trg_validate_brochure_storage_object
  BEFORE INSERT OR UPDATE OF bucket_id, name, metadata ON storage.objects
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_brochure_storage_object();
