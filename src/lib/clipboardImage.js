/**
 * Shared clipboard & image-file normalization helpers for Eagle Groups Admin.
 * Used by both Our Clients and Product Brands upload modals.
 */

export const ALLOWED_IMAGE_MIMES = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/svg+xml',
];

export const ACCEPT_IMAGE_ATTR = 'image/png,image/jpeg,image/webp,image/svg+xml,.png,.jpg,.jpeg,.webp,.svg';

export const MAX_LOGO_BYTES = 5 * 1024 * 1024; // 5 MB

const MIME_ALIASES = {
  'image/jpg': 'image/jpeg',
  'image/pjpeg': 'image/jpeg',
  'image/x-png': 'image/png',
  'image/x-webp': 'image/webp',
  'image/svg': 'image/svg+xml',
};

const EXT_TO_MIME = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  svg: 'image/svg+xml',
};

export function extForMime(mime = 'image/png') {
  if (mime === 'image/jpeg') return 'jpg';
  if (mime === 'image/webp') return 'webp';
  if (mime === 'image/svg+xml') return 'svg';
  return 'png';
}

export function getPasteShortcutLabel() {
  if (typeof navigator === 'undefined') return 'Ctrl + V';
  const platform = `${navigator.userAgentData?.platform || ''} ${navigator.platform || ''} ${navigator.userAgent || ''}`;
  return /mac|iphone|ipad|ipod/i.test(platform) ? 'Cmd + V' : 'Ctrl + V';
}

export function cleanNameFromFilename(filename = '') {
  const stem = String(filename).replace(/\.[^.]+$/, '');
  const words = stem.replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!words || /^(image|pasted|clipboard|download|untitled|screenshot)(\s*\d*)?$/i.test(words)) {
    return '';
  }
  return words.replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export function sanitizeSlug(value = 'logo') {
  return (
    String(value)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'logo'
  );
}

/**
 * Inspect first bytes of a Blob to detect image MIME when clipboard leaves it blank.
 */
async function detectMimeFromMagicBytes(blob) {
  try {
    const buf = new Uint8Array(await blob.slice(0, 64).arrayBuffer());
    if (buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
      return 'image/png';
    }
    if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
      return 'image/jpeg';
    }
    if (
      buf.length >= 12 &&
      buf[0] === 0x52 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x46 &&
      buf[8] === 0x57 && buf[9] === 0x45 && buf[10] === 0x42 && buf[11] === 0x50
    ) {
      return 'image/webp';
    }
    if (buf.length >= 4 && buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46) {
      return 'image/gif';
    }
    if (buf.length >= 2 && buf[0] === 0x42 && buf[1] === 0x4d) {
      return 'image/bmp';
    }
    const textHead = new TextDecoder().decode(buf).trimStart();
    if (textHead.startsWith('<svg') || textHead.startsWith('<?xml')) {
      return 'image/svg+xml';
    }
  } catch {
    // Ignore read errors
  }
  return '';
}

function inferMimeFromFilename(filename = '') {
  const match = String(filename).toLowerCase().match(/\.([a-z0-9]+)$/);
  return match ? EXT_TO_MIME[match[1]] || '' : '';
}

/**
 * Converts raster blobs unsupported by Supabase/upload filter (e.g. BMP, TIFF, GIF from editors)
 * into a crisp PNG blob via Canvas when the browser can decode them.
 */
async function convertBlobToPng(blob) {
  if (typeof document === 'undefined') return null;
  const url = URL.createObjectURL(blob);
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = url;
    });
    const w = img.naturalWidth || img.width;
    const h = img.naturalHeight || img.height;
    if (!w || !h) return null;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0);
    const pngBlob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    return pngBlob || null;
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Converts any pasted/dropped Blob or File into a validated, uploadable File object.
 * Returns { ok: true, file, contentType, nameHint } or { ok: false, reason }.
 */
