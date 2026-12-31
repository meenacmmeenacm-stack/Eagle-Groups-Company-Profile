import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardPaste,
  Eye,
  EyeOff,
  Loader2,
  RefreshCw,
  RotateCcw,
  Scissors,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import {
  ACCEPT_IMAGE_ATTR,
  cleanNameFromFilename,
  extForMime,
  extractImagesFromClipboardApi,
  extractImagesFromClipboardEvent,
  fingerprintFile,
  getPasteShortcutLabel,
  normalizeImageFile,
  sanitizeSlug,
} from '../../lib/clipboardImage';
import { supabase } from '../../lib/supabase';

const CONCURRENCY = 3;

let advSeq = 1;
function nextUid() {
  advSeq += 1;
  return `adv-${Date.now()}-${advSeq}`;
}

function uniqueSuffix() {
  return Math.random().toString(36).slice(2, 8);
}

/**
 * Shared Advanced Bulk Upload Modal for both:
 *  - entity="clients"        -> public.clients         / site-media:clients/logos/*
 *  - entity="product_brands" -> public.product_brands  / site-media:product-brands/logos/*
 *
 * Defaults every newly queued record to Unpublished (is_published: false) per requirement.
 */
export function AdvancedBulkUploadModal({
  open,
  entity = 'clients', // 'clients' | 'product_brands'
  initialFiles = [],
  startingOrder = 1,
  categories = [],
  existingNames = [],
  onOpenSheetCropper,
  onClose,
  onComplete,
  showToast,
  onLogActivity,
}) {
  const isBrands = entity === 'product_brands';
  const tableName = isBrands ? 'product_brands' : 'clients';
  const storageFolder = isBrands ? 'product-brands/logos' : 'clients/logos';
  const shortcut = getPasteShortcutLabel();

  const labels = isBrands
    ? {
        title: 'Bulk Upload Brand Logos',
        subtitle:
          'Upload 10, 20, 50+ product brand logos via drag & drop, file picker, or copy & paste. Each logo creates a separate unpublished brand record.',
        nameLabel: 'Brand Name',
        namePlaceholder: 'Enter brand name',
        uploadMore: 'Upload More Brands',
        saveAll: 'Save All Brands',
        activityAction: 'Bulk Uploaded Product Brands',
        fallbackPrefix: 'Product Brand',
      }
    : {
        title: 'Bulk Upload Client Logos',
        subtitle:
          'Upload 10, 20, 50+ client logos via drag & drop, file picker, or copy & paste. Each logo creates a separate unpublished client record.',
        nameLabel: 'Client Name',
        namePlaceholder: 'Enter client name',
        uploadMore: 'Upload More',
        saveAll: 'Save All Clients',
        activityAction: 'Bulk Uploaded Client Logos',
        fallbackPrefix: 'Client Logo',
      };

  const [items, setItems] = useState([]);
  const [selectedUids, setSelectedUids] = useState([]);
  const [dragActive, setDragActive] = useState(false);
  const [pasteFlash, setPasteFlash] = useState(false);
  const [defaultCategory, setDefaultCategory] = useState('');
  const [notice, setNotice] = useState(null); // { type: 'success' | 'warning' | 'error', text: string }
  const [uploading, setUploading] = useState(false);

  const dialogRef = useRef(null);
  const fileInputRef = useRef(null);
  const replaceInputRef = useRef(null);
  const replaceUidRef = useRef(null);
  const itemsRef = useRef(items);
  itemsRef.current = items;
  const uploadingRef = useRef(false);

  const normalizedExistingNames = useMemo(
    () => new Set(existingNames.map((n) => String(n || '').trim().toLowerCase()).filter(Boolean)),
    [existingNames]
  );

  const appendEntries = useCallback(
    async (entries) => {
      if (!entries || entries.length === 0) return;

      const existingHashes = new Set(itemsRef.current.map((it) => it.hash).filter(Boolean));
      const accepted = [];
      const rejected = [];
      let duplicates = 0;

      for (const { blob, nameHint } of entries) {
        const normalized = await normalizeImageFile(blob, nameHint || '');
        if (!normalized.ok) {
          rejected.push(normalized.reason);
          continue;
        }
        const hash = await fingerprintFile(normalized.file);
        if (existingHashes.has(hash)) {
          duplicates += 1;
          continue;
        }
        existingHashes.add(hash);

        const extracted = cleanNameFromFilename(nameHint || normalized.file.name || '');
        accepted.push({
          uid: nextUid(),
          file: normalized.file,
          fileName: nameHint || normalized.file.name || `logo.${extForMime(normalized.contentType)}`,
          contentType: normalized.contentType,
          previewUrl: URL.createObjectURL(normalized.file),
          name: extracted,
          category: isBrands ? defaultCategory.trim() : '',
          is_published: false, // Default Unpublished per requirement
          status: 'ready', // 'ready' | 'uploading' | 'uploaded' | 'failed'
          error: '',
          hash,
        });
      }

      if (accepted.length > 0) {
        setItems((prev) => [...prev, ...accepted]);
        setPasteFlash(true);
        window.setTimeout(() => setPasteFlash(false), 550);
      }

      if (rejected.length > 0) {
        setNotice({
          type: 'error',
          text: `Skipped ${rejected.length} file(s): ${rejected.slice(0, 3).join(' ')}${
            rejected.length > 3 ? '…' : ''
          }`,
        });
      } else if (duplicates > 0 && accepted.length === 0) {
        setNotice({
          type: 'warning',
          text: `Skipped ${duplicates} duplicate image(s) already in the queue.`,
        });
      } else if (duplicates > 0 && accepted.length > 0) {
        setNotice({
          type: 'warning',
          text: `Added ${accepted.length} logo(s). Skipped ${duplicates} duplicate(s).`,
        });
      } else if (accepted.length > 0) {
        setNotice({
          type: 'success',
          text: `Added ${accepted.length} logo${accepted.length === 1 ? '' : 's'} (default status: Unpublished).`,
        });
      }
    },
    [defaultCategory, isBrands]
  );

  // Load files dropped onto parent dropzone
  useEffect(() => {
    if (open && initialFiles && initialFiles.length > 0) {
      appendEntries(initialFiles.map((file) => ({ blob: file, nameHint: file.name || '' })));
    }
  }, [open, initialFiles, appendEntries]);

  // Auto-focus modal for Ctrl+V / Cmd+V
  useEffect(() => {
    if (!open) return;
    const raf = window.requestAnimationFrame(() => {
      dialogRef.current?.focus({ preventScroll: true });
    });
    return () => window.cancelAnimationFrame(raf);
  }, [open]);

  // Capture-phase paste listener while modal is open
  useEffect(() => {
    if (!open) return undefined;

    const handlePaste = async (event) => {
      if (uploadingRef.current) return;
      const target = event.target;
      const isTextField =
        target &&
        (target.tagName === 'TEXTAREA' ||
          (target.tagName === 'INPUT' && target.type !== 'file') ||
          target.isContentEditable);

      const { entries, blockedRemoteCount } = await extractImagesFromClipboardEvent(event);
      if (entries.length > 0) {
        event.preventDefault();
        event.stopPropagation();
        await appendEntries(entries);
        return;
      }

      if (isTextField) return;
      if (blockedRemoteCount > 0) {
        setNotice({
          type: 'error',
          text: `That website blocked direct copying. Right-click the logo → "Copy image", then press ${shortcut}, or save and drag it here.`,
        });
      } else {
        setNotice({
          type: 'error',
          text: `No image found in your clipboard. Copy logo images, then press ${shortcut}.`,
        });
      }
    };

    document.addEventListener('paste', handlePaste, true);
    return () => document.removeEventListener('paste', handlePaste, true);
  }, [open, appendEntries, shortcut]);

  // Reset & cleanup blob URLs when closed
  useEffect(() => {
    if (!open) {
      itemsRef.current.forEach((it) => {
        if (it.previewUrl) URL.revokeObjectURL(it.previewUrl);
      });
      setItems([]);
      setSelectedUids([]);
      setNotice(null);
      setDefaultCategory('');
      setUploading(false);
      uploadingRef.current = false;
    }
  }, [open]);

  useEffect(() => {
    return () => {
      itemsRef.current.forEach((it) => {
        if (it.previewUrl) URL.revokeObjectURL(it.previewUrl);
      });
    };
  }, []);

  if (!open) return null;

  const totalCount = items.length;
  const uploadedCount = items.filter((it) => it.status === 'uploaded').length;
  const failedCount = items.filter((it) => it.status === 'failed').length;
  const uploadingCount = items.filter((it) => it.status === 'uploading').length;
  const pendingCount = items.filter((it) => it.status === 'ready' || it.status === 'failed').length;
  const doneCount = uploadedCount + failedCount;
  const progressPct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

  const allSelected =
    items.length > 0 && items.every((it) => selectedUids.includes(it.uid));

  const toggleSelect = (uid) => {
    setSelectedUids((prev) =>
      prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]
    );
  };

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedUids([]);
    } else {
      setSelectedUids(items.map((it) => it.uid));
    }
  };

  const handleRemoveSelected = () => {
    if (uploadingRef.current || selectedUids.length === 0) return;
    const dropSet = new Set(selectedUids);
    setItems((prev) => {
      prev.forEach((it) => {
        if (dropSet.has(it.uid) && it.previewUrl) URL.revokeObjectURL(it.previewUrl);
      });
      return prev.filter((it) => !dropSet.has(it.uid));
    });
    setSelectedUids([]);
  };

  const handleClearAll = () => {
    if (uploadingRef.current) return;
    items.forEach((it) => {
      if (it.previewUrl) URL.revokeObjectURL(it.previewUrl);
    });
    setItems([]);
    setSelectedUids([]);
    setNotice(null);
  };

  const handleRemoveOne = (uid) => {
    if (uploadingRef.current) return;
    setItems((prev) => {
      const target = prev.find((it) => it.uid === uid);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((it) => it.uid !== uid);
    });
    setSelectedUids((prev) => prev.filter((id) => id !== uid));
  };

  const handleReplaceFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    const uid = replaceUidRef.current;
    replaceUidRef.current = null;
    if (!file || !uid || uploadingRef.current) return;

    const normalized = await normalizeImageFile(file, file.name || '');
    if (!normalized.ok) {
      setNotice({ type: 'error', text: normalized.reason });
      return;
    }
    const hash = await fingerprintFile(normalized.file);
    if (itemsRef.current.some((it) => it.uid !== uid && it.hash === hash)) {
      setNotice({ type: 'warning', text: 'That image is already in the bulk queue.' });
      return;
    }

    setItems((prev) =>
      prev.map((it) => {
        if (it.uid !== uid) return it;
        if (it.previewUrl) URL.revokeObjectURL(it.previewUrl);
        return {
          ...it,
          file: normalized.file,
          fileName: file.name || it.fileName,
          contentType: normalized.contentType,
          previewUrl: URL.createObjectURL(normalized.file),
          hash,
          status: 'ready',
          error: '',
        };
      })
    );
  };

  const updateItem = (uid, patch) => {
    setItems((prev) => prev.map((it) => (it.uid === uid ? { ...it, ...patch } : it)));
  };

  const handleApplyCategoryAll = () => {
    const cat = defaultCategory.trim();
    if (!cat) return;
    setItems((prev) =>
      prev.map((it) => (it.status === 'uploaded' ? it : { ...it, category: cat }))
    );
    setNotice({ type: 'success', text: `Applied category "${cat}" to all unsaved logos.` });
  };

  const handlePasteButton = async () => {
    if (uploadingRef.current) return;
    const res = await extractImagesFromClipboardApi();
    if (res.status !== 'ok') {
      setNotice({ type: 'error', text: res.message });
      return;
    }
    await appendEntries(res.entries);
  };

  const uploadSingleItem = async (item, sortOrder) => {
    const finalName = item.name.trim() || `${labels.fallbackPrefix} ${sortOrder}`;
    const ext = extForMime(item.contentType);
    const storagePath = `${storageFolder}/${Date.now()}-${sortOrder}-${uniqueSuffix()}-${sanitizeSlug(finalName)}.${ext}`;

    setItems((prev) =>
      prev.map((it) => (it.uid === item.uid ? { ...it, status: 'uploading', error: '' } : it))
    );

    try {
      const { error: uploadErr } = await supabase.storage
        .from('site-media')
        .upload(storagePath, item.file, {
          contentType: item.contentType,
          cacheControl: '3600',
          upsert: false,
        });
      if (uploadErr) throw uploadErr;

      const { data: pubData } = supabase.storage.from('site-media').getPublicUrl(storagePath);

      const record = isBrands
        ? {
            name: finalName,
            logo_url: pubData?.publicUrl || '',
            logo_path: storagePath,
            website_url: '',
            category: item.category.trim(),
            description: '',
            is_published: Boolean(item.is_published),
            sort_order: sortOrder,
          }
        : {
            name: finalName,
            logo_url: pubData?.publicUrl || '',
            logo_path: storagePath,
            website_url: '',
            description: '',
            is_published: Boolean(item.is_published),
            sort_order: sortOrder,
          };

      const { error: insertErr } = await supabase.from(tableName).insert(record);
      if (insertErr) {
        await supabase.storage.from('site-media').remove([storagePath]).catch(() => {});
        throw insertErr;
      }

      setItems((prev) =>
        prev.map((it) =>
          it.uid === item.uid ? { ...it, name: finalName, status: 'uploaded', error: '' } : it
        )
      );
      return true;
    } catch (err) {
      setItems((prev) =>
        prev.map((it) =>
          it.uid === item.uid
            ? { ...it, status: 'failed', error: err?.message || 'Upload failed.' }
            : it
        )
      );
      return false;
    }
  };

  const runBatchUpload = async (targetItems) => {
    if (!supabase || targetItems.length === 0 || uploadingRef.current) return;

    uploadingRef.current = true;
    setUploading(true);
    setNotice(null);

    let succeeded = 0;
    let failed = 0;
    let cursor = 0;

    const indexByUid = new Map(itemsRef.current.map((it, idx) => [it.uid, idx]));

    const worker = async () => {
      while (cursor < targetItems.length) {
        const myIdx = cursor;
        cursor += 1;
        const item = targetItems[myIdx];
        const order = startingOrder + (indexByUid.get(item.uid) ?? myIdx);
        const ok = await uploadSingleItem(item, order);
        if (ok) succeeded += 1;
        else failed += 1;
      }
    };

    const pool = Array.from({ length: Math.min(CONCURRENCY, targetItems.length) }, () => worker());
    await Promise.all(pool);

    uploadingRef.current = false;
    setUploading(false);

    if (succeeded > 0) {
      await onLogActivity?.(
        labels.activityAction,
        tableName,
        '',
        `Uploaded ${succeeded} logo(s)${failed > 0 ? `, ${failed} failed` : ''}`
      );
      await onComplete?.();
    }

    if (failed === 0) {
      showToast?.(
        'success',
        `Saved ${succeeded} ${isBrands ? 'brand' : 'client'} record${succeeded === 1 ? '' : 's'}.`
      );
      setNotice({
        type: 'success',
        text: `All ${succeeded} logo(s) uploaded and saved successfully.`,
      });
    } else {
      showToast?.('error', `Uploaded ${succeeded}; ${failed} failed. Click Retry on failed items.`);
      setNotice({
        type: 'error',
        text: `${succeeded} uploaded, ${failed} failed. Use Retry on failed items without re-uploading everything else.`,
      });
    }
  };

  const handleSaveAll = () => {
    const targets = items.filter((it) => it.status === 'ready' || it.status === 'failed');
    runBatchUpload(targets);
  };

  const handleRetryOne = (uid) => {
    const item = items.find((it) => it.uid === uid && it.status === 'failed');
    if (!item) return;
    runBatchUpload([item]);
  };

  const handleCancel = () => {
    if (uploadingRef.current) return;
    onClose?.();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="adv-bulk-modal-title"
      className="fixed inset-0 z-[70] flex items-center justify-center bg-navy-950/75 p-4 backdrop-blur-sm"
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="flex max-h-[93svh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-line-subtle bg-white shadow-2xl outline-none"
      >
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line-subtle bg-[#FAF9F5] px-6 py-4">
          <div className="min-w-0 flex-1">
            <h2 id="adv-bulk-modal-title" className="font-display text-lg font-bold text-navy-900">
              {labels.title}
            </h2>
            <p className="mt-0.5 text-xs text-ink-secondary">{labels.subtitle}</p>
          </div>
          <div className="flex items-center gap-2">
            {!isBrands && onOpenSheetCropper && (
              <button
                type="button"
                disabled={uploading}
                onClick={() => {
                  handleCancel();
                  onOpenSheetCropper();
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-gold-500/50 bg-gold-500/10 px-3 py-1.5 text-xs font-semibold text-navy-900 hover:bg-gold-500/20 disabled:opacity-50"
              >
                <Scissors className="h-3.5 w-3.5 text-gold-700" aria-hidden="true" />
                Combined Sheet Cropper
              </button>
            )}
            <button
              type="button"
              disabled={uploading}
              onClick={handleCancel}
              aria-label="Close bulk upload modal"
              className="rounded-lg p-1.5 text-slate-500 hover:bg-white hover:text-navy-900 disabled:opacity-40"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          {notice && (
            <div
              role="alert"
              className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-xs font-medium ${
                notice.type === 'success'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : notice.type === 'warning'
                    ? 'border-amber-200 bg-amber-50 text-amber-800'
                    : 'border-red-200 bg-red-50 text-red-700'
              }`}
            >
              {notice.type === 'success' ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              ) : (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              )}
              <span>{notice.text}</span>
            </div>
          )}

          {/* Drag & Drop / Browse / Paste Area */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragActive(false);
              appendEntries(
                Array.from(e.dataTransfer?.files || []).map((f) => ({
                  blob: f,
                  nameHint: f.name || '',
                }))
              );
            }}
            className={`rounded-2xl border-2 border-dashed px-6 py-7 text-center transition-colors ${
              dragActive || pasteFlash
                ? 'border-gold-500 bg-gold-500/10'
                : 'border-slate-300 bg-[#FAF9F5] hover:border-gold-500/70'
            }`}
          >
            <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-navy-900 text-gold-400">
              <UploadCloud className="h-5 w-5" aria-hidden="true" />
            </span>
            <p className="mt-3 font-display text-sm font-bold text-navy-900">
              {dragActive
                ? 'Drop multiple logos here'
                : pasteFlash
                  ? 'Logos added!'
                  : `Drag & Drop 10, 20, 50+ logos here, browse files, or press ${shortcut}`}
            </p>
            <p className="mt-1 text-xs text-ink-secondary">
              PNG, JPG, JPEG, WEBP, and SVG (max 5 MB each) · Default status: Unpublished
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-navy-900 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-800 disabled:opacity-50"
              >
                <UploadCloud className="h-3.5 w-3.5 text-gold-400" aria-hidden="true" />
                {items.length > 0 ? labels.uploadMore : 'Select Multiple Images'}
              </button>
              <button
                type="button"
                disabled={uploading}
                onClick={handlePasteButton}
                className="inline-flex items-center gap-1.5 rounded-lg bg-gold-500 px-4 py-2 text-xs font-bold text-navy-950 hover:bg-gold-400 disabled:opacity-50"
              >
                <ClipboardPaste className="h-3.5 w-3.5" aria-hidden="true" />
                Paste from Clipboard
              </button>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              disabled={uploading}
              accept={ACCEPT_IMAGE_ATTR}
              onChange={(e) => {
                appendEntries(
                  Array.from(e.target.files || []).map((f) => ({
                    blob: f,
                    nameHint: f.name || '',
                  }))
                );
                e.target.value = '';
              }}
              className="hidden"
            />
            <input
              ref={replaceInputRef}
              type="file"
              disabled={uploading}
              accept={ACCEPT_IMAGE_ATTR}
              onChange={handleReplaceFile}
              className="hidden"
            />
          </div>

          {/* Upload Progress System */}
          {items.length > 0 && (uploading || uploadedCount > 0 || failedCount > 0) && (
            <div className="rounded-xl border border-line-subtle bg-[#FAF9F5] p-4">
              <div className="mb-3 grid grid-cols-2 gap-3 text-center sm:grid-cols-5">
                <div className="rounded-lg border border-slate-200 bg-white px-3 py-2">
                  <p className="text-[11px] font-medium text-ink-secondary">Total Selected</p>
                  <p className="font-display text-lg font-extrabold text-navy-900">{totalCount}</p>
                </div>
                <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-2">
                  <p className="text-[11px] font-medium text-emerald-700">Uploaded</p>
                  <p className="font-display text-lg font-extrabold text-emerald-700">
                    {uploadedCount}
                  </p>
                </div>
                <div className="rounded-lg border border-red-200 bg-red-50/70 px-3 py-2">
                  <p className="text-[11px] font-medium text-red-700">Failed</p>
                  <p className="font-display text-lg font-extrabold text-red-700">{failedCount}</p>
                </div>
                <div className="rounded-lg border border-gold-500/30 bg-gold-500/10 px-3 py-2">
                  <p className="text-[11px] font-medium text-gold-800">Uploading</p>
                  <p className="font-display text-lg font-extrabold text-navy-900">
                    {uploadingCount}
                  </p>
                </div>
                <div className="col-span-2 rounded-lg border border-slate-200 bg-white px-3 py-2 sm:col-span-1">
                  <p className="text-[11px] font-medium text-ink-secondary">Progress</p>
                  <p className="font-display text-lg font-extrabold text-navy-900">
                    {progressPct}%
                  </p>
                </div>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    failedCount > 0 && !uploading ? 'bg-amber-500' : 'bg-gold-500'
                  }`}
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          )}

          {/* Queue Controls Bar */}
          {items.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line-subtle bg-white px-4 py-3">
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-navy-900">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={toggleSelectAll}
                    disabled={uploading}
                    className="h-4 w-4 rounded border-slate-300 text-navy-900 focus:ring-gold-500"
                  />
                  Select All ({items.length})
                </label>

                {isBrands && (
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      list="adv-bulk-brand-categories"
                      value={defaultCategory}
                      onChange={(e) => setDefaultCategory(e.target.value)}
                      placeholder="Set category for all…"
                      className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-navy-900 focus:border-gold-500 focus:outline-none"
                    />
                    <datalist id="adv-bulk-brand-categories">
                      {categories.map((cat) => (
                        <option key={cat} value={cat} />
                      ))}
                    </datalist>
                    <button
                      type="button"
                      disabled={uploading || !defaultCategory.trim()}
                      onClick={handleApplyCategoryAll}
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-navy-900 hover:bg-slate-50 disabled:opacity-40"
                    >
                      Apply
                    </button>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1 rounded-lg border border-navy-900 px-3 py-1.5 text-xs font-semibold text-navy-900 hover:bg-navy-900 hover:text-white disabled:opacity-40"
                >
                  <UploadCloud className="h-3.5 w-3.5" aria-hidden="true" />
                  {labels.uploadMore}
                </button>
                <button
                  type="button"
                  disabled={uploading || selectedUids.length === 0}
                  onClick={handleRemoveSelected}
                  className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-40"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Remove Selected ({selectedUids.length})
                </button>
                <button
                  type="button"
                  disabled={uploading}
                  onClick={handleClearAll}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                >
                  Clear All
                </button>
              </div>
            </div>
          )}

          {/* Preview Grid */}
          {items.length > 0 && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {items.map((item, idx) => {
                const isSelected = selectedUids.includes(item.uid);
                const existsWarn =
                  item.status !== 'uploaded' &&
                  item.name.trim() &&
                  normalizedExistingNames.has(item.name.trim().toLowerCase());

                return (
                  <div
                    key={item.uid}
                    className={`flex flex-col rounded-xl border bg-white p-3.5 shadow-sm transition-colors ${
                      item.status === 'uploaded'
                        ? 'border-emerald-300 bg-emerald-50/30'
                        : item.status === 'failed'
                          ? 'border-red-300 bg-red-50/30'
                          : isSelected
                            ? 'border-gold-500 ring-1 ring-gold-500/40'
                            : 'border-slate-200'
                    }`}
                  >
                    {/* Card Top: Checkbox + Status */}
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          disabled={uploading}
                          onChange={() => toggleSelect(item.uid)}
                          className="h-3.5 w-3.5 rounded border-slate-300 text-navy-900 focus:ring-gold-500"
                        />
                        #{idx + 1}
                      </label>

                      {item.status === 'uploading' && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-gold-500/15 px-2 py-0.5 text-[10px] font-bold text-gold-800">
                          <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                          Uploading
                        </span>
                      )}
                      {item.status === 'uploaded' && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                          Uploaded
                        </span>
                      )}
                      {item.status === 'failed' && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-700">
                          <AlertCircle className="h-3 w-3" aria-hidden="true" />
                          Failed
                        </span>
                      )}
                      {item.status === 'ready' && (
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                          Ready
                        </span>
                      )}
                    </div>

                    {/* Logo Preview */}
                    <div className="flex h-24 w-full items-center justify-center overflow-hidden rounded-lg border border-slate-100 bg-white p-2">
                      <img
                        src={item.previewUrl}
                        alt={item.name || item.fileName}
                        className="h-full w-full object-contain"
                      />
                    </div>

                    {/* Filename */}
                    <p
                      className="mt-2 truncate text-[10px] text-slate-400"
                      title={item.fileName}
                    >
                      {item.fileName}
                    </p>

                    {/* Editable Name */}
                    <div className="mt-2">
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        {labels.nameLabel}
                      </label>
                      <input
                        type="text"
                        disabled={uploading || item.status === 'uploaded'}
                        value={item.name}
                        onChange={(e) => updateItem(item.uid, { name: e.target.value })}
                        placeholder={labels.namePlaceholder}
                        className="mt-0.5 w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-navy-900 focus:border-gold-500 focus:outline-none disabled:bg-slate-100"
                      />
                      {existsWarn && (
                        <p className="mt-0.5 text-[10px] text-amber-700">
                          Name already exists in database
                        </p>
                      )}
                    </div>

                    {/* Category (Brands only) */}
                    {isBrands && (
                      <div className="mt-2">
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                          Category
                        </label>
                        <input
                          type="text"
                          list="adv-bulk-brand-categories"
                          disabled={uploading || item.status === 'uploaded'}
                          value={item.category}
                          onChange={(e) => updateItem(item.uid, { category: e.target.value })}
                          placeholder="Optional category"
                          className="mt-0.5 w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-xs text-navy-900 focus:border-gold-500 focus:outline-none disabled:bg-slate-100"
                        />
                      </div>
                    )}

                    {/* Error Message */}
                    {item.error && (
                      <p className="mt-2 text-[11px] font-medium text-red-600" role="alert">
                        {item.error}
                      </p>
                    )}

                    {/* Publish Toggle + Actions */}
                    <div className="mt-3 flex items-center justify-between gap-1.5 border-t border-slate-100 pt-2.5">
                      <button
                        type="button"
                        disabled={uploading || item.status === 'uploaded'}
                        onClick={() => updateItem(item.uid, { is_published: !item.is_published })}
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold disabled:opacity-60 ${
                          item.is_published
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {item.is_published ? (
                          <>
                            <Eye className="h-3 w-3" aria-hidden="true" />
                            Published
                          </>
                        ) : (
                          <>
                            <EyeOff className="h-3 w-3" aria-hidden="true" />
                            Unpublished
                          </>
                        )}
                      </button>

                      <div className="flex items-center gap-1">
                        {item.status === 'failed' && (
                          <button
                            type="button"
                            disabled={uploading}
                            onClick={() => handleRetryOne(item.uid)}
                            title="Retry upload"
                            className="inline-flex items-center gap-0.5 rounded border border-amber-300 bg-amber-50 px-1.5 py-1 text-[10px] font-bold text-amber-800 hover:bg-amber-100"
                          >
                            <RotateCcw className="h-3 w-3" aria-hidden="true" />
                            Retry
                          </button>
                        )}
                        {item.status !== 'uploaded' && (
                          <button
                            type="button"
                            disabled={uploading}
                            onClick={() => {
                              replaceUidRef.current = item.uid;
                              replaceInputRef.current?.click();
                            }}
                            title="Replace logo"
                            className="rounded border border-slate-200 p-1 text-navy-900 hover:border-gold-500 disabled:opacity-40"
                          >
                            <RefreshCw className="h-3 w-3" aria-hidden="true" />
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={uploading}
                          onClick={() => handleRemoveOne(item.uid)}
                          title="Remove"
                          className="rounded border border-slate-200 p-1 text-red-600 hover:border-red-300 hover:bg-red-50 disabled:opacity-40"
                        >
                          <Trash2 className="h-3 w-3" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line-subtle bg-[#FAF9F5] px-6 py-4">
          <p className="text-xs text-ink-secondary">
            {totalCount === 0
              ? 'No logos queued yet.'
              : `${totalCount} selected · ${uploadedCount} uploaded · ${pendingCount} remaining`}
          </p>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={uploading}
              onClick={handleCancel}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-navy-900 hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={uploading || pendingCount === 0}
              onClick={handleSaveAll}
              className="inline-flex items-center gap-2 rounded-lg bg-navy-900 px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-gold-500 hover:text-navy-950 disabled:opacity-50"
            >
              {uploading ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <UploadCloud className="h-4 w-4 text-gold-400" aria-hidden="true" />
              )}
              {uploading
                ? `Uploading (${doneCount}/${totalCount})…`
                : failedCount > 0 && pendingCount === failedCount
                  ? `Retry Failed (${failedCount})`
                  : `${labels.saveAll} (${pendingCount})`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
