-- Server-side validation for admin brochure uploads.
-- The site-media bucket already restricts uploads to PDF and 15 MB; these
-- constraints also protect the brochure record and brochure storage path if
-- a client bypasses the admin UI validation.

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'brochures_company_slug_check'
  ) THEN
    ALTER TABLE public.brochures
      ADD CONSTRAINT brochures_company_slug_check
      CHECK (company_slug IN (
        'eagle-groups',
        'eagle-enterprises',
        'eagle-global-facility-solution',
        'eagle-vision-tech'
      ));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'brochures_file_size_check'
  ) THEN
    ALTER TABLE public.brochures
      ADD CONSTRAINT brochures_file_size_check
      CHECK (file_size_bytes > 0 AND file_size_bytes <= 15728640);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'brochures_file_path_check'
  ) THEN
    ALTER TABLE public.brochures
      ADD CONSTRAINT brochures_file_path_check
      CHECK (
        file_path LIKE 'brochures/%'
        AND lower(file_path) LIKE '%.pdf'
        AND position('..' in file_path) = 0
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'brochures_public_url_check'
  ) THEN
    ALTER TABLE public.brochures
      ADD CONSTRAINT brochures_public_url_check
      CHECK (
        public_url LIKE '%/storage/v1/object/public/site-media/' || file_path
      );
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public.validate_brochure_storage_object()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, storage
AS $$
DECLARE
  object_size bigint;
  object_mimetype text;
BEGIN
  IF NEW.bucket_id = 'site-media' AND NEW.name LIKE 'brochures/%' THEN
    IF lower(NEW.name) NOT LIKE '%.pdf' OR position('..' in NEW.name) > 0 THEN
      RAISE EXCEPTION 'Brochure uploads must be PDF files under brochures/.';
    END IF;

    object_mimetype := NEW.metadata ->> 'mimetype';
    object_size := NULLIF(NEW.metadata ->> 'size', '')::bigint;

    IF object_mimetype IS DISTINCT FROM 'application/pdf' THEN
      RAISE EXCEPTION 'Brochure uploads must use the application/pdf content type.';
    END IF;

    IF object_size IS NULL OR object_size <= 0 OR object_size > 15728640 THEN
      RAISE EXCEPTION 'Brochure PDF must be between 1 byte and 15 MB.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_validate_brochure_storage_object ON storage.objects;
CREATE TRIGGER trg_validate_brochure_storage_object
  BEFORE INSERT OR UPDATE OF bucket_id, name, metadata ON storage.objects
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_brochure_storage_object();

-- Reassert the bucket-level server limits without loosening existing rules.
UPDATE storage.buckets
SET
  file_size_limit = 15728640,
  allowed_mime_types = ARRAY[
    'image/jpeg',
    'image/png',
    'image/webp',
    'video/mp4',
    'video/webm',
    'application/pdf'
  ]
WHERE id = 'site-media';
