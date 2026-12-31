/**
 * Shared upload size limits & validators for Eagle Groups Admin (single source of truth).
 * Must match Supabase Storage bucket settings & migrations
 * `010_enforce_per_type_storage_limits.sql` / `011_company_presentations.sql`.
 */

export const SITE_MEDIA_BUCKET = 'site-media';

// Supabase Free plan global upload cap is 50 MiB (52,428,800 bytes) per file.
export const MAX_BROCHURE_PDF_MB = 50;
export const MAX_BROCHURE_PDF_BYTES = MAX_BROCHURE_PDF_MB * 1024 * 1024;
export const MAX_BROCHURE_PDF_LABEL = `${MAX_BROCHURE_PDF_MB} MB`;

// Company presentations share the same 50 MiB per-file cap.
export const MAX_PRESENTATION_MB = 50;
export const MAX_PRESENTATION_BYTES = MAX_PRESENTATION_MB * 1024 * 1024;
export const MAX_PRESENTATION_LABEL = `${MAX_PRESENTATION_MB} MB`;

export const PRESENTATION_MIME_BY_EXT = {
  pdf: 'application/pdf',
  ppt: 'application/vnd.ms-powerpoint',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
};

export const PRESENTATION_FORMAT_BY_EXT = {
  pdf: 'PDF',
  ppt: 'PPT',
  pptx: 'PPTX',
};

export const ALLOWED_PRESENTATION_EXTS = ['pdf', 'ppt', 'pptx'];
export const ALLOWED_IMAGE_MIMES = ['image/jpeg', 'image/png', 'image/webp'];

// Supabase recommends TUS resumable uploads for files larger than 6 MB.
export const RESUMABLE_UPLOAD_THRESHOLD_BYTES = 6 * 1024 * 1024;
export const RESUMABLE_UPLOAD_CHUNK_BYTES = 6 * 1024 * 1024;

// Existing limits preserved for all other shared site-media uploads.
export const MAX_IMAGE_MB = 5;
export const MAX_IMAGE_BYTES = MAX_IMAGE_MB * 1024 * 1024;

export const MAX_VIDEO_MB = 15;
export const MAX_VIDEO_BYTES = MAX_VIDEO_MB * 1024 * 1024;

export const MAX_OTHER_PDF_MB = 15;
export const MAX_OTHER_PDF_BYTES = MAX_OTHER_PDF_MB * 1024 * 1024;

export const MAX_VISITING_CARD_ORIGINAL_BYTES = 15 * 1024 * 1024;

