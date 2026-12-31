import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardPaste,
  Loader2,
  RefreshCw,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import {
  ACCEPT_IMAGE_ATTR,
  extForMime,
  extractImagesFromClipboardApi,
  extractImagesFromClipboardEvent,
  fingerprintFile,
  getPasteShortcutLabel,
  normalizeImageFile,
  sanitizeSlug,
} from '../../lib/clipboardImage';
import { supabase } from '../../lib/supabase';

let pasteSeq = 1;
function nextUid() {
  pasteSeq += 1;
  return `client-logo-${Date.now()}-${pasteSeq}`;
}

export function CopyPasteLogosModal({
  open,
  startingOrder = 1,
  onClose,
  onComplete,
  showToast,
  onLogActivity,
}) {
  const [items, setItems] = useState([]);
  const [dragActive, setDragActive] = useState(false);
  const [pasteFlash, setPasteFlash] = useState(false);
  const [notice, setNotice] = useState(null); // { type: 'error' | 'warning' | 'success', text: string }
  const [saving, setSaving] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });

  const dialogRef = useRef(null);
  const itemsRef = useRef(items);
  itemsRef.current = items;
  const savingRef = useRef(false);
  const shortcut = getPasteShortcutLabel();

  const appendEntries = useCallback(async (entries) => {
    if (!entries || entries.length === 0) return { added: 0, duplicates: 0, rejected: [] };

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

      accepted.push({
        uid: nextUid(),
        file: normalized.file,
        contentType: normalized.contentType,
        previewUrl: URL.createObjectURL(normalized.file),
        nameHint: normalized.nameHint,
        hash,
        error: '',
      });
    }

    if (accepted.length > 0) {
      setItems((prev) => [...prev, ...accepted]);
      setPasteFlash(true);
      window.setTimeout(() => setPasteFlash(false), 600);
    }

    if (rejected.length > 0) {
      setNotice({ type: 'error', text: rejected.join(' ') });
    } else if (duplicates > 0 && accepted.length === 0) {
      setNotice({
        type: 'warning',
        text: `Skipped ${duplicates} duplicate image${duplicates === 1 ? '' : 's'} already in the preview.`,
      });
    } else if (duplicates > 0 && accepted.length > 0) {
      setNotice({
        type: 'warning',
        text: `Added ${accepted.length} logo(s). Skipped ${duplicates} duplicate image(s).`,
      });
    } else if (accepted.length > 0) {
      setNotice({
        type: 'success',
        text: `Added ${accepted.length} logo${accepted.length === 1 ? '' : 's'} to preview.`,
      });
    }

    return { added: accepted.length, duplicates, rejected };
  }, []);

  // Auto-focus modal when opened so Ctrl+V / Cmd+V always fires cleanly across browsers
  useEffect(() => {
    if (!open) return;
    const id = window.requestAnimationFrame(() => {
      dialogRef.current?.focus({ preventScroll: true });
    });
    return () => window.cancelAnimationFrame(id);
  }, [open]);

  // Capture-phase paste listener while modal is open
  useEffect(() => {
    if (!open) return undefined;

    const handlePaste = async (event) => {
      if (savingRef.current) return;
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
          text: `That website blocked direct image copying. Right-click the logo → "Copy image", then press ${shortcut}, or save the image and drag it here.`,
        });
      } else {
        setNotice({
          type: 'error',
          text: `No image found in your clipboard. Copy a logo image, then press ${shortcut}.`,
        });
      }
    };

    document.addEventListener('paste', handlePaste, true);
    return () => document.removeEventListener('paste', handlePaste, true);
  }, [open, appendEntries, shortcut]);

  // Cleanup preview URLs on close/unmount
  useEffect(() => {
    if (!open) {
      itemsRef.current.forEach((it) => {
        if (it.previewUrl) URL.revokeObjectURL(it.previewUrl);
      });
      setItems([]);
      setNotice(null);
      setProgress({ done: 0, total: 0 });
      setSaving(false);
      savingRef.current = false;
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

  const handlePasteButton = async () => {
    if (savingRef.current) return;
    const res = await extractImagesFromClipboardApi();
    if (res.status !== 'ok') {
      setNotice({ type: 'error', text: res.message });
      return;
    }
    await appendEntries(res.entries);
  };

  const handleFiles = async (fileList) => {
    const files = Array.from(fileList || []);
    if (files.length === 0) return;
    await appendEntries(files.map((file) => ({ blob: file, nameHint: file.name || '' })));
  };

  const handleReplaceImage = async (uid, file) => {
    if (!file || savingRef.current) return;
    const normalized = await normalizeImageFile(file, file.name || '');
    if (!normalized.ok) {
      setNotice({ type: 'error', text: normalized.reason });
      return;
    }
    const newHash = await fingerprintFile(normalized.file);
    const duplicateOther = itemsRef.current.some((it) => it.uid !== uid && it.hash === newHash);
    if (duplicateOther) {
      setNotice({ type: 'warning', text: 'That image is already in the preview list.' });
      return;
    }

    setItems((prev) =>
      prev.map((it) => {
        if (it.uid !== uid) return it;
        if (it.previewUrl) URL.revokeObjectURL(it.previewUrl);
        return {
          ...it,
          file: normalized.file,
          contentType: normalized.contentType,
          previewUrl: URL.createObjectURL(normalized.file),
          nameHint: normalized.nameHint || it.nameHint,
          hash: newHash,
          error: '',
        };
      })
    );
    setNotice({ type: 'success', text: 'Logo image replaced.' });
  };

  const removeItem = (uid) => {
    if (savingRef.current) return;
    setItems((prev) => {
      const target = prev.find((it) => it.uid === uid);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((it) => it.uid !== uid);
    });
  };

  const resetAndClose = () => {
    if (savingRef.current) return;
    onClose();
  };

  const handleSaveAll = async () => {
    if (!supabase || items.length === 0 || savingRef.current) return;

    savingRef.current = true;
    setSaving(true);
    setNotice(null);
    setProgress({ done: 0, total: items.length });

    const failed = [];
    let savedCount = 0;

    for (let i = 0; i < items.length; i += 1) {
      const item = items[i];
      const sortOrder = startingOrder + i;
      const dbName = item.nameHint || `Client Logo ${sortOrder}`;

      try {
        const ext = extForMime(item.contentType);
        const storagePath = `clients/logos/${Date.now()}-${i}-${sanitizeSlug(dbName)}.${ext}`;

        const { error: uploadErr } = await supabase.storage
          .from('site-media')
          .upload(storagePath, item.file, {
            contentType: item.contentType,
            cacheControl: '3600',
            upsert: false,
          });
        if (uploadErr) throw uploadErr;

        const { data: pubData } = supabase.storage.from('site-media').getPublicUrl(storagePath);

        const { error: insertErr } = await supabase.from('clients').insert({
          name: dbName,
          logo_url: pubData?.publicUrl || '',
          logo_path: storagePath,
          website_url: '',
          description: '',
          is_published: true,
          sort_order: sortOrder,
        });

        if (insertErr) {
          await supabase.storage.from('site-media').remove([storagePath]).catch(() => {});
          throw insertErr;
        }

        if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
        savedCount += 1;
      } catch (err) {
        failed.push({
          ...item,
          error: err?.message || 'Upload failed.',
        });
      }
      setProgress({ done: i + 1, total: items.length });
    }

    savingRef.current = false;
    setSaving(false);
    setItems(failed);

    if (savedCount > 0) {
      await onLogActivity?.(
        'Copy & Pasted Client Logos',
        'clients',
        '',
        `Saved ${savedCount} client logo(s)`
      );
      await onComplete?.();
      showToast?.(
        failed.length === 0 ? 'success' : 'error',
        failed.length === 0
          ? `Saved and published ${savedCount} client logo${savedCount === 1 ? '' : 's'}.`
          : `Saved ${savedCount} logo(s); ${failed.length} failed and remain for retry.`
      );
    } else if (failed.length > 0) {
      showToast?.('error', `Could not save ${failed.length} logo(s).`);
    }

    if (failed.length === 0) {
      onClose();
    } else {
      setNotice({
        type: 'error',
        text: `${failed.length} logo(s) could not be saved. Review highlighted items and try again.`,
      });
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="paste-logo-modal-title"
      className="fixed inset-0 z-[70] flex items-center justify-center bg-navy-950/75 p-4 backdrop-blur-sm"
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="flex max-h-[90svh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-line-subtle bg-white shadow-2xl outline-none"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-line-subtle bg-[#FAF9F5] px-6 py-4">
          <div>
            <h2 id="paste-logo-modal-title" className="font-display text-lg font-bold text-navy-900">
              Copy &amp; Paste Client Logos
            </h2>
            <p className="mt-0.5 text-xs text-ink-secondary">
              Copy logos and paste them directly using {shortcut}.
            </p>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={resetAndClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-white hover:text-navy-900 disabled:opacity-40"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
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

          {/* Drag & Drop + Paste + Browse Area */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragActive(false);
              handleFiles(e.dataTransfer?.files);
            }}
            className={`rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-colors ${
              dragActive || pasteFlash
                ? 'border-gold-500 bg-gold-500/10'
                : 'border-slate-300 bg-[#FAF9F5] hover:border-gold-500/70'
            }`}
          >
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-navy-900 text-gold-400 shadow-sm">
              <ClipboardPaste className="h-6 w-6" aria-hidden="true" />
            </span>

            <p className="mt-4 font-display text-sm font-bold text-navy-900">
              {dragActive
                ? 'Drop logo images here'
                : pasteFlash
                  ? 'Logo pasted!'
                  : `Drag & Drop Images here, or press ${shortcut}`}
            </p>
            <p className="mt-1 text-xs text-ink-secondary">
              PNG, JPG, JPEG, WebP, or SVG
            </p>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                disabled={saving}
                onClick={handlePasteButton}
                className="inline-flex items-center gap-2 rounded-lg bg-gold-500 px-4 py-2 text-xs font-bold text-navy-950 transition-colors hover:bg-gold-400 disabled:opacity-50"
              >
                <ClipboardPaste className="h-3.5 w-3.5" aria-hidden="true" />
                Paste from Clipboard
              </button>
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-navy-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-navy-800">
                <UploadCloud className="h-3.5 w-3.5" aria-hidden="true" />
                Browse Images
                <input
                  type="file"
                  multiple
                  disabled={saving}
                  accept={ACCEPT_IMAGE_ATTR}
                  onChange={(e) => {
                    handleFiles(e.target.files);
                    e.target.value = '';
                  }}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {/* Individual Logo Preview Grid */}
          {items.length > 0 && (
            <div className="space-y-3">
              <p className="text-xs font-bold text-navy-900">
                Selected Logos: <span className="text-gold-700">{items.length}</span>
              </p>

              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
                {items.map((item, idx) => (
                  <div
                    key={item.uid}
                    className={`flex flex-col rounded-xl border bg-white p-3 shadow-sm ${
                      item.error ? 'border-red-300 bg-red-50/40' : 'border-slate-200'
                    }`}
                  >
                    <div className="flex h-28 w-full items-center justify-center overflow-hidden rounded-lg bg-white p-2">
                      <img
                        src={item.previewUrl}
                        alt={`Client logo preview ${idx + 1}`}
                        className="h-full w-full object-contain"
                      />
                    </div>

                    {item.error && (
                      <p className="mt-1.5 text-center text-[11px] font-medium text-red-600" role="alert">
                        {item.error}
                      </p>
                    )}

                    <div className="mt-2.5 flex items-center justify-between gap-1.5 border-t border-slate-100 pt-2.5">
                      <label className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-md border border-slate-200 py-1.5 text-[11px] font-semibold text-navy-900 transition-colors hover:border-gold-500">
                        <RefreshCw className="h-3 w-3" aria-hidden="true" />
                        Replace
                        <input
                          type="file"
                          disabled={saving}
                          accept={ACCEPT_IMAGE_ATTR}
                          onChange={(e) => {
                            handleReplaceImage(item.uid, e.target.files?.[0]);
                            e.target.value = '';
                          }}
                          className="hidden"
                        />
                      </label>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => removeItem(item.uid)}
                        aria-label={`Remove logo ${idx + 1}`}
                        className="inline-flex items-center justify-center rounded-md border border-slate-200 p-1.5 text-red-600 transition-colors hover:border-red-300 hover:bg-red-50 disabled:opacity-40"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Upload Progress Bar */}
          {saving && progress.total > 0 && (
            <div className="rounded-xl border border-gold-500/30 bg-gold-500/5 p-3">
              <div className="mb-1.5 flex items-center justify-between text-xs font-semibold text-navy-900">
                <span className="inline-flex items-center gap-2">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-gold-600" aria-hidden="true" />
                  Uploading logos…
                </span>
                <span>
                  {progress.done} / {progress.total}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full rounded-full bg-gold-500 transition-all duration-300"
                  style={{ width: `${Math.round((progress.done / progress.total) * 100)}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer — Cancel & Save All Logos only */}
        <div className="flex items-center justify-end gap-2.5 border-t border-line-subtle bg-[#FAF9F5] px-6 py-4">
          <button
            type="button"
            disabled={saving}
            onClick={resetAndClose}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-navy-900 hover:bg-slate-50 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={items.length === 0 || saving}
            onClick={handleSaveAll}
            className="inline-flex items-center gap-2 rounded-lg bg-navy-900 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-gold-500 hover:text-navy-950 disabled:opacity-50"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            {saving ? 'Saving…' : 'Save All Logos'}
          </button>
        </div>
      </div>
    </div>
  );
}
