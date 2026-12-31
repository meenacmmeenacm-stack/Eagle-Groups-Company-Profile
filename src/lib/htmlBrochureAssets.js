/**
 * Safe, zero-script-execution helper for inspecting uploaded HTML brochures.
 * Extracts validated embedded image data URLs (e.g. flipbook pages) strictly
 * via text scanning without ever executing scripts or injecting raw HTML.
 */

const DATA_IMAGE_RE = /data:image\/(?:jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+/g;

// Persistent lightweight cache for extracted cover/page metadata keyed by URL.
const assetsCache = new Map();
const inflightCache = new Map();

// Keep at most one raw HTML string cached so repeat opens of the modal are instant
// without piling up memory for large flipbooks.
let lastHtmlCache = { url: '', text: '' };

/**
 * Pure synchronous parser for an HTML string.
 * Returns { coverUrl, pageUrls, pageCount }.
 */
export function extractHtmlBrochureAssets(rawHtml = '') {
  if (!rawHtml || typeof rawHtml !== 'string') {
    return { coverUrl: '', pageUrls: [], pageCount: 0 };
  }

  const allMatches = rawHtml.match(DATA_IMAGE_RE) || [];
  if (allMatches.length === 0) {
    return { coverUrl: '', pageUrls: [], pageCount: 0 };
  }

  // Filter out tiny icons/spacers if real full-size brochure pages are present
  const largeMatches = allMatches.filter((u) => u.length >= 4000);
  const pageUrls = largeMatches.length > 0 ? largeMatches : allMatches;

  return {
    coverUrl: pageUrls[0] || '',
    pageUrls,
    pageCount: pageUrls.length,
  };
}

/**
 * Reads cached raw HTML text if available, otherwise returns empty string.
 */
export function getCachedHtmlText(url) {
  return url && lastHtmlCache.url === url ? lastHtmlCache.text : '';
}

/**
 * Fetches an HTML brochure once, caches its extracted cover/pages metadata,
 * and returns { coverUrl, pageUrls, pageCount }.
 */
export async function fetchHtmlBrochureAssets(url, { signal } = {}) {
  if (!url) {
    return { coverUrl: '', pageUrls: [], pageCount: 0 };
  }

  if (assetsCache.has(url)) {
    return assetsCache.get(url);
  }

  if (inflightCache.has(url)) {
    return inflightCache.get(url);
  }

  const promise = fetch(url, { signal, credentials: 'omit' })
    .then((res) => {
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      return res.text();
    })
    .then((text) => {
      lastHtmlCache = { url, text };
      const parsed = extractHtmlBrochureAssets(text);
      assetsCache.set(url, parsed);
      return parsed;
    })
    .finally(() => {
      inflightCache.delete(url);
    });

  inflightCache.set(url, promise);
  return promise;
}
