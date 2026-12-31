import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Crop,
  Grid3X3,
  Images,
  Loader2,
  Scissors,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import { validateWebsiteUrl } from '../../lib/contactUtils';
import { supabase } from '../../lib/supabase';

const ALLOWED_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'];
const MAX_SINGLE_BYTES = 5 * 1024 * 1024;
const MAX_SHEET_BYTES = 15 * 1024 * 1024;

function cleanNameFromFilename(filename = '') {
  const stem = filename.replace(/\.[^.]+$/, '');
  const words = stem
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!words) return '';
  return words.replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function sanitizeSlug(name = 'logo') {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'logo'
  );
}

function isBlankCrop(ctx, width, height) {
  const { data } = ctx.getImageData(0, 0, width, height);
  let nonBg = 0;
  const total = width * height;
  const step = Math.max(1, Math.floor(total / 2500));
  let sampled = 0;
  for (let i = 0; i < data.length; i += 4 * step) {
    sampled++;
    const a = data[i + 3];
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    if (a > 24 && (r < 245 || g < 245 || b < 245)) {
      nonBg++;
    }
  }
  return sampled > 0 && nonBg / sampled < 0.008;
}

function trimCanvasMargins(sourceCanvas, padding = 10) {
  const { width, height } = sourceCanvas;
  const sCtx = sourceCanvas.getContext('2d', { willReadFrequently: true });
  const { data } = sCtx.getImageData(0, 0, width, height);

  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const a = data[idx + 3];
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      // Treat transparent or near-white outer margins as background
      const isBg = a <= 20 || (r >= 246 && g >= 246 && b >= 246);
      if (!isBg) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX || maxY < minY) return sourceCanvas;

  const cropX = Math.max(0, minX - padding);
  const cropY = Math.max(0, minY - padding);
  const cropW = Math.min(width - cropX, maxX - minX + 1 + padding * 2);
  const cropH = Math.min(height - cropY, maxY - minY + 1 + padding * 2);

  const out = document.createElement('canvas');
  out.width = Math.max(1, cropW);
  out.height = Math.max(1, cropH);
  out.getContext('2d').drawImage(sourceCanvas, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);
  return out;
}

function canvasToBlob(canvas) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Could not export cropped logo.'))),
      'image/png',
      0.95
    );
  });
}

let uidCounter = 1;
function nextUid() {
  uidCounter += 1;
  return `bulk-${Date.now()}-${uidCounter}`;
}

