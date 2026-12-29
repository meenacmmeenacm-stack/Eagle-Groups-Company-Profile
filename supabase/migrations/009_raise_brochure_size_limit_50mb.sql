-- Raise brochure and site-media PDF upload limit to 50 MB (52,428,800 bytes).
-- Note: Remember to also update the file size limit for the 'site-media' bucket
-- in Supabase Dashboard -> Storage -> Buckets -> site-media -> Settings to 50 MB.

ALTER TABLE public.brochures
  DROP CONSTRAINT IF EXISTS brochures_file_size_check;

ALTER TABLE public.brochures
  ADD CONSTRAINT brochures_file_size_check
  CHECK (file_size_bytes > 0 AND file_size_bytes <= 52428800);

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

    IF object_size IS NULL OR object_size <= 0 OR object_size > 52428800 THEN
      RAISE EXCEPTION 'Brochure PDF must be between 1 byte and 50 MB.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

UPDATE storage.buckets
SET file_size_limit = 52428800
WHERE id = 'site-media';
