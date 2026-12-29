import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { toPng } from 'html-to-image';
import { VisitingCardFace } from '../components/VisitingCard3D.jsx';

// Logical card size matching the live website preview (exact 1.75:1 ratio).
// Exported at 3x => 1680x960 px per single side, 1872 px wide for Front+Back sheet.
const EXPORT_CARD_WIDTH = 560;
const EXPORT_CARD_HEIGHT = Math.round(EXPORT_CARD_WIDTH / 1.75); // 320px
const EXPORT_PIXEL_RATIO = 3;

const PINNED_HTML_PROPS = [
  'boxSizing',
  'display',
  'position',
  'top',
  'right',
  'bottom',
  'left',
  'zIndex',
  'overflow',
  'overflowX',
  'overflowY',
  'flexDirection',
  'flexWrap',
  'alignItems',
  'alignContent',
  'justifyContent',
  'justifyItems',
  'alignSelf',
  'justifySelf',
  'flexGrow',
  'flexShrink',
  'rowGap',
  'columnGap',
  'paddingTop',
  'paddingRight',
  'paddingBottom',
  'paddingLeft',
  'marginTop',
  'marginRight',
  'marginBottom',
  'marginLeft',
  'fontFamily',
  'fontSize',
  'fontWeight',
  'fontStyle',
  'lineHeight',
  'letterSpacing',
  'textTransform',
  'textAlign',
  'whiteSpace',
  'wordBreak',
  'overflowWrap',
  'color',
  'backgroundColor',
  'backgroundImage',
  'backgroundSize',
  'backgroundPosition',
  'backgroundRepeat',
  'borderTopWidth',
  'borderRightWidth',
  'borderBottomWidth',
  'borderLeftWidth',
  'borderTopStyle',
  'borderRightStyle',
  'borderBottomStyle',
  'borderLeftStyle',
  'borderTopColor',
  'borderRightColor',
  'borderBottomColor',
  'borderLeftColor',
  'borderTopLeftRadius',
  'borderTopRightRadius',
  'borderBottomRightRadius',
  'borderBottomLeftRadius',
  'opacity',
  'objectFit',
  'objectPosition',
  'filter',
  'boxShadow',
];

function makeSafeSlug(value = 'employee') {
  return (
    String(value)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'eagle-groups'
  );
}

async function toDataUrl(url) {
  if (!url) return '';
  if (url.startsWith('data:')) return url;
  try {
    const resolved = new URL(url, window.location.origin).href;
    const isSameOrigin = resolved.startsWith(window.location.origin);
    const response = await fetch(resolved, {
      mode: isSameOrigin ? 'same-origin' : 'cors',
      cache: 'force-cache',
    });
    if (!response.ok) return url;
    const blob = await response.blob();
    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : url);
      reader.onerror = () => resolve(url);
      reader.readAsDataURL(blob);
    });
  } catch {
    return url;
  }
}

async function inlineCardAssets(card) {
  const [front_image_url, back_image_url, logo_url, photo_url] = await Promise.all([
    card?.front_image_url ? toDataUrl(card.front_image_url) : '',
    card?.back_image_url ? toDataUrl(card.back_image_url) : '',
    card?.logo_url ? toDataUrl(card.logo_url) : '',
    card?.photo_url ? toDataUrl(card.photo_url) : '',
  ]);

  return {
    ...card,
    front_image_url: front_image_url || card?.front_image_url || '',
    back_image_url: back_image_url || card?.back_image_url || '',
    logo_url: logo_url || card?.logo_url || '',
    photo_url: photo_url || card?.photo_url || '',
  };
}

/**
 * Also inlines fallback DOM images such as /eagle-crest.png rendered inside
 * <EagleLogoMark /> when card.logo_url is empty.
 */
async function inlineDomImages(container) {
  const images = Array.from(container.querySelectorAll('img'));
  await Promise.all(
    images.map(async (img) => {
      const rawSrc = img.getAttribute('src') || img.src;
      if (!rawSrc || rawSrc.startsWith('data:')) return;
      const dataUrl = await toDataUrl(rawSrc);
      if (dataUrl && dataUrl.startsWith('data:')) {
        img.setAttribute('src', dataUrl);
      }
    })
  );
}

