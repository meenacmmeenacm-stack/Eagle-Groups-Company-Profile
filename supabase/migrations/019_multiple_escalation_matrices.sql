-- ============================================================================
-- Migration 019: Multiple Escalation Matrices & Levels
-- Extends the existing Escalation Matrix feature while keeping the existing
-- PDF/document record in public.brochures completely intact.
-- Reuses public.can_manage_content() and public.set_updated_at().
-- ============================================================================

-- 1. Escalation Matrices table
CREATE TABLE IF NOT EXISTS public.escalation_matrices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL CHECK (char_length(trim(title)) > 0),
  description text NOT NULL DEFAULT '',
  display_order integer NOT NULL DEFAULT 1,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_escalation_matrices_updated_at ON public.escalation_matrices;
CREATE TRIGGER trg_escalation_matrices_updated_at
  BEFORE UPDATE ON public.escalation_matrices
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX IF NOT EXISTS idx_escalation_matrices_active_order
  ON public.escalation_matrices (is_active, display_order, created_at);

-- 2. Escalation Matrix Levels table
CREATE TABLE IF NOT EXISTS public.escalation_matrix_levels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  matrix_id uuid NOT NULL REFERENCES public.escalation_matrices(id) ON DELETE CASCADE,
  level_number integer NOT NULL CHECK (level_number >= 1),
  contact_name text NOT NULL CHECK (char_length(trim(contact_name)) > 0),
  designation text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  email text NOT NULL DEFAULT '',
  response_time text NOT NULL DEFAULT '',
  display_order integer NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_escalation_level_contact_method
    CHECK (char_length(trim(phone)) > 0 OR char_length(trim(email)) > 0),
  CONSTRAINT chk_escalation_level_email_format
    CHECK (email = '' OR email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  CONSTRAINT chk_escalation_level_phone_format
    CHECK (phone = '' OR phone ~ '^[+0-9()\-\s]{7,20}$')
);

DROP TRIGGER IF EXISTS trg_escalation_matrix_levels_updated_at ON public.escalation_matrix_levels;
CREATE TRIGGER trg_escalation_matrix_levels_updated_at
  BEFORE UPDATE ON public.escalation_matrix_levels
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX IF NOT EXISTS idx_escalation_matrix_levels_matrix_order
  ON public.escalation_matrix_levels (matrix_id, display_order, level_number, created_at);

-- 3. Grants
GRANT SELECT ON public.escalation_matrices, public.escalation_matrix_levels TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.escalation_matrices, public.escalation_matrix_levels TO authenticated;

-- 4. Row Level Security (public reads ONLY active matrices; ONLY admins write)
ALTER TABLE public.escalation_matrices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.escalation_matrix_levels ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read active escalation matrices" ON public.escalation_matrices;
CREATE POLICY "Public read active escalation matrices"
  ON public.escalation_matrices
  FOR SELECT
  USING (is_active = true OR public.can_manage_content());

DROP POLICY IF EXISTS "Admins insert escalation matrices" ON public.escalation_matrices;
CREATE POLICY "Admins insert escalation matrices"
  ON public.escalation_matrices
  FOR INSERT
  TO authenticated
  WITH CHECK (public.can_manage_content());

DROP POLICY IF EXISTS "Admins update escalation matrices" ON public.escalation_matrices;
CREATE POLICY "Admins update escalation matrices"
  ON public.escalation_matrices
  FOR UPDATE
  TO authenticated
  USING (public.can_manage_content())
  WITH CHECK (public.can_manage_content());

DROP POLICY IF EXISTS "Admins delete escalation matrices" ON public.escalation_matrices;
CREATE POLICY "Admins delete escalation matrices"
  ON public.escalation_matrices
  FOR DELETE
  TO authenticated
  USING (public.can_manage_content());

DROP POLICY IF EXISTS "Public read levels of active escalation matrices" ON public.escalation_matrix_levels;
CREATE POLICY "Public read levels of active escalation matrices"
  ON public.escalation_matrix_levels
  FOR SELECT
  USING (
    public.can_manage_content()
    OR EXISTS (
      SELECT 1
      FROM public.escalation_matrices m
      WHERE m.id = matrix_id AND m.is_active = true
    )
  );

DROP POLICY IF EXISTS "Admins insert escalation matrix levels" ON public.escalation_matrix_levels;
CREATE POLICY "Admins insert escalation matrix levels"
  ON public.escalation_matrix_levels
  FOR INSERT
  TO authenticated
  WITH CHECK (public.can_manage_content());

DROP POLICY IF EXISTS "Admins update escalation matrix levels" ON public.escalation_matrix_levels;
CREATE POLICY "Admins update escalation matrix levels"
  ON public.escalation_matrix_levels
  FOR UPDATE
  TO authenticated
  USING (public.can_manage_content())
  WITH CHECK (public.can_manage_content());

DROP POLICY IF EXISTS "Admins delete escalation matrix levels" ON public.escalation_matrix_levels;
CREATE POLICY "Admins delete escalation matrix levels"
  ON public.escalation_matrix_levels
  FOR DELETE
  TO authenticated
  USING (public.can_manage_content());
