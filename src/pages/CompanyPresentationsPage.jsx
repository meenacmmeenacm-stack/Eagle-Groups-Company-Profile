import { useCallback, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Cpu,
  ExternalLink,
  Eye,
  FileText,
  Info,
  Mail,
  Package,
  Phone,
  Presentation,
  ShieldCheck,
} from 'lucide-react';
import { PageMeta } from '../components/PageMeta';
import { PageTransition } from '../components/PageTransition';
import { Reveal } from '../components/Reveal';
import { PresentationCard } from '../components/presentations/PresentationCard';
import { PresentationPreviewModal } from '../components/presentations/PresentationPreviewModal';
import { WhatsAppIcon } from '../components/WhatsAppIcon';
import { useSiteData } from '../context/SiteDataContext';
import { siteContent } from '../data/siteContent';
import { buildMailtoHref, buildTelHref, buildWhatsAppHref } from '../lib/contactUtils';
import { supabase } from '../lib/supabase';
import './CompanyPresentationsPage.css';

const PAGE_SIZE = 6;

const DEFAULT_COMPANY_COVERS = {
  'eagle-enterprises': '/images/company-enterprises-clean.jpg',
  'eagle-global-facility-solution': '/images/company-facility-clean.jpg',
  'eagle-vision-tech': '/images/company-vision-tech-digital.jpg',
};

const DEFAULT_COVER_POSITIONS = {
  'eagle-vision-tech': '40% 35%',
};

const DEFAULT_COMPANY_LOGOS = {
  'eagle-enterprises': '/eagle-enterprises-logo.jpg',
  'eagle-global-facility-solution': '/eagle-crest.png',
  'eagle-vision-tech': '/eagle-crest.png',
};

const DEFAULT_PRESENTATION_DESCRIPTIONS = {
  'eagle-vision-tech':
    'Digital transformation, custom business applications, cloud solutions, and web platforms.',
};

const HERO_PARTICLES = [
  { left: '8%', top: '24%', size: 6, delay: '0s', duration: '7.2s' },
  { left: '22%', top: '76%', size: 5, delay: '1.1s', duration: '8.4s' },
  { left: '42%', top: '18%', size: 7, delay: '0.6s', duration: '9.1s' },
  { left: '54%', top: '62%', size: 4, delay: '2.0s', duration: '7.8s' },
  { left: '72%', top: '28%', size: 6, delay: '1.5s', duration: '8.8s' },
  { left: '88%', top: '70%', size: 5, delay: '0.3s', duration: '7.5s' },
];

const GROUP_DIVISIONS = [
  {
    slug: 'eagle-enterprises',
    icon: Package,
    tag: 'Division 01',
    title: 'Supplies & Trading',
    desc: 'Reliable commercial sourcing, general supplies, procurement, and project execution support.',
  },
  {
    slug: 'eagle-global-facility-solution',
    icon: ShieldCheck,
    tag: 'Division 02',
    title: 'Facility & Staffing',
    desc: 'Organized housekeeping, vigilant security staffing, preventive maintenance, and manpower supply.',
  },
  {
    slug: 'eagle-vision-tech',
    icon: Cpu,
    tag: 'Division 03',
    title: 'Digital Technology',
    desc: 'Custom business applications, digital transformation, cloud tools, and responsive web platforms.',
  },
];