function nextFrames(count = 2) {
  return new Promise((resolve) => {
    let remaining = count;
    const step = () => {
      remaining -= 1;
      if (remaining <= 0) resolve();
      else window.requestAnimationFrame(step);
    };
    window.requestAnimationFrame(step);
  });
}

async function waitForImages(container) {
  const images = Array.from(container.querySelectorAll('img'));
  await Promise.all(
    images.map(async (img) => {
      if (!img.complete) {
        await new Promise((resolve) => {
          img.addEventListener('load', resolve, { once: true });
          img.addEventListener('error', resolve, { once: true });
        });
      }
      if (typeof img.decode === 'function') {
        await img.decode().catch(() => {});
      }
    })
  );
}

/**
 * Bakes exact computed CSS pixel values from the live laid-out DOM node onto
 * the cloned node passed into html-to-image's SVG <foreignObject>.
 *
 * Root-cause fix: CSS container-query units (`cqi`) and `clamp(...cqi...)`
 * inside VisitingCard3D.jsx frequently fail to resolve against the intended
 * container inside Chromium's SVG <foreignObject>, causing collapsed spacing,
 * overlapping text, shifted logos, and mis-sized icons. Pinning the resolved
 * pixel values guarantees 1:1 visual parity with the website preview.
 */
function pinComputedPixelStyles(original, copy) {
  if (!original || !copy || original.nodeType !== 1 || copy.nodeType !== 1) return;

  const tag = (original.tagName || '').toUpperCase();
  // IMPORTANT: Never overwrite attributes/styles on SVG *child* primitives
  // (<rect>, <path>, <circle>, <polygon>, etc.) — only size the root <svg> box.
  // Doing so broke Lucide's <Mail> envelope <rect width="20" height="16">.
  const isSvgRoot = tag === 'SVG';
  if (!isSvgRoot && original instanceof SVGElement) {
    return;
  }
  const computed = window.getComputedStyle(original);
  const rect = original.getBoundingClientRect();

  if (isSvgRoot) {
    if (rect.width > 0 && rect.height > 0) {
      copy.setAttribute('width', `${Math.round(rect.width * 100) / 100}`);
      copy.setAttribute('height', `${Math.round(rect.height * 100) / 100}`);
      copy.style.width = `${rect.width}px`;
      copy.style.height = `${rect.height}px`;
      copy.style.minWidth = `${rect.width}px`;
      copy.style.minHeight = `${rect.height}px`;
    }
    copy.style.flexShrink = '0';
    copy.style.display = 'block';
    copy.style.color = computed.color;
    copy.style.opacity = computed.opacity;
    copy.style.overflow = 'visible';
    copy.style.transform = 'none';
    copy.setAttribute('overflow', 'visible');
    if (original.hasAttribute('viewBox') && !copy.hasAttribute('viewBox')) {
      copy.setAttribute('viewBox', original.getAttribute('viewBox'));
    }
    if (original.hasAttribute('preserveAspectRatio') && !copy.hasAttribute('preserveAspectRatio')) {
      copy.setAttribute('preserveAspectRatio', original.getAttribute('preserveAspectRatio'));
    }
    return;
  }

  for (const prop of PINNED_HTML_PROPS) {
    const val = computed[prop];
    if (val !== undefined && val !== '') {
      copy.style[prop] = val;
    }
  }

  // Disable container-query re-evaluation and animations inside <foreignObject>
  copy.style.containerType = 'normal';
  copy.style.transform = 'none';
  copy.style.transition = 'none';
  copy.style.animation = 'none';

  // Pin exact pixel box dimensions ONLY for fixed visual boxes (card slot, face,
  // images, rounded icon badges, hairline dividers, and inset backdrops).
  // For ALL text nodes & flex text containers, explicitly release width/height
  // so html-to-image's copied pixel box can never wrap "Meena CM" or truncate
  // "Eagle Vision Tech" inside <foreignObject> due to sub-pixel font rounding.
  const isCardSlot = original.dataset?.exportSlot === 'true';
  const isCardFace = original.classList?.contains('visiting-card-scene');
  const isCardSide = Boolean(original.dataset?.cardSide);
  const isAbsolute = computed.position === 'absolute';
  const isMedia = tag === 'IMG';
  const isTextEl = /^H[1-6]$|^P$|^SPAN$/.test(tag);
  const isRoundedIcon =
    !isMedia &&
    tag === 'SPAN' &&
    (computed.borderTopLeftRadius === '9999px' ||
      (rect.width > 0 &&
        rect.height > 0 &&
        Math.abs(rect.width - rect.height) < 2 &&
        parseFloat(computed.borderTopLeftRadius) >= rect.width * 0.45));
  const isDecorativeRule =
    original.getAttribute('aria-hidden') === 'true' && tag === 'SPAN';

  if (
    rect.width > 0 &&
    rect.height > 0 &&
    (isCardSlot || isCardFace || isCardSide || isAbsolute || isMedia || isRoundedIcon || isDecorativeRule)
  ) {
    copy.style.width = `${rect.width}px`;
    copy.style.height = `${rect.height}px`;
    if (isRoundedIcon) {
      copy.style.minWidth = `${rect.width}px`;
      copy.style.minHeight = `${rect.height}px`;
      copy.style.overflow = 'visible';
    }
  } else if (isTextEl || (tag === 'DIV' && !isAbsolute)) {
    copy.style.height = 'auto';
    copy.style.minHeight = '0px';
    copy.style.maxHeight = 'none';
    copy.style.overflow = 'visible';

    // Let full-width centered headings/designations span the card width cleanly
    const isFullWidthText =
      original.classList?.contains('w-full') ||
      (rect.width > 0 && rect.width >= EXPORT_CARD_WIDTH * 0.72);
    if (isFullWidthText && computed.display !== 'inline-flex') {
      copy.style.width = '100%';
    } else if (computed.display === 'inline-flex') {
      copy.style.width = 'auto';
      copy.style.whiteSpace = 'nowrap';
    } else {
      copy.style.width = 'auto';
      copy.style.maxWidth = 'none';
    }

    // Never ellipsize company title or employee name on export
    if (computed.textOverflow === 'ellipsis') {
      copy.style.textOverflow = 'clip';
    }
  }

  // Ensure inline-flex pills keep crisp horizontal centering with no unexpected wrap
  if (computed.display === 'inline-flex') {
    copy.style.whiteSpace = 'nowrap';
    copy.style.flexShrink = '0';
  }
}

