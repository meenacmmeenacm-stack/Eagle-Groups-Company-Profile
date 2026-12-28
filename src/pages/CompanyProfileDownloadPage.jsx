import { useCallback, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { ArrowDown, ArrowLeft, Building2, Download, Eye, FileDown, FileText, Info, Sparkles } from 'lucide-react';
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
  const featuredResource = availableResources[0] || allResources[0];
  const shouldReduceMotion = useReducedMotion();
  const { scrollY } = useScroll();
  const documentY = useTransform(scrollY, [0, 650], [0, shouldReduceMotion ? 0 : -54]);
  const documentRotate = useTransform(scrollY, [0, 650], [-4, shouldReduceMotion ? -4 : 2]);

  return (
    <PageTransition>
      <PageMeta
        title="Brochures & Company Profile — Eagle Groups"
        description="Preview and download Eagle Groups brochures, company profile, and business presentations."
      />
      <ScrollProgress />

      <section className="relative overflow-hidden bg-navy-950 pb-20 pt-32 text-white lg:min-h-[92svh] lg:pb-24 lg:pt-36">
        <CinematicBackdrop />
        <div className="relative z-10 mx-auto grid max-w-7xl items-center gap-14 px-6 lg:grid-cols-[1.05fr_0.95fr] lg:px-10">
          <motion.div initial={shouldReduceMotion ? false : { opacity: 0, y: 34 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}>
            <Link to="/" className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-gold-300 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400">
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Back to Home
            </Link>
            <div className="mt-10"><Eyebrow>Eagle Groups Brochures</Eyebrow></div>
            <h1 className="mt-5 max-w-3xl font-display text-5xl font-black leading-[0.98] tracking-tight sm:text-6xl lg:text-7xl">
              Our story,<br /><span className="bg-gradient-to-r from-gold-300 via-gold-500 to-gold-700 bg-clip-text text-transparent">beautifully presented.</span>
            </h1>
            <p className="mt-7 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
              Explore the Eagle Groups company profile, corporate brochures, and business presentations. Preview each document online or download it for your next meeting.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <a href="#brochure-library" className="inline-flex items-center gap-2 rounded-full bg-gold-500 px-6 py-3.5 text-sm font-black text-navy-950 shadow-xl shadow-gold-500/20 transition hover:-translate-y-0.5 hover:bg-gold-400">
                Explore Brochures <ArrowDown className="h-4 w-4" aria-hidden="true" />
              </a>
              <Link to="/visiting-cards" className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/5 px-6 py-3.5 text-sm font-bold text-white backdrop-blur transition hover:-translate-y-0.5 hover:border-gold-400 hover:text-gold-300">
                Visiting Cards
              </Link>
            </div>
            <dl className="mt-12 grid max-w-xl grid-cols-3 divide-x divide-white/15 border-y border-white/15 py-5">
              {[
                [String(resourceSections.length).padStart(2, '0'), 'Collections'],
                [String(allResources.length).padStart(2, '0'), 'Documents'],
                [String(availableResources.length).padStart(2, '0'), 'Available Now'],
              ].map(([value, label]) => (
                <div key={label} className="px-4 first:pl-0">
                  <dt className="order-2 mt-1 block text-[0.65rem] font-bold uppercase tracking-[0.18em] text-slate-400">{label}</dt>
                  <dd className="font-display text-3xl font-black text-gold-400">{value}</dd>
                </div>
              ))}
            </dl>
          </motion.div>

          <motion.div
            initial={shouldReduceMotion ? false : { opacity: 0, y: 50, rotate: 3 }}
            animate={{ opacity: 1, y: 0, rotate: 0 }}
            transition={{ duration: 0.95, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
            className="relative mx-auto w-full max-w-xl lg:max-w-none"
            aria-label="Featured Eagle Groups document"
          >
            <div className="absolute inset-8 rounded-[2rem] bg-gold-500/25 blur-3xl" aria-hidden="true" />
            <motion.div style={{ y: documentY, rotate: documentRotate }} className="relative">
              {featuredResource && (
                <ResourceCard resource={featuredResource} onPreview={handlePreview} onDownload={handleDownload} busyAction={busyAction} featured />
              )}
            </motion.div>
            <div className="absolute -bottom-5 left-5 flex items-center gap-3 rounded-2xl border border-white/15 bg-navy-950/85 px-4 py-3 shadow-2xl backdrop-blur">
              <Sparkles className="h-5 w-5 text-gold-400" aria-hidden="true" />
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-200">Preview · Download · Share</p>
            </div>
          </motion.div>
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
