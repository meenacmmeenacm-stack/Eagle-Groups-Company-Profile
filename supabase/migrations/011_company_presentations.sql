-- ============================================================================
-- Migration 011: Company Presentations (PPT / PPTX / PDF) + Storage Fix
--
-- Adds:
--   1. `public.company_presentations` linked to `public.companies`
--   2. Strict RLS policies (public reads published+public only; content admins manage)
--   3. `public.increment_presentation_download(uuid)` RPC
--   4. PowerPoint MIME support (.ppt / .pptx) on `site-media` bucket
--   5. Updated `validate_brochure_storage_object()` trigger supporting
--      `presentations/` uploads while preserving existing per-type limits
--      and safely allowing NULL metadata during Storage's Phase 1 INSERT
--      (fixes `database error, code: P0001` on standard uploads).
--
-- IMPORTANT: Review before running in Supabase Dashboard -> SQL Editor.
-- Do NOT apply silently to production without approval.
-- ============================================================================

-- 1. Create `public.company_presentations`
CREATE TABLE IF NOT EXISTS public.company_presentations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES public.companies(id) ON DELETE SET NULL,
  company_slug text NOT NULL CHECK (company_slug IN (
    'eagle-enterprises',
    'eagle-global-facility-solution',
    'eagle-vision-tech'
  )),
  company_name text NOT NULL CHECK (char_length(trim(company_name)) BETWEEN 1 AND 160),
  company_logo_url text NOT NULL DEFAULT '',
  title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 1 AND 200),
  description text NOT NULL DEFAULT '',
  original_file_name text NOT NULL CHECK (char_length(trim(original_file_name)) BETWEEN 1 AND 255),
  file_path text NOT NULL CHECK (
    file_path LIKE 'presentations/%'
    AND (
      lower(file_path) LIKE '%.pdf'
      OR lower(file_path) LIKE '%.ppt'
      OR lower(file_path) LIKE '%.pptx'
    )
    AND position('..' in file_path) = 0
  ),
  public_url text NOT NULL,
  preview_pdf_path text NOT NULL DEFAULT '' CHECK (
    preview_pdf_path = ''
    OR (
      preview_pdf_path LIKE 'presentations/%'
      AND lower(preview_pdf_path) LIKE '%.pdf'
      AND position('..' in preview_pdf_path) = 0
    )
  ),
  preview_pdf_url text NOT NULL DEFAULT '',
  cover_image_path text NOT NULL DEFAULT '' CHECK (
    cover_image_path = ''
    OR (
      cover_image_path LIKE 'presentations/%'
      AND position('..' in cover_image_path) = 0
    )
  ),
  cover_image_url text NOT NULL DEFAULT '',
  file_format text NOT NULL CHECK (file_format IN ('PPT', 'PPTX', 'PDF')),
  file_size_bytes bigint NOT NULL DEFAULT 0 CHECK (file_size_bytes > 0 AND file_size_bytes <= 52428800),
  download_count integer NOT NULL DEFAULT 0 CHECK (download_count >= 0),
  is_published boolean NOT NULL DEFAULT false,
  is_public boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_company_presentations_company
  ON public.company_presentations (company_slug, sort_order ASC, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_company_presentations_public
  ON public.company_presentations (is_published, is_public, sort_order ASC);

DROP TRIGGER IF EXISTS trg_company_presentations_updated_at ON public.company_presentations;
CREATE TRIGGER trg_company_presentations_updated_at
  BEFORE UPDATE ON public.company_presentations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 2. Privileges & Strict Row Level Security
REVOKE ALL ON public.company_presentations FROM anon, authenticated;
GRANT SELECT ON public.company_presentations TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.company_presentations TO authenticated;

ALTER TABLE public.company_presentations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read published public presentations or content admins"
  ON public.company_presentations;
CREATE POLICY "Public read published public presentations or content admins"
  ON public.company_presentations
  FOR SELECT
  TO anon, authenticated
  USING (
    (is_published = true AND is_public = true)
    OR public.can_manage_content()
  );

DROP POLICY IF EXISTS "Content admins modify presentations"
  ON public.company_presentations;
CREATE POLICY "Content admins modify presentations"
  ON public.company_presentations
  FOR ALL
  TO authenticated
  USING (public.can_manage_content())
  WITH CHECK (public.can_manage_content());

-- 3. Public download counter RPC (safe SECURITY DEFINER, public rows only)
CREATE OR REPLACE FUNCTION public.increment_presentation_download(target_id uuid)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  UPDATE public.company_presentations
  SET download_count = download_count + 1
  WHERE id = target_id
    AND is_published = true
    AND is_public = true;
$$;

REVOKE ALL ON FUNCTION public.increment_presentation_download(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.increment_presentation_download(uuid) TO anon, authenticated;

-- 4. Update `site-media` bucket to support PowerPoint (.ppt / .pptx) up to 50 MiB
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

-- 5. Keep per-type storage limits & allow NULL metadata on Phase 1 placeholder INSERTs
CREATE OR REPLACE FUNCTION public.validate_brochure_storage_object()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, storage
AS $$
DECLARE
  object_size bigint;
  object_mimetype text;
  lower_name text;
  max_doc_bytes constant bigint := 52428800;          -- 50 MB (brochures & presentations)
  max_image_bytes constant bigint := 5242880;         --  5 MB (images, covers, logos)
  max_video_bytes constant bigint := 15728640;        -- 15 MB (videos)
  max_visiting_card_bytes constant bigint := 15728640;-- 15 MB (visiting cards)
  max_other_pdf_bytes constant bigint := 15728640;    -- 15 MB (other PDFs)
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

  -- Brochures folder: PDF only, up to 50 MB.
  -- Skip mimetype/size checks only while metadata is NULL during Storage Phase 1 INSERT / TUS placeholder creation.
  IF lower_name LIKE 'brochures/%' THEN
    IF lower_name NOT LIKE '%.pdf' THEN
      RAISE EXCEPTION 'Brochure uploads must be PDF files under brochures/.';
    END IF;
    IF object_mimetype IS NOT NULL AND object_mimetype IS DISTINCT FROM 'application/pdf' THEN
      RAISE EXCEPTION 'Brochure uploads must use the application/pdf content type.';
    END IF;
    IF object_size IS NOT NULL AND (object_size <= 0 OR object_size > max_doc_bytes) THEN
      RAISE EXCEPTION 'Brochure PDF must be between 1 byte and 50 MB.';
    END IF;
    RETURN NEW;
  END IF;

  -- Presentations folder: PPT/PPTX/PDF (max 50 MB) or cover/logo image (max 5 MB).
  IF lower_name LIKE 'presentations/%' THEN
    IF lower_name LIKE '%.pdf'
       OR lower_name LIKE '%.ppt'
       OR lower_name LIKE '%.pptx' THEN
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
        'image/jpeg',
        'image/png',
        'image/webp'
      ) THEN
        RAISE EXCEPTION 'Presentation cover/logo images must be JPG, PNG, or WebP.';
      END IF;
      IF object_size IS NOT NULL AND (object_size <= 0 OR object_size > max_image_bytes) THEN
        RAISE EXCEPTION 'Presentation cover/logo image must be 5 MB or smaller.';
      END IF;
      RETURN NEW;
    END IF;

    RAISE EXCEPTION 'Unsupported file type under presentations/. Allowed: PPT, PPTX, PDF, JPG, PNG, WebP.';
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
