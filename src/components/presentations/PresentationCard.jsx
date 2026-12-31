import { Calendar, Clock, Download, Eye, FileText, Presentation } from 'lucide-react';
import { formatDisplayDate } from '../../lib/uploadLimits';

export function PresentationCard({
  presentation,
  onPreview,
  onDownload,
  onDownloadPdf,
  busyAction,
}) {
  const isAvailable = Boolean(presentation.isAvailable && presentation.public_url);
  const isPlaceholder = String(presentation.id || '').startsWith('placeholder-');
  const format = (presentation.file_format || 'PPTX').toUpperCase();
  const isPdfPrimary = format === 'PDF';
  const isPptPrimary = format === 'PPT' || format === 'PPTX';
  const hasSeparatePdf = Boolean(presentation.preview_pdf_url) && !isPdfPrimary;
  const hasPdf = isAvailable && (isPdfPrimary || Boolean(presentation.preview_pdf_url));
  const hasPpt = isAvailable && isPptPrimary;
  const isPreviewBusy = busyAction === `${presentation.id}:preview`;
  const isDownloadBusy = busyAction === `${presentation.id}:download`;
  const isPdfDownloadBusy = busyAction === `${presentation.id}:download-pdf`;

  return (
    <article className="pres-card group flex h-full flex-col overflow-hidden rounded-2xl border border-[#e3dccb] bg-white shadow-[0_10px_30px_-20px_rgba(16,30,53,0.18)]">
      {/* Animated gold top accent edge */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-20 h-[3px] origin-left scale-x-0 bg-gradient-to-r from-[#9f7c28] via-[#e7ce88] to-[#c5a34a] transition-transform duration-500 ease-out group-hover:scale-x-100"
      />

      {/* Clean Cover Preview — zero overlapping text or stickers over uploaded PPT/PDF slides */}
      <div
        className={`relative aspect-[16/10] w-full overflow-hidden border-b border-[#ece7d9] ${
          isPlaceholder ? 'bg-navy-900' : 'bg-[#F3F0E8] p-2.5'
        }`}
      >
        <img
          src={
            presentation.cover_image_url ||
            '/downloads/thumbnails/business-presentation-placeholder.svg'
          }
          alt={`${presentation.title} cover image`}
          loading="lazy"
          style={
            isPlaceholder && presentation.cover_position
              ? { objectPosition: presentation.cover_position }
              : undefined
          }
          className={`h-full w-full transition-transform duration-500 ease-out group-hover:scale-[1.03] ${
            isPlaceholder
              ? 'object-cover'
              : 'rounded-lg bg-white object-contain shadow-[0_4px_14px_-6px_rgba(16,30,53,0.18)] ring-1 ring-[#e2dac8]'
          }`}
        />
      </div>

      {/* Dedicated Company & Format Header Bar (never covers thumbnail content) */}
      <div className="flex items-center justify-between gap-2.5 border-b border-[#efe9da] bg-[#FCFBF7] px-5 py-2.5">
        <div className="flex min-w-0 items-center gap-2">
          {presentation.company_logo_url && (
            <span className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#e3dccb] bg-white p-0.5">
              <img
                src={presentation.company_logo_url}
                alt={`${presentation.company_name} logo`}
                className="h-full w-full object-contain"
              />
            </span>
          )}
          <span
            title={presentation.company_name}
            className="truncate text-[0.68rem] font-bold uppercase tracking-[0.11em] text-navy-900"
          >
            {presentation.company_name}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {isAvailable ? (
            <>
              {hasPdf && (
                <span className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-red-50 px-2 py-0.5 text-[0.62rem] font-bold uppercase tracking-[0.1em] text-red-700">
                  <FileText className="h-3 w-3" aria-hidden="true" />
                  PDF
                </span>
              )}
              {hasPpt && (
                <span className="inline-flex items-center gap-1 rounded-md border border-gold-500/45 bg-[#F8F1DF] px-2 py-0.5 text-[0.62rem] font-bold uppercase tracking-[0.1em] text-navy-900">
                  <Presentation className="h-3 w-3 text-gold-700" aria-hidden="true" />
                  {format}
                </span>
              )}
            </>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-md border border-[#ded6c3] bg-white px-2 py-0.5 text-[0.62rem] font-bold uppercase tracking-[0.09em] text-[#64748B]">
              <Clock className="h-3 w-3 text-gold-600" aria-hidden="true" />
              Soon
            </span>
          )}
        </div>
      </div>

      {/* Card Body — locked line heights & baselines for razor-straight row alignment */}
      <div className="flex flex-1 flex-col p-5">
        <h3 className="line-clamp-2 min-h-[2.8rem] font-display text-[1.08rem] font-bold leading-snug text-navy-900">
          {presentation.title}
        </h3>

        <p className="mt-2 line-clamp-2 min-h-[2.55rem] text-sm leading-relaxed text-[#52647A]">
          {presentation.description || 'Corporate presentation deck for Eagle Groups.'}
        </p>

        {/* Bottom-pinned metadata & actions — never displays KB / MB file sizes */}
        <div className="mt-auto pt-4">
          <div className="flex min-h-[1.75rem] items-center justify-between gap-2 border-t border-[#efe9da] pt-3 text-xs font-medium text-[#52647A]">
            {isAvailable ? (
              <>
                <span className="inline-flex items-center gap-1.5 truncate">
                  <Calendar className="h-3.5 w-3.5 shrink-0 text-gold-600" aria-hidden="true" />
                  <span className="truncate">
                    Updated {formatDisplayDate(presentation.updated_at || presentation.created_at)}
                  </span>
                </span>
                <span className="inline-flex shrink-0 items-center gap-1.5 text-[0.68rem] font-bold text-emerald-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
                  Available
                </span>
              </>
            ) : (
              <>
                <span className="inline-flex items-center gap-1.5 truncate text-[#64748B]">
                  <Presentation className="h-3.5 w-3.5 shrink-0 text-gold-600" aria-hidden="true" />
                  Upload pending
                </span>
                <span className="inline-flex shrink-0 items-center gap-1.5 text-[0.68rem] font-bold text-[#64748B]">
                  <span className="h-1.5 w-1.5 rounded-full bg-gold-500" aria-hidden="true" />
                  Draft
                </span>
              </>
            )}
          </div>

          {/* Uniform action bar height across all cards */}
          <div className="mt-3.5">
            {isAvailable ? (
              hasSeparatePdf && hasPpt && onDownloadPdf ? (
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={(event) => onPreview(presentation, event.currentTarget)}
                    disabled={Boolean(busyAction)}
                    aria-label={`Preview ${presentation.title}`}
                    className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-navy-900/20 bg-[#FAF9F5] px-2 text-xs font-bold text-navy-900 transition-colors hover:border-gold-500 hover:bg-gold-500/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500 disabled:cursor-not-allowed disabled:opacity-55"
                  >
                    <Eye className="h-3.5 w-3.5 text-gold-700" aria-hidden="true" />
                    {isPreviewBusy ? '…' : 'Preview'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDownloadPdf(presentation)}
                    disabled={Boolean(busyAction)}
                    aria-label={`Download PDF for ${presentation.title}`}
                    className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-navy-900/25 bg-white px-2 text-xs font-bold uppercase tracking-[0.05em] text-navy-900 transition-colors hover:bg-navy-900 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500 disabled:cursor-not-allowed disabled:opacity-55"
                  >
                    <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                    {isPdfDownloadBusy ? '…' : 'PDF'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDownload(presentation)}
                    disabled={Boolean(busyAction)}
                    aria-label={`Download PowerPoint for ${presentation.title}`}
                    className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-navy-900 px-2 text-xs font-bold uppercase tracking-[0.05em] text-gold-300 transition-colors hover:bg-gold-500 hover:text-navy-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500 disabled:cursor-not-allowed disabled:opacity-55"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    {isDownloadBusy ? '…' : format}
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={(event) => onPreview(presentation, event.currentTarget)}
                    disabled={Boolean(busyAction)}
                    aria-label={`Preview ${presentation.title}`}
                    className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-navy-900/20 bg-[#FAF9F5] px-3 text-xs font-bold text-navy-900 transition-colors hover:border-gold-500 hover:bg-gold-500/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500 disabled:cursor-not-allowed disabled:opacity-55"
                  >
                    <Eye className="h-3.5 w-3.5 text-gold-700" aria-hidden="true" />
                    {isPreviewBusy ? 'Loading…' : 'Preview'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDownload(presentation)}
                    disabled={Boolean(busyAction)}
                    aria-label={`Download ${isPdfPrimary ? 'PDF' : 'PowerPoint'} for ${presentation.title}`}
                    className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-navy-900 px-3 text-xs font-bold uppercase tracking-[0.06em] text-gold-300 transition-colors hover:bg-gold-500 hover:text-navy-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500 disabled:cursor-not-allowed disabled:opacity-55"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    {isDownloadBusy ? 'Saving…' : isPdfPrimary ? 'Download PDF' : `Download ${format}`}
                  </button>
                </div>
              )
            ) : (
              <div className="flex h-10 items-center justify-center rounded-xl border border-dashed border-[#d8d0bb] bg-[#FAF9F5] px-3 text-xs font-medium text-[#64748B]">
                File not uploaded yet
              </div>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