export async function normalizeImageFile(blob, nameHint = '') {
  if (!blob || !(blob instanceof Blob)) {
    return { ok: false, reason: 'Invalid image data.' };
  }
  if (blob.size === 0) {
    return { ok: false, reason: `${nameHint || 'Image'} is empty.` };
  }

  let mime = String(blob.type || '').split(';')[0].trim().toLowerCase();
  if (MIME_ALIASES[mime]) mime = MIME_ALIASES[mime];

  if (!mime || mime === 'application/octet-stream') {
    mime = inferMimeFromFilename(nameHint) || (await detectMimeFromMagicBytes(blob));
  }

  // If still not in our allowed list but is a raster image (e.g. BMP/GIF/TIFF from Paint/Office), convert to PNG
  if (!ALLOWED_IMAGE_MIMES.includes(mime)) {
    if (mime.startsWith('image/') && mime !== 'image/svg+xml') {
      const converted = await convertBlobToPng(blob);
      if (converted) {
        blob = converted;
        mime = 'image/png';
      } else {
        return {
          ok: false,
          reason: `${nameHint || 'Image'} uses unsupported format (${mime}). Use PNG, JPG, JPEG, WebP, or SVG.`,
        };
      }
    } else {
      return {
        ok: false,
        reason: `${nameHint || 'File'} is not a supported image format (PNG, JPG, JPEG, WebP, or SVG).`,
      };
    }
  }

  if (blob.size > MAX_LOGO_BYTES) {
    return {
      ok: false,
      reason: `${nameHint || 'Image'} exceeds the 5 MB limit.`,
    };
  }

  const ext = extForMime(mime);
  const safeBase = sanitizeSlug(nameHint ? nameHint.replace(/\.[^.]+$/, '') : 'pasted-logo');
  const fileName = `${safeBase}.${ext}`;

  // Always wrap into a true File object for reliable storage uploads
  const file =
    blob instanceof File && blob.type === mime && blob.name
      ? blob
      : new File([blob], fileName, { type: mime, lastModified: Date.now() });

  return {
    ok: true,
    file,
    contentType: mime,
    nameHint: cleanNameFromFilename(nameHint || ''),
  };
}

/**
 * Generates a content fingerprint to prevent accidental duplicate logo pastes/uploads.
 */
export async function fingerprintFile(file) {
  try {
    const buffer = await file.arrayBuffer();
    if (typeof crypto !== 'undefined' && crypto.subtle?.digest) {
      const hashBuf = await crypto.subtle.digest('SHA-256', buffer);
      const hashArr = Array.from(new Uint8Array(hashBuf));
      return `${file.size}:${hashArr.map((b) => b.toString(16).padStart(2, '0')).join('')}`;
    }
    // Fallback for non-subtle contexts: size + sampled bytes
    const bytes = new Uint8Array(buffer);
    const step = Math.max(1, Math.floor(bytes.length / 64));
    let sample = '';
    for (let i = 0; i < bytes.length; i += step) {
      sample += bytes[i].toString(16).padStart(2, '0');
    }
    return `${file.size}:${sample}`;
  } catch {
    return `${file.size}:${file.name || ''}:${file.type || ''}`;
  }
}

/**
 * Decodes a data:image/... URL into a Blob.
 */
async function blobFromDataUrl(dataUrl) {
  try {
    const res = await fetch(dataUrl);
    if (!res.ok) return null;
    return await res.blob();
  } catch {
    return null;
  }
}

/**
 * Attempts to extract image blobs referenced inside copied HTML (<img src="...">).
 * Handles both inline data URLs and CORS-enabled remote image URLs.
 */
