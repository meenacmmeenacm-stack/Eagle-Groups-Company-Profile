import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  Loader2,
  Maximize2,
  Minimize2,
  X,
  ZoomIn,
  ZoomOut,
  AlertCircle,
} from 'lucide-react';
import { pdfjsLib } from '../../lib/pdfThumbnail';
import { formatFileSize } from '../../lib/uploadLimits';

export function PresentationPreviewModal({
  presentation,
  onClose,
  onDownload,
  returnFocusRef,
}) {
  const modalRef = useRef(null);
  const closeButtonRef = useRef(null);
  const canvasRef = useRef(null);
  const renderTaskRef = useRef(null);
  const previouslyFocusedRef = useRef(null);
  const shouldReduceMotion = useReducedMotion();

  const [pdfDoc, setPdfDoc] = useState(null);
  const [pageNumber, setPageNumber] = useState(1);
  const [numPages, setNumPages] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [officeViewerProvider, setOfficeViewerProvider] = useState('office'); // 'office' | 'google'

  // Determine preview strategy:
  // 1. Companion PDF (or uploaded PDF presentation) -> crisp in-page pdfjs-dist viewer
  // 2. Public PPT/PPTX without companion PDF -> Microsoft Office Online / Google Docs viewer
  // 3. Restricted/non-public PPT/PPTX without companion PDF -> safe download notice only
  const pdfUrl = presentation
    ? presentation.preview_pdf_url ||
      (presentation.file_format === 'PDF' ? presentation.public_url : '')
    : '';
  const isHttpPublic = Boolean(
    presentation?.public_url &&
      /^https:\/\//i.test(presentation.public_url) &&
      presentation.is_public !== false &&
      presentation.is_published !== false
  );
  const usePdfViewer = Boolean(pdfUrl);
  const useOfficeViewer = !usePdfViewer && isHttpPublic && ['PPT', 'PPTX'].includes(presentation?.file_format);

  const officeEmbedUrl = useOfficeViewer
    ? officeViewerProvider === 'office'
      ? `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(presentation.public_url)}`
      : `https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(presentation.public_url)}`
    : '';

  // Load PDF document via pdfjs-dist when pdfUrl changes
  useEffect(() => {
    if (!presentation || !usePdfViewer) {
      setPdfDoc(null);
      setNumPages(0);
      setPageNumber(1);
      setErrorMsg('');
      return undefined;
    }

    let cancelled = false;
    let loadedDoc = null;
    setLoading(true);
    setErrorMsg('');
    setPageNumber(1);
    setZoom(1);

    const loadingTask = pdfjsLib.getDocument({
      url: pdfUrl,
      withCredentials: false,
    });

    loadingTask.promise
      .then((doc) => {
        if (cancelled) {
          doc.destroy();
          return;
        }
        loadedDoc = doc;
        setPdfDoc(doc);
        setNumPages(doc.numPages);
      })
      .catch((error) => {
        if (cancelled) return;
        console.error('[Presentation Preview Error]', error);
        setErrorMsg(
          'Unable to render the presentation slides in-page. You can still download the original file or open it in a new tab.'
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
      if (renderTaskRef.current) {
        try {
          renderTaskRef.current.cancel();
        } catch {
          // Ignore cancellation errors
        }
      }
      if (loadedDoc) {
        loadedDoc.destroy();
      } else {
        loadingTask.destroy().catch(() => {});
      }
    };
  }, [presentation, pdfUrl, usePdfViewer]);

  // Render active page to canvas
  useEffect(() => {
    if (!pdfDoc || !canvasRef.current) return undefined;
    let cancelled = false;

    const renderPage = async () => {
      if (renderTaskRef.current) {
        try {
          renderTaskRef.current.cancel();
        } catch {
          // Ignore previous cancel
        }
      }

      try {
        const page = await pdfDoc.getPage(pageNumber);
        if (cancelled || !canvasRef.current) return;

        const baseViewport = page.getViewport({ scale: 1 });
        const containerWidth = canvasRef.current.parentElement?.clientWidth || 960;
        const fitScale = Math.min(1.6, Math.max(0.5, (containerWidth - 32) / baseViewport.width));
        const finalScale = fitScale * zoom;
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
          console.error('[Slide Render Error]', err);
        }
      }
    };

    renderPage();
    return () => {
      cancelled = true;
    };
  }, [pdfDoc, pageNumber, zoom, isFullscreen]);

  // Fullscreen event listener
  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  const toggleFullscreen = useCallback(async () => {
    if (!modalRef.current) return;
    try {
      if (!document.fullscreenElement) {
        await modalRef.current.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Browser denied fullscreen; ignore gracefully.
    }
  }, []);

  const goPrev = useCallback(() => {
    setPageNumber((p) => Math.max(1, p - 1));
  }, []);

  const goNext = useCallback(() => {
    setPageNumber((p) => Math.min(numPages || 1, p + 1));
  }, [numPages]);

  // Keyboard navigation, focus trap & scroll lock
  useEffect(() => {
    if (!presentation) return undefined;

    previouslyFocusedRef.current = returnFocusRef?.current || document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
        } else {
          onClose();
        }
        return;
      }
      if (usePdfViewer && numPages > 1) {
        if (event.key === 'ArrowLeft') {
          event.preventDefault();
          goPrev();
        } else if (event.key === 'ArrowRight') {
          event.preventDefault();
          goNext();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
      previouslyFocusedRef.current?.focus?.();
    };
  }, [presentation, onClose, returnFocusRef, usePdfViewer, numPages, goPrev, goNext]);

  return (
    <AnimatePresence>
      {presentation && (
        <motion.div
          className="fixed inset-0 z-[90] flex items-center justify-center bg-navy-950/90 p-2 backdrop-blur-sm sm:p-5"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) onClose();
          }}
        >
          <motion.div
            ref={modalRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="presentation-preview-title"
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: shouldReduceMotion ? 0.01 : 0.24, ease: [0.22, 1, 0.36, 1] }}
            className={`flex w-full flex-col overflow-hidden bg-slate-900 shadow-2xl ${
              isFullscreen ? 'h-screen max-w-none rounded-none' : 'h-[92svh] max-w-6xl rounded-3xl'
            }`}
          >
            {/* Header bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-navy-900 px-4 py-3 text-white sm:px-6">
              <div className="flex min-w-0 items-center gap-3">
                {presentation.company_logo_url && (
                  <span className="hidden h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white p-1 sm:flex">
                    <img
                      src={presentation.company_logo_url}
                      alt={`${presentation.company_name} logo`}
                      className="h-full w-full object-contain"
                    />
                  </span>
                )}
                <div className="min-w-0">
                  <h2
                    id="presentation-preview-title"
                    className="truncate font-display text-base font-bold sm:text-lg"
                  >
                    {presentation.title}
                  </h2>
                  <p className="truncate text-xs text-slate-300">
                    {presentation.company_name} · {presentation.file_format} ·{' '}
                    {formatFileSize(presentation.file_size_bytes)}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {onDownload && (
                  <button
                    type="button"
                    onClick={() => onDownload(presentation)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-gold-500 px-3.5 py-2 text-xs font-bold text-navy-950 transition-colors hover:bg-gold-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-300"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Download</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={toggleFullscreen}
                  aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                  title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/25 text-white transition-colors hover:border-gold-400 hover:text-gold-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400"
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
                  aria-label="Close presentation preview"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/25 text-white transition-colors hover:border-gold-400 hover:text-gold-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-auto bg-slate-950/90 p-3 sm:p-6">
              {usePdfViewer && loading && (
                <div className="flex flex-col items-center gap-3 text-slate-300">
                  <Loader2 className="h-8 w-8 animate-spin text-gold-400" aria-hidden="true" />
                  <p className="text-sm font-medium">Loading presentation slides…</p>
                </div>
              )}

              {usePdfViewer && !loading && errorMsg && (
                <div className="max-w-md rounded-2xl border border-gold-500/30 bg-navy-900 p-6 text-center text-white">
                  <AlertCircle className="mx-auto h-8 w-8 text-gold-400" aria-hidden="true" />
                  <p className="mt-3 text-sm leading-relaxed text-slate-200">{errorMsg}</p>
                  <div className="mt-5 flex flex-wrap justify-center gap-3">
                    {pdfUrl && (
                      <a
                        href={pdfUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 px-4 py-2 text-xs font-semibold text-white hover:border-gold-400 hover:text-gold-300"
                      >
                        <ExternalLink className="h-3.5 w-3.5" /> Open in new tab
                      </a>
                    )}
                    {onDownload && (
                      <button
                        type="button"
                        onClick={() => onDownload(presentation)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-gold-500 px-4 py-2 text-xs font-bold text-navy-950 hover:bg-gold-400"
                      >
                        <Download className="h-3.5 w-3.5" /> Download file
                      </button>
                    )}
                  </div>
                </div>
              )}

              {usePdfViewer && !loading && !errorMsg && pdfDoc && (
                <canvas
                  ref={canvasRef}
                  className="max-w-full rounded-lg bg-white shadow-2xl"
                  aria-label={`Slide ${pageNumber} of ${numPages}`}
                />
              )}

              {useOfficeViewer && (
                <iframe
                  src={officeEmbedUrl}
                  title={`${presentation.title} online slide preview`}
                  className="h-full w-full rounded-xl border-0 bg-white shadow-xl"
                  allowFullScreen
                />
              )}

              {!usePdfViewer && !useOfficeViewer && (
                <div className="max-w-md rounded-2xl border border-gold-500/30 bg-navy-900 p-6 text-center text-white">
                  <AlertCircle className="mx-auto h-8 w-8 text-gold-400" aria-hidden="true" />
                  <h3 className="mt-3 font-display text-base font-bold">
                    Slide preview unavailable for this file
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-300">
                    {presentation.is_public === false || presentation.is_published === false
                      ? 'This presentation is currently restricted or unpublished, so it is not sent to external online viewers. Upload a companion PDF preview in Admin for secure in-page viewing, or download the original file.'
                      : 'Upload a companion PDF preview in Admin for crisp page-by-page viewing, or download the original PowerPoint file below.'}
                  </p>
                  {onDownload && (
                    <button
                      type="button"
                      onClick={() => onDownload(presentation)}
                      className="mt-5 inline-flex items-center gap-2 rounded-lg bg-gold-500 px-5 py-2.5 text-sm font-bold text-navy-950 hover:bg-gold-400"
                    >
                      <Download className="h-4 w-4" aria-hidden="true" />
                      Download {presentation.file_format}
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Footer controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-navy-900 px-4 py-3 text-xs text-slate-200 sm:px-6">
              {usePdfViewer && numPages > 0 ? (
                <>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={goPrev}
                      disabled={pageNumber <= 1}
                      aria-label="Previous slide"
                      className="inline-flex items-center gap-1 rounded-lg border border-white/20 px-3 py-1.5 font-semibold text-white transition-colors hover:border-gold-400 hover:text-gold-300 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                      Prev
                    </button>
                    <span
                      className="min-w-[92px] text-center font-mono text-xs font-semibold text-gold-300"
                      aria-live="polite"
                    >
                      Page {pageNumber} / {numPages}
                    </span>
                    <button
                      type="button"
                      onClick={goNext}
                      disabled={pageNumber >= numPages}
                      aria-label="Next slide"
                      className="inline-flex items-center gap-1 rounded-lg border border-white/20 px-3 py-1.5 font-semibold text-white transition-colors hover:border-gold-400 hover:text-gold-300 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Next
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setZoom((z) => Math.max(0.6, Number((z - 0.2).toFixed(2))))}
                      aria-label="Zoom out"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/20 text-white hover:border-gold-400 hover:text-gold-300"
                    >
                      <ZoomOut className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <span className="min-w-[46px] text-center font-mono text-xs">
                      {Math.round(zoom * 100)}%
                    </span>
                    <button
                      type="button"
                      onClick={() => setZoom((z) => Math.min(2, Number((z + 0.2).toFixed(2))))}
                      aria-label="Zoom in"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/20 text-white hover:border-gold-400 hover:text-gold-300"
                    >
                      <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </>
              ) : useOfficeViewer ? (
                <div className="flex w-full flex-wrap items-center justify-between gap-2">
                  <p className="text-slate-300">
                    Viewing via{' '}
                    <span className="font-semibold text-white">
                      {officeViewerProvider === 'office'
                        ? 'Microsoft Office Online Viewer'
                        : 'Google Docs Viewer'}
                    </span>
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      setOfficeViewerProvider((p) => (p === 'office' ? 'google' : 'office'))
                    }
                    className="rounded-lg border border-white/20 px-3 py-1.5 font-semibold text-gold-300 hover:border-gold-400"
                  >
                    Switch to {officeViewerProvider === 'office' ? 'Google' : 'Office'} Viewer
                  </button>
                </div>
              ) : (
                <p className="text-slate-400">
                  Tip: Use the Download button to open this presentation in PowerPoint.
                </p>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
