import { Calendar, Download, Eye, FileSpreadsheet, FileText, Presentation } from 'lucide-react';
import { formatDisplayDate, formatFileSize } from '../../lib/uploadLimits';

function FormatIcon({ format }) {
  if (format === 'PDF') return <FileText className="h-3.5 w-3.5" aria-hidden="true" />;
  if (format === 'PPT' || format === 'PPTX') {
    return <Presentation className="h-3.5 w-3.5" aria-hidden="true" />;
  }
  return <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />;
}

export function PresentationCard({
  presentation,
  onPreview,
  onDownload,
  busyAction,
}) {
  const isAvailable = Boolean(presentation.isAvailable && presentation.public_url);
  const isPreviewBusy = busyAction === `${presentation.id}:preview`;
  const isDownloadBusy = busyAction === `${presentation.id}:download`;
  const format = presentation.file_format || 'PPTX';

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-3xl border border-line-subtle bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-gold-500/70 hover:shadow-xl">
      {/* Cover image */}
      <div className="relative aspect-[16/9] overflow-hidden bg-navy-900">
        <img
          src={presentation.cover_image_url || '/downloads/thumbnails/business-presentation-placeholder.svg'}
          alt={`${presentation.title} cover image`}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-navy-950/75 via-navy-950/20 to-transparent"
          aria-hidden="true"
        />

        {/* Format badge top-right */}
        <span
          className={`absolute right-4 top-4 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[0.68rem] font-bold uppercase tracking-[0.14em] shadow-sm backdrop-blur ${
            format === 'PDF'
              ? 'bg-red-600/90 text-white'
              : 'bg-gold-500/95 text-navy-950'
          }`}
        >
          <FormatIcon format={format} />
          {format}
        </span>

        {!isAvailable && (
          <span className="absolute left-4 top-4 rounded-full border border-gold-400/60 bg-navy-950/85 px-3 py-1 text-[0.66rem] font-bold uppercase tracking-[0.14em] text-gold-300 backdrop-blur">
            Coming Soon
          </span>
        )}

        {/* Company logo + name over bottom of cover */}
        <div className="absolute inset-x-4 bottom-3.5 flex items-center gap-2.5">
          {presentation.company_logo_url && (
            <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/25 bg-white p-1 shadow-md">
              <img
                src={presentation.company_logo_url}
                alt={`${presentation.company_name} logo`}
                className="h-full w-full object-contain"
              />
            </span>
          )}
          <span className="truncate font-display text-xs font-bold uppercase tracking-[0.1em] text-white drop-shadow">
            {presentation.company_name}
          </span>
        </div>
      </div>

      {/* Card body */}
      <div className="flex flex-1 flex-col p-6">
        <h3 className="font-display text-xl font-bold leading-snug text-navy-900">
          {presentation.title}
        </h3>

        <p className="mt-2.5 flex-1 text-sm leading-relaxed text-ink-secondary">
          {presentation.description}
        </p>

        {/* Metadata row */}
        <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line-subtle pt-4 text-xs font-medium text-ink-secondary">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-muted px-2.5 py-1 text-navy-900">
            <FormatIcon format={format} />
            {isAvailable ? formatFileSize(presentation.file_size_bytes) : 'Pending upload'}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 text-gold-600" aria-hidden="true" />
            {isAvailable
              ? `Updated ${formatDisplayDate(presentation.updated_at || presentation.created_at)}`
              : 'Not uploaded yet'}
          </span>
        </div>

        {/* Actions */}
        <div className="mt-5 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={(event) => onPreview(presentation, event.currentTarget)}
            disabled={!isAvailable || Boolean(busyAction)}
            aria-label={`Preview ${presentation.title}`}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-navy-900 px-4 py-2.5 text-sm font-bold text-navy-900 transition-colors hover:border-gold-500 hover:bg-gold-500/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500 disabled:cursor-not-allowed disabled:border-slate-300 disabled:text-slate-400"
          >
            <Eye className="h-4 w-4" aria-hidden="true" />
            {isPreviewBusy ? 'Loading…' : 'Preview'}
          </button>

          <button
            type="button"
            onClick={() => onDownload(presentation)}
            disabled={!isAvailable || Boolean(busyAction)}
            aria-label={`Download ${presentation.title}`}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-navy-900 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-gold-500 hover:text-navy-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            {isDownloadBusy ? 'Preparing…' : 'Download'}
          </button>
        </div>
      </div>
    </article>
  );
}
