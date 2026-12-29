import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  Download,
  Eye,
  Gem,
  Handshake,
  Maximize2,
  Minus,
  Plus,
  Printer,
  Share2,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { siteContent } from '../data/siteContent';
import { useSiteData } from '../context/SiteDataContext';
import { supabase } from '../lib/supabase';
import { gsap } from '../lib/gsap';
import { VisitingCardFace, VisitingCardPair } from './VisitingCard3D';

function downloadHref(url, filename) {
  if (!url) return '#';
  if (!url.includes('.supabase.co/storage/')) return url;
  const separator = url.includes('?') ? '&' : '?';
  return `${url}${separator}download=${encodeURIComponent(filename || 'visiting-card')}`;
}

function safeFilename(card, side) {
  const base = `${card?.manager_name || 'eagle-group'}-${side}-visiting-card`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const source = side === 'original' ? card?.original_file_name : '';
  const extension = source?.includes('.') ? source.split('.').pop() : 'jpg';
  return `${base}.${extension}`;
}

function openPrintFriendlyCard(card, companyName, fallbackContact) {
  const win = window.open('', '_blank', 'width=960,height=720');
  if (!win) {
    window.print();
    return;
  }

  const title = (card?.display_company_name || companyName || 'Eagle Group').replace(/</g, '&lt;');
  const name = (card?.manager_name || companyName || 'Eagle Group').replace(/</g, '&lt;');
  const role = (card?.designation || 'Diversified Business Group').replace(/</g, '&lt;');
  const phone = (card?.phone || fallbackContact?.phone || '').replace(/</g, '&lt;');
  const email = (card?.email || fallbackContact?.email || '').replace(/</g, '&lt;');
  const address = (card?.address || fallbackContact?.address || '').replace(/</g, '&lt;');
  const website = (card?.website || '').replace(/</g, '&lt;');

  const frontMarkup = card?.front_image_url
    ? `<img src="${card.front_image_url}" alt="Front" class="card-img" />`
    : `<div class="card card-front">
        <img src="${card?.logo_url || '/eagle-crest.png'}" alt="${title}" class="logo" />
        <h2>${title}</h2>
        <div class="gold-line"></div>
        ${card?.card_title ? `<p class="tagline">${String(card.card_title).replace(/</g, '&lt;')}</p>` : ''}
      </div>`;

  const backMarkup = card?.back_image_url
    ? `<img src="${card.back_image_url}" alt="Back" class="card-img" />`
    : `<div class="card card-back">
        <div class="back-top">
          <img src="${card?.logo_url || '/eagle-crest.png'}" alt="${title}" class="logo-sm" />
          <div>
            <strong>${name}</strong>
            <div class="role">${role}</div>
          </div>
        </div>
        <div class="contacts">
          ${phone ? `<div><b>Phone:</b> ${phone}</div>` : ''}
          ${email ? `<div><b>Email:</b> ${email}</div>` : ''}
          ${website ? `<div><b>Website:</b> ${website}</div>` : ''}
          ${address ? `<div><b>Address:</b> ${address}</div>` : ''}
        </div>
      </div>`;

  win.document.write(`<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${name} — Visiting Card Print Sheet</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; padding: 32px; font-family: Arial, Helvetica, sans-serif; background: #f5f7fa; color: #101e35; }
    h1 { margin: 0 0 24px; font-size: 18px; letter-spacing: 0.08em; text-transform: uppercase; color: #101e35; }
    .label { margin: 18px 0 8px; font-size: 11px; font-weight: 700; letter-spacing: 0.18em; text-transform: uppercase; color: #9f7c28; }
    .sheet { max-width: 640px; margin: 0 auto; }
    .card, .card-img { width: 100%; aspect-ratio: 1.75 / 1; border-radius: 16px; border: 2px solid #d0ac51; overflow: hidden; box-shadow: 0 12px 30px rgba(16,30,53,0.18); object-fit: cover; display: block; }
    .card-front { background: linear-gradient(135deg, #050911, #101e35); color: #fff; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 24px; }
    .card-back { background: #fff; color: #101e35; display: flex; flex-direction: column; justify-content: space-between; padding: 28px; }
    .logo { width: 72px; height: 72px; object-fit: contain; background: #fff; padding: 6px; border-radius: 12px; }
    .logo-sm { width: 52px; height: 52px; object-fit: contain; background: #f5f7fa; padding: 4px; border-radius: 10px; border: 1px solid #e2e8f0; }
    .card-front h2 { margin: 14px 0 8px; font-size: 24px; }
    .gold-line { width: 90px; height: 3px; background: #d0ac51; border-radius: 4px; }
    .tagline { margin: 10px 0 0; font-size: 11px; letter-spacing: 0.16em; text-transform: uppercase; color: #e7ce88; }
    .back-top { display: flex; align-items: center; gap: 14px; border-bottom: 2px solid #d0ac51; padding-bottom: 14px; }
    .back-top strong { font-size: 20px; display: block; }
    .role { font-size: 12px; text-transform: uppercase; letter-spacing: 0.12em; color: #9f7c28; font-weight: 700; margin-top: 3px; }
    .contacts { font-size: 13px; line-height: 1.75; }
    .print-btn { margin-top: 24px; padding: 10px 22px; background: #101e35; color: #e7ce88; border: 0; border-radius: 999px; font-weight: 700; cursor: pointer; }
    @media print { body { background: #fff; padding: 0; } .print-btn, h1 { display: none; } .card, .card-img { box-shadow: none; } }
  </style>
</head>
<body>
  <div class="sheet">
    <h1>${title} — Visiting Card Print Layout</h1>
    <div class="label">Front Side</div>
    ${frontMarkup}
    <div class="label">Back Side</div>
    ${backMarkup}
    <button class="print-btn" onclick="window.print()">Print Visiting Card</button>
  </div>
  <script>window.addEventListener('load', () => setTimeout(() => window.print(), 250));</script>
</body>
</html>`);
  win.document.close();
}

