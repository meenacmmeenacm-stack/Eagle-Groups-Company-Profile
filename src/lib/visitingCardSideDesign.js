// Stage A data model for independently editable visiting-card sides.
//
// Content is stored once in the existing visiting_cards columns:
// company_slug/display_company_name, card_title, manager_name, designation,
// department, employee_id, phone, whatsapp, email, website and address.
// front_design/back_design contain presentation only and refer to that content
// through contentRef values. They must never copy the text itself.
//
// contact_items is an ordered presentation list. Primary contacts refer to
// existing columns through source. Only an additional phone number carries a
// value, because contact_items is the sole storage location for that extra
// number. Example:
// [
//   { id: 'primary-phone', type: 'phone', source: 'phone', icon: 'phone' },
//   { id: 'phone-2', type: 'phone', source: 'custom', value: '...', icon: 'phone' },
//   { id: 'email', type: 'email', source: 'email', icon: 'mail' }
// ]

export const VISITING_CARD_DESIGN_VERSION = 1;
export const VISITING_CARD_SAFE_MARGIN = { x: 5, y: 7 };
export const VISITING_CARD_MIN_FONT_PT = 6;
export const VISITING_CARD_MAX_FONT_PT = 36;

export const VISITING_CARD_CONTENT_REFS = [
  'company_name',
  'slogan',
  'employee_name',
  'designation',
  'department',
  'employee_id',
  'contacts',
];

export const VISITING_CARD_CONTACT_SOURCES = [
  'phone',
  'whatsapp',
  'email',
  'website',
  'address',
  'custom',
];

export const VISITING_CARD_CONTACT_ICONS = [
  'phone',
  'smartphone',
  'message-circle',
  'mail',
  'globe',
  'map-pin',
  'building',
];

export const TEMPLATE_IDS = [
  'angled-gradient',
  'executive-navy',
  'clean-white',
  'royal-center',
  'modern-band',
  'photo-profile',
  'gold-premium',
];

const FONT_IDS = ['modern', 'corporate', 'elegant', 'rounded', 'classic'];
const ALIGNMENTS = ['left', 'center', 'right'];
const SHAPE_STYLES = ['angled-gradient', 'curved', 'band', 'framed', 'minimal', 'none'];

function textElement(contentRef, overrides = {}) {
  return {
    contentRef,
    visible: true,
    x: 50,
    y: 50,
    width: 80,
    alignment: 'center',
    font: 'modern',
    fontSizePt: 12,
    fontWeight: 600,
    color: '#101e35',
    autoFit: true,
    minFontSizePt: VISITING_CARD_MIN_FONT_PT,
    ...overrides,
  };
}

export const DEFAULT_FRONT_DESIGN = {
  version: VISITING_CARD_DESIGN_VERSION,
  templateId: 'angled-gradient',
  colors: {
    background: '#ffffff',
    primary: '#101e35',
    secondary: '#263d63',
    accent: '#d0ac51',
    text: '#101e35',
    gradientStart: '#101e35',
    gradientEnd: '#d0ac51',
    gradientAngle: 135,
  },
  shapes: {
    visible: true,
    style: 'angled-gradient',
    color: '#101e35',
    accentColor: '#d0ac51',
  },
  logo: {
    visible: true,
    x: 50,
    y: 34,
    width: 24,
    alignment: 'center',
  },
  elements: {
    company_name: textElement('company_name', {
      y: 62,
      width: 82,
      fontSizePt: 20,
      fontWeight: 800,
    }),
    slogan: textElement('slogan', {
      y: 76,
      width: 78,
      fontSizePt: 8,
      fontWeight: 700,
      color: '#7f601d',
    }),
    divider: {
      contentRef: null,
      visible: true,
      x: 50,
      y: 70,
      width: 22,
      alignment: 'center',
      color: '#d0ac51',
    },
  },
};

