import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  Calendar,
  ChevronRight,
  Code2,
  Download,
  ExternalLink,
  Eye,
  FileDown,
  FileText,
  Info,
  RefreshCw,
} from 'lucide-react';
import { PageMeta } from '../components/PageMeta';
import { PageTransition } from '../components/PageTransition';
import { CompanyProfileViewerModal } from '../components/CompanyProfileViewerModal';
import { HtmlBrochureViewerModal } from '../components/HtmlBrochureViewerModal';
import { useSiteData } from '../context/SiteDataContext';
import { siteContent } from '../data/siteContent';
import { fetchHtmlBrochureAssets } from '../lib/htmlBrochureAssets';
import { pdfjsLib } from '../lib/pdfThumbnail';
import { supabase } from '../lib/supabase';
import { gsap } from '../lib/gsap';
import { formatDisplayDate, getFileExtension, isHtmlFileName } from '../lib/uploadLimits';
import './CompanyProfileDownloadPage.css';

const COMPANY_LABELS = {
  'eagle-groups': 'Eagle Groups',
  ...Object.fromEntries(siteContent.companies.map((c) => [c.slug, c.name])),
};

function makeFilename(title, ext = 'pdf') {
  const base = (title || 'Eagle-Groups-Brochure')
    .replace(/[^a-z0-9]+/gi, '-')
    .replace(/^-+|-+$/g, '');
  return `${base || 'Eagle-Groups-Brochure'}.${ext}`;
}

/**
 * Displays the real uploaded cover thumbnail OR streams & renders page 1
 * of the actual PDF using PDF.js v6 with safe task cleanup.
 */
function BrochureCover({ coverUrl, pdfUrl, htmlUrl, title, isHtml = false, className = '', onPageCount }) {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const onPageCountRef = useRef(onPageCount);
  onPageCountRef.current = onPageCount;
  const [visible, setVisible] = useState(false);
  const [extractedCover, setExtractedCover] = useState('');
  const [state, setState] = useState(coverUrl ? 'image' : 'idle');

  const sourceUrl = isHtml ? htmlUrl : pdfUrl;

  useEffect(() => {
    setExtractedCover('');
    setState(coverUrl ? 'image' : 'idle');
  }, [coverUrl, sourceUrl]);

  useEffect(() => {
    if (coverUrl || !sourceUrl) return undefined;
    const node = wrapRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return undefined;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          obs.disconnect();
        }
      },
      { rootMargin: '180px' }
    );
    obs.observe(node);
    return () => obs.disconnect();
  }, [coverUrl, sourceUrl]);

  // For HTML brochures without an uploaded cover image, safely extract page 1 cover
  useEffect(() => {
    if (coverUrl || !isHtml || !visible || !htmlUrl) return undefined;
    let cancelled = false;
    setState('loading');

    fetchHtmlBrochureAssets(htmlUrl)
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
  }, [coverUrl, isHtml, visible, htmlUrl]);

  useEffect(() => {
    if (coverUrl || isHtml || !visible || !pdfUrl) return undefined;
    let cancelled = false;
    let loaded = null;
    setState('loading');

    const task = pdfjsLib.getDocument({
      url: pdfUrl,
      withCredentials: false,
      disableAutoFetch: true,
      disableStream: false,
    });

    task.promise
      .then(async (pdf) => {
        if (cancelled) {
          if (typeof pdf?.cleanup === 'function') Promise.resolve(pdf.cleanup()).catch(() => { });
          if (typeof task.destroy === 'function') Promise.resolve(task.destroy()).catch(() => { });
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
        Promise.resolve(loaded.cleanup()).catch(() => { });
      }
      if (typeof task.destroy === 'function') {
        Promise.resolve(task.destroy()).catch(() => { });
      }
    };
  }, [coverUrl, isHtml, visible, pdfUrl]);

  const activeCover = coverUrl || extractedCover;

  return (
    <div
      ref={wrapRef}
      className={`relative overflow-hidden bg-gradient-to-br from-navy-900 via-[#1a3560] to-navy-950 ${className}`}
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
            {isHtml ? (
              <Code2 className="h-8 w-8" aria-hidden="true" />
            ) : (
              <FileText className="h-8 w-8" aria-hidden="true" />
            )}
          </span>
          <span className="mt-3 text-[0.68rem] font-bold uppercase tracking-[0.2em] text-gold-300">
            Corporate Brochure
          </span>
        </div>
      )}
    </div>
  );
}

