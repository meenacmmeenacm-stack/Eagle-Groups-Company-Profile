import * as tus from 'tus-js-client';
import {
  RESUMABLE_UPLOAD_CHUNK_BYTES,
  RESUMABLE_UPLOAD_THRESHOLD_BYTES,
} from './uploadLimits.js';

/**
 * Builds the direct Supabase Storage TUS resumable upload endpoint.
 * Supabase recommends the `.storage.supabase.co` hostname for large files.
 */
export function getResumableEndpoint(supabaseUrl) {
  const cleanUrl = supabaseUrl.replace(/\/$/, '');
  try {
    const parsed = new URL(cleanUrl);
    if (
      parsed.hostname.endsWith('.supabase.co') &&
      !parsed.hostname.endsWith('.storage.supabase.co')
    ) {
      const projectRef = parsed.hostname.slice(0, -'.supabase.co'.length);
      return `https://${projectRef}.storage.supabase.co/storage/v1/upload/resumable`;
    }
  } catch {
    // Fall back to main URL below
  }
  return `${cleanUrl}/storage/v1/upload/resumable`;
}

function formatReadableStorageError(rawMessage, statusCode, code, contentType) {
  const text = String(rawMessage || '');
  if (/413|payload too large|maximum allowed size|exceeded the maximum/i.test(text)) {
    return 'Supabase Storage rejected this file as too large. Check that the bucket limit is set to 50 MB in Supabase Dashboard (or run Migration 014).';
  }
  if (code === 'P0001' || /database error/i.test(text)) {
    return 'Upload was blocked by a Supabase storage validation rule (code: P0001). Please make sure Migration 014 is applied in Supabase SQL Editor and the file type/size is allowed for this folder.';
  }
  if (/mime type|content type|InvalidMimeType/i.test(text)) {
    const typeLabel = contentType ? ` (${contentType})` : '';
    return `This file format${typeLabel} is not yet enabled in Supabase Storage. Run supabase/migrations/014_3d_company_profile_html.sql in Supabase SQL Editor to enable PDF, PPT, PPTX, DOC, DOCX, HTML, and image uploads.`;
  }
  if (statusCode === 401 || statusCode === 403) {
    return 'Your account does not have permission to upload to storage, or your session expired. Please sign in again.';
  }
  return text || `Storage upload failed (${statusCode || 'unknown error'}).`;
}

/**
 * Uploads any allowed file (PDF, PPT, PPTX, image) to Supabase Storage with progress:
 * - Files <= 6 MB: standard multipart POST (XMLHttpRequest)
 * - Files > 6 MB:  resumable TUS upload in 6 MB chunks with automatic retries
 *
 * Always normalizes the MIME type to `contentType` when provided so browsers
 * that report `application/octet-stream` or empty `file.type` do not fail strict
 * server-side content-type triggers.
 *
 * Returns { mode, promise, abort }.
 */
