-- ============================================================================
-- Migration 016: Our Clients, Industries, Business Partners & Testimonials
-- Reuses existing public.can_manage_content(), public.set_updated_at(),
-- and the existing 'site-media' storage bucket. No duplicate auth or buckets.
-- ============================================================================

-- 1. Clients table
CREATE TABLE IF NOT EXISTS public.clients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(trim(name)) > 0),
  logo_url text NOT NULL DEFAULT '',
  logo_path text NOT NULL DEFAULT '',
  website_url text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  is_published boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_clients_updated_at ON public.clients;
CREATE TRIGGER trg_clients_updated_at
  BEFORE UPDATE ON public.clients
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX IF NOT EXISTS idx_clients_published_sort
  ON public.clients (is_published, sort_order, created_at);

-- 2. Industries table (for Our Clients showcase)
CREATE TABLE IF NOT EXISTS public.client_industries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE CHECK (char_length(trim(name)) > 0),
  description text NOT NULL DEFAULT '',
  image_url text NOT NULL DEFAULT '',
  image_path text NOT NULL DEFAULT '',
  is_published boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_client_industries_updated_at ON public.client_industries;
CREATE TRIGGER trg_client_industries_updated_at
  BEFORE UPDATE ON public.client_industries
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX IF NOT EXISTS idx_client_industries_published_sort
  ON public.client_industries (is_published, sort_order, created_at);

-- 3. Business Partners table
CREATE TABLE IF NOT EXISTS public.business_partners (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(trim(name)) > 0),
  logo_url text NOT NULL DEFAULT '',
  logo_path text NOT NULL DEFAULT '',
  website_url text NOT NULL DEFAULT '',
  is_published boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_business_partners_updated_at ON public.business_partners;
CREATE TRIGGER trg_business_partners_updated_at
  BEFORE UPDATE ON public.business_partners
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX IF NOT EXISTS idx_business_partners_published_sort
  ON public.business_partners (is_published, sort_order, created_at);

-- 4. Client Testimonials table (distinct from public customer feedback submissions)
CREATE TABLE IF NOT EXISTS public.client_testimonials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_name text NOT NULL CHECK (char_length(trim(client_name)) > 0),
  company_name text NOT NULL DEFAULT '',
  designation text NOT NULL DEFAULT '',
  photo_url text NOT NULL DEFAULT '',
  photo_path text NOT NULL DEFAULT '',
  testimonial text NOT NULL CHECK (char_length(trim(testimonial)) > 0),
  rating integer CHECK (rating IS NULL OR (rating >= 1 AND rating <= 5)),
  is_published boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_client_testimonials_updated_at ON public.client_testimonials;
CREATE TRIGGER trg_client_testimonials_updated_at
  BEFORE UPDATE ON public.client_testimonials
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX IF NOT EXISTS idx_client_testimonials_published_sort
  ON public.client_testimonials (is_published, sort_order, created_at);

-- 5. Grants
GRANT SELECT ON public.clients, public.client_industries, public.business_partners, public.client_testimonials TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.clients, public.client_industries, public.business_partners, public.client_testimonials TO authenticated;

-- 6. Row Level Security
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.client_industries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_partners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.client_testimonials ENABLE ROW LEVEL SECURITY;

-- Clients policies
DROP POLICY IF EXISTS "Public read published clients" ON public.clients;
CREATE POLICY "Public read published clients"
  ON public.clients FOR SELECT
  TO anon, authenticated
  USING (is_published = true OR public.can_manage_content());

DROP POLICY IF EXISTS "Content admins manage clients" ON public.clients;
CREATE POLICY "Content admins manage clients"
  ON public.clients FOR ALL
  TO authenticated
  USING (public.can_manage_content())
  WITH CHECK (public.can_manage_content());

-- Client Industries policies
DROP POLICY IF EXISTS "Public read published client industries" ON public.client_industries;
CREATE POLICY "Public read published client industries"
  ON public.client_industries FOR SELECT
  TO anon, authenticated
  USING (is_published = true OR public.can_manage_content());

DROP POLICY IF EXISTS "Content admins manage client industries" ON public.client_industries;
CREATE POLICY "Content admins manage client industries"
  ON public.client_industries FOR ALL
  TO authenticated
  USING (public.can_manage_content())
  WITH CHECK (public.can_manage_content());

-- Business Partners policies
DROP POLICY IF EXISTS "Public read published business partners" ON public.business_partners;
CREATE POLICY "Public read published business partners"
  ON public.business_partners FOR SELECT
  TO anon, authenticated
  USING (is_published = true OR public.can_manage_content());

DROP POLICY IF EXISTS "Content admins manage business partners" ON public.business_partners;
CREATE POLICY "Content admins manage business partners"
  ON public.business_partners FOR ALL
  TO authenticated
  USING (public.can_manage_content())
  WITH CHECK (public.can_manage_content());

-- Client Testimonials policies
DROP POLICY IF EXISTS "Public read published client testimonials" ON public.client_testimonials;
CREATE POLICY "Public read published client testimonials"
  ON public.client_testimonials FOR SELECT
  TO anon, authenticated
  USING (is_published = true OR public.can_manage_content());

DROP POLICY IF EXISTS "Content admins manage client testimonials" ON public.client_testimonials;
CREATE POLICY "Content admins manage client testimonials"
  ON public.client_testimonials FOR ALL
  TO authenticated
  USING (public.can_manage_content())
  WITH CHECK (public.can_manage_content());

-- 7. Seed the 8 requested industry categories (idempotent, no fabricated client logos/names)
INSERT INTO public.client_industries (name, description, image_url, is_published, sort_order)
VALUES
  (
    'IT & Corporate Offices',
    'Integrated housekeeping, office supplies, networking, CCTV, and IT support for modern corporate workspaces.',
    '/images/industries-vision-tech.jpg',
    true,
    1
  ),
  (
    'Healthcare',
    'Hygienic facility upkeep, dependable support staffing, and reliable procurement for healthcare environments.',
    '/images/p3d-arch-atrium.jpg',
    true,
    2
  ),
  (
    'Manufacturing',
    'Scheduled material staging, procurement support, security staffing, and surveillance for production sites.',
    '/images/industries-enterprises.jpg',
    true,
    3
  ),
  (
    'Retail & Commercial',
    'Clean commercial premises, access control support, Wi-Fi connectivity, and camera coverage for retail spaces.',
    '/images/about-corporate.jpg',
    true,
    4
  ),
  (
    'Education',
    'Operational consumables, campus housekeeping, security deployment, and preventive maintenance.',
    '/images/p3d-arch-facade.jpg',
    true,
    5
  ),
  (
    'Residential',
    'Organized daily housekeeping, vigilant gate security, visitor logging, and shared-facility maintenance.',
    '/images/industries-facility.jpg',
    true,
    6
  ),
  (
    'Hospitality',
    'Presentation-ready premises care, trained utility manpower, and responsive operational coordination.',
    '/images/hero-corporate.jpg',
    true,
    7
  ),
  (
    'Industrial Facilities',
    'Bulk commercial trading, warehouse maintenance, round-the-clock security, and structured site cabling.',
    '/images/enterprises-hero-poster.jpg',
    true,
    8
  )
ON CONFLICT (name) DO NOTHING;

-- Notify PostgREST schema cache reload
NOTIFY pgrst, 'reload schema';
