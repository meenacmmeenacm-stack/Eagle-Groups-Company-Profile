import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Briefcase,
  Building2,
  Calendar,
  Compass,
  Download,
  Eye,
  FileText,
  RefreshCw,
  Sparkles,
  Target,
} from 'lucide-react';
import { useSiteData } from '../context/SiteDataContext';
import { siteContent } from '../data/siteContent';
import { supabase } from '../lib/supabase';
import { gsap } from '../lib/gsap';
import { formatDisplayDate, getFileExtension, isHtmlFileName } from '../lib/uploadLimits';
import { fetchHtmlBrochureAssets } from '../lib/htmlBrochureAssets';

const CompanyProfileViewerModal = lazy(() =>
  import('./CompanyProfileViewerModal').then((m) => ({
    default: m.CompanyProfileViewerModal,
  }))
);

const HtmlBrochureViewerModal = lazy(() =>
  import('./HtmlBrochureViewerModal').then((m) => ({
    default: m.HtmlBrochureViewerModal,
  }))
);

function makeReadableFilename(doc) {
  if (doc?.original_file_name) return doc.original_file_name;
  const isHtml = isHtmlFileName(doc?.file_path || doc?.original_file_name || doc?.public_url);
  const ext = isHtml ? getFileExtension(doc?.file_path || 'html') || 'html' : 'pdf';
  const base = (doc?.title || 'Eagle-Groups-Company-Profile')
    .replace(/[^a-z0-9]+/gi, '-')
    .replace(/^-+|-+$/g, '');
  return `${base || 'Eagle-Groups-Company-Profile'}.${ext}`;
}

/**
 * Renders either the stored cover thumbnail, page 1 extracted safely from an
 * HTML flipbook brochure, OR lazily renders page 1 of a PDF using PDF.js.
 */
