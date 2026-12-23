-- ============================================================================
-- Eagle Groups — Supabase Database Schema & Row Level Security (RLS)
-- Run this script once in your Supabase Dashboard → SQL Editor.
-- Re-running is safe (uses IF NOT EXISTS / DROP POLICY IF EXISTS).
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. Admin allowlist (only users listed here can read enquiries or edit data)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.admin_users (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text,
  role text NOT NULL DEFAULT 'admin',
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Security-definer helper used inside RLS policies (prevents recursive checks)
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
  );
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated;

-- ----------------------------------------------------------------------------
-- 2. Site Settings (singleton row: id = 1)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.site_settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  address text NOT NULL,
  email text NOT NULL,
  phone text NOT NULL,
  whatsapp_number text NOT NULL,
  hours text NOT NULL DEFAULT '[Mon – Fri, 9:00 AM – 6:00 PM]',
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 3. Company Services (editable per company from /admin)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.company_services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_slug text NOT NULL CHECK (
    company_slug IN (
      'eagle-enterprises',
      'eagle-global-facility-solution',
      'eagle-vision-tech'
    )
  ),
  icon text NOT NULL DEFAULT 'briefcase',
  title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 1 AND 120),
  description text NOT NULL CHECK (char_length(trim(description)) BETWEEN 1 AND 600),
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_company_services_slug_order
  ON public.company_services (company_slug, sort_order, created_at);

-- ----------------------------------------------------------------------------
-- 4. Project References (editable per company from /admin)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.project_references (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_slug text NOT NULL CHECK (
    company_slug IN (
      'eagle-enterprises',
      'eagle-global-facility-solution',
      'eagle-vision-tech'
    )
  ),
  category text NOT NULL CHECK (char_length(trim(category)) BETWEEN 1 AND 120),
  title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 1 AND 180),
  location text NOT NULL DEFAULT '',
  year text NOT NULL DEFAULT '',
  scope text NOT NULL CHECK (char_length(trim(scope)) BETWEEN 1 AND 1000),
  is_sample boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_project_references_slug_order
  ON public.project_references (company_slug, sort_order, created_at);