function PreviewModal({ card, companyName, onClose }) {
  const [zoom, setZoom] = useState(1);
  const [downloading, setDownloading] = useState(false);
  const modalRef = useRef(null);
  const closeRef = useRef(null);

  useEffect(() => {
    setZoom(1);
  }, [card?.id]);

  useEffect(() => {
    if (!card) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
      if (event.key === '+' || event.key === '=') setZoom((value) => Math.min(2.5, value + 0.15));
      if (event.key === '-') setZoom((value) => Math.max(0.5, value - 0.15));
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [card, onClose]);

  if (!card) return null;

  const downloadName = safeFilename(card, 'original');

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await modalRef.current?.requestFullscreen();
    } catch {
      // Fullscreen is optional
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-[90] flex items-center justify-center bg-navy-950/90 p-3 backdrop-blur-sm sm:p-6"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) onClose();
        }}
        role="dialog"
        aria-modal="true"
        aria-label={`${card.manager_name} visiting card preview`}
      >
        <motion.div
          ref={modalRef}
          initial={{ opacity: 0, y: 24, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 16, scale: 0.98 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="flex max-h-[94svh] w-full max-w-6xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl"
        >
          <div className="flex items-center justify-between gap-4 bg-navy-900 px-5 py-4 text-white sm:px-7">
            <div className="min-w-0">
              <h3 className="truncate font-display text-lg font-bold sm:text-xl">
                {card.manager_name} — Visiting Card
              </h3>
              <p className="truncate text-xs text-slate-300 sm:text-sm">
                {card.designation} · {companyName}
              </p>
            </div>
            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              aria-label="Close visiting card preview"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/20 text-white transition-colors hover:border-gold-400 hover:text-gold-400"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line-subtle bg-surface-muted px-4 py-3 sm:px-6">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-navy-900">
              Front &amp; Back
            </p>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setZoom((value) => Math.max(0.5, value - 0.15))}
                aria-label="Zoom out"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-line-subtle bg-white text-navy-900 hover:border-gold-500"
              >
                <Minus className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setZoom(1)}
                className="min-w-16 rounded-full border border-line-subtle bg-white px-3 py-2 text-xs font-bold text-navy-900 hover:border-gold-500"
              >
                {Math.round(zoom * 100)}%
              </button>
              <button
                type="button"
                onClick={() => setZoom((value) => Math.min(2.5, value + 0.15))}
                aria-label="Zoom in"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-line-subtle bg-white text-navy-900 hover:border-gold-500"
              >
                <Plus className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={toggleFullscreen}
                className="inline-flex items-center gap-2 rounded-full border border-line-subtle bg-white px-3.5 py-2 text-xs font-bold text-navy-900 hover:border-gold-500"
              >
                <Maximize2 className="h-4 w-4" /> Fullscreen
              </button>
              <button
                type="button"
                disabled={downloading}
                onClick={async () => {
                  setDownloading(true);
                  try {
                    const { downloadVisitingCardSide } = await import('../lib/visitingCardDownload');
                    await downloadVisitingCardSide(card, companyName, 'front');
                  } finally {
                    setDownloading(false);
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-line-subtle bg-white px-3.5 py-2 text-xs font-bold text-navy-900 hover:border-gold-500 disabled:opacity-60"
              >
                <Download className="h-3.5 w-3.5" /> Front PNG
              </button>
              <button
                type="button"
                disabled={downloading}
                onClick={async () => {
                  setDownloading(true);
                  try {
                    const { downloadVisitingCardSide } = await import('../lib/visitingCardDownload');
                    await downloadVisitingCardSide(card, companyName, 'back');
                  } finally {
                    setDownloading(false);
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-line-subtle bg-white px-3.5 py-2 text-xs font-bold text-navy-900 hover:border-gold-500 disabled:opacity-60"
              >
                <Download className="h-3.5 w-3.5" /> Back PNG
              </button>
              <button
                type="button"
                disabled={downloading}
                onClick={async () => {
                  setDownloading(true);
                  try {
                    const { downloadVisitingCardSheet } = await import('../lib/visitingCardDownload');
                    await downloadVisitingCardSheet(card, companyName);
                  } finally {
                    setDownloading(false);
                  }
                }}
                className="inline-flex items-center gap-2 rounded-full bg-gold-500 px-4 py-2 text-xs font-bold text-navy-950 hover:bg-gold-400 disabled:opacity-60"
              >
                <Download className="h-4 w-4" /> {downloading ? 'Preparing…' : 'Download both sides'}
              </button>
              {card.original_file_url && (
                <a
                  href={downloadHref(card.original_file_url, downloadName)}
                  download={downloadName}
                  className="inline-flex items-center gap-2 rounded-full border border-line-subtle bg-white px-4 py-2 text-xs font-bold text-navy-900 hover:border-gold-500"
                >
                  <Download className="h-4 w-4" /> Original file
                </a>
              )}
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-auto bg-[radial-gradient(circle_at_center,#263d63_0%,#101e35_58%,#0a1424_100%)] p-4 sm:p-8">
            <div
              className="mx-auto w-full max-w-5xl origin-top transition-transform duration-200"
              style={{ transform: `scale(${zoom})`, marginBottom: `${(zoom - 1) * 420}px` }}
            >
              <VisitingCardPair card={card} companyName={companyName} />
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

const FEATURES_LIST = [
  { key: 'design', icon: Gem, label: 'Premium Design' },
  { key: 'print', icon: Printer, label: 'High Quality Print' },
  { key: 'download', icon: Download, label: 'Easy Download' },
  { key: 'share', icon: Share2, label: 'Share Instantly' },
];

const HIGHLIGHTS = [
  { key: 'identity', icon: Handshake, label: 'Professional Identity' },
  { key: 'trusted', icon: ShieldCheck, label: 'Trusted Worldwide' },
  { key: 'growing', icon: Users, label: 'Growing Together' },
];

export function VisitingCardsGallery({
  companySlug = '',
  companyName = 'Eagle Groups',
  showcase = true,
  providedCards = null,
  showHeading = true,
  emptyMessage = '',
}) {
  const { settings } = useSiteData();
  const [loadedCards, setLoadedCards] = useState([]);
  const cards = providedCards ?? loadedCards;
  const [previewCard, setPreviewCard] = useState(null);
  const [shareStatus, setShareStatus] = useState('');
  const [downloading, setDownloading] = useState(false);

  const sectionRef = useRef(null);
  const heroBgRef = useRef(null);
  const heroHeadingRef = useRef(null);
  const stackRef = useRef(null);
  const backCardRef = useRef(null);
  const frontCardRef = useRef(null);
  const infoPanelRef = useRef(null);
  const featuresRef = useRef(null);
  const buttonsRef = useRef(null);
  const highlightsRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    async function loadCards() {
      if (!supabase) return;
      let query = supabase
        .from('visiting_cards')
        .select('*')
        .eq('is_published', true)
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: true });
      if (companySlug) query = query.eq('company_slug', companySlug);
      const { data, error } = await query;
      if (!cancelled && !error) setLoadedCards(data || []);
    }
    if (!providedCards) loadCards();
    return () => {
      cancelled = true;
    };
  }, [companySlug, providedCards]);

  // Active card uses REAL uploaded manager card from Supabase when available;
  // otherwise builds an honest corporate card from verified Eagle Group settings
  // (never invents fake person names or fake phone numbers).
  const hasRealCards = cards.length > 0;
  const activeCard = useMemo(() => {
    if (hasRealCards) return cards[0];
    return {
      id: 'brand-official',
      company_slug: 'eagle-groups',
      display_company_name: 'Eagle Groups',
      card_title: 'Supplies · Facility Solutions · Technology',
      manager_name: 'Eagle Groups',
      designation: 'Diversified Business Group',
      phone: settings.phone,
      email: settings.email,
      address: settings.address,
      website: 'www.eaglegroupsindia.com',
      logo_url: '/eagle-crest.png',
      template_id: 'gold-premium',
      color_theme: 'navy-gold',
      primary_color: '#050911',
      secondary_color: '#101e35',
      accent_color: '#d0ac51',
      text_color: '#ffffff',
      gradient_angle: 135,
      show_logo: true,
      show_photo: false,
    };
  }, [hasRealCards, cards, settings]);

  const activeCompanyName =
    siteContent.companies.find((c) => c.slug === activeCard.company_slug)?.name ||
    companyName ||
    'Eagle Groups';

  const previewCompanyName =
    siteContent.companies.find((company) => company.slug === previewCard?.company_slug)?.name ||
    companyName;

  // GSAP ScrollTrigger choreography (scrubbed bg zoom + 3D card stack parallax,
  // zero opacity:0 traps so everything stays 100% visible on every viewport)
  const isCompactMode = !showcase || providedCards !== null;

  useEffect(() => {
    if (isCompactMode || !sectionRef.current) return undefined;

    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      // Hero building background slowly zooms & shifts during scroll
      if (heroBgRef.current) {
        gsap.fromTo(
          heroBgRef.current,
          { scale: 1.02, yPercent: -4 },
          {
            scale: 1.16,
            yPercent: 8,
            ease: 'none',
            scrollTrigger: {
              trigger: sectionRef.current,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.75,
            },
          }
        );
      }

      // Front & Back card subtle 3D scroll depth
      if (backCardRef.current && frontCardRef.current) {
        gsap.fromTo(
          backCardRef.current,
          { rotate: -10, y: 12 },
          {
            rotate: -4,
            y: -10,
            ease: 'none',
            scrollTrigger: {
              trigger: stackRef.current,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.8,
            },
          }
        );

        gsap.fromTo(
          frontCardRef.current,
          { y: 18, scale: 0.98 },
          {
            y: -14,
            scale: 1.02,
            ease: 'none',
            scrollTrigger: {
              trigger: stackRef.current,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.8,
            },
          }
        );
      }
    }, sectionRef.current);

    // Safe one-time entrance choreography via IntersectionObserver (never hides content!)
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let animated = false;
    const observer =
      !prefersReduced && typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              if (animated || !entries.some((e) => e.isIntersecting)) return;
              animated = true;
              observer.disconnect();

              if (heroHeadingRef.current) {
                gsap.fromTo(
                  heroHeadingRef.current.children,
                  { y: 20 },
                  { y: 0, duration: 0.68, stagger: 0.08, ease: 'power2.out', clearProps: 'transform' }
                );
              }
              if (stackRef.current) {
                gsap.fromTo(
                  stackRef.current,
                  { x: -32 },
                  { x: 0, duration: 0.85, ease: 'power3.out', clearProps: 'transform' }
                );
              }
              if (infoPanelRef.current) {
                gsap.fromTo(
                  infoPanelRef.current,
                  { x: 32 },
                  { x: 0, duration: 0.85, ease: 'power3.out', clearProps: 'transform' }
                );
              }
              if (featuresRef.current) {
                gsap.fromTo(
                  featuresRef.current.children,
                  { y: 16 },
                  { y: 0, duration: 0.58, stagger: 0.08, delay: 0.15, ease: 'power2.out', clearProps: 'transform' }
                );
              }
              if (buttonsRef.current) {
                gsap.fromTo(
                  buttonsRef.current,
                  { y: 14 },
                  { y: 0, duration: 0.55, delay: 0.3, ease: 'power2.out', clearProps: 'transform' }
                );
              }
              if (highlightsRef.current) {
                gsap.fromTo(
                  highlightsRef.current.children,
                  { y: 16 },
                  { y: 0, duration: 0.58, stagger: 0.1, delay: 0.2, ease: 'power2.out', clearProps: 'transform' }
                );
              }
            },
            { threshold: 0.05, rootMargin: '80px 0px' }
          )
        : null;
    observer?.observe(sectionRef.current);

    return () => {
      observer?.disconnect();
      mm.revert();
    };
  }, [isCompactMode]);

  const handleDownloadCard = useCallback(async () => {
    setDownloading(true);
    try {
      if (activeCard.original_file_url) {
        const filename = safeFilename(activeCard, 'original');
        const link = document.createElement('a');
        link.href = downloadHref(activeCard.original_file_url, filename);
        link.download = filename;
        link.rel = 'noopener';
        document.body.appendChild(link);
        link.click();
        link.remove();
        setShareStatus(`Downloading “${filename}”`);
      } else {
        const { downloadVisitingCardSheet } = await import('../lib/visitingCardDownload');
        await downloadVisitingCardSheet(activeCard, activeCompanyName);
        setShareStatus('Downloaded high-resolution Front & Back PNG sheet.');
      }
      window.setTimeout(() => setShareStatus(''), 3500);
    } catch (err) {
      console.error('[Visiting Card Download Error]', err);
      setShareStatus('Unable to export visiting card image. Please try again.');
    } finally {
      setDownloading(false);
    }
  }, [activeCard, activeCompanyName]);

  const handlePrintCard = useCallback(() => {
    openPrintFriendlyCard(activeCard, activeCompanyName, settings);
  }, [activeCard, activeCompanyName, settings]);

  const handleShareCard = useCallback(async () => {
    const shareUrl = `${window.location.origin}/#visiting-cards`;
    const shareData = {
      title: `${activeCard.manager_name} — ${activeCompanyName}`,
      text: `Eagle Group Visiting Card: ${activeCard.manager_name} (${activeCard.designation || activeCompanyName})`,
      url: shareUrl,
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
        setShareStatus('Visiting card link shared.');
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        setShareStatus('Visiting card link copied to clipboard!');
      } else {
        setShareStatus(shareUrl);
      }
    } catch (err) {
      if (err?.name !== 'AbortError') {
        setShareStatus('Link ready: ' + shareUrl);
      }
    }
    window.setTimeout(() => setShareStatus(''), 3500);
  }, [activeCard, activeCompanyName]);

  const handlePreviewActive = useCallback(() => {
    setPreviewCard(activeCard);
  }, [activeCard]);

  // Compact gallery mode for individual company service pages & /visiting-cards
  if (isCompactMode) {
    if (cards.length === 0) {
      if (!emptyMessage) return null;
      return (
        <section id="visiting-cards" className="bg-navy-950 px-6 py-20 text-center text-white">
          <p className="mx-auto max-w-xl text-slate-300">{emptyMessage}</p>
        </section>
      );
    }
    return (
      <section id="visiting-cards" className="relative overflow-hidden bg-navy-950 py-20 text-white lg:py-24">
        <div className="bg-hero-grid pointer-events-none absolute inset-0 opacity-35" aria-hidden="true" />
        <div className="relative z-10 mx-auto max-w-7xl px-6 lg:px-10">
          {showHeading && (
            <div className="mx-auto max-w-3xl text-center">
              <span className="text-xs font-semibold uppercase tracking-[0.22em] text-gold-400">
                {companyName}
              </span>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl">
                Employee Visiting Cards
              </h2>
            </div>
          )}
          <div className={`mx-auto grid max-w-6xl grid-cols-1 gap-y-14 ${showHeading ? 'mt-12' : ''}`}>
            {cards.map((card) => {
              const cardCompanyName =
                siteContent.companies.find((company) => company.slug === card.company_slug)?.name ||
                companyName;
              return (
                <article key={card.id} className="mx-auto w-full max-w-5xl">
                  <VisitingCardPair card={card} companyName={cardCompanyName} />
                  <div className="mt-4 text-center">
                    <h3 className="font-display text-xl font-bold">{card.manager_name}</h3>
                    <p className="mt-1 text-xs font-semibold uppercase tracking-[0.16em] text-gold-400">
                      {card.designation}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
        <PreviewModal card={previewCard} companyName={previewCompanyName} onClose={() => setPreviewCard(null)} />
      </section>
    );
  }

  return (
    <section
      id="visiting-cards"
      ref={sectionRef}
      className="relative z-10 overflow-hidden bg-white text-navy-900"
    >
      {/* 1. HERO SUB-BANNER WITH BUILDING BACKGROUND & GOLD CURVED DIVIDER */}
      <div className="relative overflow-hidden bg-[#101e35] pb-24 pt-20 sm:pb-28 sm:pt-24">
        <img
          ref={heroBgRef}
          src="/images/hero-corporate.jpg"
          alt=""
          aria-hidden="true"
          loading="lazy"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-right opacity-45 will-change-transform"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#101e35]/95 via-[#142848]/82 to-[#101e35]/40"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#101e35]/45 via-transparent to-[#101e35]/70"
        />

        <div ref={heroHeadingRef} className="relative z-10 mx-auto max-w-7xl px-6 lg:px-10">
          <div className="max-w-xl">
            <div className="mb-3 inline-flex items-center gap-3">
              <span className="text-xs font-bold uppercase tracking-[0.24em] text-gold-400">
                VISITING CARD
              </span>
              <span className="h-[1px] w-24 bg-gradient-to-r from-gold-500 to-transparent" aria-hidden="true" />
            </div>

            <h2 className="font-display text-4xl font-extrabold leading-[1.06] tracking-tight text-white sm:text-5xl lg:text-[3.6rem]">
              Our Business{' '}
              <span className="font-editorial italic font-semibold tracking-normal text-gold-gradient">
                Card
              </span>
            </h2>

            <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-200 sm:text-base">
              A professional identity that represents our commitment to excellence and innovation.
            </p>
          </div>
        </div>

        {/* Elegant curved gold divider sweeping cleanly into white showcase */}
        <svg
          viewBox="0 0 1440 110"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-16 w-full sm:h-24"
        >
          <path
            d="M0,24 C240,92 520,76 820,42 C1080,12 1280,10 1440,28 L1440,110 L0,110 Z"
            fill="#ffffff"
          />
          <path
            d="M0,24 C240,92 520,76 820,42 C1080,12 1280,10 1440,28 L1440,36 C1280,20 1080,24 820,54 C520,88 240,106 0,50 Z"
            fill="url(#vc-curve-gold)"
          />
          <defs>
            <linearGradient id="vc-curve-gold" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#d0ac51" />
              <stop offset="35%" stopColor="#f0d98b" />
              <stop offset="70%" stopColor="#b88f2f" />
              <stop offset="100%" stopColor="#d0ac51" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      {/* 2. TWO-COLUMN 3D VISITING CARD SHOWCASE */}
      <div className="relative bg-white py-14 sm:py-20">
        <div className="relative z-10 mx-auto max-w-7xl px-6 lg:px-10">
          <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-10">
            {/* LEFT SIDE: Realistic 3D Stacked Visiting Cards */}
            <div ref={stackRef} className="relative mx-auto w-full max-w-xl py-8 lg:col-span-6 lg:py-12">
              <div className="relative mx-auto aspect-[1.42/1] w-full" style={{ perspective: '1400px' }}>
                {/* Back Card (Top-Left, stacked paper edges) */}
                <div
                  ref={backCardRef}
                  onClick={() => hasRealCards && setPreviewCard(activeCard)}
                  className={`absolute left-0 top-0 w-[76%] transition-transform duration-500 will-change-transform ${
                    hasRealCards ? 'cursor-pointer' : ''
                  }`}
                  style={{ transform: 'rotate(-7deg)', transformStyle: 'preserve-3d' }}
                >
                  {/* Simulated thick card deck stack layers */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-3 -left-2 right-2 top-3 rounded-[1.35rem] border border-slate-300 bg-slate-200/90 shadow-lg"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-1.5 -left-1 right-1 top-1.5 rounded-[1.35rem] border border-slate-200 bg-slate-100"
                  />
                  <VisitingCardFace
                    card={activeCard}
                    companyName={activeCompanyName}
                    side="front"
                    className="relative shadow-[0_24px_50px_-18px_rgba(16,30,53,0.4)] ring-1 ring-gold-500/45"
                  />
                </div>

                {/* Front Card (Bottom-Right, contact face floating forward) */}
                <div
                  ref={frontCardRef}
                  onClick={() => hasRealCards && setPreviewCard(activeCard)}
                  className={`absolute bottom-0 right-0 z-10 w-[78%] transition-transform duration-500 will-change-transform ${
                    hasRealCards ? 'cursor-pointer hover:scale-[1.03]' : ''
                  }`}
                  style={{ transformStyle: 'preserve-3d' }}
                >
                  <VisitingCardFace
                    card={activeCard}
                    companyName={activeCompanyName}
                    side="back"
                    className="shadow-[0_30px_60px_-18px_rgba(16,30,53,0.45)] ring-1 ring-gold-400/60"
                  />
                </div>
              </div>

              {hasRealCards && (
                <p className="mt-4 text-center text-xs font-medium text-slate-600">
                  Showing official card for{' '}
                  <strong className="font-bold text-navy-900">{activeCard.manager_name}</strong>
                  {activeCard.designation ? ` · ${activeCard.designation}` : ''}
                </p>
              )}
            </div>

            {/* RIGHT SIDE: Clean White Info Panel */}
            <div ref={infoPanelRef} className="lg:col-span-6">
              <div className="rounded-3xl border border-slate-200 bg-[#f8fafc] p-7 shadow-lg shadow-navy-900/5 sm:p-9">
                <div className="mb-3 inline-flex items-center gap-3">
                  <span className="text-xs font-bold uppercase tracking-[0.22em] text-gold-700">
                    EAGLE GROUP
                  </span>
                  <span className="h-[1px] w-20 bg-gold-500/60" aria-hidden="true" />
                </div>

                <h3 className="font-display text-3xl font-extrabold leading-tight tracking-tight text-navy-900 sm:text-[2.2rem]">
                  Professional{' '}
                  <span className="font-editorial italic font-semibold tracking-normal text-gold-gradient-dark">
                    Business Card
                  </span>
                </h3>

                <p className="mt-4 text-sm leading-relaxed text-slate-600 sm:text-base">
                  Our visiting card reflects our values, professionalism and dedication to serve
                  our clients with excellence.
                </p>

                {/* Four Feature Icons with Vertical Gold Separators */}
                <div
                  ref={featuresRef}
                  className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4 sm:gap-0 sm:divide-x sm:divide-slate-200"
                >
                  {FEATURES_LIST.map(({ key, icon: Icon, label }) => {
                    const isShare = key === 'share';
                    const content = (
                      <>
                        <span className="flex h-12 w-12 items-center justify-center rounded-full border border-gold-500/45 bg-gold-500/12 text-gold-700 transition-colors duration-300 group-hover:bg-navy-900 group-hover:text-gold-400">
                          {isShare && shareStatus ? (
                            <Check className="h-5 w-5" aria-hidden="true" />
                          ) : (
                            <Icon className="h-5 w-5" aria-hidden="true" />
                          )}
                        </span>
                        <span className="mt-2.5 text-center text-xs font-semibold leading-snug text-navy-900">
                          {label}
                        </span>
                      </>
                    );

                    return isShare ? (
                      <button
                        key={key}
                        type="button"
                        onClick={handleShareCard}
                        className="group flex flex-col items-center px-2 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500"
                        aria-label="Share visiting card link"
                      >
                        {content}
                      </button>
                    ) : (
                      <div key={key} className="group flex flex-col items-center px-2 py-1">
                        {content}
                      </div>
                    );
                  })}
                </div>

                {/* Action Buttons */}
                <div
                  ref={buttonsRef}
                  className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap"
                >
                  <button
                    type="button"
                    disabled={downloading}
                    onClick={handleDownloadCard}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-navy-900 px-6 py-3.5 text-sm font-bold text-white shadow-md shadow-navy-900/15 transition-all duration-200 hover:-translate-y-0.5 hover:bg-gold-500 hover:text-navy-950 disabled:opacity-60"
                  >
                    <Download className="h-4 w-4" aria-hidden="true" />
                    {downloading ? 'Preparing…' : 'Download Card'}
                  </button>

                  <button
                    type="button"
                    onClick={handlePrintCard}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-sm font-bold text-navy-900 transition-all duration-200 hover:-translate-y-0.5 hover:border-gold-500 hover:bg-gold-500/10"
                  >
                    <Printer className="h-4 w-4 text-gold-700" aria-hidden="true" />
                    Print Card
                  </button>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={handlePreviewActive}
                    className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] text-gold-700 transition-colors hover:text-navy-900"
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    Preview 3D Flip
                  </button>

                  <button
                    type="button"
                    onClick={handleShareCard}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 transition-colors hover:text-gold-700"
                  >
                    <Share2 className="h-3.5 w-3.5 text-gold-700" aria-hidden="true" />
                    Share Instantly
                  </button>
                </div>

                {shareStatus && (
                  <p
                    role="status"
                    aria-live="polite"
                    className="mt-4 rounded-xl border border-gold-500/40 bg-amber-50 px-4 py-2 text-xs font-semibold text-navy-900"
                  >
                    {shareStatus}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 3. CORPORATE HIGHLIGHTS HORIZONTAL STRIP */}
      <div className="relative border-y border-gold-500/30 bg-[#101e35] py-6">
        {/* Diagonal gold accent bars on bottom-right matching reference screenshot */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 hidden w-40 overflow-hidden sm:block"
        >
          <span className="absolute -right-8 top-0 h-full w-10 -skew-x-[35deg] bg-gold-500/80" />
          <span className="absolute right-8 top-0 h-full w-4 -skew-x-[35deg] bg-gold-500/35" />
        </div>

        <div
          ref={highlightsRef}
          className="relative z-10 mx-auto grid max-w-7xl grid-cols-1 gap-5 px-6 sm:grid-cols-3 sm:divide-x sm:divide-gold-500/25 lg:px-10"
        >
          {HIGHLIGHTS.map(({ key, icon: Icon, label }) => (
            <div key={key} className="flex items-center justify-center gap-3.5 px-4 py-1">
              <Icon className="h-7 w-7 shrink-0 text-gold-400" aria-hidden="true" />
              <span className="font-display text-sm font-bold text-white sm:text-base">
                {label}
              </span>
            </div>
          ))}
        </div>
      </div>

      <PreviewModal
        card={previewCard}
        companyName={previewCompanyName}
        onClose={() => setPreviewCard(null)}
      />
    </section>
  );
}