export function CompanyProfileDownloadPage() {
  const { brochures, presentations, brochuresError, loading, refreshSiteData } = useSiteData();
  const [viewerDoc, setViewerDoc] = useState(null);
  const [htmlViewerDoc, setHtmlViewerDoc] = useState(null);
  const [statusMessage, setStatusMessage] = useState('');
  const [busyAction, setBusyAction] = useState('');
  const [detectedPages, setDetectedPages] = useState({});
  const triggerRef = useRef(null);

  const heroRef = useRef(null);
  const heroBgRef = useRef(null);
  const heroContentRef = useRef(null);
  const heroRuleRef = useRef(null);
  const showcaseRef = useRef(null);
  const mockupRef = useRef(null);
  const mockupFloatRef = useRef(null);
  const panelRef = useRef(null);
  const cardsGridRef = useRef(null);

  // Only real, published documents from Supabase
  const realDocs = useMemo(() => {
    const pdfs = (brochures || [])
      .filter(
        (b) =>
          b.company_slug !== 'escalation-matrix' &&
          b.company_slug !== '3d-company-profile' &&
          b.is_published !== false &&
          Boolean(b.public_url)
      )
      .slice()
      .sort((a, b) => {
        if (Boolean(b.is_featured) !== Boolean(a.is_featured)) return b.is_featured ? 1 : -1;
        const diff = (Number(a.sort_order) || 0) - (Number(b.sort_order) || 0);
        if (diff !== 0) return diff;
        return new Date(b.updated_at || b.created_at || 0) - new Date(a.updated_at || a.created_at || 0);
      })
      .map((b) => {
        const isHtml = isHtmlFileName(b.file_path || b.original_file_name || b.public_url);
        const ext = isHtml ? getFileExtension(b.original_file_name || b.file_path || 'html') || 'html' : 'pdf';
        return {
          key: `brochure-${b.id}`,
          brochureId: b.id,
          category: b.category || 'Corporate Brochure',
          title: b.title,
          companyLabel: COMPANY_LABELS[b.company_slug] || 'Eagle Groups',
          description:
            b.description?.trim() ||
            `Official ${b.category || 'brochure'} published by Eagle Groups covering our capabilities, services, and group overview.`,
          coverUrl: b.cover_image_url || '',
          pdfUrl: isHtml ? '' : b.public_url,
          downloadUrl: b.public_url,
          filename: b.original_file_name || makeFilename(b.title, ext),
          fileSizeBytes: b.file_size_bytes || 0,
          pageCount: isHtml ? 0 : Number(b.page_count) || 0,
          updatedAt: b.updated_at || b.created_at,
          fileType: isHtml ? 'HTML' : 'PDF',
          isHtml,
          isPdfPreviewable: !isHtml,
          raw: b,
        };
      });

    const decks = (presentations || [])
      .filter((p) => p.is_published !== false && p.is_public !== false && Boolean(p.public_url))
      .map((p) => {
        const ext = (p.file_format || 'pdf').toLowerCase().replace(/^\./, '');
        const previewUrl = p.preview_pdf_url || (ext === 'pdf' ? p.public_url : '');
        return {
          key: `presentation-${p.id}`,
          brochureId: null,
          category: 'Presentation',
          title: p.title,
          companyLabel: p.company_name || COMPANY_LABELS[p.company_slug] || 'Eagle Groups',
          description:
            p.description?.trim() ||
            `Official presentation deck from ${p.company_name || 'Eagle Groups'}.`,
          coverUrl: p.cover_image_url || '',
          pdfUrl: previewUrl,
          downloadUrl: p.public_url,
          filename: p.original_file_name || makeFilename(p.title, ext),
          fileSizeBytes: p.file_size_bytes || 0,
          pageCount: 0,
          updatedAt: p.updated_at || p.created_at,
          fileType: ext.toUpperCase(),
          isPdfPreviewable: Boolean(previewUrl),
          raw: {
            id: p.id,
            title: p.title,
            category: 'Presentation',
            public_url: previewUrl,
            file_size_bytes: p.file_size_bytes || 0,
          },
        };
      });

    return [...pdfs, ...decks];
  }, [brochures, presentations]);

  const featuredDoc = realDocs[0] || null;
  const additionalDocs = realDocs.slice(1);

  const handlePreview = useCallback((item, buttonEl) => {
    triggerRef.current = buttonEl || null;
    setStatusMessage('');
    if (item?.isHtml) {
      setHtmlViewerDoc(item.raw);
      return;
    }
    if (!item?.isPdfPreviewable || !item?.pdfUrl) {
      setStatusMessage(
        `In-browser preview is not available for “${item?.title || 'this file'}”. Use Download to open the original ${item?.fileType || 'document'}.`
      );
      return;
    }
    setViewerDoc(item.raw);
  }, []);

  const handleDownload = useCallback(async (item) => {
    const url = item?.downloadUrl || item?.public_url;
    if (!url) {
      setStatusMessage('Sorry, this document is not available for download right now.');
      return;
    }
    const key = item.key || item.id;
    setBusyAction(key);
    setStatusMessage('');
    try {
      const filename = item.filename || makeFilename(item.title, 'pdf');
      if (item.brochureId || item.id) {
        supabase
          .rpc('increment_brochure_download', { target_id: item.brochureId || item.id })
          .then(({ error }) => {
            if (error) console.warn('[Brochure Download Counter Error]', error);
          });
      }
      const sep = url.includes('?') ? '&' : '?';
      const link = document.createElement('a');
      link.href = `${url}${sep}download=${encodeURIComponent(filename)}`;
      link.download = filename;
      link.rel = 'noopener';
      document.body.appendChild(link);
      link.click();
      link.remove();
      setStatusMessage(`Download started: “${filename}”.`);
    } catch {
      setStatusMessage(`Unable to download “${item.title}”. Please try again later.`);
    } finally {
      setBusyAction('');
    }
  }, []);

  // GSAP + ScrollTrigger choreography (DOM Element scope, reversible, reduced-motion safe)
  useEffect(() => {
    const heroEl = heroRef.current;
    if (!heroEl) return undefined;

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

        // Hero background parallax (heading fade-up & 3D brochure animations run cleanly in CSS)
        if (heroRuleRef.current) {
          gsap.fromTo(
            heroRuleRef.current,
            { scaleX: 0, transformOrigin: 'left center' },
            { scaleX: 1, duration: 0.85, ease: 'power3.out', clearProps: 'transform' }
          );
        }
        if (heroBgRef.current) {
          gsap.fromTo(
            heroBgRef.current,
            { yPercent: -4, scale: 1.08 },
            {
              yPercent: 10,
              scale: 1.02,
              ease: 'none',
              scrollTrigger: {
                trigger: heroEl,
                start: 'top top',
                end: 'bottom top',
                scrub: 0.75,
              },
            }
          );
        }

        // Information panel slides in gently from right
        if (showcaseRef.current && panelRef.current) {
          gsap.fromTo(
            panelRef.current,
            { x: desktop ? 24 : 10, y: 12 },
            {
              x: 0,
              y: 0,
              ease: 'power2.out',
              scrollTrigger: {
                trigger: showcaseRef.current,
                start: 'top 88%',
                end: 'top 42%',
                scrub: 0.7,
              },
            }
          );
        }

        // Additional document cards staggered reversible entrance
        if (cardsGridRef.current) {
          gsap.fromTo(
            Array.from(cardsGridRef.current.children),
            { y: 24 },
            {
              y: 0,
              duration: 0.65,
              stagger: 0.09,
              ease: 'power2.out',
              scrollTrigger: {
                trigger: cardsGridRef.current,
                start: 'top 88%',
                toggleActions: 'play none none reverse',
              },
            }
          );
        }
      },
      heroEl
    );

    return () => {
      mm.revert();
    };
  }, [featuredDoc?.key, additionalDocs.length]);

  const featuredPages =
    featuredDoc?.pageCount > 0 ? featuredDoc.pageCount : detectedPages[featuredDoc?.key] || 0;

  return (
    <PageTransition>
      <PageMeta
        title="Brochure — Eagle Groups"
        description="Explore our company brochure. Discover Eagle Groups, our vision, companies, services and achievements."
      />

      {/* 1. PREMIUM FULL-WIDTH ANIMATED HERO BANNER (matching approved reference) */}
      <section
        ref={heroRef}
        className="brochure-hero-section pb-16 pt-28 text-white sm:pb-20 sm:pt-32 lg:pb-20 lg:pt-32"
      >
        {/* Dramatic skyscraper backdrop */}
        <img
          ref={heroBgRef}
          src="/images/hero-corporate.jpg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-52 mix-blend-luminosity will-change-transform"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(96deg,rgba(18,40,68,0.82)_0%,rgba(28,58,92,0.62)_42%,rgba(44,82,124,0.36)_72%,rgba(68,108,150,0.22)_100%)]"
        />
        {/* Animated upper-right skylight & subtle gold sweep */}
        <div aria-hidden="true" className="brochure-hero-skylight" />
        <div aria-hidden="true" className="brochure-hero-floor" />
        <div aria-hidden="true" className="brochure-hero-sweep" />

        {/* Sweeping sculptural gold ribbons (bottom-left accent & smooth right crescent) */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1440 520"
          preserveAspectRatio="none"
          className="brochure-ribbon-arc pointer-events-none absolute inset-0 h-full w-full"
        >
          <defs>
            <linearGradient id="brochureGoldCorner" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#F7E6B0" />
              <stop offset="55%" stopColor="#D8B256" />
              <stop offset="100%" stopColor="#9E7822" />
            </linearGradient>
          </defs>
          {/* Bottom-left diagonal gold wedge */}
          <path d="M 0 448 L 284 520 L 0 520 Z" fill="url(#brochureGoldCorner)" opacity="0.92" />
          {/* Smooth sweeping right crescent gold ribbon */}
          <path
            d="M 1298 520 C 1358 386, 1404 218, 1422 0 L 1440 0 C 1426 226, 1384 396, 1326 520 Z"
            fill="url(#brochureGoldCorner)"
            opacity="0.94"
          />
          <path
            d="M 1264 520 C 1332 396, 1382 224, 1410 0 L 1416 0 C 1388 228, 1338 400, 1272 520 Z"
            fill="url(#brochureGoldCorner)"
            opacity="0.45"
          />
        </svg>

        <div className="relative z-10 mx-auto max-w-7xl px-6 lg:px-10">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-8">
            {/* LEFT COLUMN: Copy & Pill CTAs */}
            <div ref={heroContentRef} className="lg:col-span-7">
              <div className="brochure-fade-up brochure-fade-up--1">
                <Link
                  to="/"
                  className="inline-flex items-center gap-2 rounded-full border border-white/35 bg-white/8 px-4 py-1.5 text-xs font-semibold tracking-[0.02em] text-white backdrop-blur-sm transition-all duration-300 hover:border-gold-400 hover:bg-white/15 hover:text-gold-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  Back to Home
                </Link>
              </div>

              <div className="brochure-fade-up brochure-fade-up--2 mt-7 flex items-center gap-3">
                <span
                  ref={heroRuleRef}
                  className="h-[2px] w-11 bg-gradient-to-r from-[#F3E2AE] to-[#C69A38] will-change-transform"
                  aria-hidden="true"
                />
                <span className="font-display text-[11px] font-bold uppercase tracking-[0.26em] text-[#E6C873]">
                  Eagle Groups · Corporate Brochure
                </span>
              </div>

              <h1 className="brochure-fade-up brochure-fade-up--3 mt-4 font-display text-4xl font-extrabold leading-[1.06] tracking-[-0.025em] text-white drop-shadow-[0_2px_18px_rgba(2,10,22,0.45)] sm:text-5xl lg:text-[3.7rem]">
                Explore Our{' '}
                <span className="brochure-gold-italic font-editorial italic font-semibold tracking-normal">
                  Company Brochure
                </span>
              </h1>

              <p className="brochure-fade-up brochure-fade-up--4 mt-5 max-w-xl text-base leading-[1.68] text-[#E2ECF5] sm:text-[1.08rem]">
                Discover Eagle Groups, our vision, companies, services and achievements through our
                corporate brochure.
              </p>

              {/* Hero CTA Buttons matching approved reference */}
              <div className="brochure-fade-up brochure-fade-up--5 mt-8 flex flex-col gap-3.5 sm:flex-row sm:flex-wrap sm:items-center">
                <button
                  type="button"
                  disabled={loading || !featuredDoc}
                  onClick={(e) => handlePreview(featuredDoc, e.currentTarget)}
                  className="brochure-cta inline-flex items-center justify-center gap-2.5 rounded-full bg-gradient-to-r from-[#F5E2A6] via-[#D8B45A] to-[#C39732] px-6 py-3 font-display text-sm font-bold text-[#07182E] shadow-[0_14px_30px_-8px_rgba(216,180,90,0.58)] hover:-translate-y-0.5 hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Eye className="h-4 w-4" aria-hidden="true" />
                  <span>Preview Brochure</span>
                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-[#07182E]/45">
                    <ChevronRight className="h-3 w-3" aria-hidden="true" />
                  </span>
                </button>

                <button
                  type="button"
                  disabled={loading || !featuredDoc || busyAction === featuredDoc?.key}
                  onClick={() => handleDownload(featuredDoc)}
                  className="brochure-cta inline-flex items-center justify-center gap-2.5 rounded-full border border-white/45 bg-white/6 px-6 py-3 font-display text-sm font-semibold text-white backdrop-blur-sm hover:-translate-y-0.5 hover:border-gold-300 hover:bg-white hover:text-[#07182E] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>{busyAction === featuredDoc?.key ? 'Starting…' : 'Download Brochure'}</span>
                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-current/55">
                    <ChevronRight className="h-3 w-3" aria-hidden="true" />
                  </span>
                </button>
              </div>
            </div>

            {/* RIGHT COLUMN: Animated Floating 3D Brochure Book + Glowing Golden Rings */}
            <div className="brochure-hero-stage lg:col-span-5">
              {/* Warm golden floor glow & soft reflection */}
              <div aria-hidden="true" className="brochure-base-glow" />
              <div aria-hidden="true" className="brochure-floor-reflection" />

              {/* Swirling luminous golden energy rings */}
              <div aria-hidden="true" className="brochure-energy-rings">
                <div className="brochure-energy-ring brochure-energy-ring--1">
                  <span className="brochure-halo-dot" />
                </div>
                <div className="brochure-energy-ring brochure-energy-ring--2">
                  <span className="brochure-halo-dot" />
                </div>
                <div className="brochure-energy-ring brochure-energy-ring--3" />
              </div>

              {/* Subtle rising gold particles */}
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-8 h-32">
                <span className="brochure-spark" style={{ left: '22%', bottom: '8%', width: '4px', height: '4px', animationDelay: '0s' }} />
                <span className="brochure-spark" style={{ left: '38%', bottom: '4%', width: '3px', height: '3px', animationDelay: '1.2s' }} />
                <span className="brochure-spark" style={{ left: '54%', bottom: '10%', width: '5px', height: '5px', animationDelay: '2.1s' }} />
                <span className="brochure-spark" style={{ left: '68%', bottom: '6%', width: '3.5px', height: '3.5px', animationDelay: '0.7s' }} />
                <span className="brochure-spark" style={{ left: '78%', bottom: '12%', width: '4px', height: '4px', animationDelay: '2.9s' }} />
              </div>

              {/* Floating, gently rotating 3D Company Profile hardcover book */}
              <div className="brochure-hero-book-enter">
                <div className="brochure-hero-book-float">
                  <button
                    type="button"
                    onClick={(e) => featuredDoc && handlePreview(featuredDoc, e.currentTarget)}
                    aria-label={featuredDoc ? `Preview ${featuredDoc.title}` : 'Eagle Groups Company Profile'}
                    className="brochure-hero-book-tilt cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 focus-visible:ring-offset-4 focus-visible:ring-offset-[#162f4f]"
                  >
                    <div className="brochure-hbook-front flex flex-col items-center justify-between px-5 py-6 text-center">
                      <p className="font-display text-[10px] font-bold uppercase tracking-[0.26em] text-[#F0DC9E]">
                        Eagle Groups
                      </p>

                      <div className="flex flex-col items-center">
                        <div className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-[#E6C873]/75 bg-white p-2 shadow-[0_0_26px_rgba(240,208,120,0.45)] sm:h-24 sm:w-24">
                          <img
                            src="/eagle-crest.png"
                            alt="Eagle Groups crest"
                            className="h-full w-full object-contain"
                          />
                        </div>
                        <p className="mt-4 font-display text-xl font-extrabold leading-tight tracking-tight text-white">
                          Company Profile
                        </p>
                        <p className="mt-1 font-editorial text-xs italic text-[#F3E2AE]">
                          Interactive 3D Edition
                        </p>
                      </div>

                      <div className="w-full border-t border-white/25 pt-2.5">
                        <p className="text-[7.5px] font-semibold uppercase tracking-[0.2em] text-slate-200/90">
                          One Group · Multiple Solutions
                        </p>
                      </div>

                      <div aria-hidden="true" className="brochure-cover-sheen" />
                    </div>
                    <div aria-hidden="true" className="brochure-hbook-spine" />
                    <div aria-hidden="true" className="brochure-hbook-pages" />
                    <div aria-hidden="true" className="brochure-hbook-bottom" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] gold-hairline"
        />
      </section>

      {/* 2. FEATURED 3D COMPANY BROCHURE DISPLAY */}
      <section
        ref={showcaseRef}
        className="relative overflow-x-clip bg-gradient-to-b from-white via-[#f5f7fa] to-white py-16 lg:py-24"
      >
            <div className="mx-auto max-w-7xl px-6 lg:px-10">
              {/* Status / friendly feedback banner */}
              {statusMessage && (
                <div
                  role="status"
                  aria-live="polite"
                  className="mb-8 flex items-start gap-3 rounded-2xl border border-gold-500/40 bg-amber-50 px-5 py-3.5 text-sm font-medium text-navy-900 shadow-sm"
                >
                  <Info className="mt-0.5 h-5 w-5 shrink-0 text-gold-700" aria-hidden="true" />
                  <p>{statusMessage}</p>
                </div>
              )}

              {/* Loading state */}
              {loading && (
                <div className="grid grid-cols-1 items-center gap-12 rounded-3xl border border-slate-200 bg-white p-8 shadow-sm lg:grid-cols-12">
                  <div className="mx-auto aspect-[3/4] w-full max-w-xs animate-pulse rounded-xl bg-slate-200 lg:col-span-5" />
                  <div className="space-y-4 lg:col-span-7">
                    <div className="h-6 w-36 animate-pulse rounded-full bg-slate-200" />
                    <div className="h-10 w-3/4 animate-pulse rounded bg-slate-200" />
                    <div className="h-24 w-full animate-pulse rounded bg-slate-200" />
                    <div className="flex gap-3">
                      <div className="h-12 w-44 animate-pulse rounded-full bg-slate-200" />
                      <div className="h-12 w-48 animate-pulse rounded-full bg-slate-200" />
                    </div>
                  </div>
                </div>
              )}

              {/* Error state */}
              {!loading && brochuresError && (
                <div
                  role="alert"
                  className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-red-200 bg-red-50 p-6 text-red-800 sm:flex-row sm:items-center"
                >
                  <div className="flex items-start gap-3">
                    <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                    <div>
                      <p className="font-semibold">Unable to load published brochures</p>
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

              {/* Clean empty state (no fake placeholders) */}
              {!loading && !brochuresError && !featuredDoc && (
                <div className="mx-auto max-w-xl rounded-3xl border border-slate-200 bg-white p-12 text-center shadow-sm">
                  <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-gold-500/35 bg-gold-500/12 text-gold-700">
                    <FileDown className="h-8 w-8" aria-hidden="true" />
                  </span>
                  <h2 className="mt-6 font-display text-2xl font-bold text-navy-900">
                    No Brochures Published Yet
                  </h2>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                    Once a brochure is uploaded and published through the admin panel, it will
                    appear here automatically for preview and download.
                  </p>
                </div>
              )}

              {/* Featured 3D Booklet Presentation */}
              {!loading && !brochuresError && featuredDoc && (
                <div className="grid grid-cols-1 items-center gap-12 rounded-3xl border border-slate-200 bg-white p-6 shadow-xl shadow-navy-900/5 sm:p-10 lg:grid-cols-12 lg:gap-14 lg:p-14">
                  {/* LEFT: Realistic 3D Corporate Booklet Mockup with Rotating Gold Halo Rings */}
                  <div className="brochure-stage lg:col-span-5">
                    <div aria-hidden="true" className="brochure-stage-glow" />
                    <div aria-hidden="true" className="brochure-halo-system">
                      <div className="brochure-halo-ring brochure-halo-ring--1">
                        <span className="brochure-halo-dot" />
                      </div>
                      <div className="brochure-halo-ring brochure-halo-ring--2">
                        <span className="brochure-halo-dot" />
                      </div>
                    </div>

                    <div ref={mockupRef} className="brochure-enter-3d w-full max-w-[310px] sm:max-w-[340px]">
                      <div ref={mockupFloatRef} className="brochure-float-loop">
                        <div className="brochure-tilt-loop">
                          <button
                            type="button"
                            onClick={(e) => handlePreview(featuredDoc, e.currentTarget)}
                            aria-label={`Preview ${featuredDoc.title}`}
                            className="group relative block w-full cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500 focus-visible:ring-offset-4"
                          >
                            {/* Realistic stacked pages */}
                            <div
                              className="pointer-events-none absolute -right-3 bottom-3 top-3 w-3.5 rounded-r-md border-r border-slate-300 bg-[repeating-linear-gradient(90deg,#f8fafc_0px,#f8fafc_1px,#cbd5e1_2px)] shadow-md"
                              aria-hidden="true"
                            />
                            <div
                              className="pointer-events-none absolute -bottom-2.5 left-4 right-1 h-3 rounded-b-md bg-slate-200/90"
                              aria-hidden="true"
                            />

                            <div className="relative aspect-[3/4] w-full overflow-hidden rounded-r-xl rounded-l-sm border border-navy-900/15 bg-navy-950 shadow-[0_38px_72px_-20px_rgba(16,30,53,0.45)] transition-shadow duration-300 group-hover:shadow-[0_44px_86px_-18px_rgba(208,172,81,0.4)]">
                              <BrochureCover
                                coverUrl={featuredDoc.coverUrl}
                                pdfUrl={featuredDoc.pdfUrl}
                                htmlUrl={featuredDoc.isHtml ? featuredDoc.downloadUrl : ''}
                                title={featuredDoc.title}
                                isHtml={Boolean(featuredDoc.isHtml)}
                                className="h-full w-full"
                                onPageCount={(count) =>
                                  setDetectedPages((prev) =>
                                    prev[featuredDoc.key] === count ? prev : { ...prev, [featuredDoc.key]: count }
                                  )
                                }
                              />
                              {/* Realistic spine fold */}
                              <div
                                className="pointer-events-none absolute inset-y-0 left-0 w-7 bg-gradient-to-r from-black/32 via-white/15 to-transparent"
                                aria-hidden="true"
                              />
                              {/* Subtle animated cover reflection */}
                              <div aria-hidden="true" className="brochure-cover-sheen" />
                              <div
                                className="pointer-events-none absolute inset-0 bg-navy-950/0 transition-colors duration-300 group-hover:bg-navy-950/10"
                                aria-hidden="true"
                              />
                            </div>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* RIGHT: Brochure Info Panel & Actions */}
                  <div ref={panelRef} className="will-change-transform lg:col-span-7">
                    <span className="inline-flex items-center gap-2 rounded-full border border-gold-500/45 bg-gold-500/12 px-4 py-1.5 text-xs font-bold uppercase tracking-[0.16em] text-gold-700">
                      <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                      {featuredDoc.category}
                    </span>

                    <h2 className="mt-5 font-display text-3xl font-extrabold leading-tight tracking-tight text-navy-900 sm:text-4xl">
                      {featuredDoc.title}
                    </h2>

                    <p className="mt-4 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
                      {featuredDoc.description}
                    </p>

                    {/* Metadata */}
                    <dl
                      className={`mt-7 grid gap-3 ${
                        featuredPages > 0 ? 'max-w-md grid-cols-2' : 'max-w-[220px] grid-cols-1'
                      }`}
                    >
                      {featuredPages > 0 && (
                        <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                          <dt className="flex items-center gap-1.5 text-[0.68rem] font-semibold uppercase tracking-wide text-slate-500">
                            <FileText className="h-3.5 w-3.5 text-gold-700" aria-hidden="true" />
                            Pages
                          </dt>
                          <dd className="mt-1 font-numeric text-sm font-bold text-navy-900">
                            {featuredPages} Pages
                          </dd>
                        </div>
                      )}

                      <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                        <dt className="flex items-center gap-1.5 text-[0.68rem] font-semibold uppercase tracking-wide text-slate-500">
                          <Calendar className="h-3.5 w-3.5 text-gold-700" aria-hidden="true" />
                          Updated
                        </dt>
                        <dd className="mt-1 font-numeric text-sm font-bold text-navy-900">
                          {formatDisplayDate(featuredDoc.updatedAt)}
                        </dd>
                      </div>
                    </dl>

                    {/* Primary Actions */}
                    <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                      <button
                        type="button"
                        onClick={(e) => handlePreview(featuredDoc, e.currentTarget)}
                        className="brochure-cta inline-flex items-center justify-center gap-2 rounded-full border-2 border-navy-900 bg-white px-5 py-3 text-sm font-bold text-navy-900 hover:-translate-y-0.5 hover:border-gold-500 hover:bg-gold-500/10 hover:shadow-lg hover:shadow-gold-500/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500"
                      >
                        <Eye className="h-4 w-4 text-gold-700" aria-hidden="true" />
                        Preview Brochure
                      </button>

                      {featuredDoc.isHtml && featuredDoc.downloadUrl && (
                        <a
                          href={featuredDoc.downloadUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="brochure-cta inline-flex items-center justify-center gap-2 rounded-full border-2 border-gold-500 bg-gold-500/10 px-5 py-3 text-sm font-bold text-navy-900 hover:-translate-y-0.5 hover:bg-gold-500 hover:text-navy-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500"
                        >
                          <ExternalLink className="h-4 w-4" aria-hidden="true" />
                          Open Brochure
                        </a>
                      )}

                      <button
                        type="button"
                        onClick={() => handleDownload(featuredDoc)}
                        disabled={busyAction === featuredDoc.key}
                        className="brochure-cta inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#101e35] to-[#1d3a68] px-5 py-3 text-sm font-bold text-white shadow-lg shadow-navy-900/20 hover:-translate-y-0.5 hover:from-gold-500 hover:to-gold-400 hover:text-navy-950 hover:shadow-[0_14px_30px_-8px_rgba(208,172,81,0.55)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500 disabled:cursor-wait disabled:opacity-60"
                      >
                        <Download className="h-4 w-4" aria-hidden="true" />
                        {busyAction === featuredDoc.key ? 'Starting…' : 'Download Brochure'}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* 3. ADDITIONAL PUBLISHED DOCUMENTS (only shown when real docs exist) */}
              {!loading && !brochuresError && additionalDocs.length > 0 && (
                <div className="mt-20 border-t border-slate-200 pt-14">
                  <div className="mb-8 flex items-center gap-3">
                    <span className="h-[2px] w-10 bg-gold-500" aria-hidden="true" />
                    <span className="text-xs font-bold uppercase tracking-[0.22em] text-gold-700">
                      More Published Documents
                    </span>
                  </div>
                  <h2 className="font-display text-2xl font-bold tracking-tight text-navy-900 sm:text-3xl">
                    Additional Brochures &amp; Presentations
                  </h2>

                  <div
                    ref={cardsGridRef}
                    className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
                  >
                    {additionalDocs.map((item) => {
                      const count = item.pageCount > 0 ? item.pageCount : detectedPages[item.key] || 0;
                      return (
                        <article
                          key={item.key}
                          className="group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1.5 hover:border-gold-500/75 hover:shadow-xl hover:shadow-navy-900/8"
                        >
                          <button
                            type="button"
                            onClick={(e) => handlePreview(item, e.currentTarget)}
                            aria-label={`Preview ${item.title}`}
                            className="relative aspect-[4/3] w-full overflow-hidden text-left"
                          >
                            <BrochureCover
                              coverUrl={item.coverUrl}
                              pdfUrl={item.isPdfPreviewable ? item.pdfUrl : ''}
                              htmlUrl={item.isHtml ? item.downloadUrl : ''}
                              title={item.title}
                              isHtml={Boolean(item.isHtml)}
                              className="h-full w-full transition-transform duration-500 group-hover:scale-105"
                              onPageCount={(c) =>
                                setDetectedPages((prev) =>
                                  prev[item.key] === c ? prev : { ...prev, [item.key]: c }
                                )
                              }
                            />
                            <span className="absolute left-3 top-3 rounded-full bg-navy-900/90 px-3 py-1 text-[0.65rem] font-bold uppercase tracking-[0.12em] text-gold-300 backdrop-blur">
                              {item.category}
                            </span>
                          </button>

                          <div className="flex flex-1 flex-col p-6">
                            <p className="text-[0.68rem] font-semibold uppercase tracking-[0.16em] text-gold-700">
                              {item.companyLabel}
                            </p>
                            <h3 className="mt-1.5 font-display text-lg font-bold leading-snug text-navy-900">
                              {item.title}
                            </h3>
                            <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-600">
                              {item.description}
                            </p>
                            <p className="mt-4 font-numeric text-xs font-medium text-slate-500">
                              {count > 0 ? `${count} pages · ` : ''}
                              {formatDisplayDate(item.updatedAt)}
                            </p>

                            {item.isHtml ? (
                              <div className="mt-auto grid grid-cols-3 gap-2 pt-5">
                                <button
                                  type="button"
                                  onClick={(e) => handlePreview(item, e.currentTarget)}
                                  className="inline-flex items-center justify-center gap-1 rounded-xl border border-navy-900/20 bg-white px-2 py-2.5 text-[11px] font-bold text-navy-900 transition-colors hover:border-gold-500 hover:bg-gold-500/10"
                                >
                                  <Eye className="h-3.5 w-3.5 text-gold-700" aria-hidden="true" /> Preview
                                </button>
                                <a
                                  href={item.downloadUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center justify-center gap-1 rounded-xl border border-gold-500/60 bg-gold-500/10 px-2 py-2.5 text-[11px] font-bold text-navy-900 transition-colors hover:bg-gold-500 hover:text-navy-950"
                                >
                                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" /> Open
                                </a>
                                <button
                                  type="button"
                                  onClick={() => handleDownload(item)}
                                  disabled={busyAction === item.key}
                                  className="inline-flex items-center justify-center gap-1 rounded-xl bg-navy-900 px-2 py-2.5 text-[11px] font-bold text-white transition-all hover:bg-gold-500 hover:text-navy-950 disabled:opacity-60"
                                >
                                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                                  {busyAction === item.key ? '…' : 'Save'}
                                </button>
                              </div>
                            ) : (
                              <div className="mt-auto grid grid-cols-2 gap-2.5 pt-5">
                                <button
                                  type="button"
                                  onClick={(e) => handlePreview(item, e.currentTarget)}
                                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-navy-900/20 bg-white px-3 py-2.5 text-xs font-bold text-navy-900 transition-colors hover:border-gold-500 hover:bg-gold-500/10"
                                >
                                  <Eye className="h-3.5 w-3.5 text-gold-700" aria-hidden="true" /> Preview
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDownload(item)}
                                  disabled={busyAction === item.key}
                                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-navy-900 px-3 py-2.5 text-xs font-bold text-white transition-all hover:bg-gold-500 hover:text-navy-950 disabled:opacity-60"
                                >
                                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                                  {busyAction === item.key ? 'Starting…' : 'Download'}
                                </button>
                              </div>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </section>

          <CompanyProfileViewerModal
            documentItem={viewerDoc}
            onClose={() => setViewerDoc(null)}
            onDownload={(doc) =>
              handleDownload({
                key: `brochure-${doc.id}`,
                brochureId: doc.id,
                downloadUrl: doc.public_url,
                filename: makeFilename(doc.title, 'pdf'),
                title: doc.title,
              })
            }
            returnFocusRef={triggerRef}
          />

          <HtmlBrochureViewerModal
            documentItem={htmlViewerDoc}
            onClose={() => setHtmlViewerDoc(null)}
            onDownload={(doc) =>
              handleDownload({
                key: `brochure-${doc.id}`,
                brochureId: doc.id,
                downloadUrl: doc.public_url,
                filename:
                  doc.original_file_name ||
                  makeFilename(doc.title, getFileExtension(doc.file_path || 'html') || 'html'),
                title: doc.title,
              })
            }
            returnFocusRef={triggerRef}
          />
        </PageTransition>
        );
}
