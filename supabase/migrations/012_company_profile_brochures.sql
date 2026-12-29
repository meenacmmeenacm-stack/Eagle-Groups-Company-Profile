-- ============================================================================
-- Migration 012: Company Profile Section & Brochure Upload Fix (Idempotent)
--
-- Extends existing `public.brochures` (no duplicate tables):
--   - description, category ('Company Profile' | 'Brochure' | 'Presentation')
--   - cover_image_path, cover_image_url, page_count
--   - original_file_name, sort_order, show_on_homepage, is_featured
--   - Ensures at most ONE row has `is_featured = true` automatically
--
-- Fixes PDF upload root cause (`database error, code: P0001`):
--   - Allows NULL metadata during Storage Phase 1 INSERT / TUS init
--   - Allows PDFs up to 50 MB AND cover images up to 5 MB under `brochures/`
--   - Preserves all existing per-type limits & strict RLS policies
--
-- IMPORTANT: Run in Supabase Dashboard -> SQL Editor (NOT auto-applied).
-- ============================================================================

-- 1. Extend `public.brochures` with Company Profile metadata columns
ALTER TABLE public.brochures
  ADD COLUMN IF NOT EXISTS description text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS category text NOT NULL DEFAULT 'Brochure',
  ADD COLUMN IF NOT EXISTS cover_image_path text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS cover_image_url text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS page_count integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS original_file_name text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS sort_order integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS show_on_homepage boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS is_featured boolean NOT NULL DEFAULT false;

-- Safe re-runnable constraints
ALTER TABLE public.brochures
  DROP CONSTRAINT IF EXISTS brochures_category_check,
  DROP CONSTRAINT IF EXISTS brochures_page_count_check,
  DROP CONSTRAINT IF EXISTS brochures_file_size_check;

ALTER TABLE public.brochures
  ADD CONSTRAINT brochures_category_check
    CHECK (category IN ('Company Profile', 'Brochure', 'Presentation')),
  ADD CONSTRAINT brochures_page_count_check
    CHECK (page_count >= 0),
  ADD CONSTRAINT brochures_file_size_check
    CHECK (file_size_bytes > 0 AND file_size_bytes <= 52428800);

CREATE INDEX IF NOT EXISTS idx_brochures_homepage_order
  ON public.brochures (is_published, show_on_homepage, is_featured DESC, sort_order ASC, updated_at DESC);

-- 2. Auto-unset previous featured row whenever a brochure is marked featured
CREATE OR REPLACE FUNCTION public.ensure_single_featured_brochure()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.is_featured = true THEN
    UPDATE public.brochures
    SET is_featured = false
    WHERE id IS DISTINCT FROM NEW.id
      AND is_featured = true;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_brochures_single_featured ON public.brochures;
CREATE TRIGGER trg_brochures_single_featured
  BEFORE INSERT OR UPDATE OF is_featured ON public.brochures
  FOR EACH ROW
  WHEN (NEW.is_featured = true)
  EXECUTE FUNCTION public.ensure_single_featured_brochure();

-- 3. Keep strict RLS policies intact (public reads published only; content admins manage)
ALTER TABLE public.brochures ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read published brochures or content admins" ON public.brochures;
CREATE POLICY "Public read published brochures or content admins"
  ON public.brochures
  FOR SELECT
  TO anon, authenticated
  USING (is_published = true OR public.can_manage_content());

DROP POLICY IF EXISTS "Content admins modify brochures" ON public.brochures;
CREATE POLICY "Content admins modify brochures"
  ON public.brochures
  FOR ALL
  TO authenticated
  USING (public.can_manage_content())
  WITH CHECK (public.can_manage_content());

-- 4. Update `site-media` bucket ceiling to 50 MiB with all supported MIME types
UPDATE storage.buckets
SET
  file_size_limit = 52428800,
  allowed_mime_types = ARRAY[
    'image/jpeg',
    'image/png',
    'image/webp',
    'video/mp4',
    'video/webm',
    'application/pdf',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation'
  ]
WHERE id = 'site-media';