export const DEFAULT_BACK_DESIGN = {
  version: VISITING_CARD_DESIGN_VERSION,
  templateId: 'angled-gradient',
  colors: {
    background: '#ffffff',
    primary: '#101e35',
    secondary: '#263d63',
    accent: '#d0ac51',
    text: '#101e35',
    gradientStart: '#101e35',
    gradientEnd: '#d0ac51',
    gradientAngle: 135,
  },
  shapes: {
    visible: true,
    style: 'angled-gradient',
    color: '#101e35',
    accentColor: '#d0ac51',
  },
  logo: {
    visible: true,
    x: 13,
    y: 16,
    width: 13,
    alignment: 'left',
  },
  photo: {
    visible: true,
    x: 88,
    y: 24,
    width: 16,
    alignment: 'right',
    shape: 'rounded',
  },
  elements: {
    company_name: textElement('company_name', {
      x: 43,
      y: 15,
      width: 52,
      alignment: 'left',
      fontSizePt: 12,
      fontWeight: 800,
    }),
    slogan: textElement('slogan', {
      x: 43,
      y: 23,
      width: 52,
      alignment: 'left',
      fontSizePt: 6.5,
      fontWeight: 700,
      color: '#7f601d',
    }),
    contacts: textElement('contacts', {
      x: 50,
      y: 48,
      width: 84,
      alignment: 'left',
      fontSizePt: 8,
      fontWeight: 500,
      color: '#334155',
    }),
    divider: {
      contentRef: null,
      visible: true,
      x: 50,
      y: 68,
      width: 84,
      alignment: 'center',
      color: '#d0ac51',
    },
    employee_name: textElement('employee_name', {
      x: 50,
      y: 79,
      width: 84,
      alignment: 'left',
      fontSizePt: 16,
      fontWeight: 800,
    }),
    designation: textElement('designation', {
      x: 50,
      y: 90,
      width: 84,
      alignment: 'left',
      fontSizePt: 8,
      fontWeight: 700,
      color: '#7f601d',
    }),
    department: textElement('department', {
      visible: false,
      x: 50,
      y: 94,
      width: 50,
      alignment: 'left',
      fontSizePt: 7,
      fontWeight: 600,
    }),
    employee_id: textElement('employee_id', {
      visible: false,
      x: 82,
      y: 90,
      width: 28,
      alignment: 'right',
      fontSizePt: 7,
      fontWeight: 700,
    }),
    bottom_bars: {
      contentRef: null,
      visible: true,
      x: 50,
      y: 97,
      width: 100,
      alignment: 'center',
      color: '#101e35',
      accentColor: '#d0ac51',
    },
  },
};

function isObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function clamp(value, min, max, fallback) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.min(max, Math.max(min, number)) : fallback;
}

function safeHex(value, fallback) {
  return /^#[0-9a-f]{6}$/i.test(value || '') ? value : fallback;
}

function mergeObjects(defaults, overrides) {
  if (!isObject(overrides)) return structuredClone(defaults);
  const result = structuredClone(defaults);
  for (const [key, value] of Object.entries(overrides)) {
    if (isObject(value) && isObject(result[key])) {
      result[key] = mergeObjects(result[key], value);
    } else if (value !== undefined) {
      result[key] = value;
    }
  }
  return result;
}

function normalizeElement(element, fallback) {
  const merged = mergeObjects(fallback, isObject(element) ? element : {});
  const width = clamp(merged.width, 8, 100 - VISITING_CARD_SAFE_MARGIN.x * 2, fallback.width);
  const halfWidth = width / 2;
  const minX = VISITING_CARD_SAFE_MARGIN.x + halfWidth;
  const maxX = 100 - VISITING_CARD_SAFE_MARGIN.x - halfWidth;

  const { text: _copiedText, value: _copiedValue, ...presentation } = merged;
  return {
    ...presentation,
    // Content references are fixed by the element key. Ignore any copied text
    // or attempted reference change from stored JSON.
    contentRef: fallback.contentRef,
    visible: merged.visible !== false,
    x: clamp(merged.x, minX, maxX, fallback.x),
    y: clamp(
      merged.y,
      VISITING_CARD_SAFE_MARGIN.y,
      100 - VISITING_CARD_SAFE_MARGIN.y,
      fallback.y
    ),
    width,
    alignment: ALIGNMENTS.includes(merged.alignment) ? merged.alignment : fallback.alignment,
    ...(fallback.font
      ? {
          font: FONT_IDS.includes(merged.font) ? merged.font : fallback.font,
          fontSizePt: clamp(
            merged.fontSizePt,
            VISITING_CARD_MIN_FONT_PT,
            VISITING_CARD_MAX_FONT_PT,
            fallback.fontSizePt
          ),
          minFontSizePt: clamp(
            merged.minFontSizePt,
            VISITING_CARD_MIN_FONT_PT,
            VISITING_CARD_MAX_FONT_PT,
            VISITING_CARD_MIN_FONT_PT
          ),
          fontWeight: clamp(merged.fontWeight, 300, 900, fallback.fontWeight),
          color: safeHex(merged.color, fallback.color),
          autoFit: merged.autoFit !== false,
        }
      : {
          color: safeHex(merged.color, fallback.color),
          ...(fallback.accentColor
            ? { accentColor: safeHex(merged.accentColor, fallback.accentColor) }
            : {}),
        }),
  };
}

