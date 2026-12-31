-- ============================================================================
-- Migration 018: Allow HTML / HTM Brochure Uploads under brochures/
--
-- Reuses existing `public.brochures` table and existing `site-media` bucket.
-- Preserves all existing MIME types, per-type size caps, PDFs, presentations,
-- 3D Company Profile HTML rules, Escalation Matrix rules, and strict RLS.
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
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'text/html'
  ]
WHERE id = 'site-media';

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

  -- 3D Company Profile HTML presentation folder (max 50 MB).
  IF lower_name LIKE 'brochures/3d-company-profile/%' THEN
    IF lower_name LIKE '%.html' OR lower_name LIKE '%.htm' THEN
      IF object_mimetype IS NOT NULL AND object_mimetype NOT IN ('text/html', 'application/octet-stream') THEN
        RAISE EXCEPTION '3D Company Profile presentations must be HTML files.';
      END IF;
      IF object_size IS NOT NULL AND (object_size <= 0 OR object_size > max_doc_bytes) THEN
        RAISE EXCEPTION 'HTML presentation must be between 1 byte and 50 MB.';
      END IF;
      RETURN NEW;
    END IF;
    RAISE EXCEPTION 'Only .html or .htm files are allowed under brochures/3d-company-profile/.';
  END IF;

  -- Escalation Matrix folder: PDF, DOC, DOCX, or JPG/PNG/WebP (max 50 MB).
  IF lower_name LIKE 'brochures/escalation-matrix/%' THEN
    IF object_size IS NOT NULL AND (object_size <= 0 OR object_size > max_doc_bytes) THEN
      RAISE EXCEPTION 'Escalation Matrix document must be 50 MB or smaller.';
    END IF;
    RETURN NEW;
  END IF;

  -- Standard Brochures folder: PDF / HTML / HTM (max 50 MB) or cover thumbnail image (max 5 MB).
  IF lower_name LIKE 'brochures/%' THEN
    IF lower_name LIKE '%.pdf' THEN
      IF object_mimetype IS NOT NULL AND object_mimetype IS DISTINCT FROM 'application/pdf' THEN
        RAISE EXCEPTION 'Brochure PDF uploads must use the application/pdf content type.';
      END IF;
      IF object_size IS NOT NULL AND (object_size <= 0 OR object_size > max_doc_bytes) THEN
        RAISE EXCEPTION 'Brochure PDF must be between 1 byte and 50 MB.';
      END IF;
      RETURN NEW;
    END IF;

    IF lower_name LIKE '%.html' OR lower_name LIKE '%.htm' THEN
      IF object_mimetype IS NOT NULL AND object_mimetype NOT IN ('text/html', 'application/octet-stream') THEN
        RAISE EXCEPTION 'Brochure HTML uploads must use the text/html content type.';
      END IF;
      IF object_size IS NOT NULL AND (object_size <= 0 OR object_size > max_doc_bytes) THEN
        RAISE EXCEPTION 'Brochure HTML file must be between 1 byte and 50 MB.';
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

    RAISE EXCEPTION 'Brochure uploads must be PDF, HTML/HTM files, or JPG/PNG/WebP cover images under brochures/.';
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

  IF lower_name LIKE 'visiting-cards/%' THEN
    IF object_size IS NOT NULL AND (object_size <= 0 OR object_size > max_visiting_card_bytes) THEN
      RAISE EXCEPTION 'Visiting card files must be 15 MB or smaller.';
    END IF;
    RETURN NEW;
  END IF;

  IF object_mimetype IN ('image/jpeg', 'image/png', 'image/webp') THEN
    IF object_size IS NOT NULL AND (object_size <= 0 OR object_size > max_image_bytes) THEN
      RAISE EXCEPTION 'Image uploads must be 5 MB or smaller.';
    END IF;
    RETURN NEW;
  END IF;

  IF object_mimetype IN ('video/mp4', 'video/webm') THEN
    IF object_size IS NOT NULL AND (object_size <= 0 OR object_size > max_video_bytes) THEN
      RAISE EXCEPTION 'Video uploads must be 15 MB or smaller.';
    END IF;
    RETURN NEW;
  END IF;

  IF object_mimetype = 'application/pdf' THEN
    IF object_size IS NOT NULL AND (object_size <= 0 OR object_size > max_other_pdf_bytes) THEN
      RAISE EXCEPTION 'Non-brochure PDF uploads must be 15 MB or smaller.';
    END IF;
    RETURN NEW;
  END IF;

  RETURN NEW;
END;
$$;

-- Allow .html and .htm alongside .pdf for standard brochure company slugs.
ALTER TABLE public.brochures
  DROP CONSTRAINT IF EXISTS brochures_file_path_check;

ALTER TABLE public.brochures
  ADD CONSTRAINT brochures_file_path_check
    CHECK (
      file_path LIKE 'brochures/%'
      AND position('..' in file_path) = 0
      AND (
        (company_slug IN ('eagle-groups', 'eagle-enterprises', 'eagle-global-facility-solution', 'eagle-vision-tech')
          AND (
            lower(file_path) LIKE '%.pdf'
            OR lower(file_path) LIKE '%.html'
            OR lower(file_path) LIKE '%.htm'
          ))
        OR (company_slug = 'escalation-matrix' AND (
          lower(file_path) LIKE '%.pdf'
          OR lower(file_path) LIKE '%.doc'
          OR lower(file_path) LIKE '%.docx'
          OR lower(file_path) LIKE '%.jpg'
          OR lower(file_path) LIKE '%.jpeg'
          OR lower(file_path) LIKE '%.png'
          OR lower(file_path) LIKE '%.webp'
        ))
        OR (company_slug = '3d-company-profile' AND (
          lower(file_path) LIKE '%.html'
          OR lower(file_path) LIKE '%.htm'
        ))
      )
    );

NOTIFY pgrst, 'reload schema';
