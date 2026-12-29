export const VISITING_CARD_TEMPLATES = [
  {
    id: 'executive-navy',
    name: 'Executive',
    description: 'Balanced corporate layout with photo panel',
    layout: 'split',
  },
  {
    id: 'clean-white',
    name: 'Clean White',
    description: 'Light, minimal and highly readable',
    layout: 'light',
  },
  {
    id: 'royal-center',
    name: 'Royal Center',
    description: 'Centered premium presentation',
    layout: 'center',
  },
  {
    id: 'modern-band',
    name: 'Modern Band',
    description: 'Bold top band with clean details',
    layout: 'band',
  },
  {
    id: 'photo-profile',
    name: 'Photo Profile',
    description: 'Large employee photo presentation',
    layout: 'photo',
  },
  {
    id: 'gold-premium',
    name: 'Gold Premium',
    description: 'Framed luxury visiting-card design',
    layout: 'framed',
  },
];

export const VISITING_CARD_COLOR_THEMES = [
  {
    id: 'navy-gold',
    name: 'Navy Gold',
    primary_color: '#101e35',
    secondary_color: '#263d63',
    accent_color: '#d0ac51',
    text_color: '#ffffff',
  },
  {
    id: 'clean-white',
    name: 'Clean White',
    primary_color: '#ffffff',
    secondary_color: '#eef2f7',
    accent_color: '#b8912f',
    text_color: '#101e35',
  },
  {
    id: 'emerald-silver',
    name: 'Emerald Silver',
    primary_color: '#063b32',
    secondary_color: '#0f766e',
    accent_color: '#d7e3dc',
    text_color: '#ffffff',
  },
  {
    id: 'royal-purple',
    name: 'Royal Purple',
    primary_color: '#2e1065',
    secondary_color: '#6d28d9',
    accent_color: '#fbbf24',
    text_color: '#ffffff',
  },
  {
    id: 'ocean-blue',
    name: 'Ocean Blue',
    primary_color: '#082f49',
    secondary_color: '#0284c7',
    accent_color: '#7dd3fc',
    text_color: '#ffffff',
  },
  {
    id: 'crimson-charcoal',
    name: 'Crimson Charcoal',
    primary_color: '#1f2937',
    secondary_color: '#7f1d1d',
    accent_color: '#fca5a5',
    text_color: '#ffffff',
  },
  {
    id: 'black-gold',
    name: 'Black Gold',
    primary_color: '#050505',
    secondary_color: '#292524',
    accent_color: '#d4af37',
    text_color: '#ffffff',
  },
  {
    id: 'teal-mint',
    name: 'Teal Mint',
    primary_color: '#042f2e',
    secondary_color: '#0d9488',
    accent_color: '#99f6e4',
    text_color: '#ffffff',
  },
];

export const VISITING_CARD_FONTS = [
  {
    id: 'modern',
    name: 'Modern Clean',
    family: "Inter, ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif",
  },
  {
    id: 'corporate',
    name: 'Corporate',
    family: "Arial, Helvetica, ui-sans-serif, sans-serif",
  },
  {
    id: 'elegant',
    name: 'Elegant Serif',
    family: "Georgia, 'Times New Roman', serif",
  },
  {
    id: 'rounded',
    name: 'Friendly Rounded',
    family: "'Trebuchet MS', Verdana, ui-sans-serif, sans-serif",
  },
  {
    id: 'classic',
    name: 'Classic Clear',
    family: "'Segoe UI', Tahoma, Geneva, sans-serif",
  },
];

export const DEFAULT_VISITING_CARD_DESIGN = {
  display_company_name: '',
  card_title: '',
  employee_id: '',
  address: '',
  website: '',
  template_id: 'executive-navy',
  color_theme: 'navy-gold',
  primary_color: '#101e35',
  secondary_color: '#263d63',
  accent_color: '#d0ac51',
  text_color: '#ffffff',
  gradient_angle: 135,
  font_style: 'modern',
  alignment: 'left',
  logo_position: 'left',
  photo_shape: 'rounded',
  photo_position: 'right',
  show_logo: true,
  show_photo: true,
};

export function getVisitingCardTemplate(id) {
  return VISITING_CARD_TEMPLATES.find((template) => template.id === id) || VISITING_CARD_TEMPLATES[0];
}

export function getVisitingCardTheme(id) {
  return VISITING_CARD_COLOR_THEMES.find((theme) => theme.id === id) || VISITING_CARD_COLOR_THEMES[0];
}

export function getVisitingCardFont(id) {
  return VISITING_CARD_FONTS.find((font) => font.id === id) || VISITING_CARD_FONTS[0];
}

function safeHex(value, fallback) {
  return /^#[0-9a-f]{6}$/i.test(value || '') ? value : fallback;
}

export function resolveVisitingCardDesign(card = {}) {
  const theme = getVisitingCardTheme(card.color_theme);
  return {
    ...DEFAULT_VISITING_CARD_DESIGN,
    ...card,
    template: getVisitingCardTemplate(card.template_id),
    theme,
    font: getVisitingCardFont(card.font_style),
    primary_color: safeHex(card.primary_color, theme.primary_color),
    secondary_color: safeHex(card.secondary_color, theme.secondary_color),
    accent_color: safeHex(card.accent_color, theme.accent_color),
    text_color: safeHex(card.text_color, theme.text_color),
    gradient_angle: Math.min(
      360,
      Math.max(0, Number.isFinite(Number(card.gradient_angle)) && card.gradient_angle !== '' && card.gradient_angle !== null && card.gradient_angle !== undefined ? Number(card.gradient_angle) : 135)
    ),
    alignment: ['left', 'center', 'right'].includes(card.alignment) ? card.alignment : 'left',
    logo_position: ['left', 'center', 'right'].includes(card.logo_position)
      ? card.logo_position
      : 'left',
    photo_shape: ['circle', 'rounded', 'square'].includes(card.photo_shape)
      ? card.photo_shape
      : 'rounded',
    photo_position: ['left', 'right'].includes(card.photo_position) ? card.photo_position : 'right',
    show_logo: card.show_logo !== false,
    show_photo: card.show_photo !== false,
  };
}