export function normalizeSideDesign(side, design) {
  const defaults = side === 'back' ? DEFAULT_BACK_DESIGN : DEFAULT_FRONT_DESIGN;
  const merged = mergeObjects(defaults, isObject(design) ? design : {});

  const colors = {
    background: safeHex(merged.colors?.background, defaults.colors.background),
    primary: safeHex(merged.colors?.primary, defaults.colors.primary),
    secondary: safeHex(merged.colors?.secondary, defaults.colors.secondary),
    accent: safeHex(merged.colors?.accent, defaults.colors.accent),
    text: safeHex(merged.colors?.text, defaults.colors.text),
    gradientStart: safeHex(merged.colors?.gradientStart, defaults.colors.gradientStart),
    gradientEnd: safeHex(merged.colors?.gradientEnd, defaults.colors.gradientEnd),
    gradientAngle: clamp(merged.colors?.gradientAngle, 0, 360, defaults.colors.gradientAngle),
  };

  const elements = {};
  for (const [key, fallback] of Object.entries(defaults.elements)) {
    elements[key] = normalizeElement(merged.elements?.[key], fallback);
  }

  const normalized = {
    version: VISITING_CARD_DESIGN_VERSION,
    templateId: TEMPLATE_IDS.includes(merged.templateId) ? merged.templateId : defaults.templateId,
    colors,
    shapes: {
      visible: merged.shapes?.visible !== false,
      style: SHAPE_STYLES.includes(merged.shapes?.style) ? merged.shapes.style : defaults.shapes.style,
      color: safeHex(merged.shapes?.color, defaults.shapes.color),
      accentColor: safeHex(merged.shapes?.accentColor, defaults.shapes.accentColor),
    },
    logo: normalizeElement(merged.logo, {
      ...defaults.logo,
      contentRef: null,
      font: undefined,
      color: defaults.colors.primary,
    }),
    elements,
  };

  // Logo has no text style; remove fields added only for shared normalization.
  delete normalized.logo.contentRef;
  delete normalized.logo.color;

  if (side === 'back') {
    normalized.photo = normalizeElement(merged.photo, {
      ...defaults.photo,
      contentRef: null,
      font: undefined,
      color: defaults.colors.primary,
    });
    delete normalized.photo.contentRef;
    delete normalized.photo.color;
    normalized.photo.shape = ['circle', 'rounded', 'square'].includes(merged.photo?.shape)
      ? merged.photo.shape
      : defaults.photo.shape;
  }

  return normalized;
}

export function defaultContactItems(card = {}) {
  const items = [];
  const add = (id, type, source, icon) => {
    if (String(card[source] || '').trim()) {
      items.push({ id, type, source, icon, visible: true });
    }
  };

  add('primary-phone', 'phone', 'phone', 'phone');
  add('whatsapp', 'whatsapp', 'whatsapp', 'message-circle');
  add('email', 'email', 'email', 'mail');
  add('website', 'website', 'website', 'globe');
  add('address', 'address', 'address', 'map-pin');
  return items;
}

export function normalizeContactItems(items, card = {}) {
  if (!Array.isArray(items) || items.length === 0) return defaultContactItems(card);

  const seenIds = new Set();
  const normalized = [];
  for (const [index, item] of items.slice(0, 12).entries()) {
    if (!isObject(item)) continue;
    const source = VISITING_CARD_CONTACT_SOURCES.includes(item.source) ? item.source : null;
    if (!source) continue;

    const type =
      source === 'custom'
        ? 'phone'
        : ['phone', 'whatsapp', 'email', 'website', 'address'].includes(item.type)
          ? item.type
          : source;
    const id = String(item.id || `${type}-${index + 1}`).slice(0, 64);
    if (seenIds.has(id)) continue;
    seenIds.add(id);

    const entry = {
      id,
      type,
      source,
      icon: VISITING_CARD_CONTACT_ICONS.includes(item.icon)
        ? item.icon
        : type === 'email'
          ? 'mail'
          : type === 'website'
            ? 'globe'
            : type === 'address'
              ? 'map-pin'
              : type === 'whatsapp'
                ? 'message-circle'
                : 'phone',
      visible: item.visible !== false,
    };

    // A custom entry is an additional phone number and is stored only here.
    // Referenced entries deliberately have no copied value.
    if (source === 'custom') {
      entry.value = String(item.value || '').trim().slice(0, 40);
      if (!entry.value) continue;
    }
    normalized.push(entry);
  }

  return normalized.length ? normalized : defaultContactItems(card);
}

export function resolveContactItems(card = {}) {
  return normalizeContactItems(card.contact_items, card)
    .map((item) => ({
      ...item,
      value:
        item.source === 'custom'
          ? item.value
          : String(card[item.source] || '').trim(),
    }))
    .filter((item) => item.visible && item.value);
}