async function extractImagesFromHtmlString(html = '') {
  if (!html || typeof DOMParser === 'undefined') {
    return { entries: [], blockedRemoteCount: 0 };
  }
  const entries = [];
  let blockedRemoteCount = 0;

  try {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const imgs = Array.from(doc.querySelectorAll('img'));
    const seen = new Set();

    for (const img of imgs) {
      const src = (img.getAttribute('src') || '').trim();
      if (!src || seen.has(src)) continue;
      seen.add(src);
      const alt = (img.getAttribute('alt') || '').trim();

      if (src.startsWith('data:image/')) {
        const blob = await blobFromDataUrl(src);
        if (blob) entries.push({ blob, nameHint: alt });
      } else if (/^https?:\/\//i.test(src)) {
        try {
          const res = await fetch(src, { mode: 'cors' });
          if (res.ok) {
            const blob = await res.blob();
            if (blob.type.startsWith('image/') || blob.size > 0) {
              const urlPath = src.split('?')[0].split('/').pop() || '';
              entries.push({ blob, nameHint: alt || urlPath });
            }
          } else {
            blockedRemoteCount += 1;
          }
        } catch {
          blockedRemoteCount += 1;
        }
      }
    }

    // Inline <svg> markup copied directly
    if (entries.length === 0) {
      const svgs = Array.from(doc.querySelectorAll('svg'));
      for (const svg of svgs) {
        const markup = svg.outerHTML;
        if (markup) {
          entries.push({
            blob: new Blob([markup], { type: 'image/svg+xml' }),
            nameHint: 'pasted-logo.svg',
          });
        }
      }
    }
  } catch {
    // Ignore HTML parse errors
  }

  return { entries, blockedRemoteCount };
}

/**
 * Extracts image entries from a native browser ClipboardEvent (`paste` event).
 * IMPORTANT: Reads ALL clipboardData synchronously before any `await`,
 * because browsers clear/neuter ClipboardEvent.clipboardData after yielding.
 */
export async function extractImagesFromClipboardEvent(event) {
  const clipboardData = event?.clipboardData;
  if (!clipboardData) {
    return { entries: [], blockedRemoteCount: 0 };
  }

  // --- Phase 1: Synchronous reads ONLY ---
  const directEntries = [];

  if (clipboardData.items && clipboardData.items.length > 0) {
    for (const item of Array.from(clipboardData.items)) {
      if (item.kind === 'file') {
        const lowerType = String(item.type || '').toLowerCase();
        if (lowerType.startsWith('image/') || lowerType === '' || lowerType === 'application/octet-stream') {
          const file = item.getAsFile();
          if (file && (lowerType.startsWith('image/') || /\.(png|jpe?g|webp|svg|bmp|gif)$/i.test(file.name || ''))) {
            directEntries.push({ blob: file, nameHint: file.name || '' });
          }
        }
      }
    }
  }

  if (directEntries.length === 0 && clipboardData.files && clipboardData.files.length > 0) {
    for (const file of Array.from(clipboardData.files)) {
      const lowerType = String(file.type || '').toLowerCase();
      if (lowerType.startsWith('image/') || /\.(png|jpe?g|webp|svg|bmp|gif)$/i.test(file.name || '')) {
        directEntries.push({ blob: file, nameHint: file.name || '' });
      }
    }
  }

  let htmlSnapshot = '';
  let plainSnapshot = '';
  if (directEntries.length === 0) {
    try {
      htmlSnapshot = clipboardData.getData('text/html') || '';
    } catch {
      htmlSnapshot = '';
    }
    try {
      plainSnapshot = (clipboardData.getData('text/plain') || '').trim();
    } catch {
      plainSnapshot = '';
    }
  }

  // If we already found direct binary image files, return immediately
  if (directEntries.length > 0) {
    return { entries: directEntries, blockedRemoteCount: 0 };
  }

  // --- Phase 2: Async extraction from captured string snapshots ---
  let blockedRemoteCount = 0;
  if (htmlSnapshot) {
    const htmlRes = await extractImagesFromHtmlString(htmlSnapshot);
    if (htmlRes.entries.length > 0) {
      return htmlRes;
    }
    blockedRemoteCount += htmlRes.blockedRemoteCount;
  }

  if (plainSnapshot) {
    if (plainSnapshot.startsWith('data:image/')) {
      const blob = await blobFromDataUrl(plainSnapshot);
      if (blob) return { entries: [{ blob, nameHint: 'pasted-logo' }], blockedRemoteCount: 0 };
    } else if (/^<svg[\s>]/i.test(plainSnapshot) && plainSnapshot.toLowerCase().includes('</svg>')) {
      return {
        entries: [
          { blob: new Blob([plainSnapshot], { type: 'image/svg+xml' }), nameHint: 'pasted-logo.svg' },
        ],
        blockedRemoteCount: 0,
      };
    } else if (/^https?:\/\/\S+\.(png|jpe?g|webp|svg)(\?\S*)?$/i.test(plainSnapshot)) {
      try {
        const res = await fetch(plainSnapshot, { mode: 'cors' });
        if (res.ok) {
          const blob = await res.blob();
          if (blob.type.startsWith('image/') || blob.size > 0) {
            const urlName = plainSnapshot.split('?')[0].split('/').pop() || '';
            return { entries: [{ blob, nameHint: urlName }], blockedRemoteCount: 0 };
          }
        } else {
          blockedRemoteCount += 1;
        }
      } catch {
        blockedRemoteCount += 1;
      }
    }
  }

  return { entries: [], blockedRemoteCount };
}