-- ----------------------------------------------------------------------------
-- 5. Contact Enquiries (public INSERT only; admin SELECT/UPDATE/DELETE)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.enquiries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(trim(name)) BETWEEN 1 AND 120),
  email text NOT NULL CHECK (
    char_length(trim(email)) BETWEEN 3 AND 160
    AND email ~* '^[^\s@]+@[^\s@]+\.[^\s@]+$'
  ),
  phone text DEFAULT '' CHECK (char_length(coalesce(phone, '')) <= 40),
  company text NOT NULL CHECK (char_length(trim(company)) BETWEEN 1 AND 120),
  message text NOT NULL CHECK (char_length(trim(message)) BETWEEN 5 AND 3000),
  status text NOT NULL DEFAULT 'New' CHECK (status IN ('New', 'Contacted', 'Closed')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_enquiries_created_at
  ON public.enquiries (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_enquiries_status
  ON public.enquiries (status);

-- ----------------------------------------------------------------------------
-- 6. Automatic updated_at trigger
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_site_settings_updated_at ON public.site_settings;
CREATE TRIGGER trg_site_settings_updated_at
  BEFORE UPDATE ON public.site_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_company_services_updated_at ON public.company_services;
CREATE TRIGGER trg_company_services_updated_at
  BEFORE UPDATE ON public.company_services
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_project_references_updated_at ON public.project_references;
CREATE TRIGGER trg_project_references_updated_at
  BEFORE UPDATE ON public.project_references
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 7. Explicit Table Privileges (Defense in Depth alongside RLS)
-- ----------------------------------------------------------------------------
REVOKE ALL ON public.admin_users FROM anon, authenticated;
REVOKE ALL ON public.site_settings FROM anon, authenticated;
REVOKE ALL ON public.company_services FROM anon, authenticated;
REVOKE ALL ON public.project_references FROM anon, authenticated;
REVOKE ALL ON public.enquiries FROM anon, authenticated;

-- Public (anon) read-only on public content, INSERT-only on enquiries
GRANT SELECT ON public.site_settings TO anon, authenticated;
GRANT SELECT ON public.company_services TO anon, authenticated;
GRANT SELECT ON public.project_references TO anon, authenticated;
GRANT INSERT (name, email, phone, company, message, status) ON public.enquiries TO anon, authenticated;

-- Authenticated users rely strictly on RLS (is_admin()) for all privileged actions
GRANT SELECT ON public.admin_users TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.site_settings TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.company_services TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.project_references TO authenticated;
GRANT SELECT, UPDATE, DELETE ON public.enquiries TO authenticated;

-- ----------------------------------------------------------------------------
-- 8. Enable Row Level Security (RLS) on EVERY table
-- ----------------------------------------------------------------------------
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.company_services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_references ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enquiries ENABLE ROW LEVEL SECURITY;

-- admin_users policies
DROP POLICY IF EXISTS "Admins can read own admin row" ON public.admin_users;
CREATE POLICY "Admins can read own admin row"
  ON public.admin_users FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- site_settings policies
DROP POLICY IF EXISTS "Public can read site settings" ON public.site_settings;
CREATE POLICY "Public can read site settings"
  ON public.site_settings FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Admins can modify site settings" ON public.site_settings;
CREATE POLICY "Admins can modify site settings"
  ON public.site_settings FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- company_services policies
DROP POLICY IF EXISTS "Public can read company services" ON public.company_services;
CREATE POLICY "Public can read company services"
  ON public.company_services FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Admins can insert company services" ON public.company_services;
CREATE POLICY "Admins can insert company services"
  ON public.company_services FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can update company services" ON public.company_services;
CREATE POLICY "Admins can update company services"
  ON public.company_services FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can delete company services" ON public.company_services;
CREATE POLICY "Admins can delete company services"
  ON public.company_services FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- project_references policies
DROP POLICY IF EXISTS "Public can read project references" ON public.project_references;
CREATE POLICY "Public can read project references"
  ON public.project_references FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Admins can insert project references" ON public.project_references;
CREATE POLICY "Admins can insert project references"
  ON public.project_references FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can update project references" ON public.project_references;
CREATE POLICY "Admins can update project references"
  ON public.project_references FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can delete project references" ON public.project_references;
CREATE POLICY "Admins can delete project references"
  ON public.project_references FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- enquiries policies
-- Public visitors may SUBMIT enquiries (forced status = 'New') but NEVER read, update, or delete them!
DROP POLICY IF EXISTS "Anyone can submit new enquiry" ON public.enquiries;
CREATE POLICY "Anyone can submit new enquiry"
  ON public.enquiries FOR INSERT
  TO anon, authenticated
  WITH CHECK (status = 'New');

DROP POLICY IF EXISTS "Admins can read enquiries" ON public.enquiries;
CREATE POLICY "Admins can read enquiries"
  ON public.enquiries FOR SELECT
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "Admins can update enquiries" ON public.enquiries;
CREATE POLICY "Admins can update enquiries"
  ON public.enquiries FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can delete enquiries" ON public.enquiries;
CREATE POLICY "Admins can delete enquiries"
  ON public.enquiries FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- ----------------------------------------------------------------------------
-- 9. Seed Initial Contact Details, Services, and Sample References (idempotent)
-- ----------------------------------------------------------------------------
INSERT INTO public.site_settings (id, address, email, phone, whatsapp_number, hours)
VALUES (
  1,
  '2nd Floor, Batavia Heritage, 10th Cross Rd, Lakkasandra Extension, Wilson Garden, Bengaluru - 560027, Karnataka',
  'lingam@eaglegroupsindia.com',
  '+91 9538998799',
  '919538998799',
  '[Mon – Sat, 9:00 AM – 6:30 PM]'
)
ON CONFLICT (id) DO NOTHING;

-- Seed services only if the table is currently empty
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.company_services LIMIT 1) THEN
    INSERT INTO public.company_services (company_slug, icon, title, description, sort_order) VALUES
      -- Eagle Enterprises
      ('eagle-enterprises', 'boxes', 'General supplies', 'Day-to-day operational essentials, consumables, and site materials sourced from reliable suppliers with consistent quality.', 1),
      ('eagle-enterprises', 'repeat', 'Trading', 'Flexible commercial trading for bulk and repeat orders across essential goods and project-ready products.', 2),
      ('eagle-enterprises', 'clipboard-check', 'Procurement', 'Structured vendor sourcing, price comparisons, order coordination, and transparent purchase documentation.', 3),
      ('eagle-enterprises', 'briefcase', 'Project support', 'Scheduled material staging, delivery tracking, and hands-on coordination to help projects avoid supply delays.', 4),
      -- Eagle Global Facility Solution Pvt.
      ('eagle-global-facility-solution', 'sparkles', 'Housekeeping', 'Daily cleaning, sanitization, and upkeep for offices, commercial spaces, and shared facilities with clear checklists.', 1),
      ('eagle-global-facility-solution', 'shield', 'Security staffing', 'Disciplined guard deployment, access control support, visitor logging, and vigilant site coverage tailored to your premises.', 2),
      ('eagle-global-facility-solution', 'wrench', 'Facility maintenance', 'Routine inspections, minor repairs, and coordinated preventive upkeep to preserve safety and reliability across your building.', 3),
      ('eagle-global-facility-solution', 'users', 'Manpower supply', 'Dependable, role-ready support staff for short-term requirements or ongoing operational teams with straightforward supervision.', 4),
      -- Eagle Vision Tech
      ('eagle-vision-tech', 'video', 'CCTV and surveillance', 'Site planning, camera installation, recording setup, and remote viewing configuration for clear visibility and peace of mind.', 1),
      ('eagle-vision-tech', 'network', 'Networking', 'Structured cabling, Wi-Fi coverage, router and switch setup, and tidy network racks built for steady daily uptime.', 2),
      ('eagle-vision-tech', 'headphones', 'IT support', 'Troubleshooting, workstation setup, device maintenance, and responsive technical assistance when your team needs it.', 3),
      ('eagle-vision-tech', 'code', 'Software and websites', 'Clean, mobile-friendly business websites and tailored software tools designed to simplify workflows and present your brand clearly.', 4);
  END IF;
END $$;

-- Seed sample references only if the table is currently empty
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.project_references LIMIT 1) THEN
    INSERT INTO public.project_references (company_slug, category, title, location, year, scope, is_sample, sort_order) VALUES
      -- Eagle Enterprises
      ('eagle-enterprises', 'General Supplies', '[Sample Office & Site Supply Package]', '[Bengaluru, Karnataka]', '[Year]', 'Recurring delivery of workplace consumables, safety accessories, and routine operational stock under a unified schedule.', true, 1),
      ('eagle-enterprises', 'Procurement & Trading', '[Sample Bulk Material Procurement]', '[Bengaluru, Karnataka]', '[Year]', 'Multi-vendor quotation, quality checks, and staged dispatch of commercial goods aligned to project milestones.', true, 2),
      -- Eagle Global Facility Solution Pvt.
      ('eagle-global-facility-solution', 'Housekeeping & Maintenance', '[Sample Corporate Premises Care Plan]', '[Bengaluru, Karnataka]', '[Year]', 'Daily housekeeping shifts paired with scheduled preventive checks and prompt issue resolution across work areas.', true, 1),
      ('eagle-global-facility-solution', 'Security & Manpower', '[Sample Site Security & Support Deployment]', '[Bengaluru, Karnataka]', '[Year]', 'Round-the-clock gate supervision, visitor coordination, and trained utility manpower tailored to shift schedules.', true, 2),
      -- Eagle Vision Tech
      ('eagle-vision-tech', 'CCTV & Networking', '[Sample Multi-Zone Camera & LAN Setup]', '[Bengaluru, Karnataka]', '[Year]', 'Entry, perimeter, and indoor camera deployment paired with structured office cabling and configured wireless access points.', true, 1),
      ('eagle-vision-tech', 'Web & Software', '[Sample Business Website & IT Handover]', '[Bengaluru, Karnataka]', '[Year]', 'Responsive company website, basic internal inquiry workflow setup, and ongoing technical support documentation.', true, 2);
  END IF;