export function resolveCardContent(card = {}, companyName = '') {
  return {
    company_name: card.display_company_name?.trim() || companyName || '',
    slogan: card.card_title?.trim() || '',
    employee_name: card.manager_name?.trim() || '',
    designation: card.designation?.trim() || '',
    department: card.department?.trim() || '',
    employee_id: card.employee_id?.trim() || '',
    contacts: resolveContactItems(card),
  };
}

function legacySideDesign(side, card = {}) {
  const defaults = side === 'back' ? DEFAULT_BACK_DESIGN : DEFAULT_FRONT_DESIGN;
  const templateId = TEMPLATE_IDS.includes(card.template_id)
    ? card.template_id
    : defaults.templateId;
  const primary = safeHex(card.primary_color, defaults.colors.primary);
  const secondary = safeHex(card.secondary_color, defaults.colors.secondary);
  const accent = safeHex(card.accent_color, defaults.colors.accent);
  const text = safeHex(card.text_color, defaults.colors.text);
  const font = FONT_IDS.includes(card.font_style) ? card.font_style : 'modern';
  const alignment = ALIGNMENTS.includes(card.alignment) ? card.alignment : undefined;

  const design = structuredClone(defaults);
  design.templateId = templateId;
  design.colors = {
    ...design.colors,
    primary,
    secondary,
    accent,
    gradientStart: primary,
    gradientEnd: secondary,
    gradientAngle: clamp(card.gradient_angle, 0, 360, defaults.colors.gradientAngle),
  };
  design.shapes.color = primary;
  design.shapes.accentColor = accent;
  design.logo.visible = card.show_logo !== false;

  for (const element of Object.values(design.elements)) {
    if (element.font) element.font = font;
  }

  if (side === 'back') {
    design.photo.visible = card.show_photo !== false;
    design.photo.shape = ['circle', 'rounded', 'square'].includes(card.photo_shape)
      ? card.photo_shape
      : design.photo.shape;
    if (alignment) {
      design.elements.employee_name.alignment = alignment;
      design.elements.designation.alignment = alignment;
      design.elements.contacts.alignment = alignment;
    }
    // Legacy text colour was intended for dark generated cards. The new
    // default back is white, so only preserve it for non-default templates.
    if (templateId !== 'angled-gradient') {
      design.colors.text = text;
      design.elements.employee_name.color = text;
      design.elements.contacts.color = text;
    }
  }

  return normalizeSideDesign(side, design);
}

export function resolveSideDesigns(card = {}) {
  return {
    front: isObject(card.front_design) && Object.keys(card.front_design).length
      ? normalizeSideDesign('front', card.front_design)
      : legacySideDesign('front', card),
    back: isObject(card.back_design) && Object.keys(card.back_design).length
      ? normalizeSideDesign('back', card.back_design)
      : legacySideDesign('back', card),
  };
}

export function validateSideDesign(side, design) {
  const errors = [];
  if (!isObject(design)) return [`${side}_design must be a JSON object.`];
  if (design.version !== VISITING_CARD_DESIGN_VERSION) {
    errors.push(`${side}_design.version must be ${VISITING_CARD_DESIGN_VERSION}.`);
  }
  if (!TEMPLATE_IDS.includes(design.templateId)) {
    errors.push(`${side}_design.templateId is not supported.`);
  }

  const serialized = JSON.stringify(design);
  if (serialized.length > 32768) errors.push(`${side}_design is too large.`);

  for (const [key, element] of Object.entries(design.elements || {})) {
    if (isObject(element) && 'text' in element) {
      errors.push(`${side}_design.elements.${key} must refer to content, not copy text.`);
    }
    if (isObject(element) && 'value' in element) {
      errors.push(`${side}_design.elements.${key} must not store a content value.`);
    }
  }
  return errors;
}

export function validateContactItems(items) {
  const errors = [];
  if (!Array.isArray(items)) return ['contact_items must be a JSON array.'];
  if (items.length > 12) errors.push('contact_items can contain at most 12 entries.');

  for (const [index, item] of items.entries()) {
    if (!isObject(item)) {
      errors.push(`contact_items[${index}] must be an object.`);
      continue;
    }
    if (!VISITING_CARD_CONTACT_SOURCES.includes(item.source)) {
      errors.push(`contact_items[${index}].source is not supported.`);
    }
    if (item.source !== 'custom' && 'value' in item) {
      errors.push(
        `contact_items[${index}] references ${item.source}; do not copy its value into contact_items.`
      );
    }
    if (item.source === 'custom' && !String(item.value || '').trim()) {
      errors.push(`contact_items[${index}] is an additional phone and needs a value.`);
    }
  }
  return errors;
}
