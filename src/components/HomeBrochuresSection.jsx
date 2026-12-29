import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Download,
  Eye,
  FileText,
  RefreshCw,
} from 'lucide-react';
import { useSiteData } from '../context/SiteDataContext';
import { siteContent } from '../data/siteContent';
import { supabase } from '../lib/supabase';
import { pdfjsLib } from '../lib/pdfThumbnail';
import { formatFileSize } from '../lib/uploadLimits';
import { Reveal } from './Reveal';
import { PdfPreviewModal } from './company-profile/PdfPreviewModal';

const HOME_MAX_BROCHURES = 6;

const COMPANY_LABELS = {
  'eagle-groups': 'Eagle Groups',
  ...Object.fromEntries(siteContent.companies.map((c) => [c.slug, c.name])),
};

function cleanDownloadName(title = 'Eagle-Groups-Brochure') {
  const slug =
    title
      .replace(/[^a-z0-9]+/gi, '-')
      .replace(/^-+|-+$/g, '') || 'Eagle-Groups-Brochure';
  return `${slug}.pdf`;
}

function BrochurePdfThumbnail({ url, title }) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const [status, setStatus] = useState('idle'); // 'idle' | 'loading' | 'ready' | 'fallback'
  const [visible, setVisible] = useState(false);

  // Lazy-render only when card approaches viewport
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '160px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!visible || !url) {
      if (!url) setStatus('fallback');
      return undefined;
    }

    let cancelled = false;
    let doc = null;
    setStatus('loading');

    const task = pdfjsLib.getDocument({ url, withCredentials: false });
    task.promise
      .then(async (pdf) => {
        if (cancelled) {
          if (typeof pdf?.cleanup === 'function') {
            Promise.resolve(pdf.cleanup()).catch(() => {});
          }
          if (typeof task.destroy === 'function') {
            Promise.resolve(task.destroy()).catch(() => {});
          }
          return;
        }
        doc = pdf;
        const page = await pdf.getPage(1);
        if (cancelled || !canvasRef.current) return;

        const baseViewport = page.getViewport({ scale: 1 });
        const targetWidth = 480;
        const scale = Math.min(1.6, targetWidth / baseViewport.width);
        const viewport = page.getViewport({ scale });

        const canvas = canvasRef.current;
        canvas.width = Math.max(1, Math.round(viewport.width));
        canvas.height = Math.max(1, Math.round(viewport.height));
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        await page.render({ canvasContext: ctx, viewport }).promise;
        if (!cancelled) setStatus('ready');
      })
      .catch(() => {
        if (!cancelled) setStatus('fallback');
      });

    return () => {
      cancelled = true;
      if (doc && typeof doc.cleanup === 'function') {
        Promise.resolve(doc.cleanup()).catch(() => {});
      }
      if (typeof task.destroy === 'function') {
        Promise.resolve(task.destroy()).catch(() => {});
      }
    };
  }, [visible, url]);

  return (
    <div
      ref={containerRef}
      className="relative aspect-[4/3] w-full overflow-hidden bg-gradient-to-br from-navy-900 via-navy-800 to-navy-950"
    >
      {/* Rendered page-1 canvas */}
      <canvas
        ref={canvasRef}
        aria-label={`${title} first page thumbnail`}
        className={`h-full w-full object-cover object-top transition-opacity duration-300 ${status === 'ready' ? 'opacity-100' : 'opacity-0'
          }`}
      />

      {/* Loading shimmer */}
      {status === 'loading' && (
        <div
          className="absolute inset-0 animate-pulse bg-gradient-to-br from-slate-200 via-slate-100 to-slate-200"
          aria-hidden="true"
        />
      )}

      {/* Fallback PDF cover icon */}
      {(status === 'fallback' || status === 'idle') && (
        <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center text-white">
          <span className="flex h-16 w-16 items-center justify-center rounded-2xl border border-gold-500/40 bg-gold-500/15 text-gold-300 shadow-lg">
            <FileText className="h-8 w-8" aria-hidden="true" />
          </span>
          <span className="mt-3 text-[0.68rem] font-bold uppercase tracking-[0.2em] text-gold-300">
            PDF Brochure
          </span>
        </div>
      )}

      {/* Subtle corner PDF badge */}
      <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-red-600/90 px-2.5 py-1 text-[0.65rem] font-bold uppercase tracking-[0.12em] text-white shadow-sm backdrop-blur">
        <FileText className="h-3 w-3" aria-hidden="true" />
        PDF
      </span>
    </div>
  );
}

