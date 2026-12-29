-- ============================================================================
-- Migration 015: Feedback Page Enhancements (Company Name, Department, Subject)
--
-- Safely extends the existing `public.feedback` table (created in Migration 003)
-- without dropping or modifying any existing rows or unrelated tables.
-- Also exposes a safe `public.public_feedback` view that NEVER exposes customer
-- email addresses on the public website.
-- ============================================================================

ALTER TABLE public.feedback
  ADD COLUMN IF NOT EXISTS company_name text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS department text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS subject text NOT NULL DEFAULT '';

-- Length safety checks (idempotent)
ALTER TABLE public.feedback
  DROP CONSTRAINT IF EXISTS feedback_company_name_len_check,
  DROP CONSTRAINT IF EXISTS feedback_department_len_check,
  DROP CONSTRAINT IF EXISTS feedback_subject_len_check;

ALTER TABLE public.feedback
  ADD CONSTRAINT feedback_company_name_len_check CHECK (char_length(company_name) <= 160),
  ADD CONSTRAINT feedback_department_len_check CHECK (char_length(department) <= 120),
  ADD CONSTRAINT feedback_subject_len_check CHECK (char_length(subject) <= 200);

-- Ensure column-level insert privilege covers the new optional columns while
-- keeping public inserts strictly locked to Pending + hidden status via RLS.
REVOKE ALL ON public.feedback FROM anon, authenticated;

GRANT SELECT ON public.feedback TO authenticated;
GRANT INSERT (
  customer_name,
  email,
  company_name,
  department,
  category,
  rating,
  subject,
  message,
  status,
  is_visible
) ON public.feedback TO anon, authenticated;
GRANT UPDATE, DELETE ON public.feedback TO authenticated;

-- Public-safe view for testimonials (NEVER exposes customer email addresses)
DROP VIEW IF EXISTS public.public_feedback;
CREATE VIEW public.public_feedback
WITH (security_invoker = false) AS
SELECT
  id,
  customer_name,
  company_name,
  department,
  category,
  rating,
  subject,
  message,
  created_at
FROM public.feedback
WHERE status = 'Approved'
  AND is_visible = true
ORDER BY created_at DESC;

GRANT SELECT ON public.public_feedback TO anon, authenticated;

-- Strict Row Level Security on `public.feedback`
ALTER TABLE public.feedback ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public submit pending feedback" ON public.feedback;
CREATE POLICY "Public submit pending feedback"
  ON public.feedback
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (status = 'Pending' AND is_visible = false);

-- Note: anon can no longer read raw `public.feedback` rows (which contain email);
-- public testimonials come from `public.public_feedback` above. Only authorized
-- enquiry/admin roles can SELECT/UPDATE/DELETE raw rows.
DROP POLICY IF EXISTS "Public read approved visible feedback or enquiry admins" ON public.feedback;
DROP POLICY IF EXISTS "Enquiry admins read feedback" ON public.feedback;
CREATE POLICY "Enquiry admins read feedback"
  ON public.feedback
  FOR SELECT
  TO authenticated
  USING (public.can_manage_enquiries());

DROP POLICY IF EXISTS "Enquiry admins manage feedback" ON public.feedback;
CREATE POLICY "Enquiry admins manage feedback"
  ON public.feedback
  FOR UPDATE
  TO authenticated
  USING (public.can_manage_enquiries())
  WITH CHECK (public.can_manage_enquiries());

DROP POLICY IF EXISTS "Enquiry admins delete feedback" ON public.feedback;
CREATE POLICY "Enquiry admins delete feedback"
  ON public.feedback
  FOR DELETE
  TO authenticated
  USING (public.can_manage_enquiries());

-- Helpful indexes for admin filtering & public testimonial sorting
CREATE INDEX IF NOT EXISTS idx_feedback_status_visible_created
  ON public.feedback (status, is_visible, created_at DESC);

NOTIFY pgrst, 'reload schema';