-- 5. Fix `validate_brochure_storage_object()` on `storage.objects`
--    - Skips mimetype/size checks ONLY while metadata is NULL (Storage Phase 1 INSERT / TUS init)
--    - Allows brochures/*.pdf up to 50 MB and brochures/* cover images (JPG/PNG/WebP) up to 5 MB
--    - Preserves per-type limits for presentations, visiting cards, images, videos & other PDFs
CREATE OR REPLACE FUNCTION public.validate_brochure_storage_object()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, storage
AS $$
DECLARE
  object_size bigint;
  object_mimetype text;
  lower_name text;
  max_doc_bytes constant bigint := 52428800;          -- 50 MB
  max_image_bytes constant bigint := 5242880;         --  5 MB
  max_video_bytes constant bigint := 15728640;        -- 15 MB
  max_visiting_card_bytes constant bigint := 15728640;-- 15 MB
  max_other_pdf_bytes constant bigint := 15728640;    -- 15 MB
BEGIN
  IF NEW.bucket_id <> 'site-media' THEN
    RETURN NEW;
  END IF;

  lower_name := lower(NEW.name);
  IF position('..' in NEW.name) > 0 THEN
    RAISE EXCEPTION 'Invalid upload path.';
  END IF;

  object_mimetype := NEW.metadata ->> 'mimetype';
  object_size := NULLIF(NEW.metadata ->> 'size', '')::bigint;

  -- Brochures folder: PDF (max 50 MB) or cover thumbnail image (max 5 MB).
  IF lower_name LIKE 'brochures/%' THEN
    IF lower_name LIKE '%.pdf' THEN
      IF object_mimetype IS NOT NULL AND object_mimetype IS DISTINCT FROM 'application/pdf' THEN
        RAISE EXCEPTION 'Brochure uploads must use the application/pdf content type.';
      END IF;
      IF object_size IS NOT NULL AND (object_size <= 0 OR object_size > max_doc_bytes) THEN
        RAISE EXCEPTION 'Brochure PDF must be between 1 byte and 50 MB.';
      END IF;
      RETURN NEW;
    END IF;

    IF lower_name LIKE '%.jpg'
       OR lower_name LIKE '%.jpeg'
       OR lower_name LIKE '%.png'
       OR lower_name LIKE '%.webp' THEN
      IF object_mimetype IS NOT NULL AND object_mimetype NOT IN (
        'image/jpeg', 'image/png', 'image/webp'
      ) THEN
        RAISE EXCEPTION 'Brochure cover images must be JPG, PNG, or WebP.';
      END IF;
      IF object_size IS NOT NULL AND (object_size <= 0 OR object_size > max_image_bytes) THEN
        RAISE EXCEPTION 'Brochure cover image must be 5 MB or smaller.';
      END IF;
      RETURN NEW;
    END IF;

    RAISE EXCEPTION 'Brochure uploads must be PDF files or JPG/PNG/WebP cover images under brochures/.';
  END IF;

  -- Presentations folder: PPT/PPTX/PDF (max 50 MB) or cover/logo image (max 5 MB).
  IF lower_name LIKE 'presentations/%' THEN
    IF lower_name LIKE '%.pdf' OR lower_name LIKE '%.ppt' OR lower_name LIKE '%.pptx' THEN
      IF object_mimetype IS NOT NULL AND object_mimetype NOT IN (
        'application/pdf',
        'application/vnd.ms-powerpoint',
        'application/vnd.openxmlformats-officedocument.presentationml.presentation'
      ) THEN
        RAISE EXCEPTION 'Presentation files must be PDF, PPT, or PPTX.';
      END IF;
      IF object_size IS NOT NULL AND (object_size <= 0 OR object_size > max_doc_bytes) THEN
        RAISE EXCEPTION 'Presentation file must be between 1 byte and 50 MB.';
      END IF;
      RETURN NEW;
    END IF;

    IF lower_name LIKE '%.jpg'
       OR lower_name LIKE '%.jpeg'
       OR lower_name LIKE '%.png'
       OR lower_name LIKE '%.webp' THEN
      IF object_mimetype IS NOT NULL AND object_mimetype NOT IN (
        'image/jpeg', 'image/png', 'image/webp'
      ) THEN
        RAISE EXCEPTION 'Presentation cover/logo images must be JPG, PNG, or WebP.';
      END IF;
      IF object_size IS NOT NULL AND (object_size <= 0 OR object_size > max_image_bytes) THEN
        RAISE EXCEPTION 'Presentation cover/logo image must be 5 MB or smaller.';
      END IF;
      RETURN NEW;
    END IF;

    RAISE EXCEPTION 'Unsupported file type under presentations/.';
  END IF;

  -- Visiting cards folder: preserve 15 MB cap.
  IF lower_name LIKE 'visiting-cards/%' THEN
    IF object_size IS NOT NULL AND (object_size <= 0 OR object_size > max_visiting_card_bytes) THEN
      RAISE EXCEPTION 'Visiting card files must be 15 MB or smaller.';
    END IF;
    RETURN NEW;
  END IF;

  -- Images: preserve 5 MB cap.
  IF object_mimetype IN ('image/jpeg', 'image/png', 'image/webp') THEN
    IF object_size IS NOT NULL AND (object_size <= 0 OR object_size > max_image_bytes) THEN
      RAISE EXCEPTION 'Image uploads must be 5 MB or smaller.';
    END IF;
    RETURN NEW;
  END IF;

  -- Videos: preserve 15 MB cap.
  IF object_mimetype IN ('video/mp4', 'video/webm') THEN
    IF object_size IS NOT NULL AND (object_size <= 0 OR object_size > max_video_bytes) THEN
      RAISE EXCEPTION 'Video uploads must be 15 MB or smaller.';
    END IF;
    RETURN NEW;
  END IF;

  -- Non-brochure / non-presentation PDFs: preserve 15 MB cap.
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

-- 6. Refresh PostgREST schema cache so newly added columns (e.g. `category`)
--    are immediately visible to the admin panel and public site (fixes PGRST204).
NOTIFY pgrst, 'reload schema';
