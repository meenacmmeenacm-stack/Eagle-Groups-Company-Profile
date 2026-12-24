import { useCallback, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, FileDown, Info } from 'lucide-react';
import { companyProfileResourceSections } from '../data/companyProfileResources';
import { PageMeta } from '../components/PageMeta';
import { PageTransition } from '../components/PageTransition';
import { Reveal } from '../components/Reveal';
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

  return (
    <PageTransition>
      <PageMeta
        title="Company Profile Download — Eagle Groups"
        description="Preview and download the Eagle Groups company profile, corporate brochure, and business presentations."
      />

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
              <FileDown className="h-7 w-7" aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-gold-400">
                Eagle Groups Resources
              </p>
              <h1 className="mt-3 max-w-3xl font-display text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
                Company Profile Download
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
                Preview or download Eagle Groups company documents, including the company profile,
                corporate brochure, and business presentations.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-surface-muted py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-6 lg:px-10">
          {statusMessage && (
            <div
              role="status"
              aria-live="polite"
              className="mb-10 flex items-start gap-3 rounded-2xl border border-gold-500/40 bg-amber-50 px-5 py-4 text-sm font-medium leading-relaxed text-navy-900 shadow-sm"
            >
              <Info className="mt-0.5 h-5 w-5 shrink-0 text-gold-700" aria-hidden="true" />
              <p>{statusMessage}</p>
            </div>
          )}

          <div className="space-y-16">
            {resourceSections.map((section) => (
              <section key={section.id} aria-labelledby={`${section.id}-heading`}>
                <Reveal>
                  <div className="flex items-center gap-3">
                    <span className="h-[2px] w-10 bg-gold-500" aria-hidden="true" />
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-700">
                      Downloadable Resource
                    </p>
                  </div>
                  <h2
                    id={`${section.id}-heading`}
                    className="mt-3 font-display text-3xl font-bold tracking-tight text-navy-900"
                  >
                    {section.title}
                  </h2>
                  <p className="mt-3 max-w-3xl text-base leading-relaxed text-ink-secondary">
                    {section.description}
                  </p>
                </Reveal>

                <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
                  {section.resources.map((resource, index) => (
                    <Reveal key={resource.id} delay={index * 0.08} className="h-full">
                      <ResourceCard
                        resource={resource}
                        onPreview={handlePreview}
                        onDownload={handleDownload}
                        busyAction={busyAction}
                      />
                    </Reveal>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </div>
      </section>

      <PdfPreviewModal
        resource={previewResource}
        onClose={() => setPreviewResource(null)}
        returnFocusRef={previewTriggerRef}
      />
    </PageTransition>
  );
}
