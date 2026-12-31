import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  AlertCircle,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  Loader2,
  Maximize2,
  Minimize2,
  Monitor,
  ShieldCheck,
  Smartphone,
  Tablet,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { extractHtmlBrochureAssets, getCachedHtmlText } from '../lib/htmlBrochureAssets';

const CSP_META =
  '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\' https: data:; img-src https: data: blob:; font-src https: data:; media-src https: data: blob:;">';

/**
 * Wraps uploaded HTML with a strict Content Security Policy so that scripts,
 * forms, popups, and parent/admin-panel access are completely blocked even
 * before the iframe sandbox="" attribute takes effect.
 */
function buildIsolatedSrcDoc(rawHtml = '') {
  const trimmed = String(rawHtml || '');
  // Strip <script> and <base> tags defensively in addition to sandbox="" and CSP
  const stripped = trimmed
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<base\b[^>]*>/gi, '');

  if (/<head\b[^>]*>/i.test(stripped)) {
    return stripped.replace(/<head\b([^>]*)>/i, `<head$1>${CSP_META}`);
  }
  if (/<html\b[^>]*>/i.test(stripped)) {
    return stripped.replace(/<html\b([^>]*)>/i, `<html$1><head>${CSP_META}</head>`);
  }
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" />${CSP_META}</head><body>${stripped}</body></html>`;
}

