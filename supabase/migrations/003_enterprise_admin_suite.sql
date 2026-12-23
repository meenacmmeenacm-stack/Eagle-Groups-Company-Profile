-- ============================================================================
-- Migration 003: Enterprise Admin Suite for Eagle Groups
-- Run AFTER 001_initial_schema.sql and 002_admin_panel_rbac_and_cms.sql.
-- Safe to re-run (idempotent).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Upgrade admin_users to 4 enterprise roles + full_name, is_active, last_login_at
-- ----------------------------------------------------------------------------
ALTER TABLE public.admin_users
  ADD COLUMN IF NOT EXISTS full_name text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS last_login_at timestamptz;

UPDATE public.admin_users
SET role = 'content_manager'
WHERE role = 'editor';

ALTER TABLE public.admin_users
  DROP CONSTRAINT IF EXISTS admin_users_role_check;

ALTER TABLE public.admin_users
  ADD CONSTRAINT admin_users_role_check
  CHECK (role IN ('super_admin', 'admin', 'content_manager', 'enquiry_manager'));

ALTER TABLE public.admin_users
  ALTER COLUMN role SET DEFAULT 'content_manager';

-- Role helper functions (always verify is_active = true)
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
    AND is_active = true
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
      AND is_active = true
      AND role IN ('super_admin', 'admin', 'content_manager', 'enquiry_manager')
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
      AND is_active = true
      AND role = 'super_admin'
  );
$$;

CREATE OR REPLACE FUNCTION public.can_manage_content()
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
      AND is_active = true
      AND role IN ('super_admin', 'admin', 'content_manager')
  );
$$;

CREATE OR REPLACE FUNCTION public.can_manage_enquiries()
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
      AND is_active = true
      AND role IN ('super_admin', 'admin', 'enquiry_manager')
  );
$$;

CREATE OR REPLACE FUNCTION public.is_admin_or_super()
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
      AND is_active = true
      AND role IN ('super_admin', 'admin')
  );
$$;

REVOKE ALL ON FUNCTION public.get_my_admin_role() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_super_admin() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.can_manage_content() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.can_manage_enquiries() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_admin_or_super() FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.get_my_admin_role() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_super_admin() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.can_manage_content() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.can_manage_enquiries() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin_or_super() TO anon, authenticated;

