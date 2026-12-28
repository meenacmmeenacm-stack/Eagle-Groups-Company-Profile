import { motion, useReducedMotion } from 'framer-motion';
import { Building2, Download, Eye, FileText } from 'lucide-react';

export function ResourceCard({ resource, onPreview, onDownload, busyAction, featured = false }) {
  const shouldReduceMotion = useReducedMotion();
  const isPreviewBusy = busyAction === `${resource.id}:preview`;
  const isDownloadBusy = busyAction === `${resource.id}:download`;

  return (
    <motion.article
      whileHover={shouldReduceMotion ? undefined : { y: -8, rotateX: 1.5, rotateY: -1.5 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className={`group cinematic-card-shine flex h-full flex-col overflow-hidden rounded-[1.75rem] border bg-white shadow-[0_24px_55px_-28px_rgba(16,30,53,0.45)] transition-shadow duration-300 hover:shadow-[0_34px_70px_-28px_rgba(16,30,53,0.55)] ${
        featured ? 'border-gold-500/70 ring-1 ring-gold-500/30' : 'border-line-subtle hover:border-gold-500/60'
      }`}
      style={{ transformPerspective: 1000 }}
    >
      <div className={`relative overflow-hidden bg-navy-900 ${featured ? 'aspect-[16/9]' : 'aspect-[3/2]'}`}>
        <img
          src={resource.thumbnail}
          alt={resource.thumbnailAlt}
          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-navy-950/75 via-transparent to-transparent" aria-hidden="true" />
        {!resource.isAvailable && (
          <span className="absolute left-4 top-4 rounded-full border border-gold-400/50 bg-navy-950/85 px-3 py-1.5 text-[0.68rem] font-bold uppercase tracking-[0.14em] text-gold-300 backdrop-blur">
            Coming Soon
          </span>
        )}
        {featured && (
          <span className="absolute right-4 top-4 rounded-full bg-gold-500 px-3 py-1.5 text-[0.68rem] font-black uppercase tracking-[0.14em] text-navy-950 shadow-lg">
            Featured
          </span>
        )}
        <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-3 text-white">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-3 py-1.5 text-xs font-bold backdrop-blur">
            <FileText className="h-3.5 w-3.5 text-gold-300" aria-hidden="true" /> {resource.fileType}
          </span>
          <span className="rounded-full bg-navy-950/70 px-3 py-1.5 text-xs font-semibold backdrop-blur">{resource.fileSize}</span>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-6 sm:p-7">
        {resource.companyLabel && (
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-gold-700">
            <Building2 className="h-4 w-4" aria-hidden="true" /> {resource.companyLabel}
          </p>
        )}
        <h3 className={`mt-3 font-display font-bold leading-snug text-navy-900 ${featured ? 'text-2xl sm:text-3xl' : 'text-xl'}`}>
          {resource.title.replace('[Placeholder] ', '')}
        </h3>
        <p className="mt-3 flex-1 text-sm leading-relaxed text-ink-secondary">
          {resource.description.replace('[Placeholder description — ', '').replace(']', '')}
        </p>
        {typeof resource.downloadCount === 'number' && resource.isAvailable && (
          <p className="mt-4 text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">
            {resource.downloadCount} downloads
          </p>
        )}

        <div className="mt-6 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={(event) => onPreview(resource, event.currentTarget)}
            disabled={Boolean(busyAction)}
            className="inline-flex items-center justify-center gap-2 rounded-full border border-navy-900 px-4 py-3 text-sm font-bold text-navy-900 transition-all hover:-translate-y-0.5 hover:border-gold-500 hover:bg-gold-500/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500 disabled:cursor-wait disabled:opacity-60"
            aria-label={`Preview ${resource.title} as PDF`}
          >
            <Eye className="h-4 w-4" aria-hidden="true" /> {isPreviewBusy ? 'Checking…' : 'Preview'}
          </button>
          <button
            type="button"
            onClick={() => onDownload(resource)}
            disabled={Boolean(busyAction)}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-navy-900 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-navy-900/20 transition-all hover:-translate-y-0.5 hover:bg-gold-500 hover:text-navy-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500 disabled:cursor-wait disabled:opacity-60"
            aria-label={`Download ${resource.title}`}
          >
            <Download className="h-4 w-4" aria-hidden="true" /> {isDownloadBusy ? 'Checking…' : 'Download'}
          </button>
        </div>
      </div>
    </motion.article>
  );
}
