import { Download, Eye, FileText } from 'lucide-react';

export function ResourceCard({ resource, onPreview, onDownload, busyAction }) {
  const isPreviewBusy = busyAction === `${resource.id}:preview`;
  const isDownloadBusy = busyAction === `${resource.id}:download`;

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-3xl border border-line-subtle bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-gold-500/60 hover:shadow-xl">
      <div className="relative aspect-[3/2] overflow-hidden bg-navy-900">
        <img
          src={resource.thumbnail}
          alt={resource.thumbnailAlt}
          className="h-full w-full object-cover"
          loading="lazy"
        />
        {!resource.isAvailable && (
          <span className="absolute left-4 top-4 rounded-full border border-gold-400/50 bg-navy-950/85 px-3 py-1.5 text-[0.68rem] font-bold uppercase tracking-[0.14em] text-gold-300 backdrop-blur">
            Placeholder
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-6">
        <div className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-[0.12em]">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-navy-900 px-3 py-1.5 text-gold-300">
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            {resource.fileType}
          </span>
          <span className="rounded-full bg-surface-muted px-3 py-1.5 text-ink-secondary">
            {resource.fileSize}
          </span>
        </div>

        <h3 className="mt-4 font-display text-xl font-bold leading-snug text-navy-900">
          {resource.title}
        </h3>
        <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-secondary">
          {resource.description}
        </p>

        <div className="mt-6 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={(event) => onPreview(resource, event.currentTarget)}
            disabled={Boolean(busyAction)}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-navy-900 px-4 py-3 text-sm font-bold text-navy-900 transition-colors hover:border-gold-500 hover:bg-gold-500/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500 disabled:cursor-wait disabled:opacity-60"
            aria-label={`Preview ${resource.title} as PDF`}
          >
            <Eye className="h-4 w-4" aria-hidden="true" />
            {isPreviewBusy ? 'Checking…' : 'Preview'}
          </button>
          <button
            type="button"
            onClick={() => onDownload(resource)}
            disabled={Boolean(busyAction)}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-navy-900 px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-gold-500 hover:text-navy-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500 disabled:cursor-wait disabled:opacity-60"
            aria-label={`Download ${resource.title}`}
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            {isDownloadBusy ? 'Checking…' : 'Download'}
          </button>
        </div>
      </div>
    </article>
  );
}
