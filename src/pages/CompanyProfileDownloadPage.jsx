import { useCallback, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { ArrowDown, BadgeCheck, Building2, Download, Eye, FileSearch, Handshake, Info, Palette, Share2, ShieldCheck, Sparkles } from 'lucide-react';
import { companyProfileResourceSections } from '../data/companyProfileResources';
import { PageMeta } from '../components/PageMeta';
import { PageTransition } from '../components/PageTransition';
import { Reveal } from '../components/Reveal';
import { CinematicBackdrop, Eyebrow, ScrollProgress } from '../components/Cinematic';
import { ResourceCard } from '../components/company-profile/ResourceCard';
import { PdfPreviewModal } from '../components/company-profile/PdfPreviewModal';
import { useSiteData } from '../context/SiteDataContext';
import { siteContent } from '../data/siteContent';
import { supabase } from '../lib/supabase';

const COMPANY_LABELS = {
  'eagle-groups': 'Eagle Groups',
  ...Object.fromEntries(siteContent.companies.map((company) => [company.slug, company.name])),
};

function formatBytes(bytes = 0) {
  if (!bytes) return 'File size not available';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

async function fileExists(path) {
  if (/^https?:\/\//i.test(path)) return true;
  try {
    const response = await fetch(path, { method: 'HEAD', cache: 'no-store' });
    if (!response.ok) return false;
    const contentType = response.headers.get('content-type') || '';
    // SPA hosts may return index.html for a missing static file.
    return !contentType.includes('text/html');
  } catch {
    return false;
  }
}

export function CompanyProfileDownloadPage() {
  const { brochures } = useSiteData();
  const resourceSections = useMemo(() => {
    const uploadedBrochures = (brochures || []).map((brochure) => ({
      id: `brochure-${brochure.id}`,
      brochureId: brochure.id,
      title: brochure.title,
      description: `${COMPANY_LABELS[brochure.company_slug] || brochure.company_slug} brochure uploaded from the Eagle Groups admin panel.`,
      fileType: 'PDF',
      fileSize: formatBytes(brochure.file_size_bytes),
      previewPath: brochure.public_url,
      downloadPath: brochure.public_url,
      downloadFilename: `${brochure.title.replace(/[^a-z0-9]+/gi, '-').replace(/^-+|-+$/g, '') || 'Eagle-Groups-Brochure'}.pdf`,
      thumbnail: '/downloads/thumbnails/corporate-brochure-placeholder.svg',
      thumbnailAlt: `${brochure.title} PDF brochure`,
      companyLabel: COMPANY_LABELS[brochure.company_slug] || brochure.company_slug,
      downloadCount: brochure.download_count || 0,
      isAvailable: Boolean(brochure.public_url),
    }));

    return companyProfileResourceSections.map((section) =>
      section.id === 'corporate-brochure' && uploadedBrochures.length > 0
        ? { ...section, resources: uploadedBrochures }
        : section
    );
  }, [brochures]);

  const [previewResource, setPreviewResource] = useState(null);
  const [statusMessage, setStatusMessage] = useState('');
  const [busyAction, setBusyAction] = useState('');
  const previewTriggerRef = useRef(null);

  const showMissingMessage = useCallback((resource, action) => {
    setStatusMessage(
      `Sorry, the ${action} file for “${resource.title.replace('[Placeholder] ', '')}” is not available yet. Please check back later or contact Eagle Groups for assistance.`
    );
  }, []);

  const handlePreview = useCallback(
    async (resource, triggerElement) => {
      previewTriggerRef.current = triggerElement || null;
      setStatusMessage('');
      if (!resource.isAvailable || !resource.previewPath) {
        showMissingMessage(resource, 'preview');
        return;
      }

      setBusyAction(`${resource.id}:preview`);
      const exists = await fileExists(resource.previewPath);
      setBusyAction('');
      if (!exists) {
        showMissingMessage(resource, 'preview');
        return;
      }
      setPreviewResource(resource);
    },
    [showMissingMessage]
  );

  const handleDownload = useCallback(
    async (resource) => {
      setStatusMessage('');
      if (!resource.isAvailable || !resource.downloadPath) {
        showMissingMessage(resource, 'download');
        return;
      }

      setBusyAction(`${resource.id}:download`);
      const exists = await fileExists(resource.downloadPath);
      setBusyAction('');
      if (!exists) {
        showMissingMessage(resource, 'download');
        return;
      }

      if (resource.brochureId) {
        supabase.rpc('increment_brochure_download', { target_id: resource.brochureId }).then(() => {});
      }
      const link = document.createElement('a');
      link.href = resource.brochureId
        ? `${resource.downloadPath}?download=${encodeURIComponent(resource.downloadFilename)}`
        : resource.downloadPath;
      link.download = resource.downloadFilename || '';
      document.body.appendChild(link);
      link.click();
      link.remove();
      setStatusMessage(`Your download of “${resource.title}” has started.`);
    },
    [showMissingMessage]
  );

  const allResources = resourceSections.flatMap((section) => section.resources);
  const availableResources = allResources.filter((resource) => resource.isAvailable);
  const brochureSection = resourceSections.find((section) => section.id === 'corporate-brochure');
  const featuredResource =
    brochureSection?.resources.find((resource) => resource.isAvailable) ||
    availableResources[0] ||
    brochureSection?.resources[0] ||
    allResources[0];

  const handleShare = useCallback(async (resource) => {
    const shareUrl = resource?.isAvailable && resource.downloadPath
      ? resource.downloadPath
      : window.location.href;
    const shareData = {
      title: resource?.title?.replace('[Placeholder] ', '') || 'Eagle Group Company Brochure',
      text: 'Discover more about Eagle Group, our vision, services and group companies.',
      url: shareUrl,
    };
    try {
      if (navigator.share) {
        await navigator.share(shareData);
        setStatusMessage('Brochure share options opened.');
      } else {
        await navigator.clipboard.writeText(shareUrl);
        setStatusMessage('Brochure link copied. You can now paste and share it.');
      }
    } catch (error) {
      if (error?.name !== 'AbortError') {
        setStatusMessage('Sharing could not be completed. Please copy the page link from your browser and share it.');
      }
    }
  }, []);
  const shouldReduceMotion = useReducedMotion();
  const { scrollY } = useScroll();
  const documentY = useTransform(scrollY, [0, 650], [0, shouldReduceMotion ? 0 : -54]);
  const documentRotate = useTransform(scrollY, [0, 650], [-4, shouldReduceMotion ? -4 : 2]);

  return (
    <PageTransition>
      <PageMeta
        title="Our Company Brochure — Eagle Group"
        description="Discover more about Eagle Group, our vision, services and group companies. Preview, download, and share our company brochure."
      />
      <ScrollProgress />

      <section className="relative overflow-hidden bg-navy-950 pb-24 pt-36 text-white lg:pb-28 lg:pt-40">
        <CinematicBackdrop image="/images/hero-corporate.jpg" />
        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0, y: 34 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 mx-auto max-w-5xl px-6 text-center lg:px-10"
        >
          <div className="flex justify-center"><Eyebrow>Eagle Group</Eyebrow></div>
          <h1 className="mt-6 font-display text-5xl font-black leading-[1.02] tracking-tight sm:text-6xl lg:text-7xl">
            Our Company <span className="bg-gradient-to-r from-gold-300 via-gold-500 to-gold-700 bg-clip-text text-transparent">Brochure</span>
          </h1>
          <p className="mx-auto mt-6 max-w-3xl text-base leading-relaxed text-slate-200 sm:text-lg">
            Discover more about Eagle Group, our vision, services and group companies.
          </p>
          <a href="#brochure-showcase" className="mt-9 inline-flex items-center gap-2 rounded-full bg-gold-500 px-6 py-3.5 text-sm font-black text-navy-950 shadow-xl shadow-gold-500/20 transition hover:-translate-y-0.5 hover:bg-gold-400">
            View Brochure <ArrowDown className="h-4 w-4" aria-hidden="true" />
          </a>
        </motion.div>
        <svg className="pointer-events-none absolute inset-x-0 bottom-0 h-20 w-full sm:h-24" viewBox="0 0 1440 120" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 78 C240 20 480 112 720 66 C960 20 1200 96 1440 42 L1440 120 L0 120 Z" fill="#f5f7fa" />
          <path d="M0 78 C240 20 480 112 720 66 C960 20 1200 96 1440 42" fill="none" stroke="#d0ac51" strokeWidth="4" />
        </svg>
      </section>

      <section id="brochure-showcase" className="relative scroll-mt-24 overflow-hidden bg-surface-muted py-16 lg:py-24">
        <div className="pointer-events-none absolute -left-40 top-16 h-96 w-96 rounded-full bg-gold-500/10 blur-3xl" aria-hidden="true" />
        <div className="pointer-events-none absolute -right-40 bottom-10 h-96 w-96 rounded-full bg-navy-900/10 blur-3xl" aria-hidden="true" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-6 lg:grid-cols-2 lg:px-10">
          <Reveal y={42}>
            <div className="relative mx-auto max-w-2xl [perspective:1800px]" aria-label="Open-book brochure preview">
              <div className="absolute inset-x-10 bottom-2 h-16 rounded-full bg-navy-950/30 blur-2xl" aria-hidden="true" />
              <motion.div
                style={{ y: documentY, rotate: documentRotate }}
                className="relative grid aspect-[1.45/1] grid-cols-2 overflow-hidden rounded-[1.6rem] bg-white shadow-[0_45px_80px_-35px_rgba(10,20,36,0.65)] ring-1 ring-navy-900/15 [transform-style:preserve-3d]"
              >
                <div className="relative overflow-hidden border-r border-navy-900/15 bg-white [transform:rotateY(7deg)] [transform-origin:right_center]">
                  {featuredResource?.isAvailable && featuredResource.previewPath ? (
                    <iframe
                      src={`${featuredResource.previewPath}#page=1&toolbar=0&navpanes=0&scrollbar=0`}
                      title={`${featuredResource.title} first page`}
                      className="pointer-events-none h-full w-full border-0"
                      loading="lazy"
                    />
                  ) : (
                    <img src={featuredResource?.thumbnail} alt={featuredResource?.thumbnailAlt || 'Eagle Group brochure cover'} className="h-full w-full object-cover" />
                  )}
                  <div className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-navy-950/25 to-transparent" aria-hidden="true" />
                </div>
                <div className="relative overflow-hidden bg-white [transform:rotateY(-7deg)] [transform-origin:left_center]">
                  {featuredResource?.isAvailable && featuredResource.previewPath ? (
                    <iframe
                      src={`${featuredResource.previewPath}#page=2&toolbar=0&navpanes=0&scrollbar=0`}
                      title={`${featuredResource.title} second page`}
                      className="pointer-events-none h-full w-full border-0"
                      loading="lazy"
                    />
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center bg-[linear-gradient(145deg,#ffffff,#eef2f7)] px-8 text-center">
                      <img src="/eagle-crest.png" alt="Eagle Group logo" className="h-20 w-20 object-contain" />
                      <p className="mt-5 font-display text-2xl font-black text-navy-900">Eagle Group</p>
                      <p className="mt-2 text-xs font-bold uppercase tracking-[0.2em] text-gold-700">Company Profile Brochure</p>
                      <p className="mt-5 max-w-xs text-sm leading-relaxed text-ink-secondary">
                        The actual brochure PDF will appear here automatically after it is uploaded and published from the admin panel.
                      </p>
                    </div>
                  )}
                  <div className="pointer-events-none absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-navy-950/25 to-transparent" aria-hidden="true" />
                </div>
                <div className="pointer-events-none absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-gold-500/70 shadow-[0_0_18px_rgba(208,172,81,0.8)]" aria-hidden="true" />
              </motion.div>
              <div className="absolute -bottom-5 left-1/2 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full border border-gold-500/40 bg-navy-950 px-5 py-3 text-xs font-black uppercase tracking-[0.16em] text-gold-300 shadow-2xl">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                {featuredResource?.isAvailable ? 'Actual Brochure PDF' : 'Brochure Coming Soon'}
              </div>
            </div>
          </Reveal>

          <Reveal delay={0.1} y={34}>
            <Eyebrow light={false}>Eagle Group</Eyebrow>
            <h2 className="mt-4 font-display text-4xl font-black tracking-tight text-navy-900 sm:text-5xl">Company Profile Brochure</h2>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-ink-secondary sm:text-lg">
              {featuredResource?.isAvailable
                ? featuredResource.description
                : 'Discover more about Eagle Group, our vision, services and group companies in one premium corporate brochure.'}
            </p>

            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              {[
                [FileSearch, 'Detailed Information', 'Vision, services, and group companies in one document.'],
                [Palette, 'Premium Design', 'A polished corporate presentation for clients and partners.'],
                [Download, 'Easy Download', 'Preview online or download the PDF in one click.'],
                [Share2, 'Share Brochure', 'Share the brochure link with your team or clients.'],
              ].map(([Icon, title, description]) => (
                <div key={title} className="rounded-3xl border border-line-subtle bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:border-gold-500/60 hover:shadow-xl">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-navy-900 text-gold-400">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 font-display text-base font-black text-navy-900">{title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">{description}</p>
                </div>
              ))}
            </div>

            <div className="mt-8 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => featuredResource && handleDownload(featuredResource)}
                disabled={Boolean(busyAction)}
                className="inline-flex items-center gap-2 rounded-full bg-gold-500 px-7 py-4 text-sm font-black text-navy-950 shadow-xl shadow-gold-500/25 transition hover:-translate-y-0.5 hover:bg-gold-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-600 disabled:cursor-wait disabled:opacity-60"
              >
                <Download className="h-5 w-5" aria-hidden="true" />
                {busyAction === `${featuredResource?.id}:download` ? 'Checking…' : 'Download Brochure'}
              </button>
              <button
                type="button"
                onClick={(event) => featuredResource && handlePreview(featuredResource, event.currentTarget)}
                disabled={Boolean(busyAction)}
                className="inline-flex items-center gap-2 rounded-full border border-navy-900 bg-white px-6 py-4 text-sm font-black text-navy-900 transition hover:-translate-y-0.5 hover:border-gold-500 hover:bg-gold-500/10 disabled:cursor-wait disabled:opacity-60"
              >
                <Eye className="h-5 w-5" aria-hidden="true" /> Preview
              </button>
              <button
                type="button"
                onClick={() => handleShare(featuredResource)}
                className="inline-flex items-center gap-2 rounded-full border border-line-subtle bg-white px-6 py-4 text-sm font-black text-navy-900 transition hover:-translate-y-0.5 hover:border-gold-500 hover:bg-gold-500/10"
              >
                <Share2 className="h-5 w-5" aria-hidden="true" /> Share Brochure
              </button>
            </div>
            {featuredResource && (
              <p className="mt-4 text-xs font-bold uppercase tracking-[0.14em] text-slate-500">
                {featuredResource.fileType} · {featuredResource.fileSize}
                {featuredResource.companyLabel ? ` · ${featuredResource.companyLabel}` : ''}
              </p>
            )}
          </Reveal>
        </div>

        <div className="relative mx-auto mt-20 max-w-7xl px-6 lg:px-10">
          <Reveal className="grid overflow-hidden rounded-[2rem] bg-navy-950 text-white shadow-2xl md:grid-cols-3">
            {[
              [ShieldCheck, 'Quality Assurance', 'Professional standards across every Eagle Group company.'],
              [Handshake, 'Trusted Partner', 'A dependable corporate partner for clients and communities.'],
              [BadgeCheck, 'Building a Better Future', 'Growing with vision, service, and long-term value.'],
            ].map(([Icon, title, description], index) => (
              <div key={title} className={`p-7 text-center sm:p-9 ${index > 0 ? 'border-t border-white/10 md:border-l md:border-t-0' : ''}`}>
                <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-gold-500/50 bg-gold-500/10 text-gold-400">
                  <Icon className="h-7 w-7" aria-hidden="true" />
                </span>
                <h3 className="mt-4 font-display text-lg font-black">{title}</h3>
                <p className="mx-auto mt-2 max-w-xs text-sm leading-relaxed text-slate-300">{description}</p>
              </div>
            ))}
          </Reveal>
        </div>
      </section>

      <section id="brochure-library" className="relative overflow-hidden bg-surface-muted py-16 lg:py-24">
        <div className="pointer-events-none absolute -right-40 top-20 h-96 w-96 rounded-full bg-gold-500/10 blur-3xl" aria-hidden="true" />
        <div className="relative mx-auto max-w-7xl px-6 lg:px-10">
          <Reveal className="max-w-3xl">
            <Eyebrow light={false}>Document Library</Eyebrow>
            <h2 className="mt-4 font-display text-4xl font-black tracking-tight text-navy-900 sm:text-5xl">Brochures &amp; company resources</h2>
            <p className="mt-4 text-base leading-relaxed text-ink-secondary sm:text-lg">
              Published brochures uploaded from the Eagle Groups admin panel appear here automatically.
            </p>
          </Reveal>

          <nav aria-label="Brochure collections" className="sticky top-24 z-30 mt-10 flex gap-2 overflow-x-auto rounded-full border border-line-subtle bg-white/90 p-2 shadow-lg shadow-navy-900/5 backdrop-blur">
            {resourceSections.map((section) => (
              <a key={section.id} href={`#${section.id}`} className="whitespace-nowrap rounded-full px-4 py-2.5 text-xs font-black uppercase tracking-[0.12em] text-navy-900 transition hover:bg-navy-900 hover:text-gold-300">
                {section.title}
              </a>
            ))}
          </nav>

          {statusMessage && (
            <div role="status" aria-live="polite" className="mt-8 flex items-start gap-3 rounded-2xl border border-gold-500/40 bg-amber-50 px-5 py-4 text-sm font-medium leading-relaxed text-navy-900 shadow-sm">
              <Info className="mt-0.5 h-5 w-5 shrink-0 text-gold-700" aria-hidden="true" />
              <p>{statusMessage}</p>
            </div>
          )}

          <div className="mt-16 space-y-24">
            {resourceSections.map((section, sectionIndex) => (
              <section key={section.id} id={section.id} aria-labelledby={`${section.id}-heading`} className="scroll-mt-40">
                <div className="grid items-end gap-6 lg:grid-cols-[1fr_auto]">
                  <Reveal>
                    <Eyebrow light={false}>Collection {String(sectionIndex + 1).padStart(2, '0')}</Eyebrow>
                    <h2 id={`${section.id}-heading`} className="mt-3 font-display text-3xl font-black tracking-tight text-navy-900 sm:text-4xl">{section.title}</h2>
                    <p className="mt-3 max-w-3xl text-base leading-relaxed text-ink-secondary">{section.description}</p>
                  </Reveal>
                  <Reveal delay={0.08} className="hidden lg:block">
                    <span className="font-display text-7xl font-black leading-none text-navy-900/8">{String(sectionIndex + 1).padStart(2, '0')}</span>
                  </Reveal>
                </div>

                <div className="mt-9 grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
                  {section.resources.map((resource, index) => (
                    <Reveal key={resource.id} delay={index * 0.08} y={34} className="h-full">
                      <ResourceCard resource={resource} onPreview={handlePreview} onDownload={handleDownload} busyAction={busyAction} />
                    </Reveal>
                  ))}
                </div>
              </section>
            ))}
          </div>

          <Reveal className="mt-24 overflow-hidden rounded-[2rem] bg-navy-950 px-6 py-12 text-center text-white shadow-2xl sm:px-10 lg:py-16">
            <Building2 className="mx-auto h-9 w-9 text-gold-400" aria-hidden="true" />
            <h2 className="mx-auto mt-5 max-w-2xl font-display text-3xl font-black tracking-tight sm:text-4xl">Need a document for a specific Eagle Groups company?</h2>
            <p className="mx-auto mt-4 max-w-2xl leading-relaxed text-slate-300">Contact our team and we will help you with the right company profile, brochure, or presentation.</p>
            <Link to="/#contact" className="mt-8 inline-flex items-center gap-2 rounded-full bg-gold-500 px-6 py-3.5 text-sm font-black text-navy-950 transition hover:-translate-y-0.5 hover:bg-gold-400">
              Contact Eagle Groups
            </Link>
          </Reveal>
        </div>
      </section>

      <PdfPreviewModal resource={previewResource} onClose={() => setPreviewResource(null)} returnFocusRef={previewTriggerRef} />
    </PageTransition>
  );
}
