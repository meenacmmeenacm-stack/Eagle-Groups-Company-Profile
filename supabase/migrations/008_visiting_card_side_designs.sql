-- Stage A: independently editable visiting-card Front/Back designs.
--
-- IMPORTANT: Do not run this migration on the live database until the backup
-- in docs/visiting-card-stage-a-backup-rollback.md has been taken and Meena
-- has explicitly approved the live migration.
--
-- Content remains stored once in the existing columns. front_design and
-- back_design hold presentation only and refer to content by contentRef.
-- contact_items holds ordered presentation references to phone, whatsapp,
-- email, website and address. Only an additional phone number has a value in
-- contact_items, because that is its sole storage location.

ALTER TABLE public.visiting_cards
  ADD COLUMN IF NOT EXISTS front_design jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS back_design jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS contact_items jsonb NOT NULL DEFAULT '[]'::jsonb;

-- Allow the new template in the legacy shared template column as well. The
-- per-side templateId is authoritative after Stage B; keeping this column
-- compatible avoids breaking the current admin during the staged rollout.
DO $$
DECLARE
  constraint_record record;
BEGIN
  FOR constraint_record IN
    SELECT conname
    FROM pg_constraint
    WHERE conrelid = 'public.visiting_cards'::regclass
      AND contype = 'c'
      AND pg_get_constraintdef(oid) ILIKE '%template_id%'
  LOOP
    EXECUTE format(
      'ALTER TABLE public.visiting_cards DROP CONSTRAINT IF EXISTS %I',
      constraint_record.conname
    );
  END LOOP;
END
$$;

ALTER TABLE public.visiting_cards
  ADD CONSTRAINT visiting_cards_template_id_check
  CHECK (template_id IN (
    'angled-gradient',
    'executive-navy',
    'clean-white',
    'royal-center',
    'modern-band',
    'photo-profile',
    'gold-premium'
  ));

-- Drop first so this migration is safely re-runnable (same convention as
-- migrations 001-003, which use IF EXISTS / DROP POLICY IF EXISTS).
ALTER TABLE public.visiting_cards
  DROP CONSTRAINT IF EXISTS visiting_cards_front_design_object_check,
  DROP CONSTRAINT IF EXISTS visiting_cards_back_design_object_check,
  DROP CONSTRAINT IF EXISTS visiting_cards_contact_items_array_check,
  DROP CONSTRAINT IF EXISTS visiting_cards_front_design_size_check,
  DROP CONSTRAINT IF EXISTS visiting_cards_back_design_size_check,
  DROP CONSTRAINT IF EXISTS visiting_cards_contact_items_size_check,
  DROP CONSTRAINT IF EXISTS visiting_cards_contact_items_count_check;

ALTER TABLE public.visiting_cards
  ADD CONSTRAINT visiting_cards_front_design_object_check
    CHECK (jsonb_typeof(front_design) = 'object'),
  ADD CONSTRAINT visiting_cards_back_design_object_check
    CHECK (jsonb_typeof(back_design) = 'object'),
  ADD CONSTRAINT visiting_cards_contact_items_array_check
    CHECK (jsonb_typeof(contact_items) = 'array'),
  ADD CONSTRAINT visiting_cards_front_design_size_check
    CHECK (pg_column_size(front_design) <= 32768),
  ADD CONSTRAINT visiting_cards_back_design_size_check
    CHECK (pg_column_size(back_design) <= 32768),
  ADD CONSTRAINT visiting_cards_contact_items_size_check
    CHECK (pg_column_size(contact_items) <= 16384),
  ADD CONSTRAINT visiting_cards_contact_items_count_check
    CHECK (jsonb_array_length(contact_items) <= 12);

CREATE OR REPLACE FUNCTION public.validate_visiting_card_side_designs()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
  side_name text;
  design jsonb;
  element_key text;
  element_value jsonb;
  color_key text;
  color_value jsonb;
  contact_item jsonb;