/**
 * Attempts to read image data via the Async Clipboard API (`navigator.clipboard.read()`).
 * Returns structured status so the UI never shows misleading success messages.
 */
export async function extractImagesFromClipboardApi() {
  if (typeof window !== 'undefined' && !window.isSecureContext) {
    return {
      status: 'insecure',
      entries: [],
      message: `Clipboard button requires HTTPS or localhost. Press ${getPasteShortcutLabel()} to paste directly.`,
    };
  }
  if (typeof navigator === 'undefined' || !navigator.clipboard?.read) {
    return {
      status: 'unsupported',
      entries: [],
      message: `Direct clipboard reading is not supported in this browser. Press ${getPasteShortcutLabel()} to paste directly.`,
    };
  }

  try {
    const clipItems = await navigator.clipboard.read();
    const entries = [];
    let blockedRemoteCount = 0;

    for (const clipItem of clipItems) {
      const imageTypes = (clipItem.types || []).filter((t) => t.toLowerCase().startsWith('image/'));
      // Prefer lossless/allowed MIME first
      imageTypes.sort((a, b) => {
        const aOk = ALLOWED_IMAGE_MIMES.includes(a) || MIME_ALIASES[a] ? 0 : 1;
        const bOk = ALLOWED_IMAGE_MIMES.includes(b) || MIME_ALIASES[b] ? 0 : 1;
        return aOk - bOk;
      });

      if (imageTypes.length > 0) {
        const chosen = imageTypes[0];
        const blob = await clipItem.getType(chosen);
        if (blob) {
          entries.push({ blob, nameHint: '' });
        }
        continue;
      }

      if (clipItem.types?.includes('text/html')) {
        const htmlBlob = await clipItem.getType('text/html');
        const htmlText = await htmlBlob.text();
        const htmlRes = await extractImagesFromHtmlString(htmlText);
        if (htmlRes.entries.length > 0) {
          entries.push(...htmlRes.entries);
        }
        blockedRemoteCount += htmlRes.blockedRemoteCount;
      }
    }

    if (entries.length > 0) {
      return { status: 'ok', entries, blockedRemoteCount, message: '' };
    }

    if (blockedRemoteCount > 0) {
      return {
        status: 'remote_blocked',
        entries: [],
        blockedRemoteCount,
        message: `That website blocked direct image copying. Right-click the logo → "Copy image" (not "Copy link"), then press ${getPasteShortcutLabel()}, or save and drag it here.`,
      };
    }

    return {
      status: 'empty',
      entries: [],
      blockedRemoteCount: 0,
      message: `No image found in your clipboard. Copy a logo image first, then click Paste or press ${getPasteShortcutLabel()}.`,
    };
  } catch (err) {
    const isPermissionError =
      err?.name === 'NotAllowedError' || err?.name === 'SecurityError';
    return {
      status: isPermissionError ? 'denied' : 'error',
      entries: [],
      blockedRemoteCount: 0,
      message: isPermissionError
        ? `Browser blocked clipboard button access. Click inside this popup and press ${getPasteShortcutLabel()} instead.`
        : `Could not read clipboard automatically. Press ${getPasteShortcutLabel()} inside this popup to paste.`,
    };
  }
}
