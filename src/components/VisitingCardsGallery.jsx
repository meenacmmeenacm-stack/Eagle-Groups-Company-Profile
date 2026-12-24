import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Download,
  Eye,
  Mail,
  Maximize2,
  Minus,
  Phone,
  Plus,
  Rotate3D,
  X,
} from 'lucide-react';
import { siteContent } from '../data/siteContent';
import { supabase } from '../lib/supabase';
import { buildMailtoHref, buildTelHref, buildWhatsAppHref } from '../lib/contactUtils';
import { Reveal } from './Reveal';
import { VisitingCard3D } from './VisitingCard3D';
import { WhatsAppIcon } from './WhatsAppIcon';

function downloadHref(url, filename) {
  if (!url) return '#';
  if (!url.includes('.supabase.co/storage/')) return url;
  const separator = url.includes('?') ? '&' : '?';
  return `${url}${separator}download=${encodeURIComponent(filename || 'visiting-card')}`;
}

function safeFilename(card, side) {
  const base = `${card.manager_name || 'manager'}-${side}-visiting-card`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const source = side === 'original' ? card.original_file_name : '';
  const extension = source?.includes('.') ? source.split('.').pop() : 'jpg';
  return `${base}.${extension}`;
}

function PreviewModal({ card, companyName, onClose }) {
  const [side, setSide] = useState('front');
  const [zoom, setZoom] = useState(1);
  const modalRef = useRef(null);
  const closeRef = useRef(null);

  useEffect(() => {
    setSide('front');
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

  const previewUrl =
    side === 'back'
      ? card.back_image_url
      : side === 'original'
        ? card.original_file_url
        : card.front_image_url;
  const isPdf =
    side === 'original' &&
    (card.original_file_type === 'application/pdf' ||
      card.original_file_name?.toLowerCase().endsWith('.pdf'));
  const downloadUrl = card.original_file_url || previewUrl;
  const downloadName = card.original_file_url
    ? safeFilename(card, 'original')
    : safeFilename(card, side);

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await modalRef.current?.requestFullscreen();
    } catch {
      // Fullscreen is optional; the responsive modal remains available.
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
          transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
          className="flex max-h-[94svh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl"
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
            <div className="flex rounded-full border border-line-subtle bg-white p-1" role="tablist" aria-label="Card side">
              {[
                ['front', 'Front'],
                ['back', 'Back'],
                ...(card.original_file_url ? [['original', 'Original']] : []),
              ].map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  role="tab"
                  aria-selected={side === value}
                  onClick={() => {
                    setSide(value);
                    setZoom(1);
                  }}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
                    side === value ? 'bg-navy-900 text-gold-400' : 'text-ink-secondary hover:text-navy-900'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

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
              {downloadUrl && (
                <a
                  href={downloadHref(downloadUrl, downloadName)}
                  download={downloadName}
                  className="inline-flex items-center gap-2 rounded-full bg-gold-500 px-4 py-2 text-xs font-bold text-navy-950 hover:bg-gold-400"
                >
                  <Download className="h-4 w-4" /> Download
                </a>
              )}
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-auto bg-[radial-gradient(circle_at_center,#263d63_0%,#101e35_58%,#0a1424_100%)] p-4 sm:p-8">
            <div
              className="mx-auto w-full max-w-3xl origin-top transition-transform duration-200"
              style={{ transform: `scale(${zoom})`, marginBottom: `${(zoom - 1) * 320}px` }}
            >
              {isPdf ? (
                <iframe
                  src={`${previewUrl}#toolbar=1&navpanes=0`}
                  title={`${card.manager_name} visiting card PDF`}
                  className="h-[62svh] w-full rounded-2xl border border-white/20 bg-white shadow-2xl"
                />
              ) : previewUrl ? (
                <img
                  src={previewUrl}
                  alt={`${card.manager_name} visiting card ${side}`}
                  className="aspect-[1.75/1] w-full rounded-2xl object-cover shadow-2xl ring-1 ring-white/25"
                />
              ) : (
                <VisitingCard3D card={card} companyName={companyName} flipped={side === 'back'} interactive={false} />
              )}
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

export function VisitingCardsGallery({ companySlug = '', companyName = 'Eagle Groups' }) {
  const [cards, setCards] = useState([]);
  const [flippedIds, setFlippedIds] = useState(() => new Set());
  const [previewCard, setPreviewCard] = useState(null);

  useEffect(() => {
    let cancelled = false;
    async function loadCards() {
      let query = supabase
        .from('visiting_cards')
        .select('*')
        .eq('is_published', true)
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: true });
      if (companySlug) query = query.eq('company_slug', companySlug);
      const { data, error } = await query;
      if (!cancelled && !error) setCards(data || []);
    }
    loadCards();
    return () => {
      cancelled = true;
    };
  }, [companySlug]);

  const toggleFlip = useCallback((id) => {
    setFlippedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const heading = useMemo(
    () =>
      !companySlug || companySlug === 'eagle-vision-tech'
        ? 'Employee Visiting Cards'
        : 'Employee Visiting Cards',
    [companySlug]
  );
  const previewCompanyName =
    siteContent.companies.find((company) => company.slug === previewCard?.company_slug)?.name ||
    companyName;

  if (cards.length === 0) return null;

  return (
    <section id="visiting-cards" className="relative overflow-hidden bg-navy-950 py-20 text-white lg:py-24">
      <div className="bg-hero-grid pointer-events-none absolute inset-0 opacity-35" aria-hidden="true" />
      <div className="pointer-events-none absolute -left-32 top-0 h-80 w-80 rounded-full bg-gold-500/10 blur-3xl" />
      <div className="pointer-events-none absolute -right-32 bottom-0 h-80 w-80 rounded-full bg-blue-500/10 blur-3xl" />

      <div className="relative z-10 mx-auto max-w-7xl px-6 lg:px-10">
        <Reveal className="mx-auto max-w-3xl text-center">
          <div className="mb-3 flex items-center justify-center gap-3">
            <span className="h-px w-8 bg-gold-500" aria-hidden="true" />
            <span className="text-xs font-semibold uppercase tracking-[0.22em] text-gold-400">
              {companyName}
            </span>
            <span className="h-px w-8 bg-gold-500" aria-hidden="true" />
          </div>
          <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">{heading}</h2>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
            Move your cursor over a card for a 3D effect. Click or tap the card to flip it, preview
            it in full size. Uploaded originals can also be downloaded when available.
          </p>
        </Reveal>

        <div
          className={`mt-14 grid grid-cols-1 gap-x-10 gap-y-14 ${
            cards.length === 1
              ? 'mx-auto max-w-[640px]'
              : cards.length === 2
                ? 'mx-auto max-w-6xl md:grid-cols-2'
                : 'md:grid-cols-2 xl:grid-cols-3'
          }`}
        >
          {cards.map((card, index) => {
            const flipped = flippedIds.has(card.id);
            const downloadUrl = card.original_file_url || card.front_image_url;
            const downloadName = card.original_file_url
              ? safeFilename(card, 'original')
              : safeFilename(card, 'front');
            const cardCompanyName =
              siteContent.companies.find((company) => company.slug === card.company_slug)?.name ||
              companyName;
            return (
              <Reveal key={card.id} delay={index * 0.08}>
                <article className="mx-auto w-full max-w-[600px]">
                  <VisitingCard3D
                    card={card}
                    companyName={cardCompanyName}
                    flipped={flipped}
                    onFlip={() => toggleFlip(card.id)}
                  />

                  <div className="mt-2 text-center">
                    <h3 className="font-display text-xl font-bold">{card.manager_name}</h3>
                    <p className="mt-1 text-xs font-semibold uppercase tracking-[0.16em] text-gold-400">
                      {card.designation}
                      {card.department ? ` · ${card.department}` : ''}
                    </p>
                    {!companySlug && (
                      <p className="mt-1.5 text-xs font-medium text-slate-300">
                        {card.display_company_name || cardCompanyName}
                      </p>
                    )}
                    {card.employee_id && (
                      <p className="mt-1 text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-slate-400">
                        Employee ID · {card.employee_id}
                      </p>
                    )}
                  </div>

                  <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => toggleFlip(card.id)}
                      className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-4 py-2.5 text-xs font-bold text-white transition-colors hover:border-gold-400 hover:text-gold-300"
                    >
                      <Rotate3D className="h-4 w-4" /> {flipped ? 'Show front' : 'Flip card'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewCard(card)}
                      className="inline-flex items-center gap-2 rounded-full bg-gold-500 px-4 py-2.5 text-xs font-bold text-navy-950 transition-colors hover:bg-gold-400"
                    >
                      <Eye className="h-4 w-4" /> Preview
                    </button>
                    {downloadUrl && (
                      <a
                        href={downloadHref(downloadUrl, downloadName)}
                        download={downloadName}
                        className="inline-flex items-center gap-2 rounded-full border border-gold-500/60 bg-gold-500/10 px-4 py-2.5 text-xs font-bold text-gold-300 transition-colors hover:bg-gold-500 hover:text-navy-950"
                      >
                        <Download className="h-4 w-4" /> Download
                      </a>
                    )}
                    {card.phone && (
                      <a
                        href={buildTelHref(card.phone)}
                        aria-label={`Call ${card.manager_name}`}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-white/5 text-white hover:border-gold-400 hover:text-gold-300"
                      >
                        <Phone className="h-4 w-4" />
                      </a>
                    )}
                    {card.email && (
                      <a
                        href={buildMailtoHref(card.email, `Enquiry for ${card.manager_name} — ${cardCompanyName}`)}
                        aria-label={`Email ${card.manager_name}`}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-white/5 text-white hover:border-gold-400 hover:text-gold-300"
                      >
                        <Mail className="h-4 w-4" />
                      </a>
                    )}
                    {(card.whatsapp || card.phone) && (
                      <a
                        href={buildWhatsAppHref(
                          card.whatsapp || card.phone,
                          `Hello ${card.manager_name}, I would like to enquire about ${cardCompanyName}.`
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`WhatsApp ${card.manager_name}`}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-emerald-400/40 bg-emerald-400/10 text-emerald-300 hover:bg-emerald-500 hover:text-white"
                      >
                        <WhatsAppIcon className="h-4 w-4" />
                      </a>
                    )}
                  </div>
                </article>
              </Reveal>
            );
          })}
        </div>
      </div>

      <PreviewModal card={previewCard} companyName={previewCompanyName} onClose={() => setPreviewCard(null)} />
    </section>
  );
}
