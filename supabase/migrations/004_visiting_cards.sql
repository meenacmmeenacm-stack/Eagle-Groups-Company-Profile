-- Eagle Groups 3D manager visiting cards
-- Front/back images power the flip animation. The optional original file
-- (usually a print-ready PDF) is used for preview/download.

CREATE TABLE IF NOT EXISTS public.visiting_cards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_slug text NOT NULL DEFAULT 'eagle-vision-tech'
    CHECK (company_slug IN (
      'eagle-enterprises',
      'eagle-global-facility-solution',
      'eagle-vision-tech'
    )),
  manager_name text NOT NULL CHECK (char_length(trim(manager_name)) BETWEEN 1 AND 120),
  designation text NOT NULL DEFAULT 'Manager'
    CHECK (char_length(trim(designation)) BETWEEN 1 AND 140),
  department text NOT NULL DEFAULT '' CHECK (char_length(department) <= 140),
  email text NOT NULL DEFAULT '' CHECK (char_length(email) <= 180),
  phone text NOT NULL DEFAULT '' CHECK (char_length(phone) <= 40),
  whatsapp text NOT NULL DEFAULT '' CHECK (char_length(whatsapp) <= 40),
  front_image_path text NOT NULL DEFAULT '',
  front_image_url text NOT NULL DEFAULT '',
  back_image_path text NOT NULL DEFAULT '',
  back_image_url text NOT NULL DEFAULT '',
  original_file_path text NOT NULL DEFAULT '',
  original_file_url text NOT NULL DEFAULT '',
  original_file_name text NOT NULL DEFAULT '',
  original_file_type text NOT NULL DEFAULT '',
  original_file_size_bytes bigint NOT NULL DEFAULT 0 CHECK (original_file_size_bytes >= 0),
  is_published boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (front_image_url <> '')
);

CREATE INDEX IF NOT EXISTS idx_visiting_cards_company_published_sort
  ON public.visiting_cards (company_slug, is_published, sort_order, created_at);

DROP TRIGGER IF EXISTS trg_visiting_cards_updated_at ON public.visiting_cards;
CREATE TRIGGER trg_visiting_cards_updated_at
  BEFORE UPDATE ON public.visiting_cards
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

REVOKE ALL ON public.visiting_cards FROM anon, authenticated;
GRANT SELECT ON public.visiting_cards TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.visiting_cards TO authenticated;

ALTER TABLE public.visiting_cards ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read published visiting cards or content admins"
  ON public.visiting_cards;
CREATE POLICY "Public read published visiting cards or content admins"
  ON public.visiting_cards
  FOR SELECT
  TO anon, authenticated
  USING (is_published = true OR public.can_manage_content());

DROP POLICY IF EXISTS "Content admins insert visiting cards" ON public.visiting_cards;
CREATE POLICY "Content admins insert visiting cards"
  ON public.visiting_cards
  FOR INSERT
  TO authenticated
  WITH CHECK (public.can_manage_content());

DROP POLICY IF EXISTS "Content admins update visiting cards" ON public.visiting_cards;
CREATE POLICY "Content admins update visiting cards"
  ON public.visiting_cards
  FOR UPDATE
  TO authenticated
  USING (public.can_manage_content())
  WITH CHECK (public.can_manage_content());

DROP POLICY IF EXISTS "Content admins delete visiting cards" ON public.visiting_cards;
CREATE POLICY "Content admins delete visiting cards"
  ON public.visiting_cards
  FOR DELETE
  TO authenticated
  USING (public.can_manage_content());

-- The existing public site-media bucket already allows JPG, PNG, WebP and PDF
-- up to 15 MB. Its storage policies allow active admins to upload/delete and
-- everyone to view published card files. Reassert the bucket settings so this
-- migration is safe to run on a fresh project after migrations 001-003.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'site-media',
  'site-media',
  true,
  15728640,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm', 'application/pdf']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;
