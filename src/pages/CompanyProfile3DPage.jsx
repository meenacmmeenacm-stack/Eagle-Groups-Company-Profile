import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Download,
  Loader2,
  Maximize2,
  Minimize2,
  X,
} from 'lucide-react';
import { PageMeta } from '../components/PageMeta';
import { PageTransition } from '../components/PageTransition';
import { CompanyProfile3DHero } from '../components/CompanyProfile3DHero';
import { supabase } from '../lib/supabase';
import { formatFileSize } from '../lib/uploadLimits';
import './CompanyProfile3DPage.css';

const PROFILE_3D_SLUG = '3d-company-profile';
const DEFAULT_HTML_URL = '/downloads/Eagle-Groups-3D-Company-Profile.html';
const DOWNLOAD_FILENAME = 'Eagle-Groups-3D-Company-Profile.html';

function looksLikeValidHtmlPresentation(text = '') {
  const trimmed = text.trim();
  if (trimmed.length < 500) return false;
  if (/id="root"|src="\/src\/main\.jsx"/i.test(trimmed)) return false; // Never serve SPA shell
  return /<html|<body|<style|<script/i.test(trimmed);
}

export function CompanyProfile3DPage() {
  const [record, setRecord] = useState(null);
  const [sourceUrl, setSourceUrl] = useState(DEFAULT_HTML_URL);
  const [htmlContent, setHtmlContent] = useState('');
  const [fileBytes, setFileBytes] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [viewerOpen, setViewerOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [downloadPct, setDownloadPct] = useState(0);
  const [statusMsg, setStatusMsg] = useState(null); // { type: 'success' | 'error', text }

  const viewerRef = useRef(null);

  useEffect(() => {
    let active = true;

    const loadPresentation = async () => {
      setLoading(true);
      setLoadError('');

      let activeUrl = DEFAULT_HTML_URL;
      let dbRow = null;

      // 1. Prefer the latest published 3D Company Profile uploaded via /admin
      if (supabase) {
        try {
          const { data, error } = await supabase
            .from('brochures')
            .select('id, title, public_url, original_file_name, file_size_bytes, updated_at')
            .eq('company_slug', PROFILE_3D_SLUG)
            .eq('is_published', true)
            .order('updated_at', { ascending: false })
            .limit(1)
            .maybeSingle();

          if (!error && data?.public_url) {
            dbRow = data;
            activeUrl = data.public_url;
          }
        } catch {
          // Fall back to bundled self-contained presentation below
        }
      }

      if (!active) return;
      setRecord(dbRow);
      setSourceUrl(activeUrl);

      // 2. Fetch HTML content & validate it is not empty or an SPA error page
      try {
        const resp = await fetch(activeUrl, { cache: 'no-store' });
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const text = await resp.text();
        if (!looksLikeValidHtmlPresentation(text)) {
          throw new Error('The loaded file does not appear to be a valid 3D HTML presentation.');
        }
        if (!active) return;
        setHtmlContent(text);
        setFileBytes(dbRow?.file_size_bytes || new Blob([text]).size);
      } catch (err) {
        if (!active) return;
        // If remote Supabase URL failed, retry the bundled copy once
        if (activeUrl !== DEFAULT_HTML_URL) {
          try {
            const fallbackResp = await fetch(DEFAULT_HTML_URL, { cache: 'no-store' });
            const fallbackText = fallbackResp.ok ? await fallbackResp.text() : '';
            if (looksLikeValidHtmlPresentation(fallbackText)) {
              setRecord(null);
              setSourceUrl(DEFAULT_HTML_URL);
              setHtmlContent(fallbackText);
              setFileBytes(new Blob([fallbackText]).size);
              return;
            }
          } catch {
            // Fall through to error message
          }
        }
        setLoadError(
          err?.message || 'Unable to load the 3D Company Profile right now. Please try again shortly.'
        );
      } finally {
        if (active) setLoading(false);
      }
    };

    loadPresentation();
    return () => {
      active = false;
    };
  }, []);

  // Close full-screen viewer with Escape key & lock body scroll while open
  useEffect(() => {
    if (!viewerOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !document.fullscreenElement) {
        setViewerOpen(false);
      }
    };
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));

    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('fullscreenchange', onFsChange);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('fullscreenchange', onFsChange);
    };
  }, [viewerOpen]);

  const handleToggleFullscreen = async () => {
    const el = viewerRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      await document.exitFullscreen().catch(() => {});
    } else if (el.requestFullscreen) {
      await el.requestFullscreen().catch(() => {});
    }
  };

  const handleDownload = async () => {
    if (downloading) return;
    setDownloading(true);
    setDownloadPct(0);
    setStatusMsg(null);

    try {
      const resp = await fetch(sourceUrl, { cache: 'no-store' });
      if (!resp.ok) throw new Error(`Download failed (HTTP ${resp.status}).`);

      const total = Number(resp.headers.get('Content-Length')) || fileBytes || 0;
      let blob;

      if (resp.body && typeof resp.body.getReader === 'function') {
        const reader = resp.body.getReader();
        const chunks = [];
        let received = 0;

        // eslint-disable-next-line no-constant-condition
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          chunks.push(value);
          received += value.byteLength;
          if (total > 0) {
            setDownloadPct(Math.min(99, Math.round((received / total) * 100)));
          }
        }
        blob = new Blob(chunks, { type: 'text/html;charset=utf-8' });
      } else {
        blob = await resp.blob();
      }

      if (!blob || blob.size === 0) {
        throw new Error('Downloaded file was empty. Please try again.');
      }

      const verifyText = await blob.slice(0, 4096).text();
      if (/id="root"|src="\/src\/main\.jsx"/i.test(verifyText)) {
        throw new Error('Server returned a web page instead of the 3D presentation file.');
      }

      setDownloadPct(100);
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = DOWNLOAD_FILENAME;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1500);

      if (record?.id && supabase) {
        supabase
          .rpc('increment_brochure_download', { target_id: record.id })
          .then(() => {});
      }

      setStatusMsg({
        type: 'success',
        text: `Download complete: “${DOWNLOAD_FILENAME}” (${formatFileSize(blob.size)}). Double-click the file to open it offline in any browser.`,
      });
    } catch (err) {
      setStatusMsg({
        type: 'error',
        text: err?.message || 'Unable to download the 3D Company Profile. Please try again.',
      });
    } finally {
      setDownloading(false);
    }
  };

  const displayTitle = record?.title || 'Eagle Groups — 3D Company Profile';
  const displayFilename = record?.original_file_name || DOWNLOAD_FILENAME;

  return (
    <PageTransition>
      <PageMeta
        title="3D Company Profile — Eagle Groups"
        description="Preview and download the interactive 3D Eagle Groups Company Profile presentation."
      />

      <div className="profile-3d-page overflow-x-clip">
        {/* Redesigned Light-Theme 3D Company Profile Showcase Hero */}
        <CompanyProfile3DHero
          displayTitle={displayTitle}
          downloadFilename={DOWNLOAD_FILENAME}
          fileBytes={fileBytes}
          updatedAt={record?.updated_at}
          loading={loading}
          htmlContent={htmlContent}
          downloading={downloading}
          downloadPct={downloadPct}
          statusMsg={statusMsg}
          onPreview={() => setViewerOpen(true)}
          onDownload={handleDownload}
        />

        {/* Inline Interactive Presentation Stage */}
        <section className="bg-gradient-to-b from-white via-[#f7f9fc] to-[#f4f1ea] py-12 lg:py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#9C7620]">
                  Live Interactive Viewer
                </p>
                <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#162A42] sm:text-3xl">
                  Explore Slide by Slide
                </h2>
              </div>
              <p className="max-w-md text-sm text-[#4C627A]">
                Interact directly inside the canvas below, or open Full Screen for distraction-free
                presenting.
              </p>
            </div>

            {loading && (
              <div className="flex h-[560px] flex-col items-center justify-center rounded-3xl border border-[#D8B45A]/25 bg-white shadow-lg shadow-[#162A42]/5">
                <Loader2 className="h-8 w-8 animate-spin text-[#C39732]" aria-hidden="true" />
                <p className="mt-3 text-sm font-semibold text-[#162A42]">
                  Loading interactive 3D presentation…
                </p>
              </div>
            )}

            {!loading && loadError && (
              <div
                role="alert"
                className="mx-auto max-w-2xl rounded-2xl border border-red-200 bg-red-50 p-8 text-center text-red-800"
              >
                <AlertCircle className="mx-auto h-8 w-8" aria-hidden="true" />
                <p className="mt-3 font-semibold">Unable to load 3D Company Profile</p>
                <p className="mt-1 text-sm">{loadError}</p>
              </div>
            )}

            {!loading && !loadError && htmlContent && (
              <div className="overflow-hidden rounded-3xl border border-[#D8B45A]/30 bg-white shadow-[0_30px_70px_-24px_rgba(22,42,66,0.2)]">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#162A42]/10 bg-gradient-to-r from-[#f8f5ee] via-white to-[#eef4fa] px-5 py-3.5 text-[#162A42]">
                  <span className="truncate text-xs font-bold uppercase tracking-[0.16em] text-[#9C7620]">
                    Interactive 3D View — {displayFilename}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setViewerOpen(true)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#162A42] px-4 py-1.5 text-xs font-bold text-white transition-colors hover:bg-[#D8B45A] hover:text-[#162A42]"
                    >
                      <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Full Screen
                    </button>
                    <button
                      type="button"
                      disabled={downloading}
                      onClick={handleDownload}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#162A42]/20 bg-white px-4 py-1.5 text-xs font-semibold text-[#162A42] transition-colors hover:border-[#D8B45A] hover:text-[#9C7620]"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      Download
                    </button>
                  </div>
                </div>

                <iframe
                  title={displayTitle}
                  srcDoc={htmlContent}
                  sandbox="allow-scripts allow-downloads allow-popups"
                  className="h-[78vh] min-h-[540px] w-full border-0 bg-white"
                />
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Full-Screen Presentation Viewing Overlay */}
      {viewerOpen && htmlContent && (
        <div
          ref={viewerRef}
          role="dialog"
          aria-modal="true"
          aria-label="Eagle Groups 3D Company Profile Full-Screen Viewer"
          className="fixed inset-0 z-[95] flex flex-col bg-navy-950 text-white"
        >
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-navy-900 px-4 py-3 sm:px-6">
            <button
              type="button"
              onClick={() => setViewerOpen(false)}
              className="inline-flex items-center gap-2 rounded-full border border-gold-400/50 bg-white/5 px-4 py-1.5 text-xs font-bold text-gold-300 hover:bg-gold-500 hover:text-navy-950"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back to Website
            </button>

            <span className="hidden truncate font-display text-sm font-bold text-white md:inline">
              {displayTitle}
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleToggleFullscreen}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-3.5 py-1.5 text-xs font-semibold text-white hover:border-gold-400"
              >
                {isFullscreen ? (
                  <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
              </button>

              <button
                type="button"
                disabled={downloading}
                onClick={handleDownload}
                className="inline-flex items-center gap-1.5 rounded-full bg-gold-500 px-3.5 py-1.5 text-xs font-bold text-navy-950 hover:bg-gold-300"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Download
              </button>

              <button
                type="button"
                onClick={() => setViewerOpen(false)}
                aria-label="Close full-screen viewer"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/20 text-white hover:border-gold-400 hover:text-gold-300"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <iframe
            title={`${displayTitle} — Full-Screen Preview`}
            srcDoc={htmlContent}
            sandbox="allow-scripts allow-downloads allow-popups"
            className="w-full flex-1 border-0 bg-white"
          />
        </div>
      )}
    </PageTransition>
  );
}