-- Upgrade admin_add_user_by_email for 4 roles
CREATE OR REPLACE FUNCTION public.admin_add_user_by_email(
  target_email text,
  target_role text DEFAULT 'content_manager',
  target_full_name text DEFAULT ''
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

  IF target_role NOT IN ('super_admin', 'admin', 'content_manager', 'enquiry_manager') THEN
    RAISE EXCEPTION 'Invalid role. Allowed: super_admin, admin, content_manager, enquiry_manager.'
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

  INSERT INTO public.admin_users (user_id, email, full_name, role, is_active)
  VALUES (matched_user_id, matched_email, coalesce(target_full_name, ''), target_role, true)
  ON CONFLICT (user_id)
  DO UPDATE SET
    role = EXCLUDED.role,
    email = EXCLUDED.email,
    full_name = CASE WHEN EXCLUDED.full_name <> '' THEN EXCLUDED.full_name ELSE public.admin_users.full_name END,
    is_active = true;

  RETURN jsonb_build_object(
    'user_id', matched_user_id,
    'email', matched_email,
    'role', target_role
  );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_add_user_by_email(text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_add_user_by_email(text, text, text) TO authenticated;

-- ----------------------------------------------------------------------------
-- 2. Upgrade existing tables (enquiries, company_services, media_library, site_settings)
-- ----------------------------------------------------------------------------
ALTER TABLE public.enquiries
  ADD COLUMN IF NOT EXISTS subject text NOT NULL DEFAULT '';

ALTER TABLE public.enquiries
  DROP CONSTRAINT IF EXISTS enquiries_status_check;

ALTER TABLE public.enquiries
  ADD CONSTRAINT enquiries_status_check
  CHECK (status IN ('New', 'In Progress', 'Responded', 'Contacted', 'Closed'));

ALTER TABLE public.company_services
  ADD COLUMN IF NOT EXISTS image_url text NOT NULL DEFAULT '';

ALTER TABLE public.media_library
  ADD COLUMN IF NOT EXISTS folder text NOT NULL DEFAULT 'general';

ALTER TABLE public.site_settings
  ADD COLUMN IF NOT EXISTS site_name text NOT NULL DEFAULT 'Eagle Groups',
  ADD COLUMN IF NOT EXISTS logo_url text NOT NULL DEFAULT '/eagle-crest.png',
  ADD COLUMN IF NOT EXISTS facebook_url text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS instagram_url text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS linkedin_url text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS youtube_url text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS footer_summary text NOT NULL DEFAULT 'A diversified business group bringing dependable execution across supplies & trading, facility management, and technology.',
  ADD COLUMN IF NOT EXISTS copyright_text text NOT NULL DEFAULT '© [Year] Eagle Groups. All rights reserved.',
  ADD COLUMN IF NOT EXISTS header_note text NOT NULL DEFAULT '';

-- ----------------------------------------------------------------------------
-- 3. Companies table
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.companies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  logo_url text NOT NULL DEFAULT '/eagle-crest.png',
  card_image_url text NOT NULL DEFAULT '',
  hero_tagline text NOT NULL DEFAULT '',
  one_line_description text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  services_summary text NOT NULL DEFAULT '',
  contact_email text NOT NULL DEFAULT 'lingam@eaglegroupsindia.com',
  contact_phone text NOT NULL DEFAULT '+91 9538998799',
  external_url text NOT NULL DEFAULT '',
  is_published boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_companies_updated_at ON public.companies;
CREATE TRIGGER trg_companies_updated_at
  BEFORE UPDATE ON public.companies
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

INSERT INTO public.companies (
  slug, name, logo_url, card_image_url, hero_tagline, one_line_description,
  description, services_summary, contact_email, contact_phone, external_url, sort_order
) VALUES
  (
    'eagle-enterprises',
    'Eagle Enterprises',
    '/eagle-enterprises-logo.jpg',
    '/images/company-enterprises.jpg',
    'Supplies, Trading & Procurement',
    'General supplies, trading, procurement, and dependable project support.',
    'Dependable sourcing, commercial trading, and coordinated project support designed to keep your operations and active sites supplied on time and at a fair price.',
    'General supplies, Trading, Procurement, Project support',
    'lingam@eaglegroupsindia.com',
    '+91 9538998799',
    '',
    1
  ),
  (
    'eagle-global-facility-solution',
    'Eagle Global Facility Solution Pvt. Ltd.',
    '/eagle-crest.png',
    '/images/company-facility.jpg',
    'Integrated Facility & Staffing Solutions',
    'Housekeeping, security staffing, facility maintenance, and manpower supply.',
    'Organized housekeeping, alert security personnel, preventive facility maintenance, and dependable manpower supply to keep your premises clean, safe, and running smoothly.',
    'Facility management, Security services, Housekeeping services, Manpower services',
    'lingam@eaglegroupsindia.com',
    '+91 9538998799',
    'https://eagle-fms.com/',
    2
  ),
  (
    'eagle-vision-tech',
    'Eagle Vision Tech',
    '/eagle-crest.png',
    '/images/company-vision-tech.jpg',
    'Security Systems, Networking & Digital Tech',
    'CCTV surveillance, networking, IT support, software, and modern websites.',
    'Practical technology services covering CCTV surveillance, dependable office networking, responsive IT support, and custom software and websites built for everyday business needs.',
    'CCTV services, Networking services, IT support, Software and websites',
    'lingam@eaglegroupsindia.com',
    '+91 9538998799',
    'https://eaglevisiontech.in/',
    3
  )
ON CONFLICT (slug) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 4. About Us content table (singleton id = 1)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.about_content (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  intro text NOT NULL DEFAULT '',
  history text NOT NULL DEFAULT '',
  mission text NOT NULL DEFAULT '',
  vision text NOT NULL DEFAULT '',
  core_values text NOT NULL DEFAULT '',
  leadership text NOT NULL DEFAULT '',
  achievements text NOT NULL DEFAULT '',
  image_url text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_about_content_updated_at ON public.about_content;
CREATE TRIGGER trg_about_content_updated_at
  BEFORE UPDATE ON public.about_content
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

INSERT INTO public.about_content (id, intro, history, mission, vision, core_values, leadership, achievements)
VALUES (
  1,
  'Based in Wilson Garden, Bengaluru, Eagle Groups is a diversified business group built to support essential everyday business operations—from supplies and trading to facility management and technology.',
  'By bringing Eagle Enterprises, Eagle Global Facility Solution Pvt. Ltd., and Eagle Vision Tech together under shared leadership and clear values, we make it easier for clients to coordinate dependable service with honesty at every stage.',
  'To deliver on time, at a fair price, with safety and honesty.',
  'To be a trusted group known for dependable service in every market we enter.',
  'Integrity, Quality, Teamwork, Community',
  '[Add leadership profiles here]',
  '[Add verified milestones and achievements here]'
)
ON CONFLICT (id) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 5. Feedback table
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_name text NOT NULL CHECK (char_length(trim(customer_name)) BETWEEN 1 AND 120),
  email text NOT NULL CHECK (char_length(trim(email)) BETWEEN 3 AND 160),
  category text NOT NULL DEFAULT 'General',
  rating integer NOT NULL DEFAULT 5 CHECK (rating BETWEEN 1 AND 5),
  message text NOT NULL CHECK (char_length(trim(message)) BETWEEN 5 AND 2000),
  status text NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Approved', 'Rejected')),
  is_visible boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 6. Brochures table (PDF uploads + real download counter)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.brochures (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 1 AND 180),
  company_slug text NOT NULL DEFAULT 'eagle-groups',
  file_path text NOT NULL,
  public_url text NOT NULL,
  file_size_bytes bigint NOT NULL DEFAULT 0,
  download_count integer NOT NULL DEFAULT 0,
  is_published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_brochures_updated_at ON public.brochures;
CREATE TRIGGER trg_brochures_updated_at
  BEFORE UPDATE ON public.brochures
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.increment_brochure_download(target_id uuid)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  UPDATE public.brochures
  SET download_count = download_count + 1
  WHERE id = target_id AND is_published = true;
$$;

REVOKE ALL ON FUNCTION public.increment_brochure_download(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.increment_brochure_download(uuid) TO anon, authenticated;

-- ----------------------------------------------------------------------------
-- 7. Banners table
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.banners (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  placement text NOT NULL CHECK (placement IN ('home', 'about', 'company', 'services', 'enquiry')),
  company_slug text NOT NULL DEFAULT '',
  heading text NOT NULL,
  description text NOT NULL DEFAULT '',
  button_text text NOT NULL DEFAULT '',
  button_href text NOT NULL DEFAULT '',
  image_url text NOT NULL DEFAULT '',
  is_published boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_banners_updated_at ON public.banners;
CREATE TRIGGER trg_banners_updated_at
  BEFORE UPDATE ON public.banners
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 8. SEO settings table
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.seo_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  page_slug text NOT NULL UNIQUE,
  page_title text NOT NULL,
  meta_description text NOT NULL DEFAULT '',
  keywords text NOT NULL DEFAULT '',
  image_alt text NOT NULL DEFAULT '',
  og_image_url text NOT NULL DEFAULT '/eagle-crest.png',
  allow_index boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_seo_settings_updated_at ON public.seo_settings;
CREATE TRIGGER trg_seo_settings_updated_at
  BEFORE UPDATE ON public.seo_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

INSERT INTO public.seo_settings (page_slug, page_title, meta_description, keywords, allow_index)
VALUES
  ('/', 'Eagle Groups — Rising higher, building trust.', 'Eagle Groups unites Eagle Enterprises, Eagle Global Facility Solution Pvt. Ltd., and Eagle Vision Tech in Bengaluru, Karnataka.', 'Eagle Groups, Bengaluru, supplies, facility management, CCTV', true),
  ('/eagle-enterprises', 'Eagle Enterprises — Eagle Groups', 'General supplies, trading, procurement, and project support from Eagle Enterprises.', 'Eagle Enterprises, trading, procurement, supplies', true),
  ('/eagle-global-facility-solution', 'Eagle Global Facility Solution Pvt. Ltd. — Eagle Groups', 'Housekeeping, security staffing, facility maintenance, and manpower supply.', 'Eagle FMS, housekeeping, security staffing, facility management', true),
  ('/eagle-vision-tech', 'Eagle Vision Tech — Eagle Groups', 'CCTV surveillance, networking, IT support, software, and websites.', 'Eagle Vision Tech, CCTV, networking, IT support', true)
ON CONFLICT (page_slug) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 9. Real page views & activity logs
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.page_views (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  page_path text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_page_views_created_at ON public.page_views (created_at DESC);

CREATE TABLE IF NOT EXISTS public.activity_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  admin_email text NOT NULL DEFAULT '',
  action text NOT NULL,
  entity_type text NOT NULL DEFAULT 'system',
  entity_id text NOT NULL DEFAULT '',
  details text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_activity_logs_created_at ON public.activity_logs (created_at DESC);

CREATE OR REPLACE FUNCTION public.log_admin_activity(
  p_action text,
  p_entity_type text DEFAULT 'system',
  p_entity_id text DEFAULT '',
  p_details text DEFAULT ''
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_email text;
BEGIN
  IF NOT public.is_admin() THEN
    RETURN;
  END IF;
  SELECT email INTO v_email FROM public.admin_users WHERE user_id = auth.uid() LIMIT 1;
  INSERT INTO public.activity_logs (admin_user_id, admin_email, action, entity_type, entity_id, details)
  VALUES (auth.uid(), coalesce(v_email, ''), p_action, p_entity_type, p_entity_id, p_details);
END;
$$;

REVOKE ALL ON FUNCTION public.log_admin_activity(text, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.log_admin_activity(text, text, text, text) TO authenticated;

-- ----------------------------------------------------------------------------
-- 10. Storage Bucket: Allow JPG, PNG, WebP, MP4, WebM, AND PDF (max 15 MB)
-- ----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'site-media',
  'site-media',
  true,
  15728640,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm', 'application/pdf']
)
ON CONFLICT (id) DO UPDATE SET
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- ----------------------------------------------------------------------------
-- 11. Privileges & Strict Row Level Security on ALL new tables
-- ----------------------------------------------------------------------------
REVOKE ALL ON public.companies, public.about_content, public.feedback, public.brochures, public.banners, public.seo_settings, public.page_views, public.activity_logs FROM anon, authenticated;

GRANT SELECT ON public.companies, public.about_content, public.brochures, public.banners, public.seo_settings TO anon, authenticated;
GRANT SELECT ON public.feedback TO anon, authenticated;
GRANT INSERT (customer_name, email, category, rating, message, status, is_visible) ON public.feedback TO anon, authenticated;
GRANT INSERT (page_path) ON public.page_views TO anon, authenticated;

GRANT INSERT, UPDATE, DELETE ON public.companies, public.about_content, public.brochures, public.banners, public.seo_settings TO authenticated;
GRANT UPDATE, DELETE ON public.feedback TO authenticated;
GRANT SELECT ON public.page_views TO authenticated;
GRANT SELECT, INSERT ON public.activity_logs TO authenticated;

ALTER TABLE public.companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.about_content ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.brochures ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.banners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seo_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.page_views ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

-- companies RLS
DROP POLICY IF EXISTS "Public read published companies or content admins" ON public.companies;
CREATE POLICY "Public read published companies or content admins" ON public.companies FOR SELECT TO anon, authenticated
  USING (is_published = true OR public.can_manage_content());
DROP POLICY IF EXISTS "Content admins modify companies" ON public.companies;
CREATE POLICY "Content admins modify companies" ON public.companies FOR ALL TO authenticated
  USING (public.can_manage_content()) WITH CHECK (public.can_manage_content());

-- about_content RLS
DROP POLICY IF EXISTS "Public read about content" ON public.about_content;
CREATE POLICY "Public read about content" ON public.about_content FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Content admins modify about content" ON public.about_content;
CREATE POLICY "Content admins modify about content" ON public.about_content FOR ALL TO authenticated
  USING (public.can_manage_content()) WITH CHECK (public.can_manage_content());

-- feedback RLS
DROP POLICY IF EXISTS "Public submit pending feedback" ON public.feedback;
CREATE POLICY "Public submit pending feedback" ON public.feedback FOR INSERT TO anon, authenticated
  WITH CHECK (status = 'Pending' AND is_visible = false);
DROP POLICY IF EXISTS "Public read approved visible feedback or enquiry admins" ON public.feedback;
CREATE POLICY "Public read approved visible feedback or enquiry admins" ON public.feedback FOR SELECT TO anon, authenticated
  USING ((status = 'Approved' AND is_visible = true) OR public.can_manage_enquiries());
DROP POLICY IF EXISTS "Enquiry admins manage feedback" ON public.feedback;
CREATE POLICY "Enquiry admins manage feedback" ON public.feedback FOR UPDATE TO authenticated
  USING (public.can_manage_enquiries()) WITH CHECK (public.can_manage_enquiries());
DROP POLICY IF EXISTS "Enquiry admins delete feedback" ON public.feedback;
CREATE POLICY "Enquiry admins delete feedback" ON public.feedback FOR DELETE TO authenticated
  USING (public.can_manage_enquiries());

-- brochures RLS
DROP POLICY IF EXISTS "Public read published brochures or content admins" ON public.brochures;
CREATE POLICY "Public read published brochures or content admins" ON public.brochures FOR SELECT TO anon, authenticated
  USING (is_published = true OR public.can_manage_content());
DROP POLICY IF EXISTS "Content admins modify brochures" ON public.brochures;
CREATE POLICY "Content admins modify brochures" ON public.brochures FOR ALL TO authenticated
  USING (public.can_manage_content()) WITH CHECK (public.can_manage_content());

-- banners RLS
DROP POLICY IF EXISTS "Public read published banners or content admins" ON public.banners;
CREATE POLICY "Public read published banners or content admins" ON public.banners FOR SELECT TO anon, authenticated
  USING (is_published = true OR public.can_manage_content());
DROP POLICY IF EXISTS "Content admins modify banners" ON public.banners;
CREATE POLICY "Content admins modify banners" ON public.banners FOR ALL TO authenticated
  USING (public.can_manage_content()) WITH CHECK (public.can_manage_content());

-- seo_settings RLS
DROP POLICY IF EXISTS "Public read seo settings" ON public.seo_settings;
CREATE POLICY "Public read seo settings" ON public.seo_settings FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Content admins modify seo settings" ON public.seo_settings;
CREATE POLICY "Content admins modify seo settings" ON public.seo_settings FOR ALL TO authenticated
  USING (public.can_manage_content()) WITH CHECK (public.can_manage_content());

-- page_views RLS
DROP POLICY IF EXISTS "Public insert page views" ON public.page_views;
CREATE POLICY "Public insert page views" ON public.page_views FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "Admins read page views" ON public.page_views;
CREATE POLICY "Admins read page views" ON public.page_views FOR SELECT TO authenticated USING (public.is_admin());

-- activity_logs RLS
DROP POLICY IF EXISTS "Admins insert activity logs" ON public.activity_logs;
CREATE POLICY "Admins insert activity logs" ON public.activity_logs FOR INSERT TO authenticated WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "Super admins and admins read activity logs" ON public.activity_logs;
CREATE POLICY "Super admins and admins read activity logs" ON public.activity_logs FOR SELECT TO authenticated USING (public.is_admin_or_super());

-- Tighten enquiries policies to can_manage_enquiries()
DROP POLICY IF EXISTS "Admins can read enquiries" ON public.enquiries;
CREATE POLICY "Enquiry admins can read enquiries" ON public.enquiries FOR SELECT TO authenticated USING (public.can_manage_enquiries());
DROP POLICY IF EXISTS "Admins can update enquiries" ON public.enquiries;
CREATE POLICY "Enquiry admins can update enquiries" ON public.enquiries FOR UPDATE TO authenticated USING (public.can_manage_enquiries()) WITH CHECK (public.can_manage_enquiries());
DROP POLICY IF EXISTS "Admins can delete enquiries" ON public.enquiries;
CREATE POLICY "Enquiry admins can delete enquiries" ON public.enquiries FOR DELETE TO authenticated USING (public.can_manage_enquiries());