export function formatFileSize(bytes = 0) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatDisplayDate(isoString) {
  if (!isoString) return 'Not uploaded yet';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return 'Not available';
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function getFileExtension(filename = '') {
  const idx = filename.lastIndexOf('.');
  if (idx === -1) return '';
  return filename.slice(idx + 1).toLowerCase();
}

export function isHtmlFileName(nameOrUrl = '') {
  const clean = String(nameOrUrl || '').split('?')[0].split('#')[0].toLowerCase();
  return clean.endsWith('.html') || clean.endsWith('.htm');
}

/**
 * Validates that a File is a real PDF or HTML/HTM brochure within MAX_BROCHURE_PDF_BYTES.
 * Returns { kind: 'pdf' | 'html', ext, mimeType }.
 */
export async function validateBrochureFile(file) {
  if (!file) {
    throw new Error('Please choose a PDF, HTML, or HTM brochure file to upload.');
  }

  const ext = getFileExtension(file.name);
  if (ext === 'pdf') {
    await validateBrochurePdfFile(file);
    return { kind: 'pdf', ext: 'pdf', mimeType: 'application/pdf' };
  }

  if (ext === 'html' || ext === 'htm') {
    const allowedMimes = ['', 'text/html', 'application/xhtml+xml', 'application/octet-stream'];
    const mime = String(file.type || '').split(';')[0].trim().toLowerCase();
    if (!allowedMimes.includes(mime)) {
      throw new Error('Only PDF, .html, or .htm files are allowed for brochures.');
    }
    if (file.size === 0) {
      throw new Error('The selected HTML file is empty (0 B). Please choose a valid HTML file.');
    }
    if (file.size > MAX_BROCHURE_PDF_BYTES) {
      throw new Error(
        `This file is ${formatFileSize(file.size)}, which exceeds the maximum allowed size of ${MAX_BROCHURE_PDF_LABEL}.`
      );
    }

    // Reject binary files renamed to .html by checking sample for NUL bytes
    const sample = new Uint8Array(await file.slice(0, 512).arrayBuffer());
    if (sample.includes(0)) {
      throw new Error('The selected file appears to be binary rather than a valid HTML document.');
    }
    return { kind: 'html', ext, mimeType: 'text/html' };
  }

  throw new Error('Only PDF, .html, or .htm files are allowed for brochures.');
}

/**
 * Validates that a File is a real PDF within MAX_BROCHURE_PDF_BYTES.
 * Throws a clear user-friendly Error on failure.
 */
export async function validateBrochurePdfFile(file) {
  if (!file) {
    throw new Error('Please choose a PDF file to upload.');
  }
  const hasPdfExtension = file.name.toLowerCase().endsWith('.pdf');
  const hasValidMime =
    !file.type || ['application/pdf', 'application/octet-stream'].includes(file.type);

  if (!hasPdfExtension || !hasValidMime) {
    throw new Error('Only PDF files are allowed for brochures. Please select a .pdf file.');
  }
  if (file.size === 0) {
    throw new Error('The selected PDF is empty (0 B). Please choose a valid PDF file.');
  }
  if (file.size > MAX_BROCHURE_PDF_BYTES) {
    throw new Error(
      `This file is ${formatFileSize(file.size)}, which exceeds the maximum allowed size of ${MAX_BROCHURE_PDF_LABEL}. Please compress the PDF and try again.`
    );
  }

  // Verify real PDF magic header (%PDF-) to reject renamed non-PDF files.
  const header = new Uint8Array(await file.slice(0, 5).arrayBuffer());
  if (String.fromCharCode(...header) !== '%PDF-') {
    throw new Error(
      'The selected file does not appear to be a valid PDF document. Please choose a real .pdf file.'
    );
  }
}

/**
 * Validates a company presentation file (.ppt, .pptx, or .pdf) including magic bytes.
 * Returns { ext, format, mimeType }.
 */
export async function validatePresentationFile(file) {
  if (!file) {
    throw new Error('Please choose a PPT, PPTX, or PDF presentation file.');
  }
  const ext = getFileExtension(file.name);
  if (!ALLOWED_PRESENTATION_EXTS.includes(ext)) {
    throw new Error('Only PPT, PPTX, or PDF files are allowed for company presentations.');
  }

  const allowedMimes = [
    PRESENTATION_MIME_BY_EXT[ext],
    'application/octet-stream',
    '',
  ];
  // Some browsers label .ppt as application/mspowerpoint or application/powerpoint.
  if (ext === 'ppt') {
    allowedMimes.push('application/mspowerpoint', 'application/powerpoint', 'application/x-mspowerpoint');
  }
  if (file.type && !allowedMimes.includes(file.type)) {
    throw new Error(
      `Invalid content type (${file.type}) for a .${ext} presentation file.`
    );
  }

  if (file.size === 0) {
    throw new Error('The selected presentation file is empty (0 B).');
  }
  if (file.size > MAX_PRESENTATION_BYTES) {
    throw new Error(
      `This file is ${formatFileSize(file.size)}, which exceeds the maximum allowed size of ${MAX_PRESENTATION_LABEL}. Please compress it and try again.`
    );
  }

  // Magic-byte verification to block renamed executables or unrelated files.
  const header = new Uint8Array(await file.slice(0, 8).arrayBuffer());
  if (ext === 'pdf') {
    const ascii = String.fromCharCode(...header.slice(0, 5));
    if (ascii !== '%PDF-') {
      throw new Error('The selected .pdf file does not appear to be a valid PDF document.');
    }
  } else if (ext === 'pptx') {
    // OOXML .pptx is a ZIP archive starting with PK\x03\x04
    if (!(header[0] === 0x50 && header[1] === 0x4b && header[2] === 0x03 && header[3] === 0x04)) {
      throw new Error('The selected .pptx file does not appear to be a valid PowerPoint presentation.');
    }
  } else if (ext === 'ppt') {
    // Legacy binary .ppt uses OLE2 Compound File header D0 CF 11 E0
    if (!(header[0] === 0xd0 && header[1] === 0xcf && header[2] === 0x11 && header[3] === 0xe0)) {
      throw new Error('The selected .ppt file does not appear to be a valid PowerPoint presentation.');
    }
  }

  return {
    ext,
    format: PRESENTATION_FORMAT_BY_EXT[ext],
    mimeType: PRESENTATION_MIME_BY_EXT[ext],
  };
}

/**
 * Validates a cover image or company logo image (JPG, PNG, or WebP, max 5 MB).
 */
export function validateImageAssetFile(file, label = 'Image') {
  if (!file) {
    throw new Error(`Please choose a ${label.toLowerCase()} file.`);
  }
  if (!ALLOWED_IMAGE_MIMES.includes(file.type)) {
    throw new Error(`${label} must be a JPG, PNG, or WebP image.`);
  }
  if (file.size === 0) {
    throw new Error(`${label} file is empty.`);
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error(
      `${label} is ${formatFileSize(file.size)}, which exceeds the maximum allowed size of ${MAX_IMAGE_MB} MB.`
    );
  }
}