export function BulkLogoUploadModal({
  open,
  startingOrder = 1,
  onClose,
  onComplete,
  showToast,
  onLogActivity,
}) {
  const [mode, setMode] = useState('multi'); // 'multi' | 'sheet'
  const [dragActive, setDragActive] = useState(false);
  const [items, setItems] = useState([]);
  const [publishAll, setPublishAll] = useState(true);
  const [autoTrim, setAutoTrim] = useState(true);
  const [checkerBg, setCheckerBg] = useState(false);

  // Combined sheet state
  const [sheetUrl, setSheetUrl] = useState('');
  const [sheetImgEl, setSheetImgEl] = useState(null);
  const [gridRows, setGridRows] = useState(2);
  const [gridCols, setGridCols] = useState(4);
  const [showGridOverlay, setShowGridOverlay] = useState(false);
  const [cropBox, setCropBox] = useState(null); // normalized 0..1 { x, y, w, h }
  const dragStartRef = useRef(null);
  const sheetStageRef = useRef(null);

  const [errorMsg, setErrorMsg] = useState('');
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });

  const itemsRef = useRef(items);
  itemsRef.current = items;

  useEffect(() => {
    if (!open) return undefined;
    return () => {
      itemsRef.current.forEach((it) => {
        if (it.previewUrl) URL.revokeObjectURL(it.previewUrl);
      });
    };
  }, [open]);

  useEffect(() => {
    return () => {
      if (sheetUrl) URL.revokeObjectURL(sheetUrl);
    };
  }, [sheetUrl]);

  if (!open) return null;

  const resetAndClose = () => {
    if (uploading) return;
    items.forEach((it) => {
      if (it.previewUrl) URL.revokeObjectURL(it.previewUrl);
    });
    if (sheetUrl) URL.revokeObjectURL(sheetUrl);
    setItems([]);
    setSheetUrl('');
    setSheetImgEl(null);
    setCropBox(null);
    setErrorMsg('');
    setProgress({ done: 0, total: 0 });
    onClose();
  };

  const addFiles = (fileList) => {
    const files = Array.from(fileList || []);
    if (files.length === 0) return;

    const rejected = [];
    const accepted = [];

    for (const file of files) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        rejected.push(`${file.name} (unsupported format)`);
        continue;
      }
      if (file.size > MAX_SINGLE_BYTES) {
        rejected.push(`${file.name} (exceeds 5 MB)`);
        continue;
      }
      accepted.push({
        uid: nextUid(),
        blob: file,
        fileName: file.name,
        contentType: file.type,
        previewUrl: URL.createObjectURL(file),
        name: cleanNameFromFilename(file.name) || 'Client Logo',
        website_url: '',
        error: '',
      });
    }

    if (accepted.length > 0) {
      setItems((prev) => [...prev, ...accepted]);
    }
    setErrorMsg(
      rejected.length > 0
        ? `Skipped ${rejected.length} file(s): ${rejected.join(', ')}`
        : ''
    );
  };

  const handleSheetSelect = (file) => {
    if (!file) return;
    if (!ALLOWED_TYPES.includes(file.type) || file.type === 'image/svg+xml') {
      setErrorMsg('Please upload a PNG, JPG, or WebP combined logo sheet image.');
      return;
    }
    if (file.size > MAX_SHEET_BYTES) {
      setErrorMsg('Combined sheet image must be 15 MB or smaller.');
      return;
    }
    if (sheetUrl) URL.revokeObjectURL(sheetUrl);
    const nextUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      setSheetImgEl(img);
      setCropBox(null);
      setErrorMsg('');
    };
    img.onerror = () => {
      setErrorMsg('Could not read that image. Please choose another file.');
      URL.revokeObjectURL(nextUrl);
    };
    img.src = nextUrl;
    setSheetUrl(nextUrl);
  };

  const pointerToNormalized = (event) => {
    const rect = sheetStageRef.current?.getBoundingClientRect();
    if (!rect) return null;
    const x = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    const y = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height));
    return { x, y };
  };

  const handleCropPointerDown = (event) => {
    if (!sheetImgEl) return;
    event.preventDefault();
    setShowGridOverlay(false);
    const pt = pointerToNormalized(event);
    if (!pt) return;
    dragStartRef.current = pt;
    setCropBox({ x: pt.x, y: pt.y, w: 0, h: 0 });
  };

  const handleCropPointerMove = (event) => {
    if (!dragStartRef.current) return;
    const pt = pointerToNormalized(event);
    if (!pt) return;
    const start = dragStartRef.current;
    setCropBox({
      x: Math.min(start.x, pt.x),
      y: Math.min(start.y, pt.y),
      w: Math.abs(pt.x - start.x),
      h: Math.abs(pt.y - start.y),
    });
  };

  const handleCropPointerUp = () => {
    if (!dragStartRef.current) return;
    dragStartRef.current = null;
    setCropBox((box) => (!box || box.w < 0.02 || box.h < 0.02 ? null : box));
  };

  const extractRectToQueue = async (normRect, defaultName) => {
    if (!sheetImgEl) return null;
    const sx = Math.round(normRect.x * sheetImgEl.naturalWidth);
    const sy = Math.round(normRect.y * sheetImgEl.naturalHeight);
    const sw = Math.max(1, Math.round(normRect.w * sheetImgEl.naturalWidth));
    const sh = Math.max(1, Math.round(normRect.h * sheetImgEl.naturalHeight));

    const canvas = document.createElement('canvas');
    canvas.width = sw;
    canvas.height = sh;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(sheetImgEl, sx, sy, sw, sh, 0, 0, sw, sh);

    if (isBlankCrop(ctx, sw, sh)) return null;

    const finalCanvas = autoTrim ? trimCanvasMargins(canvas, 12) : canvas;
    const blob = await canvasToBlob(finalCanvas);
    const previewUrl = URL.createObjectURL(blob);

    return {
      uid: nextUid(),
      blob,
      fileName: `${sanitizeSlug(defaultName)}.png`,
      contentType: 'image/png',
      previewUrl,
      name: defaultName,
      website_url: '',
      error: '',
    };
  };

  const handleExtractSelection = async () => {
    if (!cropBox || !sheetImgEl) return;
    setErrorMsg('');
    try {
      const nextNum = items.length + 1;
      const item = await extractRectToQueue(cropBox, `Client ${nextNum}`);
      if (!item) {
        setErrorMsg('That selection looks blank. Drag around a visible logo and try again.');
        return;
      }
      setItems((prev) => [...prev, item]);
      setCropBox(null);
      showToast?.('success', 'Logo extracted to queue below.');
    } catch (err) {
      setErrorMsg(err?.message || 'Unable to crop that selection.');
    }
  };

  const handleExtractGrid = async () => {
    if (!sheetImgEl) return;
    setErrorMsg('');
    const rows = Math.max(1, Math.min(10, Number(gridRows) || 1));
    const cols = Math.max(1, Math.min(10, Number(gridCols) || 1));
    const extracted = [];
    let count = items.length;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const rect = { x: c / cols, y: r / rows, w: 1 / cols, h: 1 / rows };
        const logo = await extractRectToQueue(rect, `Client ${count + 1}`);
        if (logo) {
          extracted.push(logo);
          count++;
        }
      }
    }

    if (extracted.length === 0) {
      setErrorMsg('No non-blank logos found for that grid size. Try adjusting rows/columns or use manual crop.');
      return;
    }
    setItems((prev) => [...prev, ...extracted]);
    setShowGridOverlay(false);
    showToast?.('success', `Extracted ${extracted.length} logos into the queue.`);
  };

  const updateItem = (uid, patch) => {
    setItems((prev) => prev.map((it) => (it.uid === uid ? { ...it, ...patch } : it)));
  };

  const removeItem = (uid) => {
    setItems((prev) => {
      const target = prev.find((it) => it.uid === uid);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((it) => it.uid !== uid);
    });
  };

  const moveItem = (index, delta) => {
    setItems((prev) => {
      const next = index + delta;
      if (next < 0 || next >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(next, 0, moved);
      return copy;
    });
  };

  const handleSaveAll = async () => {
    if (!supabase || items.length === 0) return;

    // Validate all names & optional website URLs before uploading
    let hasValidationError = false;
    const validated = items.map((it) => {
      if (!it.name?.trim()) {
        hasValidationError = true;
        return { ...it, error: 'Company name is required.' };
      }
      const check = validateWebsiteUrl(it.website_url || '');
      if (!check.valid) {
        hasValidationError = true;
        return { ...it, error: check.error };
      }
      return { ...it, website_url: check.url, error: '' };
    });

    if (hasValidationError) {
      setItems(validated);
      setErrorMsg('Please fix the highlighted item errors before saving.');
      return;
    }

    setUploading(true);
    setErrorMsg('');
    setProgress({ done: 0, total: validated.length });

    const failed = [];
    let succeededCount = 0;

    for (let i = 0; i < validated.length; i++) {
      const item = validated[i];
      try {
        const ext = item.contentType === 'image/jpeg'
          ? 'jpg'
          : item.contentType === 'image/webp'
            ? 'webp'
            : item.contentType === 'image/svg+xml'
              ? 'svg'
              : 'png';
        const storagePath = `clients/logos/${Date.now()}-${i}-${sanitizeSlug(item.name)}.${ext}`;

        const { error: uploadErr } = await supabase.storage
          .from('site-media')
          .upload(storagePath, item.blob, { contentType: item.contentType, upsert: false });
        if (uploadErr) throw uploadErr;

        const { data: pubData } = supabase.storage.from('site-media').getPublicUrl(storagePath);

        const { error: insertErr } = await supabase.from('clients').insert({
          name: item.name.trim(),
          logo_url: pubData?.publicUrl || '',
          logo_path: storagePath,
          website_url: item.website_url || '',
          description: '',
          is_published: publishAll,
          sort_order: startingOrder + i,
        });
        if (insertErr) {
          await supabase.storage.from('site-media').remove([storagePath]).catch(() => {});
          throw insertErr;
        }

        if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
        succeededCount++;
      } catch (err) {
        failed.push({
          ...item,
          error: err?.message || 'Upload failed. Please retry.',
        });
      }
      setProgress({ done: i + 1, total: validated.length });
    }

    setUploading(false);
    setItems(failed);

    if (succeededCount > 0) {
      await onLogActivity?.(
        'Bulk Uploaded Client Logos',
        'clients',
        '',
        `Uploaded ${succeededCount} client logo(s) (${publishAll ? 'Published' : 'Hidden'})`
      );
      await onComplete?.();
      showToast?.(
        failed.length === 0 ? 'success' : 'error',
        failed.length === 0
          ? `Successfully saved ${succeededCount} client logo(s).`
          : `Saved ${succeededCount} logo(s); ${failed.length} failed and stayed in the queue.`
      );
    }

    if (failed.length === 0) {
      resetAndClose();
    } else {
      setErrorMsg(`${failed.length} logo(s) failed to save. Fix or retry them below.`);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="bulk-logo-title"
      className="fixed inset-0 z-[70] flex items-center justify-center bg-navy-950/75 p-4 backdrop-blur-sm"
    >
      <div className="flex max-h-[92svh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-line-subtle bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-line-subtle bg-[#FAF9F5] px-6 py-4">
          <div>
            <h2 id="bulk-logo-title" className="font-display text-lg font-bold text-navy-900">
              Bulk Upload Client Logos
            </h2>
            <p className="text-xs text-ink-secondary">
              Upload multiple individual logo files or extract logos from one combined logo sheet image.
            </p>
          </div>
          <button
            type="button"
            disabled={uploading}
            onClick={resetAndClose}
            aria-label="Close bulk upload modal"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-white hover:text-navy-900 disabled:opacity-40"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          {/* Mode Switcher */}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setMode('multi')}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
                mode === 'multi'
                  ? 'bg-navy-900 text-gold-400 shadow-sm'
                  : 'border border-slate-200 bg-white text-ink-secondary hover:border-gold-500 hover:text-navy-900'
              }`}
            >
              <Images className="h-4 w-4" aria-hidden="true" />
              Multiple Logo Files
            </button>
            <button
              type="button"
              onClick={() => setMode('sheet')}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
                mode === 'sheet'
                  ? 'bg-navy-900 text-gold-400 shadow-sm'
                  : 'border border-slate-200 bg-white text-ink-secondary hover:border-gold-500 hover:text-navy-900'
              }`}
            >
              <Scissors className="h-4 w-4" aria-hidden="true" />
              Combined Logo Sheet (Crop / Split)
            </button>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* MODE A — Multiple Files */}
          {mode === 'multi' && (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                addFiles(e.dataTransfer.files);
              }}
              className={`rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-colors ${
                dragActive
                  ? 'border-gold-500 bg-gold-500/10'
                  : 'border-slate-300 bg-[#FAF9F5] hover:border-gold-500/70'
              }`}
            >
              <UploadCloud className="mx-auto h-10 w-10 text-gold-600" aria-hidden="true" />
              <p className="mt-3 font-display text-base font-bold text-navy-900">
                {dragActive ? 'Drop your logo images here' : 'Drag & Drop Multiple Client Logos'}
              </p>
              <p className="mt-1 text-xs text-ink-secondary">
                PNG, JPG, WebP, or SVG (transparent backgrounds supported) · Max 5 MB per logo
              </p>
              <label className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-lg bg-navy-900 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-gold-500 hover:text-navy-950">
                Choose Multiple Images
                <input
                  type="file"
                  multiple
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  onChange={(e) => {
                    addFiles(e.target.files);
                    e.target.value = '';
                  }}
                  className="hidden"
                />
              </label>
            </div>
          )}

          {/* MODE B — Combined Logo Sheet */}
          {mode === 'sheet' && (
            <div className="space-y-4 rounded-2xl border border-slate-200 bg-[#FAF9F5] p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-display text-sm font-bold text-navy-900">
                    Upload Combined Client Logo Sheet
                  </p>
                  <p className="text-xs text-ink-secondary">
                    Drag a box around any individual logo to extract it, or auto-split by rows &amp; columns.
                  </p>
                </div>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-navy-900 px-4 py-2 text-xs font-semibold text-white hover:bg-gold-500 hover:text-navy-950">
                  <UploadCloud className="h-4 w-4" aria-hidden="true" />
                  {sheetUrl ? 'Replace Sheet Image' : 'Choose Sheet Image'}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={(e) => {
                      handleSheetSelect(e.target.files?.[0]);
                      e.target.value = '';
                    }}
                    className="hidden"
                  />
                </label>
              </div>

              {sheetUrl && (
                <>
                  {/* Sheet extraction toolbar */}
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3">
                    <div className="flex flex-wrap items-center gap-3 text-xs">
                      <label className="inline-flex cursor-pointer items-center gap-1.5 font-semibold text-navy-900">
                        <input
                          type="checkbox"
                          checked={autoTrim}
                          onChange={(e) => setAutoTrim(e.target.checked)}
                          className="h-4 w-4 rounded border-slate-300 text-navy-900"
                        />
                        Auto-trim whitespace
                      </label>

                      <button
                        type="button"
                        disabled={!cropBox}
                        onClick={handleExtractSelection}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-gold-500 px-3.5 py-1.5 font-bold text-navy-950 hover:bg-gold-400 disabled:opacity-40"
                      >
                        <Crop className="h-3.5 w-3.5" aria-hidden="true" />
                        Extract Selection
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-semibold text-slate-600">Grid:</span>
                      <input
                        type="number"
                        min={1}
                        max={10}
                        value={gridRows}
                        onChange={(e) => {
                          setGridRows(e.target.value);
                          setShowGridOverlay(true);
                        }}
                        aria-label="Grid rows"
                        className="w-14 rounded-md border border-slate-300 px-2 py-1 text-center font-semibold text-navy-900"
                      />
                      <span className="text-slate-400">×</span>
                      <input
                        type="number"
                        min={1}
                        max={10}
                        value={gridCols}
                        onChange={(e) => {
                          setGridCols(e.target.value);
                          setShowGridOverlay(true);
                        }}
                        aria-label="Grid columns"
                        className="w-14 rounded-md border border-slate-300 px-2 py-1 text-center font-semibold text-navy-900"
                      />
                      <button
                        type="button"
                        onClick={() => setShowGridOverlay((v) => !v)}
                        className="rounded-lg border border-slate-300 px-2.5 py-1.5 font-semibold text-navy-900 hover:border-gold-500"
                      >
                        {showGridOverlay ? 'Hide Grid' : 'Preview Grid'}
                      </button>
                      <button
                        type="button"
                        onClick={handleExtractGrid}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-navy-900 px-3 py-1.5 font-semibold text-white hover:bg-gold-500 hover:text-navy-950"
                      >
                        <Grid3X3 className="h-3.5 w-3.5" aria-hidden="true" />
                        Extract Grid
                      </button>
                    </div>
                  </div>

                  {/* Interactive Crop Stage */}
                  <div
                    ref={sheetStageRef}
                    onPointerDown={handleCropPointerDown}
                    onPointerMove={handleCropPointerMove}
                    onPointerUp={handleCropPointerUp}
                    onPointerLeave={handleCropPointerUp}
                    className="relative mx-auto max-w-full cursor-crosshair select-none overflow-hidden rounded-xl border border-slate-300 bg-white touch-none"
                  >
                    <img
                      src={sheetUrl}
                      alt="Combined client logo sheet"
                      draggable={false}
                      className="block max-h-[420px] w-full object-contain"
                    />

                    {/* Grid preview overlay */}
                    {showGridOverlay && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 grid"
                        style={{
                          gridTemplateRows: `repeat(${Math.max(1, Math.min(10, Number(gridRows) || 1))}, 1fr)`,
                          gridTemplateColumns: `repeat(${Math.max(1, Math.min(10, Number(gridCols) || 1))}, 1fr)`,
                        }}
                      >
                        {Array.from({
                          length:
                            Math.max(1, Math.min(10, Number(gridRows) || 1)) *
                            Math.max(1, Math.min(10, Number(gridCols) || 1)),
                        }).map((_, idx) => (
                          <div
                            key={idx}
                            className="border border-dashed border-gold-500/80 bg-gold-500/5"
                          />
                        ))}
                      </div>
                    )}

                    {/* Manual crop selection rectangle */}
                    {cropBox && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute border-2 border-gold-500 bg-gold-500/15 shadow-[0_0_0_9999px_rgba(16,30,53,0.38)]"
                        style={{
                          left: `${cropBox.x * 100}%`,
                          top: `${cropBox.y * 100}%`,
                          width: `${cropBox.w * 100}%`,
                          height: `${cropBox.h * 100}%`,
                        }}
                      />
                    )}
                  </div>
                </>
              )}
            </div>
          )}

          {/* Staging Queue */}
          {items.length > 0 && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-sm font-bold text-navy-900">
                  Selected Logos Ready to Save ({items.length})
                </h3>
                <div className="flex items-center gap-4 text-xs">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-ink-secondary">
                    <input
                      type="checkbox"
                      checked={checkerBg}
                      onChange={(e) => setCheckerBg(e.target.checked)}
                      className="h-3.5 w-3.5 rounded border-slate-300"
                    />
                    Checkerboard bg
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 font-semibold text-navy-900">
                    <input
                      type="checkbox"
                      checked={publishAll}
                      onChange={(e) => setPublishAll(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-navy-900"
                    />
                    Publish all immediately
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((item, idx) => (
                  <div
                    key={item.uid}
                    className={`rounded-xl border bg-white p-3 shadow-sm ${
                      item.error ? 'border-red-300 bg-red-50/40' : 'border-slate-200'
                    }`}
                  >
                    <div
                      className="flex h-24 w-full items-center justify-center overflow-hidden rounded-lg border border-slate-100 p-2"
                      style={
                        checkerBg
                          ? {
                              backgroundImage:
                                'linear-gradient(45deg, #e5e7eb 25%, transparent 25%), linear-gradient(-45deg, #e5e7eb 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e5e7eb 75%), linear-gradient(-45deg, transparent 75%, #e5e7eb 75%)',
                              backgroundSize: '14px 14px',
                              backgroundPosition: '0 0, 0 7px, 7px -7px, -7px 0',
                            }
                          : { backgroundColor: '#FAF9F5' }
                      }
                    >
                      <img
                        src={item.previewUrl}
                        alt={item.name}
                        className="max-h-full max-w-full object-contain"
                      />
                    </div>

                    <div className="mt-2.5 space-y-2">
                      <input
                        type="text"
                        value={item.name}
                        onChange={(e) => updateItem(item.uid, { name: e.target.value, error: '' })}
                        placeholder="Company name *"
                        aria-label={`Company name for logo ${idx + 1}`}
                        className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-navy-900 focus:border-navy-900 focus:outline-none focus:ring-1 focus:ring-gold-500"
                      />
                      <input
                        type="text"
                        inputMode="url"
                        value={item.website_url}
                        onChange={(e) =>
                          updateItem(item.uid, { website_url: e.target.value, error: '' })
                        }
                        placeholder="Website URL (optional)"
                        aria-label={`Website URL for logo ${idx + 1}`}
                        className="w-full rounded-md border border-slate-200 px-2.5 py-1 text-[11px] text-slate-700 focus:border-navy-900 focus:outline-none focus:ring-1 focus:ring-gold-500"
                      />
                      {item.error && (
                        <p className="text-[11px] font-medium text-red-600">{item.error}</p>
                      )}
                    </div>

                    <div className="mt-2.5 flex items-center justify-between border-t border-slate-100 pt-2">
                      <span className="font-numeric text-[11px] font-semibold text-slate-400">
                        #{idx + 1}
                      </span>
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          disabled={idx === 0 || uploading}
                          onClick={() => moveItem(idx, -1)}
                          aria-label="Move logo up"
                          className="rounded border border-slate-200 p-1 text-slate-600 hover:border-gold-500 hover:text-navy-900 disabled:opacity-35"
                        >
                          <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === items.length - 1 || uploading}
                          onClick={() => moveItem(idx, 1)}
                          aria-label="Move logo down"
                          className="rounded border border-slate-200 p-1 text-slate-600 hover:border-gold-500 hover:text-navy-900 disabled:opacity-35"
                        >
                          <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={uploading}
                          onClick={() => removeItem(item.uid)}
                          aria-label="Remove logo"
                          className="rounded border border-slate-200 p-1 text-red-600 hover:border-red-300 hover:bg-red-50 disabled:opacity-35"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line-subtle bg-[#FAF9F5] px-6 py-4">
          <div className="text-xs font-medium text-ink-secondary">
            {uploading ? (
              <span className="inline-flex items-center gap-2 text-navy-900">
                <Loader2 className="h-4 w-4 animate-spin text-gold-600" aria-hidden="true" />
                Uploading {progress.done} of {progress.total} logo(s)…
              </span>
            ) : items.length > 0 ? (
              <span className="inline-flex items-center gap-1.5 text-emerald-700">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                {items.length} logo(s) queued — will save as {publishAll ? 'Published' : 'Hidden'}
              </span>
            ) : (
              'Add multiple logo files or extract from a combined sheet image.'
            )}
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={uploading}
              onClick={resetAndClose}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-navy-900 hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={items.length === 0 || uploading}
              onClick={handleSaveAll}
              className="inline-flex items-center gap-2 rounded-lg bg-navy-900 px-5 py-2 text-sm font-semibold text-white hover:bg-gold-500 hover:text-navy-950 disabled:opacity-50"
            >
              {uploading ? 'Saving…' : `Save All (${items.length})`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
