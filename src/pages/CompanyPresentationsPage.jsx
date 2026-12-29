import { useCallback, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ChevronLeft, ChevronRight, Info, Presentation } from 'lucide-react';
import { PageMeta } from '../components/PageMeta';
import { PageTransition } from '../components/PageTransition';
import { Reveal } from '../components/Reveal';
import { PresentationCard } from '../components/presentations/PresentationCard';
import { PresentationPreviewModal } from '../components/presentations/PresentationPreviewModal';
import { useSiteData } from '../context/SiteDataContext';
import { siteContent } from '../data/siteContent';
import { supabase } from '../lib/supabase';

const PAGE_SIZE = 6;

const DEFAULT_COMPANY_COVERS = {
  'eagle-enterprises': '/images/company-enterprises.svg',
  'eagle-global-facility-solution': '/images/company-facility.svg',
  'eagle-vision-tech': '/images/company-vision-tech.svg',
};

const DEFAULT_COMPANY_LOGOS = {
  'eagle-enterprises': '/eagle-enterprises-logo.jpg',
  'eagle-global-facility-solution': '/eagle-crest.png',
  'eagle-vision-tech': '/eagle-crest.png',
};

export function CompanyPresentationsPage() {
  const { presentations, companies } = useSiteData();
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
          title: `${liveCompany.name} Presentation`,
          description: liveCompany.oneLineDescription,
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

  const handleDownload = useCallback(async (item) => {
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

      // Track download count without blocking download
      if (!String(item.id).startsWith('placeholder-') && supabase) {
        supabase
          .rpc('increment_presentation_download', { target_id: item.id })
          .then(() => {})
          .catch(() => {});
      }

      // Fetch as blob when CORS permits so the original filename is strictly preserved.
      const downloadUrl = `${item.public_url}?download=${encodeURIComponent(filename)}`;
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = filename;
      link.rel = 'noopener';
      document.body.appendChild(link);
      link.click();
      link.remove();
      setStatusMessage(`Download started: “${filename}”.`);
    } catch {
      setStatusMessage(
        `Unable to start the download for “${item.title}”. Please try again or contact Eagle Groups.`
      );
    } finally {
      setBusyAction('');
    }
  }, []);

  return (
    <PageTransition>
      <PageMeta
        title="Company Presentations — Eagle Groups"
        description="Preview and download official PowerPoint and PDF presentations for Eagle Enterprises, Eagle Global Facility Solution Pvt. Ltd., and Eagle Vision Tech."
      />

      {/* Navy & gold header */}
      <section className="relative overflow-hidden bg-navy-900 pb-20 pt-32 text-white">
        <div className="bg-hero-grid pointer-events-none absolute inset-0 opacity-45" aria-hidden="true" />
        <div
          className="pointer-events-none absolute -right-32 top-0 h-80 w-80 rounded-full bg-gold-500/10 blur-3xl"
          aria-hidden="true"
        />
        <div className="relative z-10 mx-auto max-w-7xl px-6 lg:px-10">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-xs font-semibold text-gold-400 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Home
          </Link>
          <div className="mt-8 flex items-start gap-4">
            <span className="hidden h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-gold-500/40 bg-gold-500/10 text-gold-300 sm:flex">
              <Presentation className="h-7 w-7" aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-gold-400">
                Resources · Presentations
              </p>
              <h1 className="mt-3 max-w-3xl font-display text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
                Company Presentations
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
                Preview and download official PowerPoint and PDF decks showcasing our three
                specialized group companies under Eagle Groups.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Main section */}
      <section className="bg-surface-muted py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-6 lg:px-10">
          {/* Company filters */}
          <div className="mb-10 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter presentations by company">
              <button
                type="button"
                role="tab"
                aria-selected={selectedCompany === 'all'}
                onClick={() => handleFilterChange('all')}
                className={`rounded-full px-4 py-2 text-xs font-bold transition-colors ${
                  selectedCompany === 'all'
                    ? 'bg-navy-900 text-gold-300 shadow-sm'
                    : 'border border-line-subtle bg-white text-ink-secondary hover:border-gold-500 hover:text-navy-900'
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
                  className={`rounded-full px-4 py-2 text-xs font-bold transition-colors ${
                    selectedCompany === company.slug
                      ? 'bg-navy-900 text-gold-300 shadow-sm'
                      : 'border border-line-subtle bg-white text-ink-secondary hover:border-gold-500 hover:text-navy-900'
                  }`}
                >
                  {company.name}
                </button>
              ))}
            </div>

            <Link
              to="/company-profile-download"
              className="text-xs font-semibold text-navy-900 underline decoration-gold-500 underline-offset-4 hover:text-gold-700"
            >
              Looking for PDF brochures? View Company Profile Download →
            </Link>
          </div>

          {statusMessage && (
            <div
              role="status"
              aria-live="polite"
              className="mb-8 flex items-start gap-3 rounded-2xl border border-gold-500/40 bg-amber-50 px-5 py-4 text-sm font-medium leading-relaxed text-navy-900 shadow-sm"
            >
              <Info className="mt-0.5 h-5 w-5 shrink-0 text-gold-700" aria-hidden="true" />
              <p>{statusMessage}</p>
            </div>
          )}

          {/* Presentation cards grid */}
          <div className="grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3">
            {paginatedItems.map((item, index) => (
              <Reveal key={item.id} delay={index * 0.06} className="h-full">
                <PresentationCard
                  presentation={item}
                  onPreview={handlePreview}
                  onDownload={handleDownload}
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
                className="inline-flex items-center gap-1 rounded-lg border border-line-subtle bg-white px-4 py-2 text-xs font-bold text-navy-900 transition-colors hover:border-gold-500 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                Previous
              </button>
              <span className="font-mono text-xs font-semibold text-navy-900">
                Page {safePage} of {totalPages}
              </span>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={safePage >= totalPages}
                className="inline-flex items-center gap-1 rounded-lg border border-line-subtle bg-white px-4 py-2 text-xs font-bold text-navy-900 transition-colors hover:border-gold-500 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </nav>
          )}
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