BEGIN
  FOREACH side_name IN ARRAY ARRAY['front', 'back']
  LOOP
    design := CASE WHEN side_name = 'front' THEN NEW.front_design ELSE NEW.back_design END;

    IF design <> '{}'::jsonb THEN
      IF COALESCE((design ->> 'version')::integer, 0) <> 1 THEN
        RAISE EXCEPTION '%_design.version must be 1', side_name;
      END IF;

      IF COALESCE(design ->> 'templateId', '') NOT IN (
        'angled-gradient',
        'executive-navy',
        'clean-white',
        'royal-center',
        'modern-band',
        'photo-profile',
        'gold-premium'
      ) THEN
        RAISE EXCEPTION '%_design.templateId is not supported', side_name;
      END IF;

      IF jsonb_typeof(COALESCE(design -> 'elements', '{}'::jsonb)) <> 'object' THEN
        RAISE EXCEPTION '%_design.elements must be an object', side_name;
      END IF;

      FOR element_key, element_value IN
        SELECT key, value
        FROM jsonb_each(COALESCE(design -> 'elements', '{}'::jsonb))
      LOOP
        IF jsonb_typeof(element_value) <> 'object' THEN
          RAISE EXCEPTION '%_design.elements.% must be an object', side_name, element_key;
        END IF;
        IF element_value ? 'text' OR element_value ? 'value' THEN
          RAISE EXCEPTION
            '%_design.elements.% must refer to canonical content, not copy it',
            side_name,
            element_key;
        END IF;
      END LOOP;

      -- Presentation sub-objects must be objects, not copied content.
      IF jsonb_typeof(COALESCE(design -> 'colors', '{}'::jsonb)) <> 'object' THEN
        RAISE EXCEPTION '%_design.colors must be an object', side_name;
      END IF;

      IF jsonb_typeof(COALESCE(design -> 'shapes', '{}'::jsonb)) <> 'object' THEN
        RAISE EXCEPTION '%_design.shapes must be an object', side_name;
      END IF;

      IF jsonb_typeof(COALESCE(design -> 'logo', '{}'::jsonb)) <> 'object' THEN
        RAISE EXCEPTION '%_design.logo must be an object', side_name;
      END IF;

      IF side_name = 'back'
         AND jsonb_typeof(COALESCE(design -> 'photo', '{}'::jsonb)) <> 'object' THEN
        RAISE EXCEPTION '%_design.photo must be an object', side_name;
      END IF;

      IF jsonb_typeof(COALESCE(design -> 'colors', '{}'::jsonb)) = 'object' THEN
        FOR color_key, color_value IN
          SELECT key, value
          FROM jsonb_each(COALESCE(design -> 'colors', '{}'::jsonb))
        LOOP
          IF color_key <> 'gradientAngle'
             AND jsonb_typeof(color_value) = 'string'
             AND (color_value #>> '{}') !~ '^#[0-9A-Fa-f]{6}$' THEN
            RAISE EXCEPTION '%_design.colors.% must be a #RRGGBB hex colour',
              side_name,
              color_key;
          END IF;
        END LOOP;

        IF design -> 'colors' ? 'gradientAngle' THEN
          IF jsonb_typeof(design -> 'colors' -> 'gradientAngle') <> 'number' THEN
            RAISE EXCEPTION '%_design.colors.gradientAngle must be a number', side_name;
          ELSIF (design -> 'colors' ->> 'gradientAngle')::numeric NOT BETWEEN 0 AND 360 THEN
            RAISE EXCEPTION '%_design.colors.gradientAngle must be between 0 and 360',
              side_name;
          END IF;
        END IF;
      END IF;
    END IF;
  END LOOP;

  FOR contact_item IN
    SELECT value FROM jsonb_array_elements(NEW.contact_items)
  LOOP
    IF jsonb_typeof(contact_item) <> 'object' THEN
      RAISE EXCEPTION 'contact_items entries must be objects';
    END IF;

    IF COALESCE(contact_item ->> 'source', '') NOT IN (
      'phone', 'whatsapp', 'email', 'website', 'address', 'custom'
    ) THEN
      RAISE EXCEPTION 'contact_items source is not supported';
    END IF;

    IF contact_item ->> 'source' <> 'custom' AND contact_item ? 'value' THEN
      RAISE EXCEPTION
        'contact_items entry referencing % must not copy the canonical column value',
        contact_item ->> 'source';
    END IF;

    IF contact_item ->> 'source' = 'custom'
       AND length(trim(COALESCE(contact_item ->> 'value', ''))) = 0 THEN
      RAISE EXCEPTION 'An additional custom phone in contact_items needs a value';
    END IF;

    IF contact_item ->> 'source' = 'custom'
       AND length(contact_item ->> 'value') > 40 THEN
      RAISE EXCEPTION 'An additional custom phone in contact_items is too long';
    END IF;
  END LOOP;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_validate_visiting_card_side_designs
  ON public.visiting_cards;
CREATE TRIGGER trg_validate_visiting_card_side_designs
  BEFORE INSERT OR UPDATE OF front_design, back_design, contact_items
  ON public.visiting_cards
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_visiting_card_side_designs();

-- Backfill sparse presentation overrides from the legacy shared settings.
-- The application supplies the full Front/Back defaults and merges these
-- values. No employee/company/contact text is copied into either design.
UPDATE public.visiting_cards
SET
  front_design = jsonb_build_object(
    'version', 1,
    'templateId', template_id,
    'colors', jsonb_build_object(
      'primary', primary_color,
      'secondary', secondary_color,
      'accent', accent_color,
      'gradientStart', primary_color,
      'gradientEnd', secondary_color,
      'gradientAngle', gradient_angle
    ),
    'shapes', jsonb_build_object(
      'visible', true,
      'color', primary_color,
      'accentColor', accent_color
    ),
    'logo', jsonb_build_object('visible', show_logo),
    'elements', jsonb_build_object(
      'company_name', jsonb_build_object('font', font_style),
      'slogan', jsonb_build_object('font', font_style)
    )
  ),
  back_design = jsonb_build_object(
    'version', 1,
    'templateId', template_id,
    'colors', jsonb_build_object(
      'primary', primary_color,
      'secondary', secondary_color,
      'accent', accent_color,
      'gradientStart', primary_color,
      'gradientEnd', secondary_color,
      'gradientAngle', gradient_angle
    ),
    'shapes', jsonb_build_object(
      'visible', true,
      'color', primary_color,
      'accentColor', accent_color
    ),
    'logo', jsonb_build_object('visible', show_logo),
    'photo', jsonb_build_object(
      'visible', show_photo,
      'shape', photo_shape
    ),
    'elements', jsonb_build_object(
      'company_name', jsonb_build_object('font', font_style),
      'slogan', jsonb_build_object('font', font_style),
      'contacts', jsonb_build_object(
        'font', font_style,
        'alignment', alignment
      ),
      'employee_name', jsonb_build_object(
        'font', font_style,
        'alignment', alignment
      ),
      'designation', jsonb_build_object(
        'font', font_style,
        'alignment', alignment
      ),
      'department', jsonb_build_object('font', font_style),
      'employee_id', jsonb_build_object('font', font_style)
    )
  )
WHERE front_design = '{}'::jsonb
   OR back_design = '{}'::jsonb;

-- Backfill contact presentation references only. The values stay in phone,
-- whatsapp, email, website and address.
UPDATE public.visiting_cards
SET contact_items = (
  SELECT COALESCE(jsonb_agg(item ORDER BY sort_order), '[]'::jsonb)
  FROM (
    SELECT 1 AS sort_order,
           jsonb_build_object(
             'id', 'primary-phone',
             'type', 'phone',
             'source', 'phone',
             'icon', 'phone',
             'visible', true
           ) AS item
    WHERE length(trim(phone)) > 0
    UNION ALL
    SELECT 2,
           jsonb_build_object(
             'id', 'whatsapp',
             'type', 'whatsapp',
             'source', 'whatsapp',
             'icon', 'message-circle',
             'visible', true
           )
    WHERE length(trim(whatsapp)) > 0
    UNION ALL
    SELECT 3,
           jsonb_build_object(
             'id', 'email',
             'type', 'email',
             'source', 'email',
             'icon', 'mail',
             'visible', true
           )
    WHERE length(trim(email)) > 0
    UNION ALL
    SELECT 4,
           jsonb_build_object(
             'id', 'website',
             'type', 'website',
             'source', 'website',
             'icon', 'globe',
             'visible', true
           )
    WHERE length(trim(website)) > 0
    UNION ALL
    SELECT 5,
           jsonb_build_object(
             'id', 'address',
             'type', 'address',
             'source', 'address',
             'icon', 'map-pin',
             'visible', true
           )
    WHERE length(trim(address)) > 0
  ) AS contact_refs
)
WHERE contact_items = '[]'::jsonb;

COMMENT ON COLUMN public.visiting_cards.front_design IS
  'Versioned Front presentation only: template, colours, shapes, logo and element style/position/visibility. Content is referenced, never copied.';
COMMENT ON COLUMN public.visiting_cards.back_design IS
  'Versioned Back presentation only: template, colours, shapes, logo/photo and element style/position/visibility. Content is referenced, never copied.';
COMMENT ON COLUMN public.visiting_cards.contact_items IS
  'Ordered contact presentation references to phone/whatsapp/email/website/address columns. Only additional custom phone numbers store a value here.';