export function CompanyPresentationsPage() {
  const { presentations, companies, brochures, settings } = useSiteData();
  const [selectedCompany, setSelectedCompany] = useState('all');
  const [page, setPage] = useState(1);
  const [previewItem, setPreviewItem] = useState(null);
  const [statusMessage, setStatusMessage] = useState('');
  const [busyAction, setBusyAction] = useState('');
  const previewTriggerRef = useRef(null);

  // Merge live uploaded presentations with clean fallback cards for any of the
  // three group companies that do not yet have a published presentation.
  const allItems = useMemo(() => {
    const live = (presentations || []).map((item) => ({
      ...item,
      company_logo_url:
        item.company_logo_url || DEFAULT_COMPANY_LOGOS[item.company_slug] || '/eagle-crest.png',
      cover_image_url:
        item.cover_image_url ||
        DEFAULT_COMPANY_COVERS[item.company_slug] ||
        '/downloads/thumbnails/business-presentation-placeholder.svg',
      cover_position: DEFAULT_COVER_POSITIONS[item.company_slug] || '',
      isAvailable: Boolean(item.public_url),
    }));

    const coveredSlugs = new Set(live.map((item) => item.company_slug));
    const fallbackCards = siteContent.companies
      .filter((company) => !coveredSlugs.has(company.slug))
      .map((company) => {
        const liveCompany = companies.find((c) => c.slug === company.slug) || company;
        return {
          id: `placeholder-${company.slug}`,
          company_slug: company.slug,
          company_name: liveCompany.name,
          company_logo_url:
            company.fullLogoSrc || DEFAULT_COMPANY_LOGOS[company.slug] || '/eagle-crest.png',
          cover_image_url:
            DEFAULT_COMPANY_COVERS[company.slug] ||
            '/downloads/thumbnails/business-presentation-placeholder.svg',
          cover_position: DEFAULT_COVER_POSITIONS[company.slug] || '',
          title: `${liveCompany.name} Presentation`,
          description:
            DEFAULT_PRESENTATION_DESCRIPTIONS[company.slug] || liveCompany.oneLineDescription,
          original_file_name: '',
          public_url: '',
          preview_pdf_url: '',
          file_format: 'PPTX',
          file_size_bytes: 0,
          updated_at: null,
          is_published: false,
          is_public: true,
          isAvailable: false,
        };
      });

    return [...live, ...fallbackCards];
  }, [presentations, companies]);

  const filteredItems = useMemo(() => {
    if (selectedCompany === 'all') return allItems;
    return allItems.filter((item) => item.company_slug === selectedCompany);
  }, [allItems, selectedCompany]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedItems = filteredItems.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  // Featured live brochure (never invents fake download links)
  const featuredBrochure = useMemo(() => {
    return (brochures || []).find(
      (b) =>
        b.is_published !== false &&
        b.company_slug !== 'escalation-matrix' &&
        b.company_slug !== '3d-company-profile' &&
        b.public_url
    );
  }, [brochures]);

  const handleFilterChange = (slug) => {
    setSelectedCompany(slug);
    setPage(1);
    setStatusMessage('');
  };

  const handlePreview = useCallback((item, triggerElement) => {
    previewTriggerRef.current = triggerElement || null;
    setStatusMessage('');
    if (!item.isAvailable || !item.public_url) {
      setStatusMessage(
        `The presentation for “${item.company_name}” has not been uploaded yet. Upload it from Admin → Website Content → Presentations.`
      );
      return;
    }
    setPreviewItem(item);
  }, []);

  const triggerFileDownload = useCallback((url, filename) => {
    const downloadUrl = url.includes('?')
      ? `${url}&download=${encodeURIComponent(filename)}`
      : `${url}?download=${encodeURIComponent(filename)}`;
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = filename;
    link.rel = 'noopener';
    document.body.appendChild(link);
    link.click();
    link.remove();
  }, []);

  const handleDownload = useCallback(
    async (item) => {
      setStatusMessage('');
      if (!item.isAvailable || !item.public_url) {
        setStatusMessage(
          `The presentation file for “${item.company_name}” is not available for download yet.`
        );
        return;
      }

      setBusyAction(`${item.id}:download`);
      try {
        const filename =
          item.original_file_name ||
          `${item.title.replace(/[^a-z0-9]+/gi, '-')}.${(item.file_format || 'pptx').toLowerCase()}`;

        if (!String(item.id).startsWith('placeholder-') && supabase) {
          supabase
            .rpc('increment_presentation_download', { target_id: item.id })
            .then(() => {})
            .catch(() => {});
        }

        triggerFileDownload(item.public_url, filename);
        setStatusMessage(`Download started: “${filename}”.`);
      } catch {
        setStatusMessage(
          `Unable to start the download for “${item.title}”. Please try again or contact Eagle Groups.`
        );
      } finally {
        setBusyAction('');
      }
    },
    [triggerFileDownload]
  );

  const handleDownloadPdf = useCallback(
    async (item) => {
      setStatusMessage('');
      if (!item.preview_pdf_url) {
        setStatusMessage(`A PDF version of “${item.title}” is not available yet.`);
        return;
      }

      setBusyAction(`${item.id}:download-pdf`);
      try {
        const filename = `${item.title.replace(/[^a-z0-9]+/gi, '-') || 'Eagle-Groups-Presentation'}.pdf`;
        triggerFileDownload(item.preview_pdf_url, filename);
        setStatusMessage(`PDF download started: “${filename}”.`);
      } catch {
        setStatusMessage(`Unable to download the PDF for “${item.title}”. Please try again.`);
      } finally {
        setBusyAction('');
      }
    },
    [triggerFileDownload]
  );

  const telHref = buildTelHref(settings.phone);
  const mailHref = buildMailtoHref(
    settings.email,
    'Custom Business Presentation Request — Eagle Groups'
  );
  const whatsAppHref = buildWhatsAppHref(
    settings.whatsappNumber || settings.phone,
    'Hello Eagle Groups, I would like to request a business presentation for our organization.'
  );

  return (
    <PageTransition>
      <PageMeta
        title="Company Presentations — Eagle Groups"
        description="Preview and download official PowerPoint and PDF decks showcasing our three specialized group companies under Eagle Groups."
      />

      {/* 1. COMPACT CORPORATE HERO BANNER (matched to website navy & proportions) */}
      <section className="pres-hero flex items-center pt-[5.25rem] text-white">
        <img
          src="/images/presentations-hero-banner.jpg"
          alt=""
          aria-hidden="true"
          className="pres-hero-img pointer-events-none absolute inset-0 h-full w-full object-cover object-[70%_center] lg:object-[80%_center] opacity-95"
        />
        {/* Navy readability scrim matched to Eagle Groups website navy (#101e35) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[#101e35]/85 lg:bg-transparent lg:bg-gradient-to-r lg:from-[#101e35]/95 lg:via-[#101e35]/62 lg:to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] gold-hairline"
        />

        {/* Subtle drifting golden light particles */}
        {HERO_PARTICLES.map((p, idx) => (
          <span
            key={idx}
            aria-hidden="true"
            className="pres-particle"
            style={{
              left: p.left,
              top: p.top,
              width: `${p.size}px`,
              height: `${p.size}px`,
              animationDelay: p.delay,
              animationDuration: p.duration,
            }}
          />
        ))}

        <div className="relative z-10 mx-auto w-full max-w-7xl px-6 py-10 sm:py-12 lg:px-10 lg:py-14">
          <div className="max-w-lg lg:max-w-xl">
            <Link
              to="/"
              style={{ '--pres-delay': '40ms' }}
              className="pres-fade-up inline-flex items-center gap-1.5 text-xs font-semibold text-gold-300 transition-colors hover:text-gold-200 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back to Home
            </Link>

            <div className="mt-4 flex items-center gap-3">
              <div style={{ '--pres-delay': '110ms' }} className="pres-zoom-in shrink-0">
                <span className="pres-icon-float inline-flex h-11 w-11 items-center justify-center rounded-xl border border-gold-400/50 bg-gold-500/15 text-gold-300 shadow-[0_8px_24px_-6px_rgba(208,172,81,0.35)] backdrop-blur-sm">
                  <Presentation className="h-5 w-5" aria-hidden="true" />
                </span>
              </div>
              <p
                style={{ '--pres-delay': '150ms' }}
                className="pres-fade-up text-[0.7rem] font-bold uppercase tracking-[0.24em] text-gold-300"
              >
                Resources · Presentations
              </p>
            </div>

            <h1
              style={{ '--pres-delay': '210ms' }}
              className="pres-fade-up mt-3.5 font-display text-[1.95rem] font-extrabold leading-[1.08] tracking-tight sm:text-4xl lg:text-[3.1rem]"
            >
              <span className="text-white">Company </span>
              <span className="font-editorial italic font-semibold tracking-normal text-gold-gradient">
                Presentations
              </span>
            </h1>

            <div
              aria-hidden="true"
              className="pres-rule-draw mt-3.5 h-[2px] w-16 rounded-full bg-gradient-to-r from-[#d8b45a] to-[#f3e2ae]"
            />

            <p
              style={{ '--pres-delay': '300ms' }}
              className="pres-fade-up mt-3.5 max-w-lg text-sm leading-relaxed text-slate-200 sm:text-base"
            >
              Preview and download official PowerPoint and PDF decks showcasing our three
              specialized group companies under Eagle Groups.
            </p>

            <div
              style={{ '--pres-delay': '380ms' }}
              className="pres-fade-up mt-6 flex flex-wrap items-center gap-3"
            >
              <a
                href="#presentations-library"
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#f3e2ae] via-[#d8b45a] to-[#c39732] px-6 py-2.5 text-xs font-bold uppercase tracking-[0.12em] text-navy-950 shadow-lg transition-transform duration-200 hover:-translate-y-0.5"
              >
                Browse Decks
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 2. PRESENTATION LIBRARY (3 COMPANY CARDS) */}
      <section id="presentations-library" className="scroll-mt-24 bg-[#FAF9F5] py-16 lg:py-24">
        <div className="mx-auto max-w-7xl px-6 lg:px-10">
          <div className="mb-10">
            <div className="mb-3 flex items-center gap-3">
              <span className="h-[2px] w-9 bg-gold-500" aria-hidden="true" />
              <span className="text-xs font-bold uppercase tracking-[0.24em] text-gold-700">
                Presentation Library
              </span>
            </div>
            <h2 className="font-display text-3xl font-extrabold tracking-tight text-navy-900 sm:text-4xl">
              Eagle Group{' '}
              <span className="font-editorial italic font-semibold tracking-normal text-gold-gradient-dark">
                Decks
              </span>
            </h2>
          </div>

          {/* Company filters */}
          <div className="mb-9 flex flex-wrap gap-2" role="tablist" aria-label="Filter presentations by company">
            <button
              type="button"
              role="tab"
              aria-selected={selectedCompany === 'all'}
              onClick={() => handleFilterChange('all')}
              className={`rounded-full px-4 py-2 text-xs font-bold transition-all ${
                selectedCompany === 'all'
                  ? 'bg-navy-900 text-gold-300 shadow-sm'
                  : 'border border-[#dfd8c7] bg-white text-[#52647A] hover:border-gold-500 hover:text-navy-900'
              }`}
            >
              All Companies ({allItems.length})
            </button>
            {siteContent.companies.map((company) => (
              <button
                key={company.slug}
                type="button"
                role="tab"
                aria-selected={selectedCompany === company.slug}
                onClick={() => handleFilterChange(company.slug)}
                className={`rounded-full px-4 py-2 text-xs font-bold transition-all ${
                  selectedCompany === company.slug
                    ? 'bg-navy-900 text-gold-300 shadow-sm'
                    : 'border border-[#dfd8c7] bg-white text-[#52647A] hover:border-gold-500 hover:text-navy-900'
                }`}
              >
                {company.name}
              </button>
            ))}
          </div>

          {statusMessage && (
            <div
              role="status"
              aria-live="polite"
              className="mb-8 flex items-start gap-3 rounded-2xl border border-gold-500/45 bg-amber-50 px-5 py-4 text-sm font-medium leading-relaxed text-navy-900 shadow-sm"
            >
              <Info className="mt-0.5 h-5 w-5 shrink-0 text-gold-700" aria-hidden="true" />
              <p>{statusMessage}</p>
            </div>
          )}

          {/* Staggered 3-column presentation cards grid */}
          <div className="grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3">
            {paginatedItems.map((item, index) => (
              <Reveal key={item.id} delay={index * 0.08} className="h-full">
                <PresentationCard
                  presentation={item}
                  onPreview={handlePreview}
                  onDownload={handleDownload}
                  onDownloadPdf={handleDownloadPdf}
                  busyAction={busyAction}
                />
              </Reveal>
            ))}
          </div>

          {/* Pagination (shown when more than 1 page) */}
          {totalPages > 1 && (
            <nav
              aria-label="Presentations pagination"
              className="mt-12 flex items-center justify-center gap-3"
            >
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={safePage <= 1}
                className="inline-flex items-center gap-1 rounded-lg border border-[#dfd8c7] bg-white px-4 py-2 text-xs font-bold text-navy-900 transition-colors hover:border-gold-500 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                Previous
              </button>
              <span className="font-numeric text-xs font-semibold text-navy-900">
                Page {safePage} of {totalPages}
              </span>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={safePage >= totalPages}
                className="inline-flex items-center gap-1 rounded-lg border border-[#dfd8c7] bg-white px-4 py-2 text-xs font-bold text-navy-900 transition-colors hover:border-gold-500 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </nav>
          )}
        </div>
      </section>

      {/* 3. FEATURED PRESENTATION SUITE & DECK CONTENTS */}
      <section className="border-t border-[#ece7d9] bg-white py-16 lg:py-24">
        <div className="mx-auto max-w-7xl px-6 lg:px-10">
          <div className="overflow-hidden rounded-3xl border border-[#dfd8c7] bg-white shadow-[0_26px_64px_-30px_rgba(16,30,53,0.2)] lg:grid lg:grid-cols-12">
            {/* Left — Deep Navy Presentation Spotlight */}
            <div className="relative flex flex-col justify-between overflow-hidden bg-gradient-to-br from-[#0a1424] via-[#101e35] to-[#193052] p-7 text-white sm:p-10 lg:col-span-5">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-14 -top-14 h-44 w-44 rounded-full bg-gold-500/15 blur-3xl"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-gold-600 via-gold-300 to-gold-600 lg:inset-y-0 lg:left-auto lg:right-0 lg:h-full lg:w-[2px] lg:bg-gradient-to-b"
              />

              <div className="relative z-10">
                <div className="mb-3 inline-flex items-center gap-2.5">
                  <span className="h-[2px] w-8 bg-gold-400" aria-hidden="true" />
                  <span className="text-[0.68rem] font-bold uppercase tracking-[0.24em] text-gold-300">
                    Featured Presentation Suite
                  </span>
                </div>

                <h2 className="font-display text-3xl font-extrabold leading-tight tracking-tight text-white">
                  {featuredBrochure?.title || 'Eagle Groups'}{' '}
                  <span className="font-editorial italic font-semibold tracking-normal text-gold-gradient">
                    Deck Guide
                  </span>
                </h2>

                <p className="mt-3.5 text-sm leading-relaxed text-slate-300">
                  {featuredBrochure?.description ||
                    'Ready-to-share corporate credentials prepared for procurement reviews, vendor onboarding, and executive briefings across all three group divisions.'}
                </p>

                <ul className="mt-6 space-y-3">
                  {[
                    { icon: Eye, text: 'Instant in-browser slide preview with zoom & navigation' },
                    { icon: FileText, text: 'Print-ready PDF & editable PowerPoint (PPT / PPTX) formats' },
                    { icon: CheckCircle2, text: 'Verified company credentials updated directly by our team' },
                  ].map(({ icon: ItemIcon, text }) => (
                    <li
                      key={text}
                      className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-xs leading-relaxed text-slate-100 backdrop-blur-sm"
                    >
                      <ItemIcon
                        className="mt-0.5 h-4 w-4 shrink-0 text-gold-300"
                        aria-hidden="true"
                      />
                      <span>{text}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="relative z-10 mt-8 flex flex-wrap gap-3 border-t border-white/12 pt-6">
                <a
                  href="#presentations-library"
                  className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#f3e2ae] via-[#d8b45a] to-[#c39732] px-5 py-2.5 text-xs font-bold uppercase tracking-[0.09em] text-navy-950 shadow-md transition-transform hover:-translate-y-0.5"
                >
                  <Presentation className="h-3.5 w-3.5" aria-hidden="true" />
                  Browse All Decks
                </a>
                <Link
                  to="/#contact"
                  className="inline-flex items-center gap-2 rounded-full border border-gold-400/55 bg-white/5 px-5 py-2.5 text-xs font-bold uppercase tracking-[0.09em] text-gold-200 transition-colors hover:bg-gold-500 hover:text-navy-950"
                >
                  <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                  Request Briefing
                </Link>
              </div>
            </div>

            {/* Right — What's Inside Our Presentations (Editorial 2x2 Grid) */}
            <div className="flex flex-col justify-between bg-[#FAF9F5] p-7 sm:p-10 lg:col-span-7">
              <div>
                <p className="text-[0.68rem] font-bold uppercase tracking-[0.22em] text-gold-700">
                  Inside Every Deck
                </p>
                <h3 className="mt-1.5 font-display text-2xl font-extrabold tracking-tight text-navy-900">
                  Structured for Quick Executive Evaluation
                </h3>

                <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {[
                    {
                      num: '01',
                      title: 'Company Overview & Vision',
                      desc: 'Mission, shared values, leadership overview, and Bengaluru headquarters credentials.',
                    },
                    {
                      num: '02',
                      title: 'Service Scope & Capabilities',
                      desc: 'Verified offerings across supplies & trading, facility management, manpower, and digital solutions.',
                    },
                    {
                      num: '03',
                      title: 'Industries & Standards',
                      desc: 'Key business sectors supported, safety practices, quality checks, and escalation workflows.',
                    },
                    {
                      num: '04',
                      title: 'Direct Onboarding Info',
                      desc: 'Division contacts, quotation channels, and governance references for fast vendor review.',
                    },
                  ].map((item) => (
                    <div
                      key={item.num}
                      className="group rounded-2xl border border-[#e7e2d3] bg-white p-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-gold-500/65 hover:shadow-md"
                    >
                      <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-navy-900 font-numeric text-[0.7rem] font-bold text-gold-300 transition-colors group-hover:bg-gold-500 group-hover:text-navy-950">
                        {item.num}
                      </span>
                      <h4 className="mt-3 font-display text-sm font-bold text-navy-900">
                        {item.title}
                      </h4>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#52647A]">{item.desc}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Compact Summary Strip */}
              <div className="mt-6 grid grid-cols-3 divide-x divide-[#e4dece] rounded-2xl border border-[#e7e2d3] bg-white py-3.5 text-center">
                <div className="px-2">
                  <p className="font-numeric text-lg font-extrabold text-navy-900">03</p>
                  <p className="text-[0.62rem] font-bold uppercase tracking-[0.12em] text-gold-700">
                    Divisions
                  </p>
                </div>
                <div className="px-2">
                  <p className="font-numeric text-lg font-extrabold text-navy-900">PDF / PPT</p>
                  <p className="text-[0.62rem] font-bold uppercase tracking-[0.12em] text-gold-700">
                    Formats
                  </p>
                </div>
                <div className="px-2">
                  <p className="font-numeric text-lg font-extrabold text-navy-900">Live</p>
                  <p className="text-[0.62rem] font-bold uppercase tracking-[0.12em] text-gold-700">
                    Updated Decks
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. BUSINESS PRESENTATION ENQUIRY & CONTACT CTA */}
      <section className="relative overflow-hidden border-t border-[#e7e0ce] bg-[#FAF9F5] py-16 lg:py-20">
        {/* Subtle decorative warm gold radial wash */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-28 top-1/2 h-80 w-80 -translate-y-1/2 rounded-full bg-[#d8b45a]/10 blur-3xl"
        />

        <div className="relative z-10 mx-auto max-w-7xl px-6 lg:px-10">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Left — Editorial Copy + Primary CTA (accented by gold vertical rule) */}
            <div className="border-l-[3px] border-gold-500 pl-6 sm:pl-8 lg:col-span-7">
              <div className="mb-3 flex items-center gap-2.5">
                <span className="h-[2px] w-7 bg-gold-500" aria-hidden="true" />
                <span className="text-[0.7rem] font-bold uppercase tracking-[0.24em] text-gold-700">
                  Business Presentation Enquiry
                </span>
              </div>

              <h2 className="font-display text-2xl font-extrabold leading-tight tracking-tight text-navy-900 sm:text-3xl lg:text-[2.2rem]">
                Need a tailored deck for your{' '}
                <span className="font-editorial italic font-semibold tracking-normal text-gold-gradient-dark">
                  procurement or board review?
                </span>
              </h2>

              <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#52647A] sm:text-base">
                Contact our team to request a customized capability presentation, proposal deck, or
                in-person briefing for your organization.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-4">
                <Link
                  to="/#contact"
                  className="inline-flex items-center gap-2.5 rounded-full bg-navy-900 px-7 py-3.5 text-xs font-bold uppercase tracking-[0.12em] text-gold-300 shadow-[0_12px_28px_-10px_rgba(16,30,53,0.45)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-gold-500 hover:text-navy-950"
                >
                  Request Presentation
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>

            {/* Right — Crisp White Direct Contact Channel List */}
            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-2xl border border-[#e3dccb] bg-white shadow-[0_18px_46px_-26px_rgba(16,30,53,0.2)]">
                <div className="flex items-center justify-between border-b border-[#efe9da] bg-[#FBF9F4] px-5 py-3">
                  <span className="text-[0.65rem] font-bold uppercase tracking-[0.22em] text-navy-900">
                    Direct Channels
                  </span>
                  <span className="h-1.5 w-1.5 rounded-full bg-gold-500" aria-hidden="true" />
                </div>

                <div className="divide-y divide-[#efe9da]">
                  {settings.phone && (
                    <a
                      href={telHref}
                      className="group flex items-center gap-4 px-5 py-4 transition-colors hover:bg-[#FAF7EE]"
                    >
                      <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-gold-500/35 bg-[#F8F3E6] text-gold-700 transition-colors group-hover:bg-navy-900 group-hover:text-gold-300">
                        <Phone className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[0.65rem] font-bold uppercase tracking-[0.16em] text-gold-700">
                          Call
                        </span>
                        <span className="block truncate font-numeric text-sm font-bold text-navy-900">
                          {settings.phone}
                        </span>
                      </span>
                      <ArrowRight
                        className="h-4 w-4 shrink-0 text-[#9aa6b5] transition-transform group-hover:translate-x-1 group-hover:text-gold-700"
                        aria-hidden="true"
                      />
                    </a>
                  )}

                  {settings.email && (
                    <a
                      href={mailHref}
                      className="group flex items-center gap-4 px-5 py-4 transition-colors hover:bg-[#FAF7EE]"
                    >
                      <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-gold-500/35 bg-[#F8F3E6] text-gold-700 transition-colors group-hover:bg-navy-900 group-hover:text-gold-300">
                        <Mail className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[0.65rem] font-bold uppercase tracking-[0.16em] text-gold-700">
                          Email
                        </span>
                        <span className="block truncate text-sm font-bold text-navy-900">
                          {settings.email}
                        </span>
                      </span>
                      <ArrowRight
                        className="h-4 w-4 shrink-0 text-[#9aa6b5] transition-transform group-hover:translate-x-1 group-hover:text-gold-700"
                        aria-hidden="true"
                      />
                    </a>
                  )}

                  {(settings.whatsappNumber || settings.phone) && (
                    <a
                      href={whatsAppHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group flex items-center gap-4 px-5 py-4 transition-colors hover:bg-emerald-50/70"
                    >
                      <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-700 transition-colors group-hover:bg-emerald-600 group-hover:text-white">
                        <WhatsAppIcon className="h-4 w-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[0.65rem] font-bold uppercase tracking-[0.16em] text-emerald-700">
                          WhatsApp
                        </span>
                        <span className="block truncate text-sm font-bold text-navy-900">
                          Chat for a custom deck
                        </span>
                      </span>
                      <ArrowRight
                        className="h-4 w-4 shrink-0 text-[#9aa6b5] transition-transform group-hover:translate-x-1 group-hover:text-emerald-700"
                        aria-hidden="true"
                      />
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <PresentationPreviewModal
        presentation={previewItem}
        onClose={() => setPreviewItem(null)}
        onDownload={handleDownload}
        returnFocusRef={previewTriggerRef}
      />
    </PageTransition>
  );
}