function BrochureSkeletonCard() {
  return (
    <div
      className="overflow-hidden rounded-3xl border border-line-subtle bg-white shadow-sm"
      aria-hidden="true"
    >
      <div className="aspect-[4/3] animate-pulse bg-slate-200" />
      <div className="space-y-3 p-6">
        <div className="h-3 w-28 animate-pulse rounded bg-slate-200" />
        <div className="h-5 w-4/5 animate-pulse rounded bg-slate-200" />
        <div className="h-4 w-20 animate-pulse rounded bg-slate-200" />
        <div className="grid grid-cols-2 gap-3 pt-3">
          <div className="h-10 animate-pulse rounded-xl bg-slate-200" />
          <div className="h-10 animate-pulse rounded-xl bg-slate-200" />
        </div>
      </div>
    </div>
  );
}

export function HomeBrochuresSection() {
  const { brochures, brochuresError, loading, companies, refreshSiteData } = useSiteData();
  const [previewResource, setPreviewResource] = useState(null);
  const [downloadBusyId, setDownloadBusyId] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const previewTriggerRef = useRef(null);

  // Defensive client-side filter ensuring only published brochures appear (RLS also enforces this).
  // Sort newest first.
  const publishedBrochures = useMemo(() => {
    return (brochures || [])
      .filter((b) => b.is_published !== false && Boolean(b.public_url))
      .slice()
      .sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
  }, [brochures]);

  const visibleBrochures = useMemo(
    () => publishedBrochures.slice(0, HOME_MAX_BROCHURES),
    [publishedBrochures]
  );

  const hasMore = publishedBrochures.length > HOME_MAX_BROCHURES;

  const getCompanyName = useCallback(
    (slug) => {
      if (slug === 'eagle-groups') return 'Eagle Groups';
      return (
        companies.find((c) => c.slug === slug)?.name ||
        COMPANY_LABELS[slug] ||
        'Eagle Groups'
      );
    },
    [companies]
  );

  const handlePreview = useCallback((brochure, triggerElement) => {
    previewTriggerRef.current = triggerElement || null;
    setStatusMessage('');
    setPreviewResource({
      id: `brochure-${brochure.id}`,
      title: brochure.title,
      fileSize: formatFileSize(brochure.file_size_bytes),
      previewPath: brochure.public_url,
    });
  }, []);

  const handleDownload = useCallback(
    async (brochure) => {
      setStatusMessage('');
      setDownloadBusyId(brochure.id);
      try {
        const filename = cleanDownloadName(brochure.title);
        if (supabase) {
          const { error } = await supabase.rpc('increment_brochure_download', {
            target_id: brochure.id,
          });
          if (error) {
            console.warn('[Brochure Download Counter Error]', error);
          }
        }
        const separator = brochure.public_url.includes('?') ? '&' : '?';
        const link = document.createElement('a');
        link.href = `${brochure.public_url}${separator}download=${encodeURIComponent(filename)}`;
        link.download = filename;
        link.rel = 'noopener';
        document.body.appendChild(link);
        link.click();
        link.remove();
        setStatusMessage(`Download started: “${filename}”.`);
      } catch {
        setStatusMessage(`Unable to download “${brochure.title}”. Please try again.`);
      } finally {
        setDownloadBusyId('');
      }
    },
    []
  );

  // Hide the entire section when loaded cleanly with zero published brochures.
  if (!loading && !brochuresError && publishedBrochures.length === 0) {
    return null;
  }

  return (
    <section
      id="brochures"
      aria-labelledby="home-brochures-heading"
      className="bg-surface-muted py-20 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-6 lg:px-10">
        <Reveal className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex items-center gap-3">
              <span className="h-[2px] w-10 bg-gold-500" aria-hidden="true" />
              <span className="text-xs font-semibold uppercase tracking-[0.22em] text-gold-700">
                Resources
              </span>
            </div>
            <h2
              id="home-brochures-heading"
              className="mt-3 font-display text-3xl font-bold tracking-tight text-navy-900 sm:text-4xl"
            >
              Company Brochures
            </h2>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-secondary sm:text-base">
              Preview or download the latest published PDF brochures from Eagle Groups and our
              three specialized companies.
            </p>
          </div>

          {hasMore && (
            <Link
              to="/company-profile-download"
              className="inline-flex shrink-0 items-center gap-2 self-start rounded-full border border-navy-900 bg-white px-5 py-2.5 text-sm font-bold text-navy-900 transition-colors hover:border-gold-500 hover:bg-gold-500 hover:text-navy-950 sm:self-auto"
            >
              View All ({publishedBrochures.length})
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          )}
        </Reveal>

        {statusMessage && (
          <div
            role="status"
            aria-live="polite"
            className="mt-6 rounded-2xl border border-gold-500/40 bg-amber-50 px-5 py-3 text-sm font-medium text-navy-900"
          >
            {statusMessage}
          </div>
        )}

        {/* Loading state */}
        {loading && (
          <div
            className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
            aria-label="Loading company brochures"
          >
            <BrochureSkeletonCard />
            <BrochureSkeletonCard />
            <BrochureSkeletonCard />
          </div>
        )}

        {/* Error state */}
        {!loading && brochuresError && (
          <div
            role="alert"
            className="mt-10 flex flex-col items-start justify-between gap-4 rounded-2xl border border-red-200 bg-red-50 p-6 text-red-800 sm:flex-row sm:items-center"
          >
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              <div>
                <p className="font-semibold">Could not load company brochures</p>
                <p className="mt-0.5 text-sm">{brochuresError}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={refreshSiteData}
              className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-red-300 bg-white px-4 py-2 text-xs font-bold text-red-800 hover:bg-red-100"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Retry
            </button>
          </div>
        )}

        {/* Published brochures grid */}
        {!loading && !brochuresError && visibleBrochures.length > 0 && (
          <>
            <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {visibleBrochures.map((brochure, index) => {
                const companyName = getCompanyName(brochure.company_slug);
                const isDownloading = downloadBusyId === brochure.id;
                return (
                  <Reveal key={brochure.id} delay={index * 0.05} className="h-full">
                    <article className="group flex h-full flex-col overflow-hidden rounded-3xl border border-line-subtle bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-gold-500/70 hover:shadow-xl">
                      <BrochurePdfThumbnail
                        url={brochure.public_url}
                        title={brochure.title}
                      />

                      <div className="flex flex-1 flex-col p-6">
                        <p className="text-[0.7rem] font-bold uppercase tracking-[0.16em] text-gold-700">
                          {companyName}
                        </p>
                        <h3 className="mt-2 font-display text-lg font-bold leading-snug text-navy-900">
                          {brochure.title}
                        </h3>
                        <p className="mt-2 text-xs font-medium text-ink-secondary">
                          {formatFileSize(brochure.file_size_bytes)}
                        </p>

                        <div className="mt-auto grid grid-cols-2 gap-3 pt-5">
                          <button
                            type="button"
                            onClick={(e) => handlePreview(brochure, e.currentTarget)}
                            aria-label={`Preview ${brochure.title}`}
                            className="inline-flex items-center justify-center gap-2 rounded-xl border border-navy-900 px-3.5 py-2.5 text-sm font-bold text-navy-900 transition-colors hover:border-gold-500 hover:bg-gold-500/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500"
                          >
                            <Eye className="h-4 w-4" aria-hidden="true" />
                            Preview
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDownload(brochure)}
                            disabled={isDownloading}
                            aria-label={`Download ${brochure.title}`}
                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-navy-900 px-3.5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-gold-500 hover:text-navy-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500 disabled:cursor-wait disabled:opacity-60"
                          >
                            <Download className="h-4 w-4" aria-hidden="true" />
                            {isDownloading ? 'Starting…' : 'Download'}
                          </button>
                        </div>
                      </div>
                    </article>
                  </Reveal>
                );
              })}
            </div>

            {hasMore && (
              <div className="mt-10 text-center sm:hidden">
                <Link
                  to="/company-profile-download"
                  className="inline-flex items-center gap-2 rounded-full bg-navy-900 px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-gold-500 hover:text-navy-950"
                >
                  View All ({publishedBrochures.length})
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            )}
          </>
        )}
      </div>

      <PdfPreviewModal
        resource={previewResource}
        onClose={() => setPreviewResource(null)}
        returnFocusRef={previewTriggerRef}
      />
    </section>
  );
}
