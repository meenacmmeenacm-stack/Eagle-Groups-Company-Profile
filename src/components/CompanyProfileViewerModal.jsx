import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  Loader2,
  Maximize2,
  Minimize2,
  PanelLeft,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { pdfjsLib } from '../lib/pdfThumbnail';
import { formatFileSize } from '../lib/uploadLimits';

/**
 * Lazy-rendered thumbnail for a single PDF page inside the viewer strip.
 */
function LazyPageThumbnail({ pdfDoc, pageNum, isActive, onSelect }) {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const [visible, setVisible] = useState(pageNum <= 6);
  const [rendered, setRendered] = useState(false);

  useEffect(() => {
    if (visible) return undefined;
    const el = wrapRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '120px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [visible]);

  useEffect(() => {
    if (!visible || !pdfDoc || rendered) return undefined;
    let cancelled = false;
    let task = null;

    pdfDoc
      .getPage(pageNum)
      .then((page) => {
        if (cancelled || !canvasRef.current) return undefined;
        const base = page.getViewport({ scale: 1 });
        const scale = Math.min(0.45, 110 / base.width);
        const viewport = page.getViewport({ scale });
        const canvas = canvasRef.current;
        canvas.width = Math.max(1, Math.round(viewport.width));
        canvas.height = Math.max(1, Math.round(viewport.height));
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        task = page.render({ canvasContext: ctx, viewport });
        return task.promise;
      })
      .then(() => {
        if (!cancelled) setRendered(true);
      })
      .catch(() => {
        // Ignore cancelled thumbnail render
      });

    return () => {
      cancelled = true;
      try {
        task?.cancel();
      } catch {
        // Ignore cancel errors
      }
    };
  }, [visible, pdfDoc, pageNum, rendered]);

  return (
    <button
      ref={wrapRef}
      type="button"
      onClick={() => onSelect(pageNum)}
      aria-label={`Go to page ${pageNum}`}
      aria-current={isActive ? 'page' : undefined}
      className={`group flex w-full shrink-0 flex-col items-center gap-1 rounded-xl border p-1.5 transition-all lg:w-auto ${
        isActive
          ? 'border-gold-500 bg-gold-500/20 shadow-md'
          : 'border-white/10 bg-white/5 hover:border-gold-400/60 hover:bg-white/10'
      }`}
    >
      <div className="relative flex aspect-[3/4] w-14 items-center justify-center overflow-hidden rounded-md bg-white shadow-sm lg:w-full">
        <canvas
          ref={canvasRef}
          className={`max-h-full max-w-full object-contain transition-opacity duration-200 ${
            rendered ? 'opacity-100' : 'opacity-0'
          }`}
        />
        {!rendered && (
          <span className="absolute inset-0 animate-pulse bg-slate-200" aria-hidden="true" />
        )}
      </div>
      <span
        className={`font-mono text-[0.65rem] font-bold ${
          isActive ? 'text-gold-300' : 'text-slate-300'
        }`}
      >
        {pageNum}
      </span>
    </button>
  );
}

export function CompanyProfileViewerModal({
  documentItem,
  onClose,
  onDownload,
  returnFocusRef,
}) {
  const modalRef = useRef(null);
  const closeButtonRef = useRef(null);
  const canvasRef = useRef(null);
  const renderTaskRef = useRef(null);
  const touchStartXRef = useRef(null);
  const touchStartYRef = useRef(null);
  const previouslyFocusedRef = useRef(null);
  const shouldReduceMotion = useReducedMotion();

  const [pdfDoc, setPdfDoc] = useState(null);
  const [pageNumber, setPageNumber] = useState(1);
  const [direction, setDirection] = useState(1);
  const [pageInput, setPageInput] = useState('1');
  const [numPages, setNumPages] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [loading, setLoading] = useState(false);
  const [pageRendering, setPageRendering] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [showThumbs, setShowThumbs] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const pdfUrl = documentItem?.public_url || '';

  // Load PDF document lazily when opened
  useEffect(() => {
    if (!documentItem || !pdfUrl) {
      setPdfDoc(null);
      setNumPages(0);
      setPageNumber(1);
      setPageInput('1');
      setErrorMsg('');
      return undefined;
    }

    let cancelled = false;
    let loaded = null;
    setLoading(true);
    setErrorMsg('');
    setPageNumber(1);
    setPageInput('1');
    setZoom(1);

    const loadingTask = pdfjsLib.getDocument({
      url: pdfUrl,
      withCredentials: false,
      disableAutoFetch: true,
      disableStream: false,
    });

    loadingTask.promise
      .then((doc) => {
        if (cancelled) {
          if (typeof doc?.cleanup === 'function') {
            Promise.resolve(doc.cleanup()).catch(() => {});
          }
          if (typeof loadingTask.destroy === 'function') {
            Promise.resolve(loadingTask.destroy()).catch(() => {});
          }
          return;
        }
        loaded = doc;
        setPdfDoc(doc);
        setNumPages(doc.numPages || 1);
      })
      .catch((error) => {
        if (cancelled) return;
        console.error('[Company Profile Viewer Load Error]', error);
        setErrorMsg(
          'Sorry, this PDF could not be loaded inside the viewer. You can still open it in a new tab or download the file below.'
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
      try {
        renderTaskRef.current?.cancel();
      } catch {
        // Ignore cancel errors
      }
      if (loaded && typeof loaded.cleanup === 'function') {
        Promise.resolve(loaded.cleanup()).catch(() => {});
      }
      if (typeof loadingTask.destroy === 'function') {
        Promise.resolve(loadingTask.destroy()).catch(() => {});
      }
    };
  }, [documentItem, pdfUrl]);

  // Render active page lazily to canvas
  useEffect(() => {
    if (!pdfDoc || !canvasRef.current) return undefined;
    let cancelled = false;
    setPageRendering(true);

    const renderPage = async () => {
      try {
        renderTaskRef.current?.cancel();
      } catch {
        // Ignore cancel errors
      }
      try {
        const page = await pdfDoc.getPage(pageNumber);
        if (cancelled || !canvasRef.current) return;

        const base = page.getViewport({ scale: 1 });
        const container = canvasRef.current.parentElement;
        const maxW = Math.max(260, (container?.clientWidth || 900) - 32);
        const maxH = Math.max(300, (container?.clientHeight || 680) - 28);
        const fitScale = Math.min(maxW / base.width, maxH / base.height, 1.8);
        const finalScale = Math.max(0.4, fitScale * zoom);
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const viewport = page.getViewport({ scale: finalScale * dpr });

        const canvas = canvasRef.current;
        canvas.width = Math.max(1, Math.round(viewport.width));
        canvas.height = Math.max(1, Math.round(viewport.height));
        canvas.style.width = `${Math.round(viewport.width / dpr)}px`;
        canvas.style.height = `${Math.round(viewport.height / dpr)}px`;

        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        const task = page.render({ canvasContext: ctx, viewport });
        renderTaskRef.current = task;
        await task.promise;
      } catch (err) {
        if (err?.name !== 'RenderingCancelledException' && !cancelled) {
          console.error('[PDF Page Render Error]', err);
        }
      } finally {
        if (!cancelled) setPageRendering(false);
      }
    };

    renderPage();
    return () => {
      cancelled = true;
    };
  }, [pdfDoc, pageNumber, zoom, isFullscreen, showThumbs]);

  const goToPage = useCallback(
    (next) => {
      const clamped = Math.min(Math.max(1, next), numPages || 1);
      setPageNumber((current) => {
        if (clamped !== current) setDirection(clamped > current ? 1 : -1);
        return clamped;
      });
      setPageInput(String(clamped));
    },
    [numPages]
  );

  const goPrev = useCallback(() => goToPage(pageNumber - 1), [goToPage, pageNumber]);
  const goNext = useCallback(() => goToPage(pageNumber + 1), [goToPage, pageNumber]);

  const toggleFullscreen = useCallback(async () => {
    if (!modalRef.current) return;
    try {
      if (!document.fullscreenElement) await modalRef.current.requestFullscreen();
      else await document.exitFullscreen();
    } catch {
      // Fullscreen optional on unsupported browsers
    }
  }, []);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Keyboard arrows, Esc & body scroll lock
  useEffect(() => {
    if (!documentItem) return undefined;
    previouslyFocusedRef.current = returnFocusRef?.current || document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();

    const onKeyDown = (event) => {
      if (event.target?.tagName === 'INPUT') {
        if (event.key === 'Escape') {
          event.preventDefault();
          onClose();
        }
        return;
      }
      if (event.key === 'Escape') {
        event.preventDefault();
        if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
        else onClose();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        goPrev();
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        goNext();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKeyDown);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      previouslyFocusedRef.current?.focus?.();
    };
  }, [documentItem, onClose, returnFocusRef, goPrev, goNext]);

  // Mobile swipe handlers
  const handleTouchStart = (event) => {
    const touch = event.touches?.[0];
    if (!touch || zoom > 1.15) return;
    touchStartXRef.current = touch.clientX;
    touchStartYRef.current = touch.clientY;
  };

  const handleTouchEnd = (event) => {
    if (touchStartXRef.current === null || touchStartYRef.current === null) return;
    const touch = event.changedTouches?.[0];
    if (!touch) return;
    const dx = touch.clientX - touchStartXRef.current;
    const dy = touch.clientY - touchStartYRef.current;
    touchStartXRef.current = null;
    touchStartYRef.current = null;

    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.3) {
      if (dx < 0) goNext();
      else goPrev();
    }
  };

  const submitPageJump = (event) => {
    event.preventDefault();
    const parsed = parseInt(pageInput, 10);
    if (Number.isFinite(parsed)) goToPage(parsed);
    else setPageInput(String(pageNumber));
  };

  return (
    <AnimatePresence>
      {documentItem && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="company-profile-viewer-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[95] flex flex-col bg-navy-950/96 text-white backdrop-blur-sm"
        >
          <div ref={modalRef} className="flex h-full w-full flex-col overflow-hidden bg-navy-950">
            {/* Top Toolbar */}
            <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-navy-900 px-4 py-3 sm:px-6">
              <div className="flex min-w-0 items-center gap-3">
                <button
                  type="button"
                  onClick={() => setShowThumbs((v) => !v)}
                  aria-label={showThumbs ? 'Hide page thumbnails' : 'Show page thumbnails'}
                  className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                    showThumbs
                      ? 'border-gold-500/60 bg-gold-500/15 text-gold-300'
                      : 'border-white/20 text-slate-300 hover:border-gold-400 hover:text-white'
                  }`}
                >
                  <PanelLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <div className="min-w-0">
                  <h2
                    id="company-profile-viewer-title"
                    className="truncate font-display text-sm font-bold sm:text-base"
                  >
                    {documentItem.title}
                  </h2>
                  <p className="truncate text-[0.7rem] text-slate-300">
                    {documentItem.category || 'Company Profile'} ·{' '}
                    {formatFileSize(documentItem.file_size_bytes)}
                    {numPages > 0 ? ` · ${numPages} ${numPages === 1 ? 'page' : 'pages'}` : ''}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {onDownload && (
                  <button
                    type="button"
                    onClick={() => onDownload(documentItem)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-gold-500 px-3.5 py-2 text-xs font-bold text-navy-950 transition-colors hover:bg-gold-400"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Download PDF</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={toggleFullscreen}
                  aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/20 text-white hover:border-gold-400 hover:text-gold-300"
                >
                  {isFullscreen ? (
                    <Minimize2 className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Maximize2 className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>

                <button
                  ref={closeButtonRef}
                  type="button"
                  onClick={onClose}
                  aria-label="Close document viewer"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/20 text-white hover:border-gold-400 hover:text-gold-300"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </header>

            {/* Main Viewer Area */}
            <div className="flex min-h-0 flex-1 flex-col-reverse lg:flex-row">
              {/* Lazy Page Thumbnails Strip / Sidebar */}
              {showThumbs && pdfDoc && numPages > 1 && (
                <aside
                  aria-label="Page thumbnails"
                  className="flex shrink-0 gap-2 overflow-x-auto border-t border-white/10 bg-navy-900/90 p-2.5 lg:w-32 lg:flex-col lg:overflow-y-auto lg:overflow-x-hidden lg:border-r lg:border-t-0"
                >
                  {Array.from({ length: numPages }, (_, i) => i + 1).map((n) => (
                    <LazyPageThumbnail
                      key={n}
                      pdfDoc={pdfDoc}
                      pageNum={n}
                      isActive={n === pageNumber}
                      onSelect={goToPage}
                    />
                  ))}
                </aside>
              )}

              {/* Active Page Stage */}
              <div
                onTouchStart={handleTouchStart}
                onTouchEnd={handleTouchEnd}
                className="relative flex min-h-0 flex-1 items-center justify-center overflow-auto bg-[radial-gradient(circle_at_center,#1e3254_0%,#0a1424_80%)] p-3 sm:p-6"
              >
                {loading && (
                  <div className="flex flex-col items-center gap-3 text-slate-300" role="status">
                    <Loader2 className="h-9 w-9 animate-spin text-gold-400" aria-hidden="true" />
                    <p className="text-sm font-medium">Loading document…</p>
                  </div>
                )}

                {!loading && errorMsg && (
                  <div className="max-w-md rounded-2xl border border-gold-500/35 bg-navy-900 p-6 text-center shadow-xl">
                    <AlertCircle className="mx-auto h-9 w-9 text-gold-400" aria-hidden="true" />
                    <p className="mt-3 text-sm leading-relaxed text-slate-200">{errorMsg}</p>
                    <div className="mt-5 flex flex-wrap justify-center gap-3">
                      <a
                        href={pdfUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 px-4 py-2 text-xs font-semibold text-white hover:border-gold-400"
                      >
                        <ExternalLink className="h-3.5 w-3.5" /> Open in new tab
                      </a>
                      {onDownload && (
                        <button
                          type="button"
                          onClick={() => onDownload(documentItem)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-gold-500 px-4 py-2 text-xs font-bold text-navy-950 hover:bg-gold-400"
                        >
                          <Download className="h-3.5 w-3.5" /> Download PDF
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {!loading && !errorMsg && pdfDoc && (
                  <>
                    {/* Floating Prev/Next on desktop */}
                    {numPages > 1 && (
                      <>
                        <button
                          type="button"
                          onClick={goPrev}
                          disabled={pageNumber <= 1}
                          aria-label="Previous page"
                          className="absolute left-3 top-1/2 z-10 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-navy-900/80 text-white shadow-lg backdrop-blur transition-colors hover:border-gold-400 hover:bg-gold-500 hover:text-navy-950 disabled:cursor-not-allowed disabled:opacity-30 sm:flex"
                        >
                          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={goNext}
                          disabled={pageNumber >= numPages}
                          aria-label="Next page"
                          className="absolute right-3 top-1/2 z-10 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-navy-900/80 text-white shadow-lg backdrop-blur transition-colors hover:border-gold-400 hover:bg-gold-500 hover:text-navy-950 disabled:cursor-not-allowed disabled:opacity-30 sm:flex"
                        >
                          <ChevronRight className="h-5 w-5" aria-hidden="true" />
                        </button>
                      </>
                    )}

                    <motion.div
                      key={pageNumber}
                      initial={
                        shouldReduceMotion
                          ? { opacity: 0.9 }
                          : { opacity: 0.4, x: direction * 28, rotateY: direction * -6 }
                      }
                      animate={{ opacity: 1, x: 0, rotateY: 0 }}
                      transition={
                        shouldReduceMotion
                          ? { duration: 0.01 }
                          : { duration: 0.24, ease: [0.22, 1, 0.36, 1] }
                      }
                      className="relative"
                    >
                      <canvas
                        ref={canvasRef}
                        aria-label={`Page ${pageNumber} of ${numPages}`}
                        className="block rounded-lg bg-white shadow-[0_24px_60px_-15px_rgba(0,0,0,0.8)]"
                      />
                      {pageRendering && (
                        <div className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-lg bg-white/35 backdrop-blur-[1px]">
                          <Loader2 className="h-7 w-7 animate-spin text-navy-900" aria-hidden="true" />
                        </div>
                      )}
                    </motion.div>
                  </>
                )}
              </div>
            </div>

            {/* Bottom Controls */}
            {!loading && !errorMsg && pdfDoc && (
              <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-navy-900 px-4 py-2.5 text-xs sm:px-6">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={goPrev}
                    disabled={pageNumber <= 1}
                    aria-label="Previous page"
                    className="inline-flex items-center gap-1 rounded-lg border border-white/20 px-3 py-1.5 font-semibold text-white hover:border-gold-400 hover:text-gold-300 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    Prev
                  </button>

                  <form onSubmit={submitPageJump} className="flex items-center gap-1.5">
                    <span className="text-slate-300">Page</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      aria-label="Jump to page number"
                      value={pageInput}
                      onChange={(e) => setPageInput(e.target.value)}
                      onBlur={submitPageJump}
                      className="w-11 rounded-md border border-white/20 bg-navy-950 px-1.5 py-1 text-center font-mono text-xs font-bold text-gold-300 focus:border-gold-400 focus:outline-none"
                    />
                    <span className="font-mono text-slate-300">/ {numPages}</span>
                  </form>

                  <button
                    type="button"
                    onClick={goNext}
                    disabled={pageNumber >= numPages}
                    aria-label="Next page"
                    className="inline-flex items-center gap-1 rounded-lg border border-white/20 px-3 py-1.5 font-semibold text-white hover:border-gold-400 hover:text-gold-300 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Next
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <p className="hidden text-[0.68rem] text-slate-400 md:block">
                  Use ← / → arrow keys, swipe on mobile, or Esc to close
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
                    onClick={() => setZoom((z) => Math.min(2.4, Number((z + 0.2).toFixed(2))))}
                    aria-label="Zoom in"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/20 text-white hover:border-gold-400"
                  >
                    <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </footer>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
