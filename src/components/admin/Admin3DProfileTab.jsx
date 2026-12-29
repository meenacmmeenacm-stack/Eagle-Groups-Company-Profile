import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Box,
  CheckCircle2,
  CloudUpload,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Maximize2,
  Minimize2,
  RefreshCw,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import { supabase, supabasePublishableKey, supabaseUrl } from '../../lib/supabase';
import { uploadFileToStorage } from '../../lib/resumableUpload';
import { formatDisplayDate, formatFileSize } from '../../lib/uploadLimits';
import { ConfirmDialog } from './ConfirmDialog';

const PROFILE_3D_SLUG = '3d-company-profile';
const STORAGE_FOLDER = 'brochures/3d-company-profile';
const MAX_HTML_BYTES = 50 * 1024 * 1024; // 50 MB

function isHtmlFile(name = '') {
  return /\.(html|htm)$/i.test(name);
}

function sanitizeFilename(name = '3d-company-profile.html') {
  return name.toLowerCase().replace(/[^a-z0-9.\-_]+/g, '-').replace(/-+/g, '-');
}

export function Admin3DProfileTab({ showToast, logActivity, refreshSiteData }) {
  const [record, setRecord] = useState(null);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState('Eagle Groups — 3D Company Profile');
  const [isPublished, setIsPublished] = useState(false);

  const [selectedFile, setSelectedFile] = useState(null);
  const [previewHtml, setPreviewHtml] = useState('');
  const [showPreview, setShowPreview] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const [saving, setSaving] = useState(false);
  const [uploadPct, setUploadPct] = useState(0);
  const [statusMsg, setStatusMsg] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const fileInputRef = useRef(null);
  const previewWrapRef = useRef(null);
  const dragDepthRef = useRef(0);

  const loadCurrent = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('brochures')
        .select('*')
        .eq('company_slug', PROFILE_3D_SLUG)
        .order('updated_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) {
        setStatusMsg({ type: 'error', text: `${error.message}${error.code ? ` (code: ${error.code})` : ''}` });
      } else if (data) {
        setRecord(data);
        setTitle(data.title || 'Eagle Groups — 3D Company Profile');
        setIsPublished(Boolean(data.is_published));
        if (data.public_url) {
          fetch(data.public_url)
            .then((r) => (r.ok ? r.text() : ''))
            .then((html) => {
              if (html) setPreviewHtml(html);
            })
            .catch(() => {});
        }
      } else {
        setRecord(null);
        setTitle('Eagle Groups — 3D Company Profile');
        setIsPublished(false);
        setPreviewHtml('');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCurrent();
  }, []);

  const processHtmlFile = async (file) => {
    if (!file || saving) return;
    setStatusMsg(null);

    if (!isHtmlFile(file.name)) {
      setStatusMsg({
        type: 'error',
        text: 'Please upload a valid HTML presentation file (.html or .htm).',
      });
      return;
    }

    if (file.size <= 0 || file.size > MAX_HTML_BYTES) {
      setStatusMsg({
        type: 'error',
        text: `File is ${formatFileSize(file.size)}. Maximum allowed size is 50 MB.`,
      });
      return;
    }

    try {
      const htmlText = await file.text();
      setSelectedFile(file);
      setPreviewHtml(htmlText);
      setShowPreview(true);
      setStatusMsg({
        type: 'success',
        text: `Ready to preview & save: “${file.name}” (${formatFileSize(file.size)}). Click Save Changes to upload.`,
      });
    } catch {
      setStatusMsg({ type: 'error', text: 'Unable to read the selected HTML file.' });
    }
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) await processHtmlFile(file);
  };

  const handleDrop = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current = 0;
    setIsDragging(false);
    if (saving) return;
    const file = e.dataTransfer?.files?.[0];
    if (file) await processHtmlFile(file);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setStatusMsg(null);

    const cleanTitle = title.trim() || 'Eagle Groups — 3D Company Profile';
    if (!record && !selectedFile) {
      setStatusMsg({
        type: 'error',
        text: 'Please select an HTML (.html / .htm) 3D presentation file first.',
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
        const { data: sessionData } = await supabase.auth.getSession();
        const accessToken = sessionData?.session?.access_token;
        if (!accessToken) {
          throw new Error('Your admin session has expired. Please sign in again.');
        }

        const destPath = `${STORAGE_FOLDER}/${Date.now()}-${sanitizeFilename(selectedFile.name)}`;
        const task = uploadFileToStorage({
          file: selectedFile,
          bucket: 'site-media',
          filePath: destPath,
          contentType: 'text/html',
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
        company_slug: PROFILE_3D_SLUG,
        category: 'Presentation',
        description: 'Interactive HTML 3D Company Profile presentation.',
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
        if (newlyUploadedPath) {
          await supabase.storage.from('site-media').remove([newlyUploadedPath]).catch(() => {});
        }
        throw new Error(`${dbError.message}${dbError.code ? ` (code: ${dbError.code})` : ''}`);
      }

      if (newlyUploadedPath && oldPath && oldPath !== newlyUploadedPath) {
        await supabase.storage.from('site-media').remove([oldPath]).catch(() => {});
      }

      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setRecord(saved);
      setUploadPct(100);

      await logActivity?.(
        record?.id ? 'Updated 3D Company Profile' : 'Uploaded 3D Company Profile',
        'brochures',
        saved?.id || '',
        cleanTitle
      );
      await refreshSiteData?.();

      const msg = isPublished
        ? '3D Company Profile saved and published to /3d-company-profile.'
        : '3D Company Profile saved as unpublished draft.';
      setStatusMsg({ type: 'success', text: msg });
      showToast?.('success', msg);
    } catch (err) {
      const msg = err?.message || 'Unable to save 3D Company Profile.';
      const withHint =
        /mime|content type|unsupported|invalid|brochures_company_slug_check|brochures_file_path_check|23514/i.test(msg)
          ? `${msg} — Run supabase/migrations/014_3d_company_profile_html.sql once in Supabase SQL Editor.`
          : msg;
      setStatusMsg({ type: 'error', text: withHint });
      showToast?.('error', withHint);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setConfirmDelete(false);
    if (!record) return;
    setSaving(true);
    try {
      const { error } = await supabase.from('brochures').delete().eq('id', record.id);
      if (error) throw new Error(error.message);
      if (record.file_path) {
        await supabase.storage.from('site-media').remove([record.file_path]).catch(() => {});
      }
      await logActivity?.('Deleted 3D Company Profile', 'brochures', record.id, record.title);
      await refreshSiteData?.();
      setRecord(null);
      setSelectedFile(null);
      setPreviewHtml('');
      setShowPreview(false);
      setIsPublished(false);
      setStatusMsg({ type: 'success', text: '3D Company Profile presentation deleted.' });
      showToast?.('success', '3D Company Profile deleted.');
    } catch (err) {
      setStatusMsg({ type: 'error', text: err?.message || 'Delete failed.' });
    } finally {
      setSaving(false);
    }
  };

  const toggleFullscreen = async () => {
    const el = previewWrapRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      await document.exitFullscreen().catch(() => {});
      setFullscreen(false);
    } else if (el.requestFullscreen) {
      await el.requestFullscreen().catch(() => {});
      setFullscreen(true);
    }
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSave}
        className="rounded-2xl border border-line-subtle bg-white p-6 shadow-sm sm:p-7"
      >
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-navy-900 text-gold-400">
              <Box className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-xl font-bold text-navy-900">
                3D Company Profile
              </h2>
              <p className="mt-1 text-xs text-ink-secondary">
                Upload, preview, replace, and publish your interactive HTML 3D presentation on{' '}
                <a
                  href="/3d-company-profile"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-navy-900 underline decoration-gold-500 underline-offset-2 hover:text-gold-700"
                >
                  /3d-company-profile
                </a>
                .
              </p>
            </div>
          </div>

          {record && (
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${
                isPublished
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : 'border-slate-200 bg-slate-100 text-slate-600'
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
          <p className="mt-6 text-sm text-ink-secondary">Loading current 3D profile…</p>
        ) : (
          <div className="mt-6 space-y-5">
            <div>
              <label htmlFor="p3d-title" className="block text-sm font-semibold text-navy-900">
                Presentation Title
              </label>
              <input
                id="p3d-title"
                type="text"
                required
                maxLength={180}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-navy-900 focus:border-navy-900 focus:outline-none focus:ring-2 focus:ring-gold-500/35"
              />
            </div>

            {/* Drag & Drop HTML Presentation Upload */}
            <div>
              <input
                ref={fileInputRef}
                id="p3d-html-input"
                type="file"
                accept=".html,.htm,text/html"
                onChange={handleFileChange}
                className="sr-only"
                disabled={saving}
              />

              <div
                onDragEnter={(e) => {
                  e.preventDefault();
                  dragDepthRef.current += 1;
                  setIsDragging(true);
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.dataTransfer.dropEffect = 'copy';
                }}
                onDragLeave={(e) => {
                  e.preventDefault();
                  dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
                  if (dragDepthRef.current === 0) setIsDragging(false);
                }}
                onDrop={handleDrop}
                className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-8 text-center transition-all ${
                  isDragging
                    ? 'border-gold-500 bg-amber-50/90 ring-4 ring-gold-500/15'
                    : 'border-slate-300 bg-surface-muted hover:border-gold-500/70'
                }`}
              >
                <span
                  className={`flex h-12 w-12 items-center justify-center rounded-2xl ${
                    isDragging ? 'bg-gold-500 text-navy-950' : 'bg-navy-900/10 text-navy-900'
                  }`}
                >
                  <CloudUpload className="h-6 w-6" />
                </span>
                <p className="mt-3 font-display text-base font-bold text-navy-900">
                  {isDragging ? 'Drop your HTML presentation here' : 'Upload or Replace 3D HTML Presentation'}
                </p>
                <p className="mt-1 text-xs text-ink-secondary">
                  {selectedFile
                    ? `Selected: ${selectedFile.name} (${formatFileSize(selectedFile.size)})`
                    : record
                      ? `Current: ${record.original_file_name || '3d-profile.html'} (${formatFileSize(record.file_size_bytes)}) · Updated ${formatDisplayDate(record.updated_at || record.created_at)}`
                      : 'Supports self-contained .html / .htm 3D presentations (max 50 MB)'}
                </p>

                <label
                  htmlFor="p3d-html-input"
                  className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-lg bg-navy-900 px-5 py-2.5 text-xs font-bold text-white hover:bg-gold-500 hover:text-navy-950"
                >
                  {record ? <RefreshCw className="h-3.5 w-3.5" /> : <Upload className="h-3.5 w-3.5" />}
                  {record ? 'Replace HTML File' : 'Choose HTML File'}
                </label>
              </div>

              <p className="mt-1.5 text-[0.7rem] text-ink-secondary">
                Rendered inside a strictly sandboxed iframe (<code>allow-scripts</code>, isolated
                from admin sessions). Run{' '}
                <code>supabase/migrations/014_3d_company_profile_html.sql</code> once in Supabase
                SQL Editor to permit <code>text/html</code> uploads.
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

            {/* Publish / Unpublish */}
            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5">
              <div>
                <p className="text-sm font-semibold text-navy-900">Publish on Public Website</p>
                <p className="text-xs text-ink-secondary">
                  Only published presentations are visible on <code>/3d-company-profile</code>.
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
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-lg bg-navy-900 px-6 py-2.5 text-sm font-bold text-white hover:bg-gold-500 hover:text-navy-950 disabled:opacity-60"
              >
                <Save className="h-4 w-4" />
                {saving ? 'Saving…' : 'Save Changes'}
              </button>

              {previewHtml && (
                <button
                  type="button"
                  onClick={() => setShowPreview((v) => !v)}
                  className="inline-flex items-center gap-2 rounded-lg border border-navy-900/20 bg-white px-5 py-2.5 text-sm font-semibold text-navy-900 hover:border-gold-500 hover:bg-gold-500/10"
                >
                  <Eye className="h-4 w-4 text-gold-700" />
                  {showPreview ? 'Hide Preview' : 'Preview Presentation'}
                </button>
              )}

              {record && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-white px-5 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60"
                >
                  <Trash2 className="h-4 w-4" />
                  Delete
                </button>
              )}

              {record?.public_url && (
                <a
                  href={record.public_url}
                  download={record.original_file_name || 'Eagle-Groups-3D-Company-Profile.html'}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-navy-900 hover:border-gold-500"
                >
                  <Download className="h-4 w-4 text-gold-700" />
                  Download HTML
                </a>
              )}

              {record?.is_published && (
                <a
                  href="/3d-company-profile"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-navy-900 hover:border-gold-500"
                >
                  <ExternalLink className="h-4 w-4 text-gold-700" />
                  View Live Page
                </a>
              )}
            </div>
          </div>
        )}
      </form>

      {/* Sandboxed Live Preview */}
      {showPreview && previewHtml && (
        <div
          ref={previewWrapRef}
          className="overflow-hidden rounded-2xl border border-line-subtle bg-navy-950 shadow-lg"
        >
          <div className="flex items-center justify-between border-b border-white/10 bg-navy-900 px-5 py-3 text-white">
            <span className="text-xs font-bold uppercase tracking-[0.18em] text-gold-400">
              Sandboxed Preview — {selectedFile?.name || record?.original_file_name || '3D Profile'}
            </span>
            <button
              type="button"
              onClick={toggleFullscreen}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 px-3 py-1.5 text-xs font-semibold text-white hover:border-gold-400"
            >
              {fullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
              {fullscreen ? 'Exit' : 'Fullscreen'}
            </button>
          </div>
          <iframe
            title="3D Company Profile preview"
            srcDoc={previewHtml}
            sandbox="allow-scripts allow-downloads allow-popups"
            className={`w-full border-0 bg-white ${fullscreen ? 'h-[calc(100vh-48px)]' : 'h-[600px]'}`}
          />
        </div>
      )}

      <ConfirmDialog
        open={confirmDelete}
        title="Delete 3D Company Profile?"
        message="This permanently removes the uploaded HTML presentation from Storage and the public page."
        confirmLabel="Delete"
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(false)}
      />
    </div>
  );
}
