-- Visiting-card design studio: custom logo/title/photo, employee details,
-- predefined templates and color themes, custom gradient colors, fonts,
-- alignment and photo presentation.

ALTER TABLE public.visiting_cards
  ADD COLUMN IF NOT EXISTS display_company_name text NOT NULL DEFAULT ''
    CHECK (char_length(display_company_name) <= 140),
  ADD COLUMN IF NOT EXISTS card_title text NOT NULL DEFAULT ''
    CHECK (char_length(card_title) <= 140),
  ADD COLUMN IF NOT EXISTS employee_id text NOT NULL DEFAULT ''
    CHECK (char_length(employee_id) <= 80),
  ADD COLUMN IF NOT EXISTS address text NOT NULL DEFAULT ''
    CHECK (char_length(address) <= 320),
  ADD COLUMN IF NOT EXISTS website text NOT NULL DEFAULT ''
    CHECK (char_length(website) <= 220),
  ADD COLUMN IF NOT EXISTS photo_path text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS photo_url text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS logo_path text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS logo_url text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS template_id text NOT NULL DEFAULT 'executive-navy'
    CHECK (template_id IN (
      'executive-navy', 'clean-white', 'royal-center',
      'modern-band', 'photo-profile', 'gold-premium'
    )),
  ADD COLUMN IF NOT EXISTS color_theme text NOT NULL DEFAULT 'navy-gold'
    CHECK (color_theme IN (
      'navy-gold', 'clean-white', 'emerald-silver', 'royal-purple',
      'ocean-blue', 'crimson-charcoal', 'black-gold', 'teal-mint', 'custom'
    )),
  ADD COLUMN IF NOT EXISTS primary_color text NOT NULL DEFAULT '#101e35'
    CHECK (primary_color ~ '^#[0-9A-Fa-f]{6}$'),
  ADD COLUMN IF NOT EXISTS secondary_color text NOT NULL DEFAULT '#263d63'
    CHECK (secondary_color ~ '^#[0-9A-Fa-f]{6}$'),
  ADD COLUMN IF NOT EXISTS accent_color text NOT NULL DEFAULT '#d0ac51'
    CHECK (accent_color ~ '^#[0-9A-Fa-f]{6}$'),
  ADD COLUMN IF NOT EXISTS text_color text NOT NULL DEFAULT '#ffffff'
    CHECK (text_color ~ '^#[0-9A-Fa-f]{6}$'),
  ADD COLUMN IF NOT EXISTS gradient_angle integer NOT NULL DEFAULT 135
    CHECK (gradient_angle BETWEEN 0 AND 360),
  ADD COLUMN IF NOT EXISTS font_style text NOT NULL DEFAULT 'modern'
    CHECK (font_style IN ('modern', 'corporate', 'elegant', 'rounded', 'classic')),
  ADD COLUMN IF NOT EXISTS alignment text NOT NULL DEFAULT 'left'
    CHECK (alignment IN ('left', 'center', 'right')),
  ADD COLUMN IF NOT EXISTS logo_position text NOT NULL DEFAULT 'left'
    CHECK (logo_position IN ('left', 'center', 'right')),
  ADD COLUMN IF NOT EXISTS photo_shape text NOT NULL DEFAULT 'rounded'
    CHECK (photo_shape IN ('circle', 'rounded', 'square')),
  ADD COLUMN IF NOT EXISTS photo_position text NOT NULL DEFAULT 'right'
    CHECK (photo_position IN ('left', 'right')),
  ADD COLUMN IF NOT EXISTS show_logo boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS show_photo boolean NOT NULL DEFAULT true;

COMMENT ON COLUMN public.visiting_cards.display_company_name IS
  'Optional custom company title shown beside the logo. Blank uses the selected company name.';
COMMENT ON COLUMN public.visiting_cards.card_title IS
  'Optional custom card title or tagline shown under the company title.';
COMMENT ON COLUMN public.visiting_cards.template_id IS
  'Predefined generated visiting-card template selected in the Admin Panel.';
COMMENT ON COLUMN public.visiting_cards.color_theme IS
  'Predefined color theme, or custom when admin-edited gradient colors are used.';