END $$;

-- ----------------------------------------------------------------------------
-- 10. "What we do" home page blocks + Supabase Storage bucket for uploads
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.what_we_do (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_slug text NOT NULL UNIQUE CHECK (
    company_slug IN (
      'eagle-enterprises',
      'eagle-global-facility-solution',
      'eagle-vision-tech'
    )
  ),
  company_name text NOT NULL,
  title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 1 AND 120),
  description text NOT NULL CHECK (char_length(trim(description)) BETWEEN 1 AND 400),
  image_url text NOT NULL,
  image_alt text NOT NULL DEFAULT '',
  link_href text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_what_we_do_updated_at ON public.what_we_do;
CREATE TRIGGER trg_what_we_do_updated_at
  BEFORE UPDATE ON public.what_we_do
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

REVOKE ALL ON public.what_we_do FROM anon, authenticated;
GRANT SELECT ON public.what_we_do TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.what_we_do TO authenticated;

ALTER TABLE public.what_we_do ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read what we do" ON public.what_we_do;
CREATE POLICY "Public can read what we do"
  ON public.what_we_do FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Admins can insert what we do" ON public.what_we_do;
CREATE POLICY "Admins can insert what we do"
  ON public.what_we_do FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can update what we do" ON public.what_we_do;
CREATE POLICY "Admins can update what we do"
  ON public.what_we_do FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can delete what we do" ON public.what_we_do;
