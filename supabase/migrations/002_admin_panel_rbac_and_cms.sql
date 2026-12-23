-- ============================================================================
-- Migration 002: Admin Panel RBAC (Super Admin & Editor), CMS Tables,
-- Internal Enquiry Notes, Publish/Hide toggles, Media Library & Storage RLS
-- Run AFTER 001_initial_schema.sql (safe to re-run; idempotent).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Upgrade admin_users with strict two-role RBAC ('super_admin' | 'editor')
-- ----------------------------------------------------------------------------
UPDATE public.admin_users
SET role = 'super_admin'
WHERE role = 'admin' OR role NOT IN ('super_admin', 'editor');

ALTER TABLE public.admin_users
  DROP CONSTRAINT IF EXISTS admin_users_role_check;

ALTER TABLE public.admin_users
  ADD CONSTRAINT admin_users_role_check
  CHECK (role IN ('super_admin', 'editor'));

ALTER TABLE public.admin_users
  ALTER COLUMN role SET DEFAULT 'editor';

-- Role helper functions (SECURITY DEFINER, safe search_path)
CREATE OR REPLACE FUNCTION public.get_my_admin_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role
  FROM public.admin_users
  WHERE user_id = auth.uid()
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_users
    WHERE user_id = auth.uid()
      AND role IN ('super_admin', 'editor')
  );
$$;

CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_users
    WHERE user_id = auth.uid()
      AND role = 'super_admin'
  );
$$;

REVOKE ALL ON FUNCTION public.get_my_admin_role() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_super_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_my_admin_role() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_super_admin() TO anon, authenticated;

