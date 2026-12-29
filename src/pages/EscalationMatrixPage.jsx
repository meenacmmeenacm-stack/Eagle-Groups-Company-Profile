import { useEffect, useRef, useState } from 'react';
import {
  Download,
  ExternalLink,
  Eye,
  FileText,
  Mail,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import { PageMeta } from '../components/PageMeta';
import { PageTransition } from '../components/PageTransition';
import { EscalationMatrixHero } from '../components/EscalationMatrixHero';
import { CompanyProfileViewerModal } from '../components/CompanyProfileViewerModal';
import { useSiteData } from '../context/SiteDataContext';
import { buildMailtoHref, buildTelHref } from '../lib/contactUtils';
import { formatDisplayDate, formatFileSize } from '../lib/uploadLimits';
import { supabase } from '../lib/supabase';
import './EscalationMatrixPage.css';

const ESCALATION_SLUG = 'escalation-matrix';
const IMAGE_EXTS = ['jpg', 'jpeg', 'png', 'webp'];

function getExt(str = '') {
  const clean = String(str).split('?')[0].split('#')[0];
  const parts = clean.split('.');
  return parts.length > 1 ? parts.pop().toLowerCase() : '';
}

function getKind(doc) {
  const ext = getExt(doc?.original_file_name || doc?.file_path || doc?.public_url || '');
  if (ext === 'pdf') return 'pdf';
  if (IMAGE_EXTS.includes(ext)) return 'image';
  return 'word';
}

function makeDownloadName(doc) {
  if (doc?.original_file_name) return doc.original_file_name;
  const ext = getExt(doc?.file_path || doc?.public_url || '') || 'pdf';
  const base = (doc?.title || 'Eagle-Groups-Escalation-Matrix')
    .replace(/[^a-z0-9]+/gi, '-')
    .replace(/^-+|-+$/g, '');
  return `${base || 'Eagle-Groups-Escalation-Matrix'}.${ext}`;
}

export function EscalationMatrixPage() {
  const { settings } = useSiteData();
  const [doc, setDoc] = useState(null);
  const [loading, setLoading] = useState(true);
  const [viewerDoc, setViewerDoc] = useState(null);
  const triggerRef = useRef(null);

  useEffect(() => {
    let active = true;
    if (!supabase) {
      setLoading(false);
      return undefined;
    }

    supabase
      .from('brochures')
      .select('*')
      .eq('company_slug', ESCALATION_SLUG)
      .eq('is_published', true)
      .order('updated_at', { ascending: false })
      .limit(1)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!active) return;
        if (!error && data && data.public_url) {
          setDoc(data);
        } else {
          setDoc(null);
        }
      })
      .catch(() => {
        if (active) setDoc(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const kind = doc ? getKind(doc) : null;
  const downloadName = doc ? makeDownloadName(doc) : '';

  const handleDownload = (target = doc) => {
    if (!target?.public_url) return;
    const filename = makeDownloadName(target);
    supabase
      ?.rpc('increment_brochure_download', { target_id: target.id })
      .then(() => {});
    const sep = target.public_url.includes('?') ? '&' : '?';
    const link = document.createElement('a');
    link.href = `${target.public_url}${sep}download=${encodeURIComponent(filename)}`;
    link.download = filename;
    link.rel = 'noopener';
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const handleHeroPreview = (e) => {
    if (!doc) return;
    if (kind === 'pdf') {
      triggerRef.current = e?.currentTarget || null;
      setViewerDoc(doc);
      return;
    }
    const target = document.getElementById('escalation-document-viewer');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <PageTransition>
      <PageMeta
        title="Escalation Matrix — Eagle Groups"
        description="View and download the official Eagle Groups Escalation Matrix document."
      />

      {/* Dark Navy-Blue 3D Animated Hero Header */}
      <EscalationMatrixHero
        hasDoc={Boolean(doc)}
        loading={loading}
        kind={kind}
        onPreview={handleHeroPreview}
        onDownload={() => handleDownload(doc)}
      />

      {/* Document Display */}
      <section
        id="escalation-document-viewer"
        className="scroll-mt-24 bg-gradient-to-b from-white via-[#f5f7fa] to-white py-14 antialiased lg:py-20"
      >
        <div className="mx-auto max-w-6xl px-6 lg:px-10">
          {loading && (
            <div className="h-[520px] animate-pulse rounded-3xl border border-slate-200 bg-white shadow-sm" />
          )}

          {!loading && !doc && (
            <div className="mx-auto max-w-2xl rounded-3xl border border-slate-200/90 bg-white p-10 text-center shadow-[0_20px_50px_-24px_rgba(16,30,53,0.12)] sm:p-14">
              <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-gold-500/35 bg-gold-500/12 text-gold-700">
                <ShieldCheck className="h-8 w-8" aria-hidden="true" />
              </span>
              <p className="mt-6 font-display text-[11px] font-bold uppercase tracking-[0.24em] text-gold-700">
                Reference Notice
              </p>
              <h2 className="mt-2.5 text-balance font-display text-2xl font-bold leading-tight tracking-[-0.02em] text-navy-900 sm:text-[1.85rem]">
                Escalation Matrix Document Pending Publication
              </h2>
              <p className="mx-auto mt-3.5 max-w-lg text-[0.96rem] leading-[1.7] text-[#4C627A]">
                Our Escalation Matrix document is not currently published. For immediate
                assistance, please contact our Bengaluru head office directly.
              </p>
              <div className="mt-7 flex flex-wrap items-center justify-center gap-3.5 text-sm">
                <a
                  href={buildTelHref(settings.phone)}
                  className="inline-flex items-center gap-2 rounded-full bg-navy-900 px-6 py-2.5 font-numeric text-[0.88rem] font-semibold tracking-[0.01em] text-white transition-colors hover:bg-gold-500 hover:text-navy-950"
                >
                  <Phone className="h-4 w-4" aria-hidden="true" />
                  {settings.phone}
                </a>
                <a
                  href={buildMailtoHref(settings.email, 'Eagle Groups — Escalation Assistance')}
                  className="inline-flex items-center gap-2 rounded-full border border-navy-900/20 bg-white px-6 py-2.5 font-sans text-[0.88rem] font-semibold text-navy-900 transition-colors hover:border-gold-500 hover:bg-gold-500/10"
                >
                  <Mail className="h-4 w-4 text-gold-700" aria-hidden="true" />
                  {settings.email}
                </a>
              </div>
            </div>
          )}

          {!loading && doc && (
            <div className="overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-[0_24px_60px_-24px_rgba(16,30,53,0.14)]">
              {/* Top Document Bar */}
              <div className="flex flex-col gap-5 border-b border-slate-200/90 bg-slate-50/85 px-6 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-8">
                <div className="min-w-0">
                  <p className="font-display text-[10.5px] font-bold uppercase tracking-[0.24em] text-gold-700">
                    Official Document
                  </p>
                  <h2 className="mt-1 break-words font-display text-xl font-bold leading-snug tracking-[-0.02em] text-navy-900 sm:text-[1.6rem]">
                    {doc.title}
                  </h2>
                  <div className="mt-2.5 flex flex-wrap items-center gap-2 font-numeric text-[11px] font-semibold tracking-[0.06em] text-slate-600">
                    <span className="inline-flex items-center rounded-full border border-gold-500/35 bg-gold-500/10 px-2.5 py-0.5 uppercase text-gold-700">
                      {kind.toUpperCase()}
                    </span>
                    <span className="inline-flex items-center rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-slate-600">
                      {formatFileSize(doc.file_size_bytes)}
                    </span>
                    <span className="inline-flex items-center rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-slate-600">
                      Updated {formatDisplayDate(doc.updated_at || doc.created_at)}
                    </span>
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2.5">
                  {kind === 'pdf' && (
                    <button
                      type="button"
                      onClick={(e) => {
                        triggerRef.current = e.currentTarget;
                        setViewerDoc(doc);
                      }}
                      className="inline-flex items-center gap-2 rounded-full border border-navy-900/20 bg-white px-5 py-2.5 font-display text-xs font-semibold tracking-[0.02em] text-navy-900 transition-colors hover:border-gold-500 hover:bg-gold-500/10"
                    >
                      <Eye className="h-4 w-4 text-gold-700" aria-hidden="true" />
                      Full-Screen Viewer
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handleDownload(doc)}
                    className="inline-flex items-center gap-2 rounded-full bg-navy-900 px-5 py-2.5 font-display text-xs font-semibold tracking-[0.02em] text-white transition-colors hover:bg-gold-500 hover:text-navy-950"
                  >
                    <Download className="h-4 w-4" aria-hidden="true" />
                    {kind === 'pdf' ? 'Download PDF' : 'Download Document'}
                  </button>

                  <a
                    href={doc.public_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center rounded-full border border-slate-300 bg-white p-2.5 text-navy-900 transition-colors hover:border-gold-500"
                    aria-label="Open document in new tab"
                  >
                    <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  </a>
                </div>
              </div>

              {/* Document Content Viewer */}
              <div className="p-4 sm:p-6">
                {kind === 'pdf' && (
                  <iframe
                    title={doc.title}
                    src={doc.public_url}
                    className="h-[68vh] min-h-[460px] w-full rounded-2xl border border-slate-200 bg-slate-100"
                  />
                )}

                {kind === 'image' && (
                  <div className="flex justify-center rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <img
                      src={doc.public_url}
                      alt={doc.title}
                      className="h-auto max-h-[80vh] w-full max-w-4xl rounded-xl object-contain shadow-sm"
                    />
                  </div>
                )}

                {kind === 'word' && (
                  <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 px-6 py-16 text-center">
                    <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-navy-900 text-gold-400">
                      <FileText className="h-8 w-8" aria-hidden="true" />
                    </span>
                    <h3 className="mt-5 font-display text-xl font-bold tracking-[-0.015em] text-navy-900">
                      {downloadName}
                    </h3>
                    <p className="mt-2.5 max-w-md text-[0.94rem] leading-[1.65] text-[#4C627A]">
                      Click below to download and open this Word document on your device.
                    </p>
                    <button
                      type="button"
                      onClick={() => handleDownload(doc)}
                      className="mt-6 inline-flex items-center gap-2 rounded-full bg-navy-900 px-6 py-3 font-display text-sm font-semibold tracking-[0.02em] text-white transition-colors hover:bg-gold-500 hover:text-navy-950"
                    >
                      <Download className="h-4 w-4" aria-hidden="true" />
                      Download Document
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      <CompanyProfileViewerModal
        documentItem={viewerDoc}
        onClose={() => setViewerDoc(null)}
        onDownload={handleDownload}
        returnFocusRef={triggerRef}
      />
    </PageTransition>
  );
}