export function HtmlBrochureViewerModal({
  documentItem,
  onClose,
  onDownload,
  returnFocusRef,
}) {
  const shouldReduceMotion = useReducedMotion();
  const [viewport, setViewport] = useState('desktop'); // 'desktop' | 'tablet' | 'mobile'
  const [fullscreen, setFullscreen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [rawHtml, setRawHtml] = useState('');
  const [pageIdx, setPageIdx] = useState(0);
  const [zoom, setZoom] = useState(1);

  const modalRef = useRef(null);

  useEffect(() => {
    if (!documentItem) return undefined;

    setViewport('desktop');
    setFullscreen(false);
    setError('');
    setRawHtml('');
    setPageIdx(0);
    setZoom(1);

    // If local preview passed HTML text directly, use it without fetching
    if (typeof documentItem.localHtmlText === 'string') {
      setRawHtml(documentItem.localHtmlText);
      setLoading(false);
      return undefined;
    }

    const url = documentItem.public_url;
    if (!url) {
      setError('No brochure file URL is available.');
      return undefined;
    }

    const cached = getCachedHtmlText(url);
    if (cached) {
      setRawHtml(cached);
      setLoading(false);
      return undefined;
    }

    const controller = new AbortController();
    setLoading(true);

    fetch(url, { signal: controller.signal, credentials: 'omit' })
      .then((res) => {
        if (!res.ok) throw new Error(`Unable to load brochure preview (HTTP ${res.status}).`);
        return res.text();
      })
      .then((text) => {
        setRawHtml(text);
        setLoading(false);
      })
      .catch((err) => {
        if (err?.name === 'AbortError') return;
        setError(err?.message || 'Unable to load brochure preview. You can still open or download it.');
        setLoading(false);
      });

    return () => controller.abort();
  }, [documentItem]);

  const flipbook = useMemo(() => extractHtmlBrochureAssets(rawHtml), [rawHtml]);
  const hasFlipbookPages = flipbook.pageCount > 0;
  const totalPages = flipbook.pageCount;

  const isSpreadView = hasFlipbookPages && viewport !== 'mobile' && totalPages > 1;

  const visibleIndices = useMemo(() => {
    if (!hasFlipbookPages) return [];
    if (!isSpreadView || pageIdx === 0 || pageIdx >= totalPages - 1) {
      return [Math.min(pageIdx, totalPages - 1)];
    }
    const right = pageIdx + 1;
    return right < totalPages ? [pageIdx, right] : [pageIdx];
  }, [hasFlipbookPages, isSpreadView, pageIdx, totalPages]);

  const pageLabel = useMemo(() => {
    if (!hasFlipbookPages) return '';
    if (totalPages === 1) return 'Page 1 / 1';
    if (pageIdx === 0) return `Front cover · 1 / ${totalPages}`;
    if (pageIdx >= totalPages - 1) return `Back cover · ${totalPages} / ${totalPages}`;
    if (isSpreadView && pageIdx + 1 < totalPages) {
      return `Pages ${pageIdx + 1}–${pageIdx + 2} / ${totalPages}`;
    }
    return `Page ${pageIdx + 1} / ${totalPages}`;
  }, [hasFlipbookPages, totalPages, pageIdx, isSpreadView]);

  const goPrev = () => {
    setPageIdx((cur) => {
      if (cur <= 0) return 0;
      if (!isSpreadView) return cur - 1;
      if (cur <= 2) return 0;
      return cur - 2;
    });
  };

  const goNext = () => {
    setPageIdx((cur) => {
      if (cur >= totalPages - 1) return totalPages - 1;
      if (!isSpreadView) return cur + 1;
      if (cur === 0) return 1;
      return Math.min(totalPages - 1, cur + 2);
    });
  };

  useEffect(() => {
    if (!documentItem) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose?.();
      } else if (hasFlipbookPages && e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      } else if (hasFlipbookPages && e.key === 'ArrowRight') {
        e.preventDefault();
        goNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
      if (returnFocusRef?.current) {
        try {
          returnFocusRef.current.focus();
        } catch {
          // Ignore focus restore issues
        }
      }
    };
  }, [documentItem, onClose, returnFocusRef, hasFlipbookPages, isSpreadView, totalPages]);

  const safeSrcDoc = useMemo(() => (rawHtml ? buildIsolatedSrcDoc(rawHtml) : ''), [rawHtml]);

  const frameWidthClass =
    viewport === 'mobile'
      ? 'w-[390px] max-w-full shadow-2xl border border-white/15 rounded-xl'
      : viewport === 'tablet'
        ? 'w-[768px] max-w-full shadow-2xl border border-white/15 rounded-xl'
        : 'w-full rounded-lg';

  const canOpenDirect = Boolean(
    documentItem?.public_url && /^https?:\/\//i.test(documentItem.public_url)
  );

  return (
    <AnimatePresence>
      {documentItem && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={`Brochure Preview: ${documentItem.title || 'Brochure'}`}
          initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0 }}
          transition={{ duration: shouldReduceMotion ? 0 : 0.2 }}
          className="fixed inset-0 z-[80] flex items-center justify-center bg-[#070f1d]/88 p-2 backdrop-blur-sm sm:p-4"
        >
          <motion.div
            ref={modalRef}
            initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, scale: 0.97, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.98, y: 8 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.22 }}
            className={`flex flex-col overflow-hidden border border-gold-500/25 bg-[#0f1f38] text-white shadow-2xl ${
              fullscreen
                ? 'h-screen w-screen rounded-none'
                : 'h-[92svh] w-full max-w-7xl rounded-2xl'
            }`}
          >
            {/* Header Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#0b182c] px-4 py-3 sm:px-5">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-gold-500/40 bg-gold-500/15 text-gold-300">
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="truncate font-display text-sm font-bold text-white sm:text-base">
                      {documentItem.title || 'Brochure Preview'}
                    </h2>
                  </div>
                  <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-300">
                    <ShieldCheck className="h-3 w-3 text-emerald-400" aria-hidden="true" />
                    <span>{hasFlipbookPages ? pageLabel : 'Safe brochure preview'}</span>
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* Responsive Viewport Controls */}
                <div className="hidden items-center rounded-lg border border-white/15 bg-white/5 p-0.5 sm:flex">
                  {[
                    { id: 'desktop', label: 'Desktop view', icon: Monitor },
                    { id: 'tablet', label: 'Tablet view', icon: Tablet },
                    { id: 'mobile', label: 'Mobile view', icon: Smartphone },
                  ].map(({ id, label, icon: Icon }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setViewport(id)}
                      aria-label={label}
                      aria-pressed={viewport === id}
                      className={`rounded-md p-1.5 transition-colors ${
                        viewport === id
                          ? 'bg-gold-500 text-navy-950'
                          : 'text-slate-300 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setFullscreen((v) => !v)}
                  aria-label={fullscreen ? 'Exit full screen' : 'Full screen preview'}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-semibold text-white hover:border-gold-400 hover:text-gold-300"
                >
                  {fullscreen ? (
                    <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span className="hidden md:inline">{fullscreen ? 'Exit' : 'Fullscreen'}</span>
                </button>

                {canOpenDirect && (
                  <a
                    href={documentItem.public_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-gold-400/50 bg-gold-500/15 px-3 py-1.5 text-xs font-semibold text-gold-300 hover:bg-gold-500 hover:text-navy-950"
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    Open Brochure
                  </a>
                )}

                {onDownload && documentItem.public_url && (
                  <button
                    type="button"
                    onClick={() => onDownload(documentItem)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-gold-500 px-3 py-1.5 text-xs font-bold text-navy-950 hover:bg-gold-400"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Download</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close preview"
                  className="rounded-lg border border-white/15 bg-white/5 p-1.5 text-slate-300 hover:border-red-400/60 hover:bg-red-500/20 hover:text-white"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Viewer Body */}
            <div className="relative flex min-h-0 flex-1 overflow-auto bg-[#0a1526] p-3 sm:p-5">
              {loading ? (
                <div className="m-auto flex flex-col items-center justify-center gap-3 text-slate-300">
                  <Loader2 className="h-7 w-7 animate-spin text-gold-400" aria-hidden="true" />
                  <p className="text-xs font-medium">Loading brochure preview…</p>
                </div>
              ) : error ? (
                <div className="m-auto flex max-w-md flex-col items-center justify-center gap-3 text-center">
                  <AlertCircle className="h-9 w-9 text-amber-400" aria-hidden="true" />
                  <p className="text-sm font-semibold text-white">Preview unavailable</p>
                  <p className="text-xs text-slate-300">{error}</p>
                  {canOpenDirect && (
                    <a
                      href={documentItem.public_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-gold-500 px-5 py-2 text-xs font-bold text-navy-950 hover:bg-gold-400"
                    >
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      Open in New Tab
                    </a>
                  )}
                </div>
              ) : hasFlipbookPages ? (
                <>
                  {totalPages > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={goPrev}
                        disabled={pageIdx <= 0}
                        aria-label="Previous page"
                        className="fixed left-4 top-1/2 z-10 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-navy-900/85 text-white shadow-lg backdrop-blur transition-colors hover:border-gold-400 hover:bg-gold-500 hover:text-navy-950 disabled:cursor-not-allowed disabled:opacity-30 sm:flex"
                      >
                        <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={goNext}
                        disabled={pageIdx >= totalPages - 1}
                        aria-label="Next page"
                        className="fixed right-4 top-1/2 z-10 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-navy-900/85 text-white shadow-lg backdrop-blur transition-colors hover:border-gold-400 hover:bg-gold-500 hover:text-navy-950 disabled:cursor-not-allowed disabled:opacity-30 sm:flex"
                      >
                        <ChevronRight className="h-5 w-5" aria-hidden="true" />
                      </button>
                    </>
                  )}

                  <div
                    className={`m-auto flex shrink-0 items-center justify-center rounded-lg shadow-[0_24px_60px_-15px_rgba(0,0,0,0.85)] transition-transform duration-200 ${
                      visibleIndices.length === 2 ? 'gap-0.5 bg-slate-900' : 'bg-white'
                    }`}
                    style={{
                      transform: zoom === 1 ? undefined : `scale(${zoom})`,
                      transformOrigin: 'center center',
                    }}
                  >
                    {visibleIndices.map((idx) => (
                      <img
                        key={idx}
                        src={flipbook.pageUrls[idx]}
                        alt={`${documentItem.title || 'Brochure'} — Page ${idx + 1}`}
                        className={`block w-auto bg-white object-contain ${
                          viewport === 'mobile'
                            ? 'max-h-[calc(92svh-11rem)] max-w-[350px]'
                            : viewport === 'tablet'
                              ? 'max-h-[calc(92svh-11rem)] max-w-[360px]'
                              : fullscreen
                                ? visibleIndices.length === 2
                                  ? 'max-h-[calc(100svh-10.5rem)] max-w-[44vw]'
                                  : 'max-h-[calc(100svh-10.5rem)] max-w-[82vw]'
                                : visibleIndices.length === 2
                                  ? 'max-h-[calc(92svh-11rem)] max-w-[43vw]'
                                  : 'max-h-[calc(92svh-11rem)] max-w-[80vw]'
                        }`}
                      />
                    ))}
                  </div>
                </>
              ) : (
                <iframe
                  title={documentItem.title || 'Brochure Preview'}
                  srcDoc={safeSrcDoc}
                  sandbox=""
                  referrerPolicy="no-referrer"
                  className={`m-auto h-full min-h-[420px] bg-white transition-all duration-300 ${frameWidthClass}`}
                />
              )}
            </div>

            {hasFlipbookPages && !loading && !error && (
              <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-[#0b182c] px-4 py-2.5 text-xs sm:px-5">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={goPrev}
                    disabled={pageIdx <= 0}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/20 px-3 py-1.5 font-semibold text-white hover:border-gold-400 hover:text-gold-300 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    Prev
                  </button>
                  <span className="min-w-[130px] text-center font-numeric font-semibold text-gold-300">
                    {pageLabel}
                  </span>
                  <button
                    type="button"
                    onClick={goNext}
                    disabled={pageIdx >= totalPages - 1}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/20 px-3 py-1.5 font-semibold text-white hover:border-gold-400 hover:text-gold-300 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Next
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <p className="hidden text-[11px] text-slate-400 md:block">
                  Use ← / → arrow keys or Esc to close
                </p>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.max(0.6, Number((z - 0.2).toFixed(2))))}
                    aria-label="Zoom out"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/20 text-white hover:border-gold-400"
                  >
                    <ZoomOut className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setZoom(1)}
                    className="min-w-[48px] rounded-lg border border-white/15 px-2 py-1 text-center font-mono text-xs font-semibold text-gold-300 hover:border-gold-400"
                  >
                    {Math.round(zoom * 100)}%
                  </button>
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.min(2, Number((z + 0.2).toFixed(2))))}
                    aria-label="Zoom in"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/20 text-white hover:border-gold-400"
                  >
                    <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </footer>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