export function uploadFileToStorage({
  file,
  bucket,
  filePath,
  contentType,
  supabaseUrl,
  publishableKey,
  accessToken,
  onProgress,
}) {
  const resolvedType = contentType || file.type || 'application/octet-stream';
  const useResumable = file.size > RESUMABLE_UPLOAD_THRESHOLD_BYTES;

  if (useResumable) {
    let tusUpload = null;
    const promise = new Promise((resolve, reject) => {
      tusUpload = new tus.Upload(file, {
        endpoint: getResumableEndpoint(supabaseUrl),
        retryDelays: [0, 3000, 5000, 10000, 20000],
        chunkSize: RESUMABLE_UPLOAD_CHUNK_BYTES,
        uploadDataDuringCreation: true,
        removeFingerprintOnSuccess: true,
        headers: {
          apikey: publishableKey,
          Authorization: `Bearer ${accessToken}`,
          'x-upsert': 'false',
        },
        metadata: {
          bucketName: bucket,
          objectName: filePath,
          contentType: resolvedType,
          cacheControl: '3600',
        },
        onError(error) {
          const status = error?.originalResponse?.getStatus?.() || null;
          const bodyText = error?.originalResponse?.getBody?.() || '';
          let parsed = null;
          try {
            parsed = bodyText ? JSON.parse(bodyText) : null;
          } catch {
            parsed = null;
          }
          const code = parsed?.code || parsed?.error || null;
          const message = parsed?.message || error?.message || 'Resumable upload failed.';
          console.error('[Storage Upload Error - Resumable]', {
            step: 'storage_upload',
            mode: 'resumable',
            filePath,
            contentType: resolvedType,
            status,
            code,
            message,
            details: parsed?.details || null,
            hint: parsed?.hint || null,
          });
          reject(new Error(formatReadableStorageError(message, status, code, resolvedType)));
        },
        onProgress(bytesUploaded, bytesTotal) {
          if (bytesTotal > 0) {
            const pct = Math.min(94, Math.round((bytesUploaded / bytesTotal) * 94));
            onProgress?.(pct, bytesUploaded, bytesTotal);
          }
        },
        onSuccess() {
          onProgress?.(94, file.size, file.size);
          resolve({ mode: 'resumable', path: filePath });
        },
      });

      tusUpload
        .findPreviousUploads()
        .then((previousUploads) => {
          if (previousUploads.length > 0) {
            tusUpload.resumeFromPreviousUpload(previousUploads[0]);
          }
          tusUpload.start();
        })
        .catch(() => {
          tusUpload.start();
        });
    });

    return {
      mode: 'resumable',
      promise,
      abort: () => {
        if (tusUpload) {
          tusUpload.abort(true).catch(() => {});
        }
      },
    };
  }

  // Standard upload for files <= 6 MB
  const request = new XMLHttpRequest();
  const promise = new Promise((resolve, reject) => {
    const formData = new FormData();
    formData.append('cacheControl', '3600');
    const normalizedFile =
      file.type === resolvedType || typeof Blob === 'undefined'
        ? file
        : new Blob([file], { type: resolvedType });
    if (file.name && normalizedFile !== file) {
      formData.append('', normalizedFile, file.name);
    } else {
      formData.append('', normalizedFile);
    }

    request.open(
      'POST',
      `${supabaseUrl.replace(/\/$/, '')}/storage/v1/object/${bucket}/${filePath
        .split('/')
        .map(encodeURIComponent)
        .join('/')}`
    );
    request.setRequestHeader('Authorization', `Bearer ${accessToken}`);
    request.setRequestHeader('apikey', publishableKey);
    request.setRequestHeader('x-upsert', 'false');

    request.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        const pct = Math.min(94, Math.round((event.loaded / event.total) * 94));
        onProgress?.(pct, event.loaded, event.total);
      }
    };

    request.onload = () => {
      let payload = null;
      try {
        payload = request.responseText ? JSON.parse(request.responseText) : null;
      } catch {
        payload = null;
      }
      if (request.status >= 200 && request.status < 300) {
        onProgress?.(94, file.size, file.size);
        resolve({ mode: 'standard', path: filePath, payload });
      } else {
        const code = payload?.code || payload?.error || null;
        const message = payload?.message || payload?.error || `Storage upload failed (${request.status}).`;
        console.error('[Storage Upload Error - Standard]', {
          step: 'storage_upload',
          mode: 'standard',
          filePath,
          contentType: resolvedType,
          status: request.status,
          code,
          message,
          details: payload?.details || null,
          hint: payload?.hint || null,
        });
        const err = new Error(formatReadableStorageError(message, request.status, code, resolvedType));
        err.code = code;
        err.details = payload?.details || null;
        err.hint = payload?.hint || null;
        err.status = request.status;
        reject(err);
      }
    };

    request.onerror = () => reject(new Error('Network error while uploading the file.'));
    request.onabort = () => reject(new Error('Upload cancelled.'));
    request.send(formData);
  });

  return {
    mode: 'standard',
    promise,
    abort: () => request.abort(),
  };
}

/**
 * Backward-compatible wrapper used by AdminBrochuresTab.jsx.
 */
export function uploadPdfToStorage(options) {
  return uploadFileToStorage({
    ...options,
    contentType: 'application/pdf',
  });
}
