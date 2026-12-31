import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Image as ImageIcon,
  RefreshCw,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import { supabase, supabasePublishableKey, supabaseUrl } from '../../lib/supabase';
import { uploadFileToStorage } from '../../lib/resumableUpload';
import { formatFileSize } from '../../lib/uploadLimits';
import { ConfirmDialog } from './ConfirmDialog';
import { AdminEscalationMatricesPanel } from './AdminEscalationMatricesPanel';

const ESCALATION_SLUG = 'escalation-matrix';
const STORAGE_FOLDER = 'brochures/escalation-matrix';
const ACCEPTED_EXTS = ['pdf', 'doc', 'docx', 'jpg', 'jpeg', 'png', 'webp'];
const IMAGE_EXTS = ['jpg', 'jpeg', 'png', 'webp'];
const MAX_SIZE_BYTES = 50 * 1024 * 1024; // 50 MB (matches bucket limit)

const MIME_MAP = {
  pdf: 'application/pdf',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

function getExt(nameOrUrl = '') {
  const clean = String(nameOrUrl).split('?')[0].split('#')[0];
  const parts = clean.split('.');
  return parts.length > 1 ? parts.pop().toLowerCase() : '';
}

function getKind(nameOrUrl = '') {
  const ext = getExt(nameOrUrl);
  if (ext === 'pdf') return 'pdf';
  if (IMAGE_EXTS.includes(ext)) return 'image';
  if (ext === 'doc' || ext === 'docx') return 'word';
  return 'other';
}

function sanitizeFilename(name = 'escalation-matrix.pdf') {
  return name.toLowerCase().replace(/[^a-z0-9.\-_]+/g, '-').replace(/-+/g, '-');
}

export function AdminEscalationTab({ showToast, logActivity, refreshSiteData }) {
  const [subTab, setSubTab] = useState('matrices'); // 'matrices' | 'document'
  const [record, setRecord] = useState(null);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState('Eagle Groups — Escalation Matrix');
  const [isPublished, setIsPublished] = useState(true);
  const [selectedFile, setSelectedFile] = useState(null);
  const [localPreviewUrl, setLocalPreviewUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadPct, setUploadPct] = useState(0);
  const [statusMsg, setStatusMsg] = useState(null); // { type: 'success'|'error', text }
  const [confirmDelete, setConfirmDelete] = useState(false);
  const fileInputRef = useRef(null);

  const loadDocument = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('brochures')
        .select('*')
        .eq('company_slug', ESCALATION_SLUG)
        .order('updated_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) {
        setStatusMsg({ type: 'error', text: `${error.message}${error.code ? ` (code: ${error.code})` : ''}` });
      } else if (data) {
        setRecord(data);
        setTitle(data.title || 'Eagle Groups — Escalation Matrix');
        setIsPublished(Boolean(data.is_published));
      } else {
        setRecord(null);
        setTitle('Eagle Groups — Escalation Matrix');
        setIsPublished(true);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDocument();
    return () => {
      if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl);
    };
  }, []);

  const applySelectedFile = (file) => {
    setStatusMsg(null);
    if (!file) return;

    const ext = getExt(file.name);
    if (!ACCEPTED_EXTS.includes(ext)) {
      setStatusMsg({
        type: 'error',
        text: 'Unsupported file type. Please upload a PDF, DOC, DOCX, JPG, PNG, or WebP file.',
      });
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    if (file.size <= 0 || file.size > MAX_SIZE_BYTES) {
      setStatusMsg({
        type: 'error',
        text: `File is ${formatFileSize(file.size)}. Maximum allowed size is 50 MB.`,
      });
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl);
    setSelectedFile(file);
    setLocalPreviewUrl(URL.createObjectURL(file));
    if (!title.trim()) {
      setTitle(file.name.replace(/\.[^.]+$/, ''));
    }
  };

  const handleFileChange = (e) => {
    applySelectedFile(e.target.files?.[0]);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    applySelectedFile(e.dataTransfer?.files?.[0]);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setStatusMsg(null);

    const cleanTitle = title.trim() || 'Eagle Groups — Escalation Matrix';
    if (!record && !selectedFile) {
      setStatusMsg({
        type: 'error',
        text: 'Please choose an Escalation Matrix document (PDF, DOC, DOCX, or image) to upload.',
      });
      return;
    }

    setSaving(true);
    setUploadPct(0);
    let newlyUploadedPath = '';

    try {
      let filePath = record?.file_path || '';
      let publicUrl = record?.public_url || '';
      let fileSizeBytes = record?.file_size_bytes || 0;
      let originalFileName = record?.original_file_name || '';

      if (selectedFile) {
        const ext = getExt(selectedFile.name);
        const contentType = MIME_MAP[ext] || selectedFile.type || 'application/octet-stream';
        const destPath = `${STORAGE_FOLDER}/${Date.now()}-${sanitizeFilename(selectedFile.name)}`;

        const { data: sessionData } = await supabase.auth.getSession();
        const accessToken = sessionData?.session?.access_token;
        if (!accessToken) {
          throw new Error('Your admin session has expired. Please sign in again.');
        }

        const task = uploadFileToStorage({
          file: selectedFile,
          bucket: 'site-media',
          filePath: destPath,
          contentType,
          supabaseUrl,
          publishableKey: supabasePublishableKey,
          accessToken,
          onProgress: (pct) => setUploadPct(pct),
        });
        await task.promise;

        newlyUploadedPath = destPath;
        const { data: urlData } = supabase.storage.from('site-media').getPublicUrl(destPath);
        filePath = destPath;
        publicUrl = urlData?.publicUrl || '';
        fileSizeBytes = selectedFile.size;
        originalFileName = selectedFile.name;
      }

      const payload = {
        title: cleanTitle,
        company_slug: ESCALATION_SLUG,
        category: 'Brochure',
        description: 'Official Eagle Groups Escalation Matrix document.',
        file_path: filePath,
        public_url: publicUrl,
        file_size_bytes: fileSizeBytes,
        original_file_name: originalFileName,
        show_on_homepage: false,
        is_featured: false,
        is_published: Boolean(isPublished),
      };

      const oldPath = record?.file_path || '';
      const { data: saved, error: dbError } = record?.id
        ? await supabase.from('brochures').update(payload).eq('id', record.id).select('*').single()
        : await supabase.from('brochures').insert([payload]).select('*').single();

      if (dbError) {
        // Clean up orphaned newly uploaded file if DB save fails
        if (newlyUploadedPath) {
          await supabase.storage.from('site-media').remove([newlyUploadedPath]).catch(() => {});
        }
        throw new Error(`${dbError.message}${dbError.code ? ` (code: ${dbError.code})` : ''}`);
      }

      // Remove old file from storage if it was replaced
      if (newlyUploadedPath && oldPath && oldPath !== newlyUploadedPath) {
        await supabase.storage.from('site-media').remove([oldPath]).catch(() => {});
      }

      if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl);
      setLocalPreviewUrl('');
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setRecord(saved);
      setUploadPct(100);

      await logActivity?.(
        record?.id ? 'Updated Escalation Matrix document' : 'Uploaded Escalation Matrix document',
        'brochures',
        saved?.id || '',
        cleanTitle
      );
      await refreshSiteData?.();

      const msg = record?.id
        ? 'Escalation Matrix changes saved successfully.'
        : 'Escalation Matrix document uploaded successfully.';
      setStatusMsg({ type: 'success', text: msg });
      showToast?.('success', msg);
    } catch (err) {
      const raw = err?.message || 'Unable to save Escalation Matrix document.';
      const text = /brochures_company_slug_check|brochures_file_path_check|23514/i.test(raw)
        ? `${raw} — Run supabase/migrations/014_3d_company_profile_html.sql once in Supabase SQL Editor.`
        : raw;
      setStatusMsg({ type: 'error', text });
      showToast?.('error', text);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setConfirmDelete(false);
    if (!record) return;
    setSaving(true);
    setStatusMsg(null);
    try {
      const { error } = await supabase.from('brochures').delete().eq('id', record.id);
      if (error) throw new Error(error.message);

      if (record.file_path) {
        await supabase.storage.from('site-media').remove([record.file_path]).catch(() => {});
      }

      await logActivity?.('Deleted Escalation Matrix document', 'brochures', record.id, record.title);
      await refreshSiteData?.();
      setRecord(null);
      setTitle('Eagle Groups — Escalation Matrix');
      setSelectedFile(null);
      if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl);
      setLocalPreviewUrl('');
      setStatusMsg({ type: 'success', text: 'Escalation Matrix document deleted.' });
      showToast?.('success', 'Escalation Matrix document deleted.');
    } catch (err) {
      setStatusMsg({ type: 'error', text: err?.message || 'Delete failed.' });
      showToast?.('error', err?.message || 'Delete failed.');
    } finally {
      setSaving(false);
    }
  };

  const activeUrl = localPreviewUrl || record?.public_url || '';
  const activeName = selectedFile?.name || record?.original_file_name || record?.file_path?.split('/').pop() || '';
  const activeSize = selectedFile?.size || record?.file_size_bytes || 0;
  const activeKind = getKind(activeName || activeUrl);

  return (
    <div className="space-y-6">
      {/* Sub-tab switcher: Multiple Escalation Matrices vs Existing Reference Document */}
      <div className="inline-flex flex-wrap gap-2 rounded-2xl border border-line-subtle bg-white p-1.5 shadow-sm">
        {[
          { id: 'matrices', label: 'Escalation Matrices' },
          { id: 'document', label: 'Reference Document (PDF)' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSubTab(tab.id)}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition-colors ${
              subTab === tab.id
                ? 'bg-navy-900 text-gold-300 shadow-sm'
                : 'text-slate-600 hover:bg-slate-100 hover:text-navy-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {subTab === 'matrices' ? (
        <AdminEscalationMatricesPanel showToast={showToast} logActivity={logActivity} />
      ) : (
        <>
      <form
        onSubmit={handleSave}
        className="rounded-2xl border border-line-subtle bg-white p-6 shadow-sm sm:p-7"
      >
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
          <div>
            <h2 className="font-display text-xl font-bold text-navy-900">Escalation Matrix</h2>
            <p className="mt-1 text-xs text-ink-secondary">
              Upload, preview, replace, and publish your existing Escalation Matrix document on{' '}
              <a
                href="/escalation-matrix"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-navy-900 underline decoration-gold-500 underline-offset-2 hover:text-gold-700"
              >
                /escalation-matrix
              </a>
              .
            </p>
          </div>
          {record && (
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                isPublished
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-slate-100 text-slate-600 border border-slate-200'
              }`}
            >
              {isPublished ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
              {isPublished ? 'Published' : 'Unpublished'}
            </span>
          )}
        </div>

        {statusMsg && (
          <div
            role="status"
            className={`mt-5 flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium ${
              statusMsg.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-red-200 bg-red-50 text-red-800'
            }`}
          >
            {statusMsg.type === 'success' ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            )}
            <p>{statusMsg.text}</p>
          </div>
        )}

        {loading ? (
          <p className="mt-6 text-sm text-ink-secondary">Loading current document…</p>
        ) : (
          <div className="mt-6 space-y-5">
            {/* Document Title */}
            <div>
              <label htmlFor="esc-doc-title" className="block text-sm font-semibold text-navy-900">
                Document Title
              </label>
              <input
                id="esc-doc-title"
                type="text"
                required
                maxLength={180}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Eagle Groups — Escalation Matrix"
                className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-navy-900 focus:border-navy-900 focus:outline-none focus:ring-2 focus:ring-gold-500/35"
              />
            </div>

            {/* File Upload / Replace — Drag & Drop + Browse File */}
            <div>
              <label className="block text-sm font-semibold text-navy-900">
                {record ? 'Replace Document' : 'Upload Document'}
              </label>
              <div
                onDragEnter={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIsDragging(true);
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIsDragging(true);
                }}
                onDragLeave={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (e.currentTarget === e.target) setIsDragging(false);
                }}
                onDrop={handleDrop}
                className={`mt-1.5 flex flex-col gap-3 rounded-xl border-2 border-dashed p-5 transition-colors sm:flex-row sm:items-center sm:justify-between ${
                  isDragging
                    ? 'border-gold-500 bg-gold-500/12'
                    : 'border-slate-300 bg-slate-50/70 hover:border-gold-500/70'
                }`}
              >
                <div className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-navy-900 text-gold-400">
                    {activeKind === 'image' ? (
                      <ImageIcon className="h-5 w-5" />
                    ) : (
                      <FileText className="h-5 w-5" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-navy-900">
                      {isDragging
                        ? 'Drop your escalation file here'
                        : activeName || 'Drag & drop your escalation file here'}
                    </p>
                    <p className="mt-0.5 text-xs text-ink-secondary">
                      {activeName
                        ? `${activeKind.toUpperCase()} · ${formatFileSize(activeSize)}${selectedFile ? ' (ready to save)' : ''}`
                        : 'Supports PDF, DOC, DOCX, JPG, PNG, and WebP (max 50 MB)'}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <input
                    ref={fileInputRef}
                    id="esc-file-input"
                    type="file"
                    accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.webp"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <label
                    htmlFor="esc-file-input"
                    className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-navy-900 px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-gold-500 hover:text-navy-950"
                  >
                    {record ? <RefreshCw className="h-3.5 w-3.5" /> : <Upload className="h-3.5 w-3.5" />}
                    {record ? 'Browse / Replace File' : 'Browse File'}
                  </label>
                </div>
              </div>

              <p className="mt-1.5 text-[0.7rem] text-ink-secondary">
                PDF &amp; images (JPG, PNG, WebP) work immediately. For DOC/DOCX, run{' '}
                <code>supabase/migrations/013_escalation_matrix.sql</code> once in Supabase SQL
                Editor if Storage blocks the Word MIME type.
              </p>

              {saving && uploadPct > 0 && uploadPct < 100 && (
                <div className="mt-3">
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full bg-gold-500 transition-all duration-200"
                      style={{ width: `${uploadPct}%` }}
                    />
                  </div>
                  <p className="mt-1 text-xs font-medium text-navy-900">Uploading… {uploadPct}%</p>
                </div>
              )}
            </div>

            {/* Publish / Unpublish Toggle */}
            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5">
              <div>
                <p className="text-sm font-semibold text-navy-900">Publish on Public Website</p>
                <p className="text-xs text-ink-secondary">
                  When unpublished, visitors cannot view or download this document.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={isPublished}
                onClick={() => setIsPublished((v) => !v)}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                  isPublished ? 'bg-navy-900' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-gold-400 transition-transform ${
                    isPublished ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {/* Actions */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-lg bg-navy-900 px-6 py-2.5 text-sm font-bold text-white transition-colors hover:bg-gold-500 hover:text-navy-950 disabled:opacity-60"
              >
                <Save className="h-4 w-4" />
                {saving ? 'Saving…' : 'Save Changes'}
              </button>

              {record && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-white px-5 py-2.5 text-sm font-semibold text-red-700 transition-colors hover:bg-red-50 disabled:opacity-60"
                >
                  <Trash2 className="h-4 w-4" />
                  Delete Document
                </button>
              )}

              {record?.public_url && (
                <a
                  href={record.public_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-navy-900 hover:border-gold-500 hover:bg-gold-500/10"
                >
                  <ExternalLink className="h-4 w-4 text-gold-700" />
                  Open File
                </a>
              )}
            </div>
          </div>
        )}
      </form>

      {/* Live Document Preview */}
      {activeUrl && (
        <div className="rounded-2xl border border-line-subtle bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h3 className="font-display text-base font-bold text-navy-900">Document Preview</h3>
            {record?.public_url && (
              <a
                href={`${record.public_url}?download=${encodeURIComponent(activeName || 'escalation-matrix')}`}
                download={activeName || 'escalation-matrix'}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-bold text-navy-900 hover:bg-gold-500/20"
              >
                <Download className="h-3.5 w-3.5" /> Download
              </a>
            )}
          </div>

          {activeKind === 'pdf' && (
            <iframe
              title="Escalation Matrix PDF preview"
              src={activeUrl}
              className="h-[520px] w-full rounded-xl border border-slate-200 bg-slate-100"
            />
          )}

          {activeKind === 'image' && (
            <div className="flex justify-center rounded-xl border border-slate-200 bg-slate-50 p-4">
              <img
                src={activeUrl}
                alt={title || 'Escalation Matrix preview'}
                className="max-h-[580px] w-auto max-w-full rounded-lg object-contain shadow-sm"
              />
            </div>
          )}

          {activeKind !== 'pdf' && activeKind !== 'image' && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-center text-sm text-ink-secondary">
              <FileText className="mx-auto h-10 w-10 text-gold-600" />
              <p className="mt-3 font-semibold text-navy-900">{activeName}</p>
              <p className="mt-1 text-xs">
                Browser inline preview is supported for PDF and image files. Visitors can download
                this Word document directly from the public page.
              </p>
            </div>
          )}
        </div>
      )}

      <ConfirmDialog
        open={confirmDelete}
        title="Delete Escalation Matrix document?"
        message="This removes the uploaded file and hides it from the public website immediately."
        confirmLabel="Delete"
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(false)}
      />
        </>
      )}
    </div>
  );
}
