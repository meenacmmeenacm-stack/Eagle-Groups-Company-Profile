import { useMemo, useState } from 'react';
import { Copy, FileText, Film, Image as ImageIcon, Pencil, Search, Trash2, Upload, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import {
  formatFileSize,
  MAX_BROCHURE_PDF_BYTES,
  MAX_BROCHURE_PDF_LABEL,
  MAX_IMAGE_BYTES,
  MAX_IMAGE_MB,
  MAX_OTHER_PDF_BYTES,
  MAX_OTHER_PDF_MB,
  MAX_VIDEO_BYTES,
  MAX_VIDEO_MB,
  SITE_MEDIA_BUCKET,
} from '../../lib/uploadLimits';
import { ConfirmDialog } from './ConfirmDialog';

const BUCKET = SITE_MEDIA_BUCKET;
const FOLDERS = ['general', 'companies', 'banners', 'brochures', 'videos'];
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf', 'video/mp4', 'video/webm'];

function formatBytes(bytes = 0) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function AdminMediaTab({
  mediaItems,
  homeContent,
  userId,
  onRefresh,
  onAssignEnterpriseMedia,
  onUpdateMediaMeta,
  onNotify,
}) {
  const [uploading, setUploading] = useState(false);
  const [folder, setFolder] = useState('general');
  const [folderFilter, setFolderFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [editItem, setEditItem] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [busy, setBusy] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return mediaItems.filter((m) => {
      if (folderFilter !== 'all' && (m.folder || 'general') !== folderFilter) return false;
      if (!q) return true;
      return (
        m.title?.toLowerCase().includes(q) ||
        m.alt_text?.toLowerCase().includes(q) ||
        m.mime_type?.toLowerCase().includes(q)
      );
    });
  }, [mediaItems, folderFilter, search]);

  const handleUpload = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      onNotify('error', 'Allowed formats: JPG, PNG, WebP, PDF, MP4, and WebM.');
      return;
    }
    const isImage = file.type.startsWith('image/');
    const isVideo = file.type.startsWith('video/');
    const isPdf = file.type === 'application/pdf';
    if (isImage && file.size > MAX_IMAGE_BYTES) {
      onNotify('error', `Images must be ${MAX_IMAGE_MB} MB or smaller (selected: ${formatFileSize(file.size)}).`);
      return;
    }
    if (isVideo && file.size > MAX_VIDEO_BYTES) {
      onNotify('error', `Videos must be ${MAX_VIDEO_MB} MB or smaller (selected: ${formatFileSize(file.size)}).`);
      return;
    }
    if (isPdf) {
      const pdfLimit = folder === 'brochures' ? MAX_BROCHURE_PDF_BYTES : MAX_OTHER_PDF_BYTES;
      const pdfLabel = folder === 'brochures' ? MAX_BROCHURE_PDF_LABEL : `${MAX_OTHER_PDF_MB} MB`;
      if (file.size > pdfLimit) {
        onNotify('error', `PDF files in /${folder} must be ${pdfLabel} or smaller (selected: ${formatFileSize(file.size)}).`);
        return;
      }
    }

    setUploading(true);
    try {
      const ext = file.name.split('.').pop()?.toLowerCase() || 'bin';
      const safeName = file.name
        .replace(/\.[^.]+$/, '')
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-')
        .slice(0, 40);
      const filePath = `${folder}/${Date.now()}-${safeName || 'asset'}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from(BUCKET)
        .upload(filePath, file, { cacheControl: '3600', upsert: false, contentType: file.type });
      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage.from(BUCKET).getPublicUrl(filePath);
      const { error: dbError } = await supabase.from('media_library').insert([
        {
          title: file.name,
          file_path: filePath,
          bucket: BUCKET,
          public_url: urlData?.publicUrl,
          mime_type: file.type,
          size_bytes: file.size,
          folder,
          usage_slot: folder,
          alt_text: '',
          uploaded_by: userId || null,
        },
      ]);
      if (dbError) throw dbError;
      await onRefresh();
      onNotify('success', `Uploaded ${file.name} to /${folder}.`);
    } catch (error) {
      onNotify('error', `Upload failed: ${error.message}`);
    } finally {
      setUploading(false);
    }
  };

  const handleSaveMeta = async (e) => {
    e.preventDefault();
    if (!editItem) return;
    setBusy(true);
    try {
      await onUpdateMediaMeta(editItem.id, {
        title: editItem.title.trim(),
        alt_text: editItem.alt_text.trim(),
        folder: editItem.folder || 'general',
      });
      setEditItem(null);
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await supabase.storage.from(deleteTarget.bucket || BUCKET).remove([deleteTarget.file_path]);
      const { error } = await supabase.from('media_library').delete().eq('id', deleteTarget.id);
      if (error) throw error;
      setDeleteTarget(null);
      await onRefresh();
      onNotify('success', 'Media deleted.');
    } catch (error) {
      onNotify('error', `Delete failed: ${error.message}`);
    } finally {
      setBusy(false);
    }
  };

  const copyUrl = async (url) => {
    try {
      await navigator.clipboard.writeText(url);
      onNotify('success', 'URL copied.');
    } catch {
      onNotify('error', 'Could not copy URL.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Upload & Filters */}
      <section className="rounded-2xl border border-line-subtle bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-end">
            <div>
              <label className="block text-xs font-semibold text-navy-900">Upload to folder</label>
              <select
                value={folder}
                onChange={(e) => setFolder(e.target.value)}
                className="mt-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-navy-900"
              >
                {FOLDERS.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>
            <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-md bg-navy-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-gold-500 hover:text-navy-950">
              <Upload className="h-4 w-4" />
              {uploading ? 'Uploading…' : 'Upload Image / PDF / Video'}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,application/pdf,video/mp4,video/webm"
                className="sr-only"
                disabled={uploading}
                onChange={handleUpload}
              />
            </label>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search image gallery..."
                className="rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm"
              />
            </div>
            <select
              value={folderFilter}
              onChange={(e) => setFolderFilter(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="all">All folders</option>
              {FOLDERS.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>
        </div>
        <p className="mt-3 text-xs text-ink-secondary">
          Supports JPG/PNG/WebP (max {MAX_IMAGE_MB} MB), MP4/WebM video (max {MAX_VIDEO_MB} MB), brochure PDFs in <code className="font-mono">/brochures</code> (max {MAX_BROCHURE_PDF_LABEL}), and other PDFs (max {MAX_OTHER_PDF_MB} MB). Eagle Enterprises
          hero video: <span className="font-mono text-navy-900">{homeContent.enterprises_video_url}</span>
        </p>
      </section>

      {/* Media Grid */}
      <section className="rounded-2xl border border-line-subtle bg-white p-6 shadow-sm">
        <h2 className="font-display text-base font-bold text-navy-900">
          Image Gallery ({filtered.length})
        </h2>
        {filtered.length === 0 ? (
          <p className="mt-4 rounded-xl bg-surface-muted p-10 text-center text-sm text-ink-secondary">
            No images or media files found in this folder.
          </p>
        ) : (
          <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((asset) => {
              const isVideo = asset.mime_type?.startsWith('video/');
              const isPdf = asset.mime_type === 'application/pdf';
              return (
                <article
                  key={asset.id}
                  className="flex flex-col overflow-hidden rounded-xl border border-line-subtle bg-surface-muted"
                >
                  <div className="relative flex aspect-[16/10] items-center justify-center bg-navy-900">
                    {isVideo ? (
                      <video src={asset.public_url} controls muted className="h-full w-full object-cover" />
                    ) : isPdf ? (
                      <a
                        href={asset.public_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex flex-col items-center gap-2 text-gold-300"
                      >
                        <FileText className="h-10 w-10" />
                        <span className="text-xs font-semibold">Open PDF</span>
                      </a>
                    ) : (
                      <img
                        src={asset.public_url}
                        alt={asset.alt_text || asset.title}
                        className="h-full w-full object-cover"
                      />
                    )}
                    <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-navy-950/85 px-2.5 py-0.5 text-[0.65rem] font-semibold text-gold-300">
                      {isVideo ? <Film className="h-3 w-3" /> : isPdf ? <FileText className="h-3 w-3" /> : <ImageIcon className="h-3 w-3" />}
                      {asset.folder || 'general'}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col p-4">
                    <p className="truncate text-sm font-semibold text-navy-900">{asset.title}</p>
                    <p className="mt-0.5 text-[0.7rem] text-ink-secondary">{formatBytes(asset.size_bytes)}</p>
                    {asset.alt_text && (
                      <p className="mt-1 line-clamp-1 text-[0.7rem] text-ink-secondary">Alt: {asset.alt_text}</p>
                    )}

                    <div className="mt-3 flex flex-wrap gap-1.5 border-t border-line-subtle pt-3">
                      <button type="button" onClick={() => copyUrl(asset.public_url)} className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2 py-1 text-[0.7rem] font-semibold">
                        <Copy className="h-3 w-3" /> Copy URL
                      </button>
                      <button type="button" onClick={() => setEditItem({ ...asset })} className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2 py-1 text-[0.7rem] font-semibold">
                        <Pencil className="h-3 w-3" /> Edit
                      </button>
                      {asset.mime_type === 'video/mp4' && (
                        <button type="button" onClick={() => onAssignEnterpriseMedia({ enterprises_video_url: asset.public_url })} className="rounded border border-gold-500/50 bg-gold-500/10 px-2 py-1 text-[0.7rem] font-semibold">
                          Set Hero MP4
                        </button>
                      )}
                      {asset.mime_type === 'image/jpeg' || asset.mime_type === 'image/png' || asset.mime_type === 'image/webp' ? (
                        <button type="button" onClick={() => onAssignEnterpriseMedia({ enterprises_poster_url: asset.public_url })} className="rounded border border-gold-500/50 bg-gold-500/10 px-2 py-1 text-[0.7rem] font-semibold">
                          Set Poster
                        </button>
                      ) : null}
                      <button type="button" onClick={() => setDeleteTarget(asset)} className="ml-auto inline-flex h-7 w-7 items-center justify-center rounded border border-red-200 bg-white text-red-600 hover:bg-red-50">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {editItem && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/70 p-4 backdrop-blur-sm">
          <form onSubmit={handleSaveMeta} className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-navy-900">Rename &amp; Edit Media</h3>
              <button type="button" onClick={() => setEditItem(null)} className="rounded p-1"><X className="h-5 w-5" /></button>
            </div>
            <div className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-navy-900">File Name / Title</label>
                <input type="text" required value={editItem.title} onChange={(e) => setEditItem({ ...editItem, title: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-navy-900">Folder</label>
                <select value={editItem.folder || 'general'} onChange={(e) => setEditItem({ ...editItem, folder: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
                  {FOLDERS.map((f) => <option key={f} value={f}>{f}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-navy-900">Alt Text / Description</label>
                <input type="text" value={editItem.alt_text || ''} onChange={(e) => setEditItem({ ...editItem, alt_text: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setEditItem(null)} className="rounded border border-slate-300 px-4 py-2 text-sm font-semibold">Cancel</button>
              <button type="submit" disabled={busy} className="rounded bg-navy-900 px-4 py-2 text-sm font-semibold text-white">Save</button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete media file?"
        description={deleteTarget ? `Delete “${deleteTarget.title}” from Storage?` : ''}
        confirmLabel="Delete"
        busy={busy}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