function triggerDownload(dataUrl, filename) {
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

/**
 * Renders the EXACT SAME <VisitingCardFace /> React component used on the website
 * inside a neutral, un-rotated, fixed-width offscreen container and captures it
 * with pinned computed pixel styles so the exported PNG is visually identical to
 * the live website preview across desktop, tablet, and mobile.
 */
async function captureLiveVisitingCardNode(renderElement, { width, height, backgroundColor }) {
  const host = document.createElement('div');
  host.setAttribute('aria-hidden', 'true');
  host.style.position = 'fixed';
  host.style.left = '-10000px';
  host.style.top = '0';
  host.style.width = `${width}px`;
  host.style.height = height ? `${height}px` : 'auto';
  host.style.pointerEvents = 'none';
  host.style.opacity = '1';
  host.style.transform = 'none';
  host.style.zIndex = '-1';
  host.style.margin = '0';
  host.style.padding = '0';
  host.style.background = 'transparent';
  document.body.appendChild(host);

  const root = createRoot(host);
  try {
    root.render(renderElement);
    await nextFrames(3);

    if (document.fonts && typeof document.fonts.ready?.then === 'function') {
      await document.fonts.ready;
    }

    await inlineDomImages(host);
    await waitForImages(host);
    await nextFrames(2);

    const target = host.firstElementChild || host;
    const rect = target.getBoundingClientRect();
    const captureWidth = Math.round(rect.width || width);
    const captureHeight = Math.round(rect.height || height || EXPORT_CARD_HEIGHT);

    const baseOptions = {
      width: captureWidth,
      height: captureHeight,
      pixelRatio: EXPORT_PIXEL_RATIO,
      backgroundColor,
      cacheBust: false,
      skipAutoScale: true,
      waitForFonts: true,
      preferredFontFormat: 'woff2',
      stabilizationAttempts: 2,
      onCloneNode: pinComputedPixelStyles,
    };

    try {
      return await toPng(target, baseOptions);
    } catch (fontErr) {
      console.warn('[VisitingCardExport] Retrying PNG export with skipFonts:', fontErr);
      return await toPng(target, { ...baseOptions, skipFonts: true });
    }
  } finally {
    root.unmount();
    host.remove();
  }
}

function CardSideSlot({ card, companyName, side }) {
  return createElement(
    'div',
    {
      'data-export-slot': 'true',
      style: {
        width: `${EXPORT_CARD_WIDTH}px`,
        height: `${EXPORT_CARD_HEIGHT}px`,
        containerType: 'inline-size',
        transform: 'none',
        position: 'relative',
        flexShrink: 0,
      },
    },
    createElement(VisitingCardFace, {
      card,
      companyName,
      side,
      className: 'h-full w-full shadow-none',
    })
  );
}

/**
 * Exports a single side ('front' or 'back') as a high-resolution 3x PNG (1680x960)
 * rendered directly from the exact <VisitingCardFace /> component with transparent
 * outer corners preserving the rounded card radius.
 */
export async function downloadVisitingCardSide(card, companyName, side = 'front') {
  const safeCard = await inlineCardAssets(card);
  const dataUrl = await captureLiveVisitingCardNode(
    createElement(CardSideSlot, { card: safeCard, companyName, side }),
    {
      width: EXPORT_CARD_WIDTH,
      height: EXPORT_CARD_HEIGHT,
      backgroundColor: 'rgba(0, 0, 0, 0)',
    }
  );
  const filename = `${makeSafeSlug(card?.manager_name)}-visiting-card-${side}.png`;
  triggerDownload(dataUrl, filename);
}

/**
 * Exports BOTH Front & Back sides together as a high-resolution 3x PNG sheet
 * rendered directly from the live <VisitingCardFace /> React component —
 * single source of truth, zero duplicate SVG/HTML templates.
 */
export async function downloadVisitingCardSheet(card, companyName) {
  const safeCard = await inlineCardAssets(card);
  const padX = 32;
  const padY = 28;
  const sheetWidth = EXPORT_CARD_WIDTH + padX * 2; // 624px => 1872px at 3x

  const labelStyle = {
    fontFamily: '"Plus Jakarta Sans", Inter, system-ui, sans-serif',
    fontSize: '11px',
    fontWeight: 700,
    letterSpacing: '0.24em',
    textTransform: 'uppercase',
    color: '#d8b45a',
    marginBottom: '10px',
    lineHeight: 1.2,
  };

  const sheetElement = createElement(
    'div',
    {
      style: {
        width: `${sheetWidth}px`,
        padding: `${padY}px ${padX}px`,
        backgroundColor: '#0a1424',
        boxSizing: 'border-box',
        transform: 'none',
      },
    },
    createElement('div', { style: labelStyle }, 'FRONT'),
    createElement(CardSideSlot, { card: safeCard, companyName, side: 'front' }),
    createElement(
      'div',
      { style: { ...labelStyle, marginTop: '24px' } },
      'BACK'
    ),
    createElement(CardSideSlot, { card: safeCard, companyName, side: 'back' })
  );

  const dataUrl = await captureLiveVisitingCardNode(sheetElement, {
    width: sheetWidth,
    backgroundColor: '#0a1424',
  });

  const filename = `${makeSafeSlug(card?.manager_name)}-visiting-card-front-back.png`;
  triggerDownload(dataUrl, filename);
}