function PdfCoverMedia({ coverUrl, pdfUrl, title, isHtml = false, className = '', onPageCount }) {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const onPageCountRef = useRef(onPageCount);
  onPageCountRef.current = onPageCount;
  const [visible, setVisible] = useState(false);
  const [extractedCover, setExtractedCover] = useState('');
  const [state, setState] = useState(coverUrl ? 'image' : 'idle');

  useEffect(() => {
    setExtractedCover('');
    setState(coverUrl ? 'image' : 'idle');
  }, [coverUrl, pdfUrl, isHtml]);

  useEffect(() => {
    if (coverUrl || !pdfUrl) return undefined;
    const el = wrapRef.current;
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
      { rootMargin: '180px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [coverUrl, pdfUrl]);

  // Safely extract first page cover image from HTML flipbook brochures (zero script execution)
  useEffect(() => {
    if (coverUrl || !isHtml || !visible || !pdfUrl) return undefined;
    let cancelled = false;
    setState('loading');

    fetchHtmlBrochureAssets(pdfUrl)
      .then(({ coverUrl: firstPage, pageCount }) => {
        if (cancelled) return;
        if (pageCount > 0) onPageCountRef.current?.(pageCount);
        if (firstPage) {
          setExtractedCover(firstPage);
          setState('image');
        } else {
          setState('fallback');
        }
      })
      .catch(() => {
        if (!cancelled) setState('fallback');
      });

    return () => {
      cancelled = true;
    };
  }, [coverUrl, isHtml, visible, pdfUrl]);

  useEffect(() => {
    if (coverUrl || isHtml || !visible || !pdfUrl) return undefined;
    let cancelled = false;
    let loaded = null;
    let task = null;
    setState('loading');

    import('../lib/pdfThumbnail')
      .then(async ({ pdfjsLib }) => {
        if (cancelled) return;
        task = pdfjsLib.getDocument({
          url: pdfUrl,
          withCredentials: false,
          disableAutoFetch: true,
          disableStream: false,
        });
        const pdf = await task.promise;
        if (cancelled) {
          if (typeof pdf?.cleanup === 'function') {
            Promise.resolve(pdf.cleanup()).catch(() => {});
          }
          if (typeof task.destroy === 'function') {
            Promise.resolve(task.destroy()).catch(() => {});
          }
          return;
        }
        loaded = pdf;
        onPageCountRef.current?.(pdf.numPages || 0);
        const page = await pdf.getPage(1);
        if (cancelled || !canvasRef.current) return;
        const base = page.getViewport({ scale: 1 });
        const scale = Math.min(1.6, 720 / base.width);
        const viewport = page.getViewport({ scale });
        const canvas = canvasRef.current;
        canvas.width = Math.max(1, Math.round(viewport.width));
        canvas.height = Math.max(1, Math.round(viewport.height));
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport }).promise;
        if (!cancelled) setState('canvas');
      })
      .catch(() => {
        if (!cancelled) setState('fallback');
      });

    return () => {
      cancelled = true;
      if (loaded && typeof loaded.cleanup === 'function') {
        Promise.resolve(loaded.cleanup()).catch(() => {});
      }
      if (task && typeof task.destroy === 'function') {
        Promise.resolve(task.destroy()).catch(() => {});
      }
    };
  }, [coverUrl, isHtml, visible, pdfUrl]);

  const activeCover = coverUrl || extractedCover;

  return (
    <div
      ref={wrapRef}
      className={`relative overflow-hidden bg-gradient-to-br from-navy-900 via-[#1b3662] to-navy-950 ${className}`}
    >
      {state === 'image' && activeCover && (
        <img
          src={activeCover}
          alt={`${title} cover`}
          loading="lazy"
          onError={() => setState('fallback')}
          className="h-full w-full object-cover object-top"
        />
      )}

      {!coverUrl && !isHtml && (
        <canvas
          ref={canvasRef}
          aria-label={`${title} first page`}
          className={`h-full w-full object-cover object-top transition-opacity duration-300 ${state === 'canvas' ? 'opacity-100' : 'opacity-0'
            }`}
        />
      )}

      {state === 'loading' && (
        <div className="absolute inset-0 animate-pulse bg-gradient-to-br from-slate-200 via-slate-100 to-slate-200" />
      )}

      {(state === 'fallback' || (state === 'idle' && !activeCover)) && (
        <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center text-white">
          <span className="flex h-16 w-16 items-center justify-center rounded-2xl border border-gold-400/50 bg-gold-500/15 text-gold-300 shadow-lg">
            <FileText className="h-8 w-8" aria-hidden="true" />
          </span>
          <span className="mt-3 text-[0.68rem] font-bold uppercase tracking-[0.2em] text-gold-300">
            Company Profile
          </span>
        </div>
      )}
    </div>
  );
}

export function HomeCompanyProfileSection() {
  const { brochures, brochuresError, loading, refreshSiteData } = useSiteData();
  const [viewerDoc, setViewerDoc] = useState(null);
  const [htmlViewerDoc, setHtmlViewerDoc] = useState(null);
  const [busyDownloadId, setBusyDownloadId] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [detectedPageCounts, setDetectedPageCounts] = useState({});
  const triggerRef = useRef(null);

  const sectionRef = useRef(null);
  const bgRef = useRef(null);
  const glowRef = useRef(null);
  const topLineRef = useRef(null);
  const eyebrowLineRef = useRef(null);
  const brochureTiltRef = useRef(null);
  const brochureFloatRef = useRef(null);
  const headingRef = useRef(null);
  const introRef = useRef(null);
  const pillarsRef = useRef(null);
  const buttonsRef = useRef(null);
  const bottomLineRef = useRef(null);

  const homepageDocs = useMemo(() => {
    return (brochures || [])
      .filter(
        (b) =>
          b.company_slug !== 'escalation-matrix' &&
          b.company_slug !== '3d-company-profile' &&
          b.is_published !== false &&
          b.show_on_homepage !== false &&
          Boolean(b.public_url)
      )
      .slice()
      .sort((a, b) => {
        if (Boolean(b.is_featured) !== Boolean(a.is_featured)) {
          return b.is_featured ? 1 : -1;
        }
        const orderDiff = (Number(a.sort_order) || 0) - (Number(b.sort_order) || 0);
        if (orderDiff !== 0) return orderDiff;
        return new Date(b.updated_at || b.created_at || 0) - new Date(a.updated_at || a.created_at || 0);
      });
  }, [brochures]);

  const featuredDoc = homepageDocs[0] || null;
  const secondaryDocs = homepageDocs.slice(1);

  const handlePreview = useCallback((doc, buttonEl) => {
    triggerRef.current = buttonEl || null;
    setStatusMessage('');
    if (isHtmlFileName(doc?.file_path || doc?.original_file_name || doc?.public_url)) {
      setHtmlViewerDoc(doc);
      return;
    }
    setViewerDoc(doc);
  }, []);

  const handleDownload = useCallback(async (doc) => {
    if (!doc?.public_url) {
      setStatusMessage('Sorry, this PDF file is not available right now.');
      return;
    }
    setBusyDownloadId(doc.id);
    setStatusMessage('');
    try {
      const filename = makeReadableFilename(doc);
      if (supabase) {
        supabase
          .rpc('increment_brochure_download', { target_id: doc.id })
          .then(({ error }) => {
            if (error) console.warn('[Brochure Download Counter Error]', error);
          });
      }
      const separator = doc.public_url.includes('?') ? '&' : '?';
      const link = document.createElement('a');
      link.href = `${doc.public_url}${separator}download=${encodeURIComponent(filename)}`;
      link.download = filename;
      link.rel = 'noopener';
      document.body.appendChild(link);
      link.click();
      link.remove();
      setStatusMessage(`Download started: “${filename}”.`);
    } catch {
      setStatusMessage(`Unable to download “${doc.title}”. Please try again later.`);
    } finally {
      setBusyDownloadId('');
    }
  }, []);

  // True bidirectional GSAP ScrollTrigger animations (smooth both down & up, visibility-safe)
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || (!featuredDoc && !loading)) return undefined;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return undefined;

    const mm = gsap.matchMedia();

    mm.add(
      {
        desktop: '(min-width: 768px) and (prefers-reduced-motion: no-preference)',
        mobile: '(max-width: 767px) and (prefers-reduced-motion: no-preference)',
      },
      (context) => {
        const { desktop } = context.conditions;

        // 1. Background building image subtle scroll parallax
        if (bgRef.current) {
          gsap.fromTo(
            bgRef.current,
            { yPercent: -6, scale: 1.09 },
            {
              yPercent: 6,
              scale: 1.02,
              ease: 'none',
              scrollTrigger: {
                trigger: el,
                start: 'top bottom',
                end: 'bottom top',
                scrub: 0.85,
              },
            }
          );
        }

        // Subtle ambient gold glow drift
        if (glowRef.current) {
          gsap.fromTo(
            glowRef.current,
            { y: -24, scale: 0.94 },
            {
              y: 28,
              scale: 1.06,
              ease: 'none',
              scrollTrigger: {
                trigger: el,
                start: 'top bottom',
                end: 'bottom top',
                scrub: 1,
              },
            }
          );
        }

        // 2. Gold decorative lines expand smoothly with scroll
        [topLineRef.current, bottomLineRef.current].forEach((line) => {
          if (!line) return;
          gsap.fromTo(
            line,
            { scaleX: 0.2, transformOrigin: 'center center' },
            {
              scaleX: 1,
              ease: 'power2.out',
              scrollTrigger: {
                trigger: line,
                start: 'top 95%',
                end: 'top 62%',
                scrub: 0.65,
              },
            }
          );
        });

        if (eyebrowLineRef.current) {
          gsap.fromTo(
            eyebrowLineRef.current,
            { scaleX: 0.15, transformOrigin: 'left center' },
            {
              scaleX: 1,
              ease: 'power2.out',
              scrollTrigger: {
                trigger: el,
                start: 'top 85%',
                end: 'top 52%',
                scrub: 0.6,
              },
            }
          );
        }

        // 3. Brochure mockup slides in from left -> right with scrubbed 3D rotation & scale
        if (brochureTiltRef.current) {
          gsap.fromTo(
            brochureTiltRef.current,
            {
              x: desktop ? -36 : -14,
              rotateY: desktop ? -16 : -8,
              rotateX: desktop ? 5 : 2,
              scale: 0.94,
            },
            {
              x: 0,
              rotateY: desktop ? 5 : 2,
              rotateX: desktop ? -2 : 0,
              scale: 1.02,
              ease: 'none',
              scrollTrigger: {
                trigger: el,
                start: 'top 90%',
                end: 'bottom 25%',
                scrub: 0.85,
              },
            }
          );
        }

        // Subtle continuous floating motion on brochure cover
        if (brochureFloatRef.current) {
          gsap.to(brochureFloatRef.current, {
            y: -7,
            duration: 3.1,
            repeat: -1,
            yoyo: true,
            ease: 'sine.inOut',
          });
        }

        // 4. Heading & intro paragraph reveal smoothly from right -> left
        if (headingRef.current) {
          gsap.fromTo(
            headingRef.current,
            { x: desktop ? 30 : 14, y: 12 },
            {
              x: 0,
              y: 0,
              ease: 'power2.out',
              scrollTrigger: {
                trigger: el,
                start: 'top 88%',
                end: 'top 45%',
                scrub: 0.7,
              },
            }
          );
        }

        if (introRef.current) {
          gsap.fromTo(
            introRef.current,
            { x: desktop ? 24 : 10, y: 10 },
            {
              x: 0,
              y: 0,
              ease: 'power2.out',
              scrollTrigger: {
                trigger: el,
                start: 'top 82%',
                end: 'top 42%',
                scrub: 0.7,
              },
            }
          );
        }

        // 5. Feature cards & gold icons reveal sequentially with reversible stagger
        if (pillarsRef.current) {
          const cards = Array.from(pillarsRef.current.children);
          gsap.fromTo(
            cards,
            { y: 22 },
            {
              y: 0,
              duration: 0.62,
              stagger: 0.09,
              ease: 'power2.out',
              scrollTrigger: {
                trigger: pillarsRef.current,
                start: 'top 88%',
                toggleActions: 'play none none reverse',
              },
            }
          );
        }

        // 6. Action buttons glide upward smoothly & reverse when scrolling back up
        if (buttonsRef.current) {
          gsap.fromTo(
            buttonsRef.current,
            { y: 18 },
            {
              y: 0,
              duration: 0.6,
              ease: 'power2.out',
              scrollTrigger: {
                trigger: buttonsRef.current,
                start: 'top 92%',
                toggleActions: 'play none none reverse',
              },
            }
          );
        }
      },
      el
    );

    return () => {
      mm.revert();
    };
  }, [featuredDoc?.id, loading]);

  // Gracefully hide the section when no published brochure is enabled for homepage
  if (!loading && !brochuresError && homepageDocs.length === 0) {
    return null;
  }

  const featuredIsHtml = Boolean(
    featuredDoc &&
      isHtmlFileName(
        featuredDoc.file_path || featuredDoc.original_file_name || featuredDoc.public_url
      )
  );

  return (
    <section
      id="company-profile"
      ref={sectionRef}
      aria-labelledby="home-company-profile-heading"
      className="relative overflow-x-clip bg-gradient-to-b from-[#f5f7fa] via-white to-[#f5f7fa] py-20 text-navy-900 lg:py-28"
    >
      {/* Subtle architectural building watermark with GSAP parallax */}
      <img
        ref={bgRef}
        src="/images/hero-corporate.jpg"
        alt=""
        aria-hidden="true"
        loading="lazy"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-[0.06] will-change-transform"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#f5f7fa]/92 via-white/88 to-[#f5f7fa]/94"
      />
      {/* Subtle ambient royal-blue/gold glow */}
      <div
        ref={glowRef}
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 top-20 h-96 w-96 rounded-full opacity-20 blur-3xl will-change-transform"
        style={{ background: 'radial-gradient(circle, #d0ac51 0%, transparent 70%)' }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 bottom-20 h-96 w-96 rounded-full opacity-10 blur-3xl"
        style={{ background: 'radial-gradient(circle, #1a3a6c 0%, transparent 70%)' }}
      />

      {/* Animated top gold rule */}
      <div
        ref={topLineRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[2px] gold-hairline will-change-transform"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-6 lg:px-10">
        {/* Loading skeleton */}
        {loading && (
          <div className="grid grid-cols-1 items-center gap-10 rounded-3xl border border-slate-200 bg-white/90 p-8 shadow-sm backdrop-blur-md lg:grid-cols-12">
            <div className="mx-auto aspect-[3/4] w-full max-w-xs animate-pulse rounded-xl bg-slate-200 lg:col-span-5" />
            <div className="space-y-4 lg:col-span-7">
              <div className="h-5 w-32 animate-pulse rounded-full bg-slate-200" />
              <div className="h-10 w-3/4 animate-pulse rounded bg-slate-200" />
              <div className="h-24 w-full animate-pulse rounded bg-slate-200" />
              <div className="flex gap-3 pt-2">
                <div className="h-12 w-48 animate-pulse rounded-full bg-slate-200" />
                <div className="h-12 w-52 animate-pulse rounded-full bg-slate-200" />
              </div>
            </div>
          </div>
        )}

        {/* Friendly error state */}
        {!loading && brochuresError && (
          <div
            role="alert"
            className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-red-200 bg-red-50 p-6 text-red-800 sm:flex-row sm:items-center"
          >
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" aria-hidden="true" />
              <div>
                <p className="font-semibold">Unable to load Company Profile document</p>
                <p className="mt-0.5 text-sm">{brochuresError}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={refreshSiteData}
              className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-red-300 bg-white px-4 py-2 text-xs font-bold text-red-800 hover:bg-red-100"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" /> Retry
            </button>
          </div>
        )}

        {/* Status banner */}
        {statusMessage && (
          <div
            role="status"
            aria-live="polite"
            className="mb-6 rounded-2xl border border-gold-500/40 bg-amber-50 px-5 py-3 text-sm font-medium text-navy-900"
          >
            {statusMessage}
          </div>
        )}

        {/* Featured 3D Brochure Showcase */}
        {!loading && !brochuresError && featuredDoc && (
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-14">
            {/* LEFT SIDE: Large 3D Company Profile Brochure Mockup */}
            <div
              className="flex flex-col items-center lg:col-span-5"
              style={{ perspective: '1300px' }}
            >
              <div
                ref={brochureTiltRef}
                className="w-full max-w-[325px] will-change-transform sm:max-w-[355px]"
                style={{ transformStyle: 'preserve-3d' }}
              >
                <div ref={brochureFloatRef} className="will-change-transform">
                  <button
                    type="button"
                    onClick={(e) => handlePreview(featuredDoc, e.currentTarget)}
                    aria-label={`View ${featuredDoc.title}`}
                    className="group relative block w-full cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500 focus-visible:ring-offset-4"
                  >
                    {/* Realistic stacked paper page edges */}
                    <div
                      className="pointer-events-none absolute -right-3 bottom-3 top-3 w-3.5 rounded-r-md border-r border-slate-300 bg-[repeating-linear-gradient(90deg,#f8fafc_0px,#f8fafc_1px,#cbd5e1_2px)] shadow-md"
                      aria-hidden="true"
                    />
                    <div
                      className="pointer-events-none absolute -bottom-2.5 left-4 right-1 h-3 rounded-b-md bg-slate-200/90"
                      aria-hidden="true"
                    />

                    {/* Main cover frame */}
                    <div className="relative aspect-[3/4] w-full overflow-hidden rounded-r-xl rounded-l-sm border border-navy-900/15 bg-navy-950 shadow-[0_38px_72px_-20px_rgba(16,30,53,0.45)] transition-shadow duration-300 group-hover:shadow-[0_44px_84px_-18px_rgba(26,53,96,0.52)]">
                      <PdfCoverMedia
                        coverUrl={featuredDoc.cover_image_url}
                        pdfUrl={featuredDoc.public_url}
                        title={featuredDoc.title}
                        isHtml={featuredIsHtml}
                        className="h-full w-full"
                        onPageCount={(count) =>
                          setDetectedPageCounts((prev) =>
                            prev[featuredDoc.id] === count ? prev : { ...prev, [featuredDoc.id]: count }
                          )
                        }
                      />
                      {/* Spine crease sheen */}
                      <div
                        className="pointer-events-none absolute inset-y-0 left-0 w-7 bg-gradient-to-r from-black/32 via-white/15 to-transparent"
                        aria-hidden="true"
                      />
                      <div
                        className="pointer-events-none absolute inset-0 bg-navy-950/0 transition-colors duration-300 group-hover:bg-navy-950/10"
                        aria-hidden="true"
                      />
                    </div>
                  </button>
                </div>
              </div>

              {/* Compact brochure metadata strip under cover */}
              <div className="mt-7 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 rounded-full border border-slate-200 bg-white/95 px-5 py-2 text-xs text-slate-600 shadow-sm backdrop-blur-md">
                {(featuredDoc?.page_count > 0 || detectedPageCounts[featuredDoc?.id] > 0) && (
                  <>
                    <span className="inline-flex items-center gap-1.5 font-numeric font-semibold text-navy-900">
                      <BookOpen className="h-3.5 w-3.5 text-gold-700" aria-hidden="true" />
                      {(featuredDoc?.page_count > 0
                        ? featuredDoc.page_count
                        : detectedPageCounts[featuredDoc?.id])}{' '}
                      Pages
                    </span>
                    <span className="text-slate-300" aria-hidden="true">•</span>
                  </>
                )}
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-gold-700" aria-hidden="true" />
                  {formatDisplayDate(featuredDoc.updated_at || featuredDoc.created_at)}
                </span>
              </div>
            </div>

            {/* RIGHT SIDE: Heading, Intro, Pillars & Actions */}
            <div className="lg:col-span-7">
              <div ref={headingRef} className="will-change-transform">
                <div className="mb-3 inline-flex items-center gap-3">
                  <span
                    ref={eyebrowLineRef}
                    className="h-[2px] w-10 bg-gold-500 will-change-transform"
                    aria-hidden="true"
                  />
                  <span className="text-xs font-bold uppercase tracking-[0.26em] text-gold-700">
                    Eagle Group
                  </span>
                </div>

                <h2
                  id="home-company-profile-heading"
                  className="font-display text-3xl font-extrabold leading-[1.08] tracking-tight text-navy-900 sm:text-5xl"
                >
                  Discover Our{' '}
                  <span className="font-editorial italic font-semibold tracking-normal text-gold-gradient-dark">
                    Company Profile
                  </span>
                </h2>
              </div>

              <p
                ref={introRef}
                className="mt-5 max-w-2xl text-sm leading-relaxed text-slate-600 will-change-transform sm:text-base"
              >
                {featuredDoc.description?.trim() || siteContent.about.story[0]}
              </p>

              {/* Frosted Glass Corporate Cards: Vision, Mission, Companies, Services, Building a Better Future */}
              <div ref={pillarsRef} className="mt-7 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div className="group rounded-2xl border border-slate-200 bg-white/92 p-4 shadow-sm backdrop-blur-md transition-all duration-300 hover:-translate-y-0.5 hover:border-gold-500/80 hover:shadow-md">
                  <div className="flex items-center gap-2.5 text-navy-900">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-gold-500/35 bg-gold-500/12 text-gold-700 transition-colors group-hover:bg-navy-900 group-hover:text-gold-400">
                      <Compass className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <h3 className="font-display text-xs font-bold uppercase tracking-[0.16em]">
                      Our Vision
                    </h3>
                  </div>
                  <p className="mt-2.5 text-xs leading-relaxed text-slate-600 sm:text-[0.82rem]">
                    {siteContent.about.vision.text}
                  </p>
                </div>

                <div className="group rounded-2xl border border-slate-200 bg-white/92 p-4 shadow-sm backdrop-blur-md transition-all duration-300 hover:-translate-y-0.5 hover:border-gold-500/80 hover:shadow-md">
                  <div className="flex items-center gap-2.5 text-navy-900">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-gold-500/35 bg-gold-500/12 text-gold-700 transition-colors group-hover:bg-navy-900 group-hover:text-gold-400">
                      <Target className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <h3 className="font-display text-xs font-bold uppercase tracking-[0.16em]">
                      Our Mission
                    </h3>
                  </div>
                  <p className="mt-2.5 text-xs leading-relaxed text-slate-600 sm:text-[0.82rem]">
                    {siteContent.about.mission.text}
                  </p>
                </div>

                <div className="group rounded-2xl border border-slate-200 bg-white/92 p-4 shadow-sm backdrop-blur-md transition-all duration-300 hover:-translate-y-0.5 hover:border-gold-500/80 hover:shadow-md">
                  <div className="flex items-center gap-2.5 text-navy-900">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-gold-500/35 bg-gold-500/12 text-gold-700 transition-colors group-hover:bg-navy-900 group-hover:text-gold-400">
                      <Building2 className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <h3 className="font-display text-xs font-bold uppercase tracking-[0.16em]">
                      Our Companies
                    </h3>
                  </div>
                  <p className="mt-2.5 text-xs leading-relaxed text-slate-600">
                    Eagle Enterprises · Eagle Global Facility Solution Pvt. Ltd. · Eagle Vision Tech
                  </p>
                </div>

                <div className="group rounded-2xl border border-slate-200 bg-white/92 p-4 shadow-sm backdrop-blur-md transition-all duration-300 hover:-translate-y-0.5 hover:border-gold-500/80 hover:shadow-md">
                  <div className="flex items-center gap-2.5 text-navy-900">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-gold-500/35 bg-gold-500/12 text-gold-700 transition-colors group-hover:bg-navy-900 group-hover:text-gold-400">
                      <Briefcase className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <h3 className="font-display text-xs font-bold uppercase tracking-[0.16em]">
                      Our Services
                    </h3>
                  </div>
                  <p className="mt-2.5 text-xs leading-relaxed text-slate-600">
                    Industrial Supplies &amp; Trading · Facility Management &amp; Staffing · Digital
                    Solutions, Software &amp; IT
                  </p>
                </div>

                <div className="flex items-center gap-3 rounded-2xl border border-navy-900/10 bg-gradient-to-r from-[#101e35] to-[#1a3560] px-4 py-3.5 text-white shadow-md sm:col-span-2">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-gold-400/50 bg-gold-500/20 text-gold-300">
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="font-display text-xs font-bold uppercase tracking-[0.16em] text-gold-300">
                      Building a Better Future
                    </p>
                    <p className="text-xs text-slate-200">
                      Dependable operations, fair pricing, safety, and long-term partnerships across
                      Bengaluru &amp; Karnataka.
                    </p>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div ref={buttonsRef} className="mt-8 flex flex-col gap-3.5 will-change-transform sm:flex-row">
                <button
                  type="button"
                  onClick={(e) => handlePreview(featuredDoc, e.currentTarget)}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#101e35] to-[#1d3a68] px-7 py-3.5 text-sm font-bold text-white shadow-md shadow-navy-900/20 transition-all duration-300 hover:-translate-y-0.5 hover:from-gold-500 hover:to-gold-400 hover:text-navy-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500"
                >
                  <Eye className="h-4 w-4" aria-hidden="true" />
                  View Company Profile
                </button>

                <button
                  type="button"
                  onClick={() => handleDownload(featuredDoc)}
                  disabled={busyDownloadId === featuredDoc.id}
                  className="inline-flex items-center justify-center gap-2 rounded-full border-2 border-navy-900/20 bg-white px-7 py-3.5 text-sm font-bold text-navy-900 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-gold-500 hover:bg-gold-500/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500 disabled:cursor-wait disabled:opacity-60"
                >
                  <Download className="h-4 w-4 text-gold-700" aria-hidden="true" />
                  {busyDownloadId === featuredDoc.id ? 'Starting…' : 'Download Company Profile'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Secondary Brochures & Presentations Grid (shown if more than 1 published doc exists) */}
        {!loading && !brochuresError && secondaryDocs.length > 0 && (
          <div className="mt-16 border-t border-slate-200 pt-12">
            <h3 className="font-display text-lg font-bold text-navy-900">
              More Brochures &amp; Presentations
            </h3>
            <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {secondaryDocs.map((doc) => {
                const count = doc.page_count > 0 ? doc.page_count : detectedPageCounts[doc.id] || 0;
                return (
                  <article
                    key={doc.id}
                    className="group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-gold-500/70 hover:shadow-lg"
                  >
                    <button
                      type="button"
                      onClick={(e) => handlePreview(doc, e.currentTarget)}
                      aria-label={`View ${doc.title}`}
                      className="relative aspect-[4/3] w-full overflow-hidden text-left"
                    >
                      <PdfCoverMedia
                        coverUrl={doc.cover_image_url}
                        pdfUrl={doc.public_url}
                        title={doc.title}
                        isHtml={isHtmlFileName(doc.file_path || doc.original_file_name || doc.public_url)}
                        className="h-full w-full transition-transform duration-500 group-hover:scale-105"
                        onPageCount={(c) =>
                          setDetectedPageCounts((prev) =>
                            prev[doc.id] === c ? prev : { ...prev, [doc.id]: c }
                          )
                        }
                      />
                      <span className="absolute left-3 top-3 rounded-full bg-navy-900/90 px-2.5 py-1 text-[0.65rem] font-bold uppercase tracking-[0.12em] text-gold-300 backdrop-blur">
                        {doc.category || 'Brochure'}
                      </span>
                    </button>

                    <div className="flex flex-1 flex-col p-5">
                      <h4 className="font-display text-base font-bold leading-snug text-navy-900">
                        {doc.title}
                      </h4>
                      {doc.description && (
                        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600">
                          {doc.description}
                        </p>
                      )}
                      <p className="mt-3 font-numeric text-xs font-medium text-slate-500">
                        {count > 0 ? `${count} pages · ` : ''}
                        {formatDisplayDate(doc.updated_at || doc.created_at)}
                      </p>

                      <div className="mt-auto grid grid-cols-2 gap-2.5 pt-4">
                        <button
                          type="button"
                          onClick={(e) => handlePreview(doc, e.currentTarget)}
                          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-navy-900/20 bg-white px-3 py-2 text-xs font-bold text-navy-900 transition-colors hover:border-gold-500 hover:bg-gold-500/10"
                        >
                          <Eye className="h-3.5 w-3.5 text-gold-700" aria-hidden="true" /> Preview
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDownload(doc)}
                          disabled={busyDownloadId === doc.id}
                          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-navy-900 px-3 py-2 text-xs font-bold text-white transition-colors hover:bg-gold-500 hover:text-navy-950 disabled:opacity-60"
                        >
                          <Download className="h-3.5 w-3.5" aria-hidden="true" />
                          {busyDownloadId === doc.id ? 'Starting…' : 'Download'}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {viewerDoc && (
        <Suspense fallback={null}>
          <CompanyProfileViewerModal
            documentItem={viewerDoc}
            onClose={() => setViewerDoc(null)}
            onDownload={handleDownload}
            returnFocusRef={triggerRef}
          />
        </Suspense>
      )}

      {htmlViewerDoc && (
        <Suspense fallback={null}>
          <HtmlBrochureViewerModal
            documentItem={htmlViewerDoc}
            onClose={() => setHtmlViewerDoc(null)}
            onDownload={handleDownload}
            returnFocusRef={triggerRef}
          />
        </Suspense>
      )}

      {/* Animated bottom gold rule */}
      <div
        ref={bottomLineRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] gold-hairline will-change-transform"
      />
    </section>
  );
}