-- Strict Super-Admin-only helper to authorize an existing auth.users account by email
CREATE OR REPLACE FUNCTION public.admin_add_user_by_email(
  target_email text,
  target_role text DEFAULT 'editor'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  matched_user_id uuid;
  matched_email text;
BEGIN
  IF NOT public.is_super_admin() THEN
    RAISE EXCEPTION 'Forbidden: only Super Admins can manage users.'
      USING ERRCODE = '42501';
  END IF;

  IF target_role NOT IN ('super_admin', 'editor') THEN
    RAISE EXCEPTION 'Invalid role. Allowed values: super_admin, editor.'
      USING ERRCODE = '22023';
  END IF;

  SELECT id, email
  INTO matched_user_id, matched_email
  FROM auth.users
  WHERE lower(email) = lower(trim(target_email))
  LIMIT 1;

  IF matched_user_id IS NULL THEN
    RAISE EXCEPTION 'No Supabase Auth user found with email "%". Create the user in Authentication -> Users first.', target_email
      USING ERRCODE = 'P0002';
  END IF;

  INSERT INTO public.admin_users (user_id, email, role)
  VALUES (matched_user_id, matched_email, target_role)
  ON CONFLICT (user_id)
  DO UPDATE SET role = EXCLUDED.role, email = EXCLUDED.email;

  RETURN jsonb_build_object(
    'user_id', matched_user_id,
    'email', matched_email,
    'role', target_role
  );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_add_user_by_email(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_add_user_by_email(text, text) TO authenticated;

-- Refresh admin_users privileges and RLS (Super Admin ONLY manages users)
REVOKE ALL ON public.admin_users FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.admin_users TO authenticated;

DROP POLICY IF EXISTS "Admins can read own admin row" ON public.admin_users;
DROP POLICY IF EXISTS "Super admins can manage admin users" ON public.admin_users;
DROP POLICY IF EXISTS "Users read own role or super admin reads all" ON public.admin_users;
DROP POLICY IF EXISTS "Super admins can insert admin users" ON public.admin_users;
DROP POLICY IF EXISTS "Super admins can update admin users" ON public.admin_users;
DROP POLICY IF EXISTS "Super admins can delete admin users" ON public.admin_users;

CREATE POLICY "Users read own role or super admin reads all"
  ON public.admin_users FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id OR public.is_super_admin());

CREATE POLICY "Super admins can insert admin users"
  ON public.admin_users FOR INSERT
  TO authenticated
  WITH CHECK (public.is_super_admin());

CREATE POLICY "Super admins can update admin users"
  ON public.admin_users FOR UPDATE
  TO authenticated
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

CREATE POLICY "Super admins can delete admin users"
  ON public.admin_users FOR DELETE
  TO authenticated
  USING (public.is_super_admin() AND user_id <> auth.uid());

-- ----------------------------------------------------------------------------
-- 2. Add internal notes to enquiries
-- ----------------------------------------------------------------------------
ALTER TABLE public.enquiries
  ADD COLUMN IF NOT EXISTS internal_notes text NOT NULL DEFAULT '';

-- ----------------------------------------------------------------------------
-- 3. Add publish/hide toggle to company_services & project_references
-- ----------------------------------------------------------------------------
ALTER TABLE public.company_services
  ADD COLUMN IF NOT EXISTS is_published boolean NOT NULL DEFAULT true;

ALTER TABLE public.project_references
  ADD COLUMN IF NOT EXISTS is_published boolean NOT NULL DEFAULT true;

-- Update SELECT RLS so public visitors only read PUBLISHED services & projects
DROP POLICY IF EXISTS "Public can read company services" ON public.company_services;
CREATE POLICY "Public can read published services or admins read all"
  ON public.company_services FOR SELECT
  TO anon, authenticated
  USING (is_published = true OR public.is_admin());

DROP POLICY IF EXISTS "Public can read project references" ON public.project_references;
CREATE POLICY "Public can read published references or admins read all"
  ON public.project_references FOR SELECT
  TO anon, authenticated
  USING (is_published = true OR public.is_admin());

-- ----------------------------------------------------------------------------
-- 4. Editable Home Page content (Hero, Company Cards, Enterprises Hero Video)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.site_home_content (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  hero_eyebrow text NOT NULL,
  hero_headline text NOT NULL,
  hero_tagline text NOT NULL,
  hero_introduction text NOT NULL,
  hero_primary_cta text NOT NULL,
  hero_secondary_cta text NOT NULL,
  enterprises_headline text NOT NULL DEFAULT 'Eagle Enterprises',
  enterprises_tagline text NOT NULL DEFAULT 'Reliable supplies for growing businesses.',
  enterprises_video_url text NOT NULL DEFAULT '/videos/enterprises-hero.mp4',
  enterprises_video_webm_url text NOT NULL DEFAULT '/videos/enterprises-hero.webm',
  enterprises_poster_url text NOT NULL DEFAULT '/images/enterprises-hero-poster.jpg',
  company_cards jsonb NOT NULL DEFAULT '[]'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_site_home_content_updated_at ON public.site_home_content;
CREATE TRIGGER trg_site_home_content_updated_at
  BEFORE UPDATE ON public.site_home_content
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

REVOKE ALL ON public.site_home_content FROM anon, authenticated;
GRANT SELECT ON public.site_home_content TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.site_home_content TO authenticated;

ALTER TABLE public.site_home_content ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read home content" ON public.site_home_content;
CREATE POLICY "Public can read home content"
  ON public.site_home_content FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Admins can modify home content" ON public.site_home_content;
CREATE POLICY "Admins can modify home content"
  ON public.site_home_content FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

INSERT INTO public.site_home_content (
  id,
  hero_eyebrow,
  hero_headline,
  hero_tagline,
  hero_introduction,
  hero_primary_cta,
  hero_secondary_cta,
  enterprises_headline,
  enterprises_tagline,
  enterprises_video_url,
  enterprises_video_webm_url,
  enterprises_poster_url,
  company_cards
)
VALUES (
  1,
  'Supplies · Facility Solutions · Technology',
  'One Group. Multiple Solutions.',
  'One Group. Multiple Solutions.',
  'Eagle Groups unites three specialized companies—Eagle Enterprises, Eagle Global Facility Solution Pvt. Ltd., and Eagle Vision Tech—to deliver dependable supplies, facility operations, and practical technology support under one accountable standard.',
  'Explore our companies',
  'Contact us',
  'Eagle Enterprises',
  'Reliable supplies for growing businesses.',
  '/videos/enterprises-hero.mp4',
  '/videos/enterprises-hero.webm',
  '/images/enterprises-hero-poster.jpg',
  '[
    {
      "slug": "eagle-enterprises",
      "name": "Eagle Enterprises",
      "oneLineDescription": "General supplies, trading, procurement, and dependable project support."
    },
    {
      "slug": "eagle-global-facility-solution",
      "name": "Eagle Global Facility Solution Pvt. Ltd.",
      "oneLineDescription": "Housekeeping, security staffing, facility maintenance, and manpower supply."
    },
    {
      "slug": "eagle-vision-tech",
      "name": "Eagle Vision Tech",
      "oneLineDescription": "CCTV surveillance, networking, IT support, software, and modern websites."
    }
  ]'::jsonb
)
ON CONFLICT (id) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 5. Media Library table + site-media Storage Bucket (images + hero video)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.media_library (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  file_path text NOT NULL,
  bucket text NOT NULL DEFAULT 'site-media',
  public_url text NOT NULL,
  mime_type text NOT NULL,
  size_bytes bigint NOT NULL DEFAULT 0,
  usage_slot text NOT NULL DEFAULT 'general',
  alt_text text NOT NULL DEFAULT '',
  uploaded_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

REVOKE ALL ON public.media_library FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.media_library TO authenticated;

ALTER TABLE public.media_library ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can read media library" ON public.media_library;
CREATE POLICY "Admins can read media library"
  ON public.media_library FOR SELECT
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "Admins can insert media library" ON public.media_library;
CREATE POLICY "Admins can insert media library"
  ON public.media_library FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can update media library" ON public.media_library;
CREATE POLICY "Admins can update media library"
  ON public.media_library FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can delete media library" ON public.media_library;
CREATE POLICY "Admins can delete media library"
  ON public.media_library FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- Storage bucket supporting images (JPG/PNG/WebP) and hero video (MP4/WebM), max 15 MB
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'site-media',
  'site-media',
  true,
  15728640,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm']
)
ON CONFLICT (id) DO UPDATE SET
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Public can view site-media" ON storage.objects;
CREATE POLICY "Public can view site-media"
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'site-media');

DROP POLICY IF EXISTS "Admins can upload site-media" ON storage.objects;
CREATE POLICY "Admins can upload site-media"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'site-media' AND public.is_admin());

DROP POLICY IF EXISTS "Admins can update site-media" ON storage.objects;
CREATE POLICY "Admins can update site-media"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id = 'site-media' AND public.is_admin())
  WITH CHECK (bucket_id = 'site-media' AND public.is_admin());

DROP POLICY IF EXISTS "Admins can delete site-media" ON storage.objects;
CREATE POLICY "Admins can delete site-media"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'site-media' AND public.is_admin());