CREATE POLICY "Admins can delete what we do"
  ON public.what_we_do FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- Seed default three "What we do" blocks
INSERT INTO public.what_we_do (company_slug, company_name, title, description, image_url, image_alt, link_href, sort_order)
VALUES
  (
    'eagle-enterprises',
    'Eagle Enterprises',
    'Business supplies and trading',
    'We source and supply the products your business needs.',
    '/images/what-we-do-supplies.jpg',
    'Organised warehouse aisle with stacked boxes on tall steel racks and staff checking inventory on a tablet',
    '/eagle-enterprises',
    1
  ),
  (
    'eagle-global-facility-solution',
    'Eagle Global Facility Solution Pvt.',
    'Facility services',
    'We keep your workplace clean, safe and well maintained.',
    '/images/what-we-do-facility.jpg',
    'Uniformed housekeeping staff vacuuming and maintaining the floor of a bright modern workplace',
    '/eagle-global-facility-solution',
    2
  ),
  (
    'eagle-vision-tech',
    'Eagle Vision Tech',
    'Technology solutions',
    'We set up security cameras, networks and IT support.',
    '/images/what-we-do-technology.jpg',
    'Structured blue Ethernet network cables connected neatly into an active office network switch',
    '/eagle-vision-tech',
    3
  )
ON CONFLICT (company_slug) DO NOTHING;

-- Supabase Storage bucket for "What we do" image uploads (5 MB max, images only)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'what-we-do-images',
  'what-we-do-images',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public can view what-we-do images" ON storage.objects;
CREATE POLICY "Public can view what-we-do images"
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'what-we-do-images');

DROP POLICY IF EXISTS "Admins can upload what-we-do images" ON storage.objects;
CREATE POLICY "Admins can upload what-we-do images"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'what-we-do-images' AND public.is_admin());

DROP POLICY IF EXISTS "Admins can update what-we-do images" ON storage.objects;
CREATE POLICY "Admins can update what-we-do images"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id = 'what-we-do-images' AND public.is_admin())
  WITH CHECK (bucket_id = 'what-we-do-images' AND public.is_admin());

DROP POLICY IF EXISTS "Admins can delete what-we-do images" ON storage.objects;
CREATE POLICY "Admins can delete what-we-do images"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'what-we-do-images' AND public.is_admin());
