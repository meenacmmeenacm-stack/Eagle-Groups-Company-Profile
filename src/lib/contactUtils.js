/**
 * Helpers for contact links (mailto, tel, WhatsApp, Google Maps) and safe CSV export.
 */

export function buildTelHref(phone = '') {
  const cleaned = phone.replace(/[^\d+]/g, '');
  return cleaned ? `tel:${cleaned}` : '#';
}

export function buildMailtoHref(email = '', subject = 'Enquiry — Eagle Groups', body = '') {
  const trimmed = email.trim();
  if (!trimmed) return '#';
  const params = new URLSearchParams();
  if (subject) params.set('subject', subject);
  if (body) params.set('body', body);
  // Use %20 instead of + for better mail client compatibility
  const query = params.toString().replace(/\+/g, '%20');
  return query ? `mailto:${trimmed}?${query}` : `mailto:${trimmed}`;
}

export function buildWhatsAppHref(phoneOrDigits = '', message = 'Hello Eagle Groups, I would like to enquire about your services.') {
  const digits = phoneOrDigits.replace(/\D/g, '');
  if (!digits) return '#';
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function buildGoogleMapsEmbedUrl(address = '') {
  return `https://www.google.com/maps?q=${encodeURIComponent(address)}&output=embed`;
}

export function buildGoogleMapsDirectionsUrl(address = '') {
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}`;
}

/**
 * Normalizes and validates an external website URL.
 * - Blank input returns { valid: true, url: '' } (links to internal company route).
 * - Bare domain names (e.g. "eagle-fms.com") normalize with "https://".
 * - Allows only http: and https: protocols.
 */
export function validateWebsiteUrl(raw = '') {
  const trimmed = raw == null ? '' : String(raw).trim();
  if (!trimmed) {
    return { valid: true, url: '', error: '' };
  }
  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed) && !/^https?:/i.test(trimmed)) {
    return {
      valid: false,
      url: '',
      error: 'Please enter a valid http:// or https:// website URL.',
    };
  }
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (!['http:', 'https:'].includes(parsed.protocol) || !parsed.hostname.includes('.')) {
      return {
        valid: false,
        url: '',
        error: 'Please enter a valid website URL (for example, https://example.com).',
      };
    }
    return { valid: true, url: parsed.toString(), error: '' };
  } catch {
    return {
      valid: false,
      url: '',
      error: 'Please enter a valid website URL (for example, https://example.com).',
    };
  }
}

export function normalizeWebsiteUrl(raw = '') {
  const res = validateWebsiteUrl(raw);
  return res.valid ? res.url : '';
}

/**
 * Escapes CSV cells and neutralizes spreadsheet formula injection (CWE-1236).
 */
function sanitizeCsvCell(value) {
  const raw = value == null ? '' : String(value);
  const formulaSafe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${formulaSafe.replaceAll('"', '""')}"`;
}

export function exportEnquiriesToCsv(enquiries, filename = 'eagle-groups-enquiries.csv') {
  const headers = ['Date', 'Status', 'Company', 'Name', 'Email', 'Phone', 'Message', 'Internal Notes'];
  const rows = enquiries.map((item) => [
    item.created_at ? new Date(item.created_at).toISOString() : '',
    item.status || '',
    item.company || '',
    item.name || '',
    item.email || '',
    item.phone || '',
    item.message || '',
    item.internal_notes || '',
  ]);

  const csvContent = [
    headers.map(sanitizeCsvCell).join(','),
    ...rows.map((row) => row.map(sanitizeCsvCell).join(',')),
  ].join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
