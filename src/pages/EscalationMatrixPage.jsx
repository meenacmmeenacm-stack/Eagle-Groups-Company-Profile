import { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  Clock,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Layers,
  Mail,
  Phone,
  ShieldCheck,
  User,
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
  const [matrices, setMatrices] = useState([]);
  const [levelsByMatrix, setLevelsByMatrix] = useState({});
  const [matricesLoading, setMatricesLoading] = useState(true);
  const [activeMatrixId, setActiveMatrixId] = useState('');
  const [openAccordionId, setOpenAccordionId] = useState('');
  const [doc, setDoc] = useState(null);
  const [loading, setLoading] = useState(true);
  const [viewerDoc, setViewerDoc] = useState(null);
  const triggerRef = useRef(null);

  useEffect(() => {
    let active = true;
    if (!supabase) {
      setMatricesLoading(false);
      setLoading(false);
      return undefined;
    }

    // Load active structured escalation matrices & their levels
    Promise.all([
      supabase
        .from('escalation_matrices')
        .select('*')
        .eq('is_active', true)
        .order('display_order', { ascending: true })
        .order('created_at', { ascending: true }),
      supabase
        .from('escalation_matrix_levels')
        .select('id, matrix_id, level_number, contact_name, designation, phone, email, response_time, display_order')
        .order('display_order', { ascending: true })
        .order('level_number', { ascending: true })
        .order('created_at', { ascending: true }),
    ])
      .then(([mRes, lRes]) => {
        if (!active) return;
        if (mRes.error || lRes.error) {
          setMatrices([]);
          setLevelsByMatrix({});
          return;
        }
        const activeList = Array.isArray(mRes.data) ? mRes.data : [];
        const grouped = {};
        (Array.isArray(lRes.data) ? lRes.data : []).forEach((lvl) => {
          if (!grouped[lvl.matrix_id]) grouped[lvl.matrix_id] = [];
          grouped[lvl.matrix_id].push(lvl);
        });
        setMatrices(activeList);
        setLevelsByMatrix(grouped);
        if (activeList[0]?.id) {
          setActiveMatrixId(activeList[0].id);
          setOpenAccordionId(activeList[0].id);
        }
      })
      .catch(() => {
        if (active) {
          setMatrices([]);
          setLevelsByMatrix({});
        }
      })
      .finally(() => {
        if (active) setMatricesLoading(false);
      });

    // Keep loading the existing published PDF/document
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

  const activeMatrix = matrices.find((m) => m.id === activeMatrixId) || matrices[0] || null;
  const activeLevels = activeMatrix ? levelsByMatrix[activeMatrix.id] || [] : [];

  const kind = doc ? getKind(doc) : null;
  const downloadName = doc ? makeDownloadName(doc) : '';

  const handleDownload = (target = doc) => {
    if (!target?.public_url) return;
    const filename = makeDownloadName(target);
    if (target.id && target.company_slug === ESCALATION_SLUG) {
      supabase
        ?.rpc('increment_brochure_download', { target_id: target.id })
        .then(() => {});
    }
    const sep = target.public_url.includes('?') ? '&' : '?';
    const link = document.createElement('a');
    link.href = `${target.public_url}${sep}download=${encodeURIComponent(filename)}`;
    link.download = filename;
    link.rel = 'noopener';
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const renderMatrixAttachment = (matrix, { compact = false } = {}) => {
    if (!matrix?.public_url) return null;
    const fileKind = getKind(matrix);
    const fileName = makeDownloadName(matrix);

    if (fileKind === 'pdf') {
      return (
        <div className={compact ? 'mt-2' : 'p-4 sm:p-6'}>
          <iframe
            title={`${matrix.title} PDF`}
            src={matrix.public_url}
            className={`w-full rounded-2xl border border-slate-200 bg-slate-100 ${
              compact ? 'h-[420px]' : 'h-[68vh] min-h-[460px]'
            }`}
          />
        </div>
      );
    }

    if (fileKind === 'image') {
      return (
        <div className={compact ? 'mt-2' : 'p-4 sm:p-6'}>
          <div className="flex justify-center rounded-2xl border border-slate-200 bg-slate-50 p-3 sm:p-4">
            <img
              src={matrix.public_url}
              alt={matrix.title}
              loading="lazy"
              className={`h-auto w-full rounded-xl object-contain shadow-sm ${
                compact ? 'max-h-[460px]' : 'max-h-[80vh] max-w-4xl'
              }`}
            />
          </div>
        </div>
      );
    }

    return (
      <div className={compact ? 'mt-2' : 'p-6'}>
        <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 px-6 py-10 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-navy-900 text-gold-400">
            <FileText className="h-6 w-6" aria-hidden="true" />
          </span>
          <p className="mt-3 font-display text-sm font-bold text-navy-900">{fileName}</p>
          <button
            type="button"
            onClick={() => handleDownload(matrix)}
            className="mt-4 inline-flex items-center gap-2 rounded-full bg-navy-900 px-5 py-2 text-xs font-bold text-white hover:bg-gold-500 hover:text-navy-950"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Download Document
          </button>
        </div>
      </div>
    );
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

      {/* Multiple Structured Escalation Matrices (Tabs on Desktop, Accordion on Mobile) */}
      <section
        id="escalation-matrices"
        className="scroll-mt-24 border-b border-slate-200/80 bg-[#FAF9F5] py-14 antialiased lg:py-20"
      >
        <div className="mx-auto max-w-6xl px-6 lg:px-10">
          <div className="max-w-2xl">
            <div className="mb-3 inline-flex items-center gap-3">
              <span className="h-[2px] w-9 bg-gold-500" aria-hidden="true" />
              <span className="text-xs font-bold uppercase tracking-[0.22em] text-gold-700">
                Escalation Contacts
              </span>
            </div>
            <h2 className="font-display text-3xl font-extrabold tracking-tight text-navy-900 sm:text-4xl">
              Escalation Matrices
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[#4C627A] sm:text-base">
              Select a department to view escalation levels, response timelines, and direct
              contact details.
            </p>
          </div>

          {matricesLoading && (
            <div className="mt-10 h-64 animate-pulse rounded-3xl border border-slate-200 bg-white shadow-sm" />
          )}

          {!matricesLoading && matrices.length === 0 && (
            <div className="mt-10 rounded-3xl border border-slate-200 bg-white p-10 text-center shadow-sm">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-gold-500/35 bg-gold-500/12 text-gold-700">
                <Layers className="h-7 w-7" aria-hidden="true" />
              </span>
              <h3 className="mt-5 font-display text-xl font-bold text-navy-900">
                No Escalation Matrices Added Yet
              </h3>
              <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-[#4C627A]">
                Department escalation contacts have not been published yet. For immediate
                assistance, please reach out to our office directly.
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3 text-sm">
                <a
                  href={buildTelHref(settings.phone)}
                  className="inline-flex items-center gap-2 rounded-full bg-navy-900 px-5 py-2.5 font-numeric font-semibold text-white hover:bg-gold-500 hover:text-navy-950"
                >
                  <Phone className="h-4 w-4" aria-hidden="true" />
                  {settings.phone}
                </a>
                <a
                  href={buildMailtoHref(settings.email, 'Eagle Groups — Escalation Assistance')}
                  className="inline-flex items-center gap-2 rounded-full border border-navy-900/20 bg-white px-5 py-2.5 font-semibold text-navy-900 hover:border-gold-500"
                >
                  <Mail className="h-4 w-4 text-gold-700" aria-hidden="true" />
                  {settings.email}
                </a>
              </div>
            </div>
          )}

          {!matricesLoading && matrices.length > 0 && (
            <>
              {/* DESKTOP / TABLET: Tabs + Table */}
              <div className="mt-10 hidden md:block">
                <div
                  role="tablist"
                  aria-label="Escalation matrix departments"
                  className="flex flex-wrap gap-2.5"
                >
                  {matrices.map((matrix) => {
                    const isActive = activeMatrix?.id === matrix.id;
                    return (
                      <button
                        key={matrix.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => setActiveMatrixId(matrix.id)}
                        className={`rounded-full px-5 py-2.5 font-display text-sm font-bold transition-all ${
                          isActive
                            ? 'bg-navy-900 text-gold-300 shadow-md ring-2 ring-gold-500/60'
                            : 'border border-slate-300 bg-white text-navy-900 hover:border-gold-500 hover:bg-gold-500/10'
                        }`}
                      >
                        {matrix.title}
                      </button>
                    );
                  })}
                </div>

                {activeMatrix && (
                  <div
                    role="tabpanel"
                    className="mt-6 overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-[0_20px_50px_-24px_rgba(16,30,53,0.14)]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-slate-50/75 px-7 py-5">
                      <div>
                        <h3 className="font-display text-xl font-bold text-navy-900">
                          {activeMatrix.title}
                        </h3>
                        {activeMatrix.description && (
                          <p className="mt-1 text-sm text-[#4C627A]">{activeMatrix.description}</p>
                        )}
                      </div>
                      {activeMatrix.public_url && (
                        <div className="flex flex-wrap items-center gap-2">
                          {getKind(activeMatrix) === 'pdf' && (
                            <button
                              type="button"
                              onClick={(e) => {
                                triggerRef.current = e.currentTarget;
                                setViewerDoc(activeMatrix);
                              }}
                              className="inline-flex items-center gap-1.5 rounded-full border border-navy-900/20 bg-white px-4 py-2 text-xs font-bold text-navy-900 hover:border-gold-500 hover:bg-gold-500/10"
                            >
                              <Eye className="h-3.5 w-3.5 text-gold-700" aria-hidden="true" />
                              Full-Screen Viewer
                            </button>
                          )}
                          <a
                            href={activeMatrix.public_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-full border border-navy-900/20 bg-white px-4 py-2 text-xs font-bold text-navy-900 hover:border-gold-500 hover:bg-gold-500/10"
                          >
                            <ExternalLink className="h-3.5 w-3.5 text-gold-700" aria-hidden="true" />
                            Open File
                          </a>
                          <button
                            type="button"
                            onClick={() => handleDownload(activeMatrix)}
                            className="inline-flex items-center gap-1.5 rounded-full bg-navy-900 px-4 py-2 text-xs font-bold text-white hover:bg-gold-500 hover:text-navy-950"
                          >
                            <Download className="h-3.5 w-3.5" aria-hidden="true" />
                            Download
                          </button>
                        </div>
                      )}
                    </div>

                    {activeLevels.length > 0 && (
                      <div className="overflow-x-auto">
                        <table className="w-full min-w-[740px] text-left text-sm">
                          <thead className="bg-navy-900 text-xs uppercase tracking-[0.12em] text-gold-300">
                            <tr>
                              <th className="px-6 py-4 font-bold">Level</th>
                              <th className="px-6 py-4 font-bold">Name</th>
                              <th className="px-6 py-4 font-bold">Designation</th>
                              <th className="px-6 py-4 font-bold">Phone</th>
                              <th className="px-6 py-4 font-bold">Email</th>
                              <th className="px-6 py-4 font-bold">Response Time</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200/80">
                            {activeLevels.map((lvl) => (
                              <tr key={lvl.id} className="transition-colors hover:bg-[#FAF9F5]">
                                <td className="px-6 py-4">
                                  <span className="inline-flex items-center rounded-full border border-gold-500/45 bg-gold-500/12 px-3 py-1 font-numeric text-xs font-bold text-navy-900">
                                    Level {lvl.level_number}
                                  </span>
                                </td>
                                <td className="px-6 py-4 font-display font-bold text-navy-900">
                                  {lvl.contact_name}
                                </td>
                                <td className="px-6 py-4 text-slate-600">
                                  {lvl.designation || '—'}
                                </td>
                                <td className="px-6 py-4">
                                  {lvl.phone ? (
                                    <a
                                      href={buildTelHref(lvl.phone)}
                                      className="inline-flex items-center gap-1.5 whitespace-nowrap font-numeric font-semibold text-navy-900 transition-colors hover:text-gold-700"
                                    >
                                      <Phone className="h-3.5 w-3.5 text-gold-700" aria-hidden="true" />
                                      {lvl.phone}
                                    </a>
                                  ) : (
                                    <span className="text-slate-400">—</span>
                                  )}
                                </td>
                                <td className="px-6 py-4">
                                  {lvl.email ? (
                                    <a
                                      href={buildMailtoHref(
                                        lvl.email,
                                        `Eagle Groups — ${activeMatrix.title} Escalation (Level ${lvl.level_number})`
                                      )}
                                      className="inline-flex items-center gap-1.5 font-medium text-navy-900 transition-colors hover:text-gold-700"
                                    >
                                      <Mail className="h-3.5 w-3.5 shrink-0 text-gold-700" aria-hidden="true" />
                                      <span className="break-all">{lvl.email}</span>
                                    </a>
                                  ) : (
                                    <span className="text-slate-400">—</span>
                                  )}
                                </td>
                                <td className="px-6 py-4">
                                  {lvl.response_time ? (
                                    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-slate-700">
                                      <Clock className="h-3.5 w-3.5 text-gold-700" aria-hidden="true" />
                                      {lvl.response_time}
                                    </span>
                                  ) : (
                                    <span className="text-slate-400">—</span>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}

                    {activeMatrix.public_url && (
                      <div className={activeLevels.length > 0 ? 'border-t border-slate-200' : ''}>
                        {renderMatrixAttachment(activeMatrix)}
                      </div>
                    )}

                    {activeLevels.length === 0 && !activeMatrix.public_url && (
                      <p className="px-7 py-10 text-center text-sm text-slate-500">
                        No escalation levels or document have been added to {activeMatrix.title} yet.
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* MOBILE: Accordion + Level Cards */}
              <div className="mt-8 space-y-3 md:hidden">
                {matrices.map((matrix) => {
                  const isOpen = openAccordionId === matrix.id;
                  const levels = levelsByMatrix[matrix.id] || [];
                  return (
                    <div
                      key={matrix.id}
                      className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
                    >
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenAccordionId((prev) => (prev === matrix.id ? '' : matrix.id))}
                        className={`flex w-full items-center justify-between gap-3 px-5 py-4 text-left transition-colors ${
                          isOpen ? 'bg-navy-900 text-white' : 'bg-white text-navy-900'
                        }`}
                      >
                        <div className="min-w-0">
                          <span className="block font-display text-base font-bold">
                            {matrix.title}
                          </span>
                          {matrix.description && (
                            <span
                              className={`mt-0.5 block text-xs ${
                                isOpen ? 'text-slate-200' : 'text-slate-500'
                              }`}
                            >
                              {matrix.description}
                            </span>
                          )}
                        </div>
                        <ChevronDown
                          className={`h-5 w-5 shrink-0 text-gold-400 transition-transform duration-200 ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                          aria-hidden="true"
                        />
                      </button>

                      {isOpen && (
                        <div className="space-y-3 bg-[#FAF9F5] p-4">
                          {matrix.public_url && (
                            <div className="space-y-2.5">
                              <div className="flex flex-wrap gap-2">
                                {getKind(matrix) === 'pdf' && (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      triggerRef.current = e.currentTarget;
                                      setViewerDoc(matrix);
                                    }}
                                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-navy-900/20 bg-white px-3 py-2 text-xs font-bold text-navy-900 hover:border-gold-500"
                                  >
                                    <Eye className="h-3.5 w-3.5 text-gold-700" aria-hidden="true" />
                                    Full Screen
                                  </button>
                                )}
                                <a
                                  href={matrix.public_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-navy-900/20 bg-white px-3 py-2 text-xs font-bold text-navy-900 hover:border-gold-500"
                                >
                                  <ExternalLink className="h-3.5 w-3.5 text-gold-700" aria-hidden="true" />
                                  Open File
                                </a>
                                <button
                                  type="button"
                                  onClick={() => handleDownload(matrix)}
                                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-navy-900 px-3 py-2 text-xs font-bold text-white hover:bg-gold-500 hover:text-navy-950"
                                >
                                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                                  Download
                                </button>
                              </div>
                              {renderMatrixAttachment(matrix, { compact: true })}
                            </div>
                          )}
                          {levels.length === 0 && !matrix.public_url ? (
                            <p className="py-4 text-center text-xs text-slate-500">
                              No levels or document added yet.
                            </p>
                          ) : levels.length === 0 ? null : (
                            levels.map((lvl) => (
                              <article
                                key={lvl.id}
                                className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="inline-flex items-center rounded-full border border-gold-500/45 bg-gold-500/12 px-2.5 py-0.5 font-numeric text-[11px] font-bold text-navy-900">
                                    Level {lvl.level_number}
                                  </span>
                                  {lvl.response_time && (
                                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600">
                                      <Clock className="h-3 w-3 text-gold-700" aria-hidden="true" />
                                      {lvl.response_time}
                                    </span>
                                  )}
                                </div>

                                <div className="mt-3 flex items-start gap-2.5">
                                  <User className="mt-0.5 h-4 w-4 shrink-0 text-gold-700" aria-hidden="true" />
                                  <div>
                                    <p className="font-display text-sm font-bold text-navy-900">
                                      {lvl.contact_name}
                                    </p>
                                    {lvl.designation && (
                                      <p className="text-xs text-slate-600">{lvl.designation}</p>
                                    )}
                                  </div>
                                </div>

                                <div className="mt-3 space-y-2 border-t border-slate-100 pt-3 text-xs">
                                  {lvl.phone && (
                                    <a
                                      href={buildTelHref(lvl.phone)}
                                      className="flex items-center gap-2 font-numeric font-semibold text-navy-900 hover:text-gold-700"
                                    >
                                      <Phone className="h-3.5 w-3.5 text-gold-700" aria-hidden="true" />
                                      {lvl.phone}
                                    </a>
                                  )}
                                  {lvl.email && (
                                    <a
                                      href={buildMailtoHref(
                                        lvl.email,
                                        `Eagle Groups — ${matrix.title} Escalation (Level ${lvl.level_number})`
                                      )}
                                      className="flex items-center gap-2 font-medium text-navy-900 hover:text-gold-700"
                                    >
                                      <Mail className="h-3.5 w-3.5 shrink-0 text-gold-700" aria-hidden="true" />
                                      <span className="break-all">{lvl.email}</span>
                                    </a>
                                  )}
                                </div>
                              </article>
                            ))
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </section>

      {/* Existing Document Display (preserved intact alongside structured matrices) */}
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
