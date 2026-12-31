import { useRef, useState } from 'react';
import {
  CheckCircle2,
  CloudUpload,
  Code2,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Home,
  Image as ImageIcon,
  Plus,
  RefreshCw,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { siteContent } from '../../data/siteContent';
import { supabase, supabasePublishableKey, supabaseUrl } from '../../lib/supabase';
import {
  formatDisplayDate,
  formatFileSize,
  getFileExtension,
  isHtmlFileName,
  MAX_BROCHURE_PDF_LABEL,
  MAX_IMAGE_MB,
  RESUMABLE_UPLOAD_THRESHOLD_BYTES,
  SITE_MEDIA_BUCKET,
  validateBrochureFile,
  validateImageAssetFile,
} from '../../lib/uploadLimits';
import { uploadFileToStorage } from '../../lib/resumableUpload';
import { inspectPdfFile } from '../../lib/pdfThumbnail';
import { ConfirmDialog } from './ConfirmDialog';
import { CompanyProfileViewerModal } from '../CompanyProfileViewerModal';
import { HtmlBrochureViewerModal } from '../HtmlBrochureViewerModal';

const CATEGORIES = ['Company Profile', 'Brochure', 'Presentation'];

const COMPANY_LABELS = {
  'eagle-groups': 'Eagle Groups (Main)',
  ...Object.fromEntries(siteContent.companies.map((company) => [company.slug, company.name])),
};

function sanitizeBaseName(name = 'brochure') {
  return (
    name
      .toLowerCase()
      .replace(/\.(pdf|html|htm)$/i, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'brochure'
  );
}

function readableFilename(title = 'Eagle-Groups-Company-Profile', sourceName = '') {
  const ext = isHtmlFileName(sourceName) ? (getFileExtension(sourceName) || 'html') : 'pdf';
  const slug = title.replace(/[^a-z0-9]+/gi, '-').replace(/^-+|-+$/g, '');
  return `${slug || 'Eagle-Groups-Company-Profile'}.${ext}`;
}

export function AdminBrochuresTab({
  brochures,
  onSaveBrochure,
  onBrochureSaved,
  onToggleBrochure,
  onDeleteBrochure,
  onRefresh,
  onNotify,
}) {
  const [editing, setEditing] = useState(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Company Profile');
  const [companySlug, setCompanySlug] = useState('eagle-groups');
  const [sortOrder, setSortOrder] = useState(0);
  const [isPublished, setIsPublished] = useState(true);
  const [showOnHomepage, setShowOnHomepage] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);

  const [pdfFile, setPdfFile] = useState(null);
  const [pdfPreviewUrl, setPdfPreviewUrl] = useState('');
  const [selectedFileMeta, setSelectedFileMeta] = useState(null); // { kind: 'pdf'|'html', ext, mimeType }
  const [selectedHtmlText, setSelectedHtmlText] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [detectedPages, setDetectedPages] = useState(0);
  const [coverBlob, setCoverBlob] = useState(null);
  const [coverPreviewUrl, setCoverPreviewUrl] = useState('');
  const [coverIsAuto, setCoverIsAuto] = useState(false);

  const [saving, setSaving] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [bytesProgress, setBytesProgress] = useState({ loaded: 0, total: 0 });
  const [progressLabel, setProgressLabel] = useState('');
  const [status, setStatus] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [busy, setBusy] = useState(false);
  const [previewDoc, setPreviewDoc] = useState(null);
  const [previewHtmlDoc, setPreviewHtmlDoc] = useState(null);

  const activeUploadRef = useRef(null);
  const formRef = useRef(null);
  const pdfInputRef = useRef(null);
  const dragDepthRef = useRef(0);

  const revokePreview = (url) => {
    if (url && url.startsWith('blob:')) URL.revokeObjectURL(url);
  };

  const resetForm = () => {
    revokePreview(coverPreviewUrl);
    revokePreview(pdfPreviewUrl);
    setEditing(null);
    setTitle('');
    setDescription('');
    setCategory('Company Profile');
    setCompanySlug('eagle-groups');
    setSortOrder(0);
    setIsPublished(true);
    setShowOnHomepage(true);
    setIsFeatured(false);
    setPdfFile(null);
    setPdfPreviewUrl('');
    setSelectedFileMeta(null);
    setSelectedHtmlText(null);
    setIsDragging(false);
    dragDepthRef.current = 0;
    setDetectedPages(0);
    setCoverBlob(null);
    setCoverPreviewUrl('');
    setCoverIsAuto(false);
    setUploadProgress(0);
    setBytesProgress({ loaded: 0, total: 0 });
    setProgressLabel('');
  };

  const startEdit = (item) => {
    revokePreview(coverPreviewUrl);
    revokePreview(pdfPreviewUrl);
    setEditing(item);
    setTitle(item.title || '');
    setDescription(item.description || '');
    setCategory(CATEGORIES.includes(item.category) ? item.category : 'Brochure');
    setCompanySlug(item.company_slug || 'eagle-groups');
    setSortOrder(Number(item.sort_order) || 0);
    setIsPublished(item.is_published !== false);
    setShowOnHomepage(item.show_on_homepage !== false);
    setIsFeatured(Boolean(item.is_featured));
    setPdfFile(null);
    setPdfPreviewUrl('');
    setSelectedFileMeta(null);
    setSelectedHtmlText(null);
    setIsDragging(false);
    dragDepthRef.current = 0;
    setDetectedPages(Number(item.page_count) || 0);
    setCoverBlob(null);
    setCoverPreviewUrl(item.cover_image_url || '');
    setCoverIsAuto(false);
    setStatus(null);
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const showError = (message) => {
    setStatus({ type: 'error', message });
    onNotify?.('error', message);
  };

  const processSelectedPdf = async (file) => {
    if (!file || saving) return;
    setStatus(null);

    try {
      const meta = await validateBrochureFile(file);
      revokePreview(pdfPreviewUrl);
      setPdfFile(file);
      setSelectedFileMeta(meta);
      setPdfPreviewUrl(URL.createObjectURL(file));

      if (!title.trim()) {
        setTitle(file.name.replace(/\.(pdf|html|htm)$/i, '').replace(/[-_]+/g, ' ').trim());
      }

      if (meta.kind === 'html') {
        setDetectedPages(0);
        try {
          const htmlContent = await file.text();
          setSelectedHtmlText(htmlContent);
        } catch {
          setSelectedHtmlText(null);
        }
        if (coverIsAuto) {
          revokePreview(coverPreviewUrl);
          setCoverBlob(null);
          setCoverPreviewUrl(editing?.cover_image_url || '');
          setCoverIsAuto(false);
        }
        return;
      }

      setSelectedHtmlText(null);
      // Extract page count and auto-generate page-1 cover thumbnail for PDFs
      try {
        const { pageCount, thumbnailBlob } = await inspectPdfFile(file);
        setDetectedPages(pageCount);
        if (!coverBlob || coverIsAuto) {
          revokePreview(coverPreviewUrl);
          setCoverBlob(thumbnailBlob);
          setCoverPreviewUrl(URL.createObjectURL(thumbnailBlob));
          setCoverIsAuto(true);
        }
      } catch (inspectErr) {
        console.warn('[PDF Inspect Warning]', inspectErr);
      }
    } catch (error) {
      showError(error.message || 'Invalid brochure file. Please select a PDF, .html, or .htm file under 50 MB.');
    }
  };

  const handleSelectPdf = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    await processSelectedPdf(file);
  };

  const handleRemoveSelectedPdf = () => {
    if (saving) return;
    revokePreview(pdfPreviewUrl);
    setPdfFile(null);
    setPdfPreviewUrl('');
    setSelectedFileMeta(null);
    setSelectedHtmlText(null);
    setDetectedPages(editing ? Number(editing.page_count) || 0 : 0);
    if (coverIsAuto) {
      revokePreview(coverPreviewUrl);
      setCoverBlob(null);
      setCoverPreviewUrl(editing?.cover_image_url || '');
      setCoverIsAuto(false);
    }
    if (pdfInputRef.current) pdfInputRef.current.value = '';
    setStatus(null);
  };

  const handleDragEnter = (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (saving) return;
    dragDepthRef.current += 1;
    setIsDragging(true);
  };

  const handleDragOver = (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (saving) {
      event.dataTransfer.dropEffect = 'none';
      return;
    }
    event.dataTransfer.dropEffect = 'copy';
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (event) => {
    event.preventDefault();
    event.stopPropagation();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) setIsDragging(false);
  };

  const handleDropPdf = async (event) => {
    event.preventDefault();
    event.stopPropagation();
    dragDepthRef.current = 0;
    setIsDragging(false);
    if (saving) return;

    const files = event.dataTransfer?.files;
    if (!files || files.length === 0) return;
    await processSelectedPdf(files[0]);
  };

  const handlePreviewSelectedPdf = () => {
    if (pdfFile && pdfPreviewUrl) {
      if (selectedFileMeta?.kind === 'html') {
        setPreviewHtmlDoc({
          id: 'local-html-preview',
          title: title.trim() || pdfFile.name.replace(/\.(html|htm)$/i, ''),
          category,
          public_url: '',
          localHtmlText: selectedHtmlText ?? '',
          file_size_bytes: pdfFile.size,
        });
        return;
      }
      setPreviewDoc({
        id: 'local-preview',
        title: title.trim() || pdfFile.name.replace(/\.pdf$/i, ''),
        category,
        public_url: pdfPreviewUrl,
        file_size_bytes: pdfFile.size,
        page_count: detectedPages,
      });
    } else if (editing?.public_url) {
      if (isHtmlFileName(editing.file_path || editing.original_file_name || editing.public_url)) {
        setPreviewHtmlDoc(editing);
      } else {
        setPreviewDoc(editing);
      }
    }
  };

  const handleSelectCustomCover = (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      validateImageAssetFile(file, 'Cover image');
      revokePreview(coverPreviewUrl);
      setCoverBlob(file);
      setCoverPreviewUrl(URL.createObjectURL(file));
      setCoverIsAuto(false);
      setStatus(null);
    } catch (error) {
      showError(error.message || 'Invalid cover image.');
    }
  };

  const handleCancelUpload = () => {
    activeUploadRef.current?.abort();
    activeUploadRef.current = null;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (saving) return;
    setStatus(null);

    const brochureTitle = title.trim();
    if (!brochureTitle) {
      showError('Enter a document title before saving.');
      return;
    }
    if (!editing && !pdfFile) {
      showError('Please select a PDF, .html, or .htm file to upload.');
      return;
    }

    const uploadedPaths = [];
    const obsoletePaths = [];

    try {
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();
      if (sessionError || !session?.access_token) {
        throw new Error('Your admin session has expired. Please sign in again and retry.');
      }
      const { data: role, error: roleError } = await supabase.rpc('get_my_admin_role');
      if (roleError || !['super_admin', 'admin', 'content_manager'].includes(role)) {
        throw new Error('Your account does not have permission to manage Company Profile PDFs.');
      }

      setSaving(true);
      setUploadProgress(2);

      const timestamp = Date.now();
      let filePath = editing?.file_path || '';
      let publicUrl = editing?.public_url || '';
      let fileSizeBytes = editing?.file_size_bytes || 0;
      let originalFileName = editing?.original_file_name || readableFilename(brochureTitle);
      let pageCount = detectedPages || Number(editing?.page_count) || 0;

      if (pdfFile) {
        const meta = selectedFileMeta || (await validateBrochureFile(pdfFile));
        const isHtmlUpload = meta.kind === 'html';
        setProgressLabel(isHtmlUpload ? 'Uploading HTML brochure…' : 'Uploading PDF…');
        setBytesProgress({ loaded: 0, total: pdfFile.size });
        const dest = `brochures/${companySlug}/${timestamp}-${sanitizeBaseName(pdfFile.name)}.${meta.ext}`;
        const controller = uploadFileToStorage({
          file: pdfFile,
          bucket: SITE_MEDIA_BUCKET,
          filePath: dest,
          contentType: meta.mimeType,
          supabaseUrl,
          publishableKey: supabasePublishableKey,
          accessToken: session.access_token,
          onProgress: (pct, loaded, total) => {
            setUploadProgress(pct);
            setBytesProgress({ loaded, total });
          },
        });
        activeUploadRef.current = controller;
        await controller.promise;
        activeUploadRef.current = null;

        uploadedPaths.push(dest);
        if (editing?.file_path && editing.file_path !== dest) obsoletePaths.push(editing.file_path);
        const { data: urlData } = supabase.storage.from(SITE_MEDIA_BUCKET).getPublicUrl(dest);
        filePath = dest;
        publicUrl = urlData?.publicUrl || '';
        fileSizeBytes = pdfFile.size;
        originalFileName = pdfFile.name;
        if (isHtmlUpload) pageCount = 0;
      }

      let coverImagePath = editing?.cover_image_path || '';
      let coverImageUrl = editing?.cover_image_url || '';
      if (coverBlob) {
        setProgressLabel('Uploading cover thumbnail…');
        const ext = coverIsAuto
          ? 'jpg'
          : coverBlob.type === 'image/png'
            ? 'png'
            : coverBlob.type === 'image/webp'
              ? 'webp'
              : 'jpg';
        const mime = coverIsAuto ? 'image/jpeg' : coverBlob.type || 'image/jpeg';
        const coverDest = `brochures/${companySlug}/${timestamp}-cover.${ext}`;
        const coverController = uploadFileToStorage({
          file: coverBlob,
          bucket: SITE_MEDIA_BUCKET,
          filePath: coverDest,
          contentType: mime,
          supabaseUrl,
          publishableKey: supabasePublishableKey,
          accessToken: session.access_token,
          onProgress: (pct) => setUploadProgress(Math.max(88, Math.min(95, pct))),
        });
        activeUploadRef.current = coverController;
        await coverController.promise;
        activeUploadRef.current = null;

        uploadedPaths.push(coverDest);
        if (editing?.cover_image_path && editing.cover_image_path !== coverDest) {
          obsoletePaths.push(editing.cover_image_path);
        }
        const { data: coverData } = supabase.storage
          .from(SITE_MEDIA_BUCKET)
          .getPublicUrl(coverDest);
        coverImagePath = coverDest;
        coverImageUrl = coverData?.publicUrl || '';
      }

      setProgressLabel('Saving record…');
      setUploadProgress(96);

      const safeCompanySlug = Object.prototype.hasOwnProperty.call(COMPANY_LABELS, companySlug)
        ? companySlug
        : 'eagle-groups';
      if (!Object.prototype.hasOwnProperty.call(COMPANY_LABELS, companySlug)) {
        showError('Please select a valid Eagle Groups company before saving.');
        setSaving(false);
        return;
      }

      const payload = {
        title: brochureTitle,
        description: description.trim(),
        category,
        company_slug: safeCompanySlug,
        file_path: filePath,
        public_url: publicUrl,
        file_size_bytes: fileSizeBytes,
        original_file_name: originalFileName,
        cover_image_path: coverImagePath,
        cover_image_url: coverImageUrl,
        page_count: pageCount,
        sort_order: Number(sortOrder) || 0,
        is_published: isPublished,
        show_on_homepage: showOnHomepage,
        is_featured: isFeatured,
      };

      const result = await onSaveBrochure(payload, editing?.id || null);
      const isOk = result && (typeof result === 'object' ? result.ok !== false : Boolean(result));
      if (!isOk) {
        const dbErr = result && typeof result === 'object' ? result.error : null;
        console.error('[Brochure DB Save Error]', { payloadKeys: Object.keys(payload), error: dbErr });
        const detail = dbErr
          ? [
              dbErr.message,
              dbErr.code ? `Code: ${dbErr.code}` : '',
              dbErr.details ? `Details: ${dbErr.details}` : '',
              dbErr.hint ? `Hint: ${dbErr.hint}` : '',
            ]
              .filter(Boolean)
              .join(' | ')
          : 'The PDF uploaded, but its record could not be saved.';
        throw new Error(detail);
      }

      if (obsoletePaths.length > 0) {
        const { error: rmErr } = await supabase.storage.from(SITE_MEDIA_BUCKET).remove(obsoletePaths);
        if (rmErr) console.warn('[Brochure Old File Cleanup]', rmErr);
      }

      if (result?.data && !editing) onBrochureSaved?.(result.data);
      await onRefresh?.();

      setUploadProgress(100);
      const msg = editing
        ? `“${brochureTitle}” updated successfully.`
        : `“${brochureTitle}” (${formatFileSize(fileSizeBytes)}) uploaded successfully.`;
      resetForm();
      setStatus({ type: 'success', message: msg });
    } catch (error) {
      activeUploadRef.current = null;
      if (uploadedPaths.length > 0) {
        const { error: cleanupError } = await supabase.storage
          .from(SITE_MEDIA_BUCKET)
          .remove(uploadedPaths);
        if (cleanupError) {
          console.error('[Brochure Orphan Cleanup Error]', { paths: uploadedPaths, error: cleanupError });
        }
      }
      showError(error.message || 'PDF upload failed.');
      setUploadProgress(0);
    } finally {
      setSaving(false);
    }
  };

  const handleSetFeatured = async (item) => {
    const res = await onSaveBrochure({ is_featured: true, show_on_homepage: true, is_published: true }, item.id);
    if (res?.ok !== false) {
      await onRefresh?.();
      onNotify?.('success', `“${item.title}” is now the featured Company Profile.`);
    }
  };

  const handleToggleHomepage = async (item) => {
    const next = !(item.show_on_homepage !== false);
    const res = await onSaveBrochure({ show_on_homepage: next }, item.id);
    if (res?.ok !== false) {
      await onRefresh?.();
      onNotify?.('success', next ? 'Shown on homepage.' : 'Hidden from homepage.');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await onDeleteBrochure(deleteTarget);
      if (editing?.id === deleteTarget.id) resetForm();
      setDeleteTarget(null);
    } finally {
      setBusy(false);
    }
  };

  const sortedBrochures = [...(brochures || [])].sort((a, b) => {
    if (Boolean(b.is_featured) !== Boolean(a.is_featured)) return b.is_featured ? 1 : -1;
    return (Number(a.sort_order) || 0) - (Number(b.sort_order) || 0);
  });

  return (
    <div className="space-y-6">
      <form
        ref={formRef}
        onSubmit={handleSubmit}
        className="space-y-5 rounded-2xl border border-line-subtle bg-white p-6 shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line-subtle pb-4">
          <div>
            <h2 className="font-display text-lg font-bold text-navy-900">
              {editing ? `Edit Document: ${editing.title}` : 'Company Profile & Brochures'}
            </h2>
            <p className="mt-1 text-xs text-ink-secondary">
              PDF, HTML (.html / .htm) · Maximum size: {MAX_BROCHURE_PDF_LABEL}. Files over 6 MB use resumable 6 MB chunked uploads.
            </p>
          </div>
          {editing && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-navy-900 hover:bg-surface-muted"
            >
              <X className="h-3.5 w-3.5" /> Cancel Edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
          <div className="md:col-span-5">
            <label htmlFor="brochure-title" className="block text-xs font-semibold text-navy-900">
              Title *
            </label>
            <input
              id="brochure-title"
              type="text"
              required
              value={title}
              maxLength={180}
              disabled={saving}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Eagle Groups Company Profile"
              className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-navy-900 disabled:opacity-60"
            />
          </div>

          <div className="md:col-span-3">
            <label htmlFor="brochure-category" className="block text-xs font-semibold text-navy-900">
              Category
            </label>
            <select
              id="brochure-category"
              value={category}
              disabled={saving}
              onChange={(e) => setCategory(e.target.value)}
              className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-navy-900 disabled:opacity-60"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <label htmlFor="brochure-company" className="block text-xs font-semibold text-navy-900">
              Company
            </label>
            <select
              id="brochure-company"
              value={companySlug}
              disabled={saving}
              onChange={(e) => setCompanySlug(e.target.value)}
              className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-navy-900 disabled:opacity-60"
            >
              <option value="eagle-groups">Eagle Groups (Main)</option>
              {siteContent.companies.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-1">
            <label htmlFor="brochure-order" className="block text-xs font-semibold text-navy-900">
              Order
            </label>
            <input
              id="brochure-order"
              type="number"
              min={0}
              value={sortOrder}
              disabled={saving}
              onChange={(e) => setSortOrder(e.target.value)}
              className="mt-1.5 block w-full rounded-lg border border-slate-300 px-2.5 py-2.5 text-sm text-navy-900 disabled:opacity-60"
            />
          </div>
        </div>

        <div>
          <label htmlFor="brochure-desc" className="block text-xs font-semibold text-navy-900">
            Description
          </label>
          <textarea
            id="brochure-desc"
            rows={2}
            maxLength={500}
            disabled={saving}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Short summary shown next to the cover mockup on the homepage..."
            className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-navy-900 disabled:opacity-60"
          />
        </div>

        {/* File & Cover Row */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Drag & Drop PDF / HTML Upload Zone */}
          <div className="lg:col-span-7">
            <p className="mb-1.5 text-xs font-bold text-navy-900">
              {editing ? 'Replace Brochure File (optional)' : 'Brochure File (PDF or HTML) *'}
            </p>

            <input
              ref={pdfInputRef}
              id="brochure-pdf-input"
              type="file"
              accept=".pdf,.html,.htm,application/pdf,text/html"
              className="sr-only"
              disabled={saving}
              onChange={handleSelectPdf}
            />

            <div
              onDragEnter={handleDragEnter}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDropPdf}
              role="region"
              aria-label="Drag and drop PDF or HTML brochure upload area"
              className={`relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-5 py-7 text-center transition-all duration-200 ${
                isDragging
                  ? 'border-gold-500 bg-amber-50/90 shadow-inner ring-4 ring-gold-500/15'
                  : 'border-slate-300 bg-surface-muted hover:border-gold-500/70 hover:bg-amber-50/30'
              } ${saving ? 'pointer-events-none opacity-75' : ''}`}
            >
              <span
                className={`flex h-12 w-12 items-center justify-center rounded-2xl transition-colors duration-200 ${
                  isDragging
                    ? 'bg-gold-500 text-navy-950'
                    : 'bg-navy-900/10 text-navy-900'
                }`}
              >
                <CloudUpload className="h-6 w-6" aria-hidden="true" />
              </span>

              <h3 className="mt-3 font-display text-base font-bold text-navy-900">
                {isDragging ? 'Drop your PDF or HTML file here' : 'Drag & Drop Your Brochure Here'}
              </h3>

              <p className="mt-1 text-xs text-ink-secondary">
                {isDragging
                  ? 'Release to validate and attach your brochure file'
                  : 'Supports PDF (.pdf) and HTML (.html / .htm) brochures'}
              </p>

              <div className="my-3 flex w-full max-w-[180px] items-center gap-2">
                <span className="h-px flex-1 bg-slate-300" aria-hidden="true" />
                <span className="text-[0.65rem] font-bold uppercase tracking-widest text-slate-400">
                  OR
                </span>
                <span className="h-px flex-1 bg-slate-300" aria-hidden="true" />
              </div>

              <label
                htmlFor="brochure-pdf-input"
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-navy-900 px-5 py-2.5 text-xs font-bold text-white shadow-sm transition-colors hover:bg-gold-500 hover:text-navy-950 focus-within:ring-2 focus-within:ring-gold-500"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                {pdfFile ? 'Replace File' : editing ? 'Replace File' : 'Choose PDF / HTML'}
              </label>

              <p className="mt-3 text-[0.72rem] font-medium text-ink-secondary">
                Maximum file size: <strong className="text-navy-900">{MAX_BROCHURE_PDF_LABEL}</strong> ·
                Supported formats: <strong className="text-navy-900">PDF, HTML, HTM</strong>
              </p>
            </div>

            {/* Selected or Existing PDF File Preview Card */}
            {pdfFile ? (
              <div className="mt-3 flex flex-col gap-3 rounded-xl border border-gold-500/40 bg-amber-50/40 p-3.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-navy-900 text-gold-400">
                    <FileText className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-navy-900">{pdfFile.name}</p>
                    <p className="mt-0.5 text-[0.7rem] text-ink-secondary">
                      {formatFileSize(pdfFile.size)}
                      {detectedPages > 0 ? ` · ${detectedPages} pages` : ''} ·{' '}
                      <span className="font-semibold text-gold-700">
                        {pdfFile.size > RESUMABLE_UPLOAD_THRESHOLD_BYTES
                          ? 'Resumable (6 MB chunks)'
                          : 'Standard upload'}
                      </span>
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handlePreviewSelectedPdf}
                    className="inline-flex items-center gap-1 rounded-lg border border-navy-900/20 bg-white px-2.5 py-1.5 text-[0.7rem] font-bold text-navy-900 hover:border-gold-500 hover:bg-gold-500/10"
                  >
                    <Eye className="h-3 w-3" aria-hidden="true" /> Preview
                  </button>
                  <label
                    htmlFor="brochure-pdf-input"
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-navy-900/20 bg-white px-2.5 py-1.5 text-[0.7rem] font-bold text-navy-900 hover:border-gold-500 hover:bg-gold-500/10"
                  >
                    <RefreshCw className="h-3 w-3" aria-hidden="true" /> Replace
                  </label>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleRemoveSelectedPdf}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-[0.7rem] font-bold text-red-700 hover:bg-red-50"
                  >
                    <X className="h-3 w-3" aria-hidden="true" /> Remove
                  </button>
                </div>
              </div>
            ) : editing ? (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs">
                <div className="flex min-w-0 items-center gap-2 text-ink-secondary">
                  <FileText className="h-4 w-4 shrink-0 text-navy-900" aria-hidden="true" />
                  <span className="truncate">
                    Current: <strong className="text-navy-900">{editing.original_file_name || readableFilename(editing.title)}</strong> (
                    {formatFileSize(editing.file_size_bytes)}
                    {editing.page_count > 0 ? ` · ${editing.page_count} pages` : ''})
                  </span>
                </div>
                {editing.public_url && (
                  <button
                    type="button"
                    onClick={handlePreviewSelectedPdf}
                    className="inline-flex items-center gap-1 text-xs font-bold text-gold-700 hover:text-navy-900"
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" /> Preview
                  </button>
                )}
              </div>
            ) : null}
          </div>

          {/* Cover Thumbnail (unchanged) */}
          <div className="flex items-start gap-4 rounded-xl border border-dashed border-slate-300 bg-surface-muted p-4 lg:col-span-5">
            {coverPreviewUrl && (
              <img
                src={coverPreviewUrl}
                alt="Cover preview"
                className="h-24 w-18 shrink-0 rounded-lg border border-slate-200 bg-white object-cover shadow-sm"
              />
            )}
            <div className="min-w-0">
              <p className="text-xs font-bold text-navy-900">
                Cover Thumbnail (auto from page 1 or custom)
              </p>
              <p className="mt-0.5 text-[0.72rem] text-ink-secondary">
                JPG, PNG, or WebP · max {MAX_IMAGE_MB} MB.
              </p>
              <label className="mt-3 inline-flex cursor-pointer items-center gap-2 rounded-lg border border-navy-900 bg-white px-3.5 py-2 text-xs font-semibold text-navy-900 hover:border-gold-500">
                <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                Upload Custom Cover
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  disabled={saving}
                  onChange={handleSelectCustomCover}
                />
              </label>
              {coverBlob && (
                <p className="mt-1.5 text-[0.72rem] font-medium text-emerald-700">
                  {coverIsAuto ? 'Auto-generated from page 1' : `Custom cover ready (${formatFileSize(coverBlob.size)})`}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Toggles */}
        <div className="flex flex-wrap items-center gap-6">
          <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-navy-900">
            <input
              type="checkbox"
              checked={isPublished}
              onChange={(e) => setIsPublished(e.target.checked)}
              className="h-4 w-4 accent-[#101e35]"
            />
            Published
          </label>

          <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-navy-900">
            <input
              type="checkbox"
              checked={showOnHomepage}
              onChange={(e) => setShowOnHomepage(e.target.checked)}
              className="h-4 w-4 accent-[#101e35]"
            />
            Show on homepage
          </label>

          <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-navy-900">
            <input
              type="checkbox"
              checked={isFeatured}
              onChange={(e) => setIsFeatured(e.target.checked)}
              className="h-4 w-4 accent-[#d0ac51]"
            />
            Featured Company Profile (hero mockup)
          </label>
        </div>

        {/* Upload Progress */}
        {saving && (
          <div className="space-y-2 rounded-xl border border-gold-500/40 bg-amber-50 p-4" role="status">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-navy-900">
              <span>
                {progressLabel}
                {bytesProgress.total > 0 && uploadProgress < 94
                  ? ` (${formatFileSize(bytesProgress.loaded)} / ${formatFileSize(bytesProgress.total)})`
                  : ''}
              </span>
              <div className="flex items-center gap-3">
                <span>{uploadProgress}%</span>
                {activeUploadRef.current && (
                  <button
                    type="button"
                    onClick={handleCancelUpload}
                    className="inline-flex items-center gap-1 rounded border border-red-200 bg-white px-2 py-0.5 text-[0.7rem] font-semibold text-red-700"
                  >
                    <X className="h-3 w-3" /> Cancel
                  </button>
                )}
              </div>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-amber-200">
              <div
                className="h-full rounded-full bg-navy-900 transition-[width] duration-200"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          </div>
        )}

        {status && !saving && (
          <div
            role="status"
            aria-live="polite"
            className={`flex items-start gap-2 rounded-xl border px-4 py-3 text-sm font-medium ${
              status.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-red-200 bg-red-50 text-red-700'
            }`}
          >
            {status.type === 'success' && <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />}
            <p>{status.message}</p>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-navy-900 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-gold-500 hover:text-navy-950 disabled:cursor-wait disabled:opacity-60"
          >
            {editing ? (
              <>
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                {saving ? 'Saving…' : 'Save Changes'}
              </>
            ) : (
              <>
                <Plus className="h-4 w-4" aria-hidden="true" />
                {saving
                  ? 'Uploading…'
                  : selectedFileMeta?.kind === 'html'
                    ? 'Upload HTML Brochure'
                    : 'Upload Brochure'}
              </>
            )}
          </button>
          <span className="text-xs font-medium text-ink-secondary">
            Maximum size: {MAX_BROCHURE_PDF_LABEL}
          </span>
        </div>
      </form>

      {/* Documents List */}
      <section className="rounded-2xl border border-line-subtle bg-white p-6 shadow-sm">
        <h3 className="font-display text-base font-bold text-navy-900">
          Uploaded Documents ({sortedBrochures.length})
        </h3>
        {sortedBrochures.length === 0 ? (
          <p className="mt-4 rounded-xl bg-surface-muted p-8 text-center text-sm text-ink-secondary">
            No PDF or HTML brochures uploaded yet.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-line-subtle">
            {sortedBrochures.map((b) => {
              const bIsHtml = isHtmlFileName(b.file_path || b.original_file_name || b.public_url);
              const bDownloadName =
                b.original_file_name || readableFilename(b.title, b.file_path || b.public_url);
              return (
              <div
                key={b.id}
                className="flex flex-col gap-3 py-4 lg:flex-row lg:items-center lg:justify-between"
              >
                <div className="flex items-start gap-3">
                  {b.cover_image_url ? (
                    <img
                      src={b.cover_image_url}
                      alt={`${b.title} cover`}
                      className="h-16 w-12 shrink-0 rounded-md border border-slate-200 object-cover shadow-sm"
                    />
                  ) : bIsHtml ? (
                    <span className="flex h-12 w-10 shrink-0 items-center justify-center rounded-lg bg-navy-900 text-gold-400">
                      <Code2 className="h-5 w-5" aria-hidden="true" />
                    </span>
                  ) : (
                    <span className="flex h-12 w-10 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-600">
                      <FileText className="h-5 w-5" aria-hidden="true" />
                    </span>
                  )}
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-navy-900">{b.title}</p>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[0.65rem] font-bold uppercase ${
                          bIsHtml
                            ? 'border border-gold-500/40 bg-gold-500/15 text-gold-800'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {bIsHtml ? 'HTML' : 'PDF'}
                      </span>
                      <span className="rounded-full bg-surface-muted px-2 py-0.5 text-[0.65rem] font-bold text-navy-900">
                        {b.category || 'Brochure'}
                      </span>
                      {b.is_featured && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-gold-500/20 px-2 py-0.5 text-[0.65rem] font-bold text-gold-700">
                          <Star className="h-3 w-3 fill-current" /> Featured
                        </span>
                      )}
                      {b.show_on_homepage === false && (
                        <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[0.65rem] font-semibold text-slate-700">
                          Hidden on Home
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-ink-secondary">
                      {COMPANY_LABELS[b.company_slug] || b.company_slug}
                      {!bIsHtml && b.page_count > 0 ? ` · ${b.page_count} pages` : ''} ·{' '}
                      {formatFileSize(b.file_size_bytes)} · Order {Number(b.sort_order) || 0} ·{' '}
                      {b.download_count || 0} downloads · Updated{' '}
                      {formatDisplayDate(b.updated_at || b.created_at)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => (bIsHtml ? setPreviewHtmlDoc(b) : setPreviewDoc(b))}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-navy-900 hover:border-gold-500"
                  >
                    <Eye className="h-3.5 w-3.5" /> Preview
                  </button>
                  {bIsHtml && b.public_url && (
                    <a
                      href={b.public_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-navy-900 hover:border-gold-500"
                    >
                      <ExternalLink className="h-3.5 w-3.5" /> Open
                    </a>
                  )}
                  <a
                    href={`${b.public_url}?download=${encodeURIComponent(bDownloadName)}`}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-navy-900 hover:border-gold-500"
                  >
                    <Download className="h-3.5 w-3.5" /> Download
                  </a>
                  <button
                    type="button"
                    onClick={() => startEdit(b)}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-navy-900 hover:border-gold-500"
                  >
                    <Edit3 className="h-3.5 w-3.5" /> Edit / Replace
                  </button>
                  {!b.is_featured && (
                    <button
                      type="button"
                      onClick={() => handleSetFeatured(b)}
                      className="inline-flex items-center gap-1 rounded-md border border-gold-500/60 bg-gold-500/10 px-2.5 py-1.5 text-xs font-semibold text-navy-900 hover:bg-gold-500"
                    >
                      <Star className="h-3.5 w-3.5" /> Feature
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleToggleHomepage(b)}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-navy-900 hover:border-gold-500"
                  >
                    <Home className="h-3.5 w-3.5" />
                    {b.show_on_homepage === false ? 'Show Home' : 'Hide Home'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleBrochure(b)}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-navy-900 hover:border-gold-500"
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
              );
            })}
          </div>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete document?"
        description={
          deleteTarget
            ? `Remove “${deleteTarget.title}” and its cover image from Storage?`
            : ''
        }
        confirmLabel="Delete PDF"
        busy={busy}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <CompanyProfileViewerModal
        documentItem={previewDoc}
        onClose={() => setPreviewDoc(null)}
      />

      <HtmlBrochureViewerModal
        documentItem={previewHtmlDoc}
        onClose={() => setPreviewHtmlDoc(null)}
      />
    </div>
  );
}
