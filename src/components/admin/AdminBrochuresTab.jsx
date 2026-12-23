import { useState } from 'react';
import { Download, Eye, EyeOff, FileText, Trash2, Upload } from 'lucide-react';
import { siteContent } from '../../data/siteContent';
import { supabase } from '../../lib/supabase';
import { ConfirmDialog } from './ConfirmDialog';

const MAX_PDF_BYTES = 15 * 1024 * 1024;

function formatBytes(b = 0) {
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / (1024 * 1024)).toFixed(2)} MB`;
}

export function AdminBrochuresTab({
  brochures,
  onSaveBrochure,
  onToggleBrochure,
  onDeleteBrochure,
  onNotify,
}) {
  const [title, setTitle] = useState('');
  const [companySlug, setCompanySlug] = useState('eagle-groups');
  const [uploading, setUploading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [busy, setBusy] = useState(false);

  const handleUpload = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (file.type !== 'application/pdf') {
      onNotify('error', 'Only PDF files are allowed for brochures.');
      return;
    }
    if (file.size > MAX_PDF_BYTES) {
      onNotify('error', 'Brochure PDF must be 15 MB or smaller.');
      return;
    }
    if (!title.trim()) {
      onNotify('error', 'Enter a brochure title before uploading.');
      return;
    }

    setUploading(true);
    try {
      const safeName = file.name.toLowerCase().replace(/[^a-z0-9.-]+/g, '-');
      const filePath = `brochures/${Date.now()}-${safeName}`;
      const { error: uploadError } = await supabase.storage
        .from('site-media')
        .upload(filePath, file, { contentType: 'application/pdf', upsert: false });
      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage.from('site-media').getPublicUrl(filePath);
      await onSaveBrochure({
        title: title.trim(),
        company_slug: companySlug,
        file_path: filePath,
        public_url: urlData?.publicUrl || '',
        file_size_bytes: file.size,
        is_published: true,
      });
      setTitle('');
    } catch (error) {
      onNotify('error', `PDF upload failed: ${error.message}`);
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
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-12">
          <div className="md:col-span-5">
            <label className="block text-xs font-semibold text-navy-900">Brochure title *</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Eagle Enterprises Company Profile"
              className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-navy-900"
            />
          </div>
          <div className="md:col-span-4">
            <label className="block text-xs font-semibold text-navy-900">Company</label>
            <select
              value={companySlug}
              onChange={(e) => setCompanySlug(e.target.value)}
              className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-navy-900"
            >
              <option value="eagle-groups">Eagle Groups (Main)</option>
              {siteContent.companies.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-end md:col-span-3">
            <label className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-md bg-navy-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-gold-500 hover:text-navy-950">
              <Upload className="h-4 w-4" aria-hidden="true" />
              {uploading ? 'Uploading…' : 'Upload PDF'}
              <input
                type="file"
                accept="application/pdf"
                className="sr-only"
                disabled={uploading}
                onChange={handleUpload}
              />
            </label>
          </div>
        </div>
      </div>

      <section className="rounded-2xl border border-line-subtle bg-white p-6 shadow-sm">
        <h3 className="font-display text-base font-bold text-navy-900">
          Uploaded Brochures ({brochures.length})
        </h3>
        {brochures.length === 0 ? (
          <p className="mt-4 rounded-xl bg-surface-muted p-8 text-center text-sm text-ink-secondary">
            No PDF brochures uploaded yet.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-line-subtle">
            {brochures.map((b) => (
              <div
                key={b.id}
                className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600">
                    <FileText className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="font-semibold text-navy-900">{b.title}</p>
                    <p className="text-xs text-ink-secondary">
                      {b.company_slug} · {formatBytes(b.file_size_bytes)} · {b.download_count || 0}{' '}
                      downloads
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <a
                    href={b.public_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-3 py-1.5 text-xs font-semibold text-navy-900"
                  >
                    <Eye className="h-3.5 w-3.5" /> Preview
                  </a>
                  <a
                    href={b.public_url}
                    download
                    className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-3 py-1.5 text-xs font-semibold text-navy-900"
                  >
                    <Download className="h-3.5 w-3.5" /> Download
                  </a>
                  <button
                    type="button"
                    onClick={() => onToggleBrochure(b)}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-3 py-1.5 text-xs font-semibold text-navy-900"
                  >
                    {b.is_published ? (
                      <>
                        <EyeOff className="h-3.5 w-3.5" /> Hide
                      </>
                    ) : (
                      <>
                        <Eye className="h-3.5 w-3.5" /> Publish
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(b)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-red-200 text-red-600 hover:bg-red-50"
                    aria-label={`Delete ${b.title}`}
                  >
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
