import { useRef, useState } from 'react';
import { CheckCircle2, Download, Eye, EyeOff, FileText, Trash2, Upload } from 'lucide-react';
import { siteContent } from '../../data/siteContent';
import { supabase, supabasePublishableKey, supabaseUrl } from '../../lib/supabase';
import { ConfirmDialog } from './ConfirmDialog';

const MAX_PDF_BYTES = 15 * 1024 * 1024;
const COMPANY_LABELS = {
  'eagle-groups': 'Eagle Groups (Main)',
  ...Object.fromEntries(siteContent.companies.map((company) => [company.slug, company.name])),
};

function formatBytes(b = 0) {
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / (1024 * 1024)).toFixed(2)} MB`;
}

async function validatePdfFile(file) {
  if (!file.name.toLowerCase().endsWith('.pdf')) {
    throw new Error('Only PDF files are allowed for brochures. Please choose a .pdf file.');
  }
  if (file.size === 0) throw new Error('The selected PDF is empty. Please choose a valid PDF file.');
  if (file.size > MAX_PDF_BYTES) {
    throw new Error(`Brochure PDF must be 15 MB or smaller. Your file is ${formatBytes(file.size)}.`);
  }
  if (file.type && !['application/pdf', 'application/octet-stream'].includes(file.type)) {
    throw new Error('Only PDF files are allowed for brochures. Please choose a .pdf file.');
  }
  const header = new Uint8Array(await file.slice(0, 5).arrayBuffer());
  if (String.fromCharCode(...header) !== '%PDF-') {
    throw new Error('The selected file is not a valid PDF. Please choose a real PDF file.');
  }
}

function uploadPdfWithProgress({ file, filePath, accessToken, onProgress }) {
  return new Promise((resolve, reject) => {
    const formData = new FormData();
    formData.append('cacheControl', '3600');
    formData.append('', file);
    const request = new XMLHttpRequest();
    request.open(
      'POST',
      `${supabaseUrl}/storage/v1/object/site-media/${filePath.split('/').map(encodeURIComponent).join('/')}`
    );
    request.setRequestHeader('Authorization', `Bearer ${accessToken}`);
    request.setRequestHeader('apikey', supabasePublishableKey);
    request.setRequestHeader('x-upsert', 'false');
    // Do not set Content-Type manually: the browser adds the multipart boundary.
    request.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        onProgress(Math.min(92, Math.round((event.loaded / event.total) * 92)));
      }
    };
    request.onload = () => {
      let payload = null;
      try { payload = request.responseText ? JSON.parse(request.responseText) : null; } catch { payload = null; }
      if (request.status >= 200 && request.status < 300) {
        onProgress(94);
        resolve(payload);
      } else {
        reject(new Error(payload?.message || payload?.error || `Storage upload failed (${request.status}).`));
      }
    };
    request.onerror = () => reject(new Error('Network error while uploading the PDF.'));
    request.onabort = () => reject(new Error('PDF upload was cancelled.'));
    request.send(formData);
  });
}

export function AdminBrochuresTab({
  brochures,
  onSaveBrochure,
  onBrochureSaved,
  onToggleBrochure,
  onDeleteBrochure,
  onNotify,
}) {
  const [title, setTitle] = useState('');
  const [companySlug, setCompanySlug] = useState('eagle-groups');
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [status, setStatus] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [busy, setBusy] = useState(false);
  const fileInputRef = useRef(null);
  const titleInputRef = useRef(null);

  const showError = (message) => {
    setStatus({ type: 'error', message });
    onNotify('error', message);
  };

  const openFilePicker = () => {
    setStatus(null);
    if (!title.trim()) {
      showError('Enter a brochure title before uploading.');
      titleInputRef.current?.focus();
      return;
    }
    fileInputRef.current?.click();
  };

  const handleUpload = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = ''; // Allow the same file to be selected again after failure.
    if (!file || uploading) return;
    setStatus(null);
    setUploadProgress(0);
    let uploadedFilePath = '';
    const brochureTitle = title.trim();

    try {
      if (!brochureTitle) throw new Error('Enter a brochure title before uploading.');
      await validatePdfFile(file);
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      if (sessionError || !session?.access_token) {
        throw new Error('Your admin session has expired. Please sign in again and retry.');
      }
      const { data: role, error: roleError } = await supabase.rpc('get_my_admin_role');
      if (roleError || !['super_admin', 'admin', 'content_manager'].includes(role)) {
        throw new Error('Your account does not have permission to upload brochures.');
      }

      setUploading(true);
      setUploadProgress(2);
      const safeName = file.name.toLowerCase().replace(/\.pdf$/i, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'brochure';
      uploadedFilePath = `brochures/${companySlug}/${Date.now()}-${safeName}.pdf`;
      await uploadPdfWithProgress({
        file,
        filePath: uploadedFilePath,
        accessToken: session.access_token,
        onProgress: setUploadProgress,
      });

      setUploadProgress(96);
      const { data: urlData } = supabase.storage.from('site-media').getPublicUrl(uploadedFilePath);
      const saved = await onSaveBrochure({
        title: brochureTitle,
        company_slug: companySlug,
        file_path: uploadedFilePath,
        public_url: urlData?.publicUrl || '',
        file_size_bytes: file.size,
        is_published: true,
      });
      if (!saved) throw new Error('The PDF uploaded, but its brochure record could not be saved.');
      if (typeof saved === 'object') onBrochureSaved?.(saved);
      setUploadProgress(100);
      setTitle('');
      setStatus({ type: 'success', message: `“${brochureTitle}” uploaded successfully and published on the website.` });
    } catch (error) {
      if (uploadedFilePath) {
        await supabase.storage.from('site-media').remove([uploadedFilePath]).catch(() => {});
      }
      showError(`PDF upload failed: ${error.message}`);
      setUploadProgress(0);
    } finally {
      setUploading(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await onDeleteBrochure(deleteTarget);
      setDeleteTarget(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-line-subtle bg-white p-6 shadow-sm">
        <h2 className="font-display text-lg font-bold text-navy-900">Upload PDF Brochure</h2>
        <p className="mt-1 text-sm text-ink-secondary">
          PDF only, maximum 15 MB. Published brochures appear on the Company Profile Download page.
        </p>
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-12">
          <div className="md:col-span-5">
            <label htmlFor="brochure-title" className="block text-xs font-semibold text-navy-900">Brochure title *</label>
            <input
              id="brochure-title"
              ref={titleInputRef}
              type="text"
              value={title}
              maxLength={180}
              disabled={uploading}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Eagle Enterprises Company Profile"
              className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-navy-900 disabled:opacity-60"
            />
          </div>
          <div className="md:col-span-4">
            <label htmlFor="brochure-company" className="block text-xs font-semibold text-navy-900">Company</label>
            <select
              id="brochure-company"
              value={companySlug}
              disabled={uploading}
              onChange={(e) => setCompanySlug(e.target.value)}
              className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-navy-900 disabled:opacity-60"
            >
              <option value="eagle-groups">Eagle Groups (Main)</option>
              {siteContent.companies.map((c) => (
                <option key={c.slug} value={c.slug}>{c.name}</option>
              ))}
            </select>
          </div>
          <div className="flex items-end md:col-span-3">
            <button
              type="button"
              onClick={openFilePicker}
              disabled={uploading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-navy-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-gold-500 hover:text-navy-950 disabled:cursor-wait disabled:opacity-60"
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              {uploading ? `Uploading ${uploadProgress}%` : 'Upload PDF'}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,application/pdf"
              className="sr-only"
              disabled={uploading}
              onChange={handleUpload}
              aria-label="Choose brochure PDF"
            />
          </div>
        </div>

        {uploading && (
          <div className="mt-5" role="status" aria-live="polite">
            <div className="flex items-center justify-between text-xs font-semibold text-navy-900">
              <span>{uploadProgress < 94 ? 'Uploading PDF…' : 'Saving brochure…'}</span>
              <span>{uploadProgress}%</span>
            </div>
            <div
              className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-200"
              role="progressbar"
              aria-label="Brochure upload progress"
              aria-valuemin="0"
              aria-valuemax="100"
              aria-valuenow={uploadProgress}
            >
              <div className="h-full rounded-full bg-gold-500 transition-[width] duration-200" style={{ width: `${uploadProgress}%` }} />
            </div>
          </div>
        )}

        {status && !uploading && (
          <div
            role="status"
            aria-live="polite"
            className={`mt-5 flex items-start gap-2 rounded-xl border px-4 py-3 text-sm font-medium ${
              status.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-red-200 bg-red-50 text-red-700'
            }`}
          >
            {status.type === 'success' && <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />}
            <p>{status.message}</p>
          </div>
        )}
      </div>

      <section className="rounded-2xl border border-line-subtle bg-white p-6 shadow-sm">
        <h3 className="font-display text-base font-bold text-navy-900">Uploaded Brochures ({brochures.length})</h3>
        {brochures.length === 0 ? (
          <p className="mt-4 rounded-xl bg-surface-muted p-8 text-center text-sm text-ink-secondary">No PDF brochures uploaded yet.</p>
        ) : (
          <div className="mt-4 divide-y divide-line-subtle">
            {brochures.map((b) => (
              <div key={b.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600">
                    <FileText className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="font-semibold text-navy-900">{b.title}</p>
                    <p className="text-xs text-ink-secondary">
                      {COMPANY_LABELS[b.company_slug] || b.company_slug} · {formatBytes(b.file_size_bytes)} · {b.download_count || 0} downloads · {b.is_published ? 'Published' : 'Hidden'}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <a href={b.public_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-3 py-1.5 text-xs font-semibold text-navy-900">
                    <Eye className="h-3.5 w-3.5" /> Preview
                  </a>
                  <a href={`${b.public_url}?download=${encodeURIComponent(`${b.title.replace(/[^a-z0-9]+/gi, '-')}.pdf`)}`} className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-3 py-1.5 text-xs font-semibold text-navy-900">
                    <Download className="h-3.5 w-3.5" /> Download
                  </a>
                  <button type="button" onClick={() => onToggleBrochure(b)} className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-3 py-1.5 text-xs font-semibold text-navy-900">
                    {b.is_published ? <><EyeOff className="h-3.5 w-3.5" /> Hide</> : <><Eye className="h-3.5 w-3.5" /> Publish</>}
                  </button>
                  <button type="button" onClick={() => setDeleteTarget(b)} className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-red-200 text-red-600 hover:bg-red-50" aria-label={`Delete ${b.title}`}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete brochure?"
        description={deleteTarget ? `Remove “${deleteTarget.title}” from Storage?` : ''}
        confirmLabel="Delete PDF"
        busy={busy}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
