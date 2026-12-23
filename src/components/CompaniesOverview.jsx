import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Building2, Cpu, Package } from 'lucide-react';
import { siteContent } from '../data/siteContent';
import { useSiteData } from '../context/SiteDataContext';

const iconMap = {
  package: Package,
  building: Building2,
  cpu: Cpu,
};

/**
 * Premium "Three Specialized Companies. One Trusted Group." showcase.
 * - Large rounded 16:10 corporate photographs with subtle dark overlay & hover zoom
 * - Staggered scroll-triggered entrance honoring prefers-reduced-motion
 * - Full-card clickable navigation:
 *     01 Eagle Enterprises -> /eagle-enterprises ("View Services")
 *     02 Eagle Global Facility Solution Pvt. Ltd. -> https://eagle-fms.com/ ("View Official Website")
 *     03 Eagle Vision Tech -> https://eaglevisiontech.in/ ("View Official Website")
 * - Responsive: 3 columns desktop (lg), 2 columns tablet (md), 1 column mobile
 */
export function CompaniesOverview() {
  const { companiesSection } = siteContent;
  const { companies } = useSiteData();
  const shouldReduceMotion = useReducedMotion();

  const headerMotion = (delay = 0, y = 14) =>
    shouldReduceMotion
      ? {}
      : {
          initial: { opacity: 0, y },
          whileInView: { opacity: 1, y: 0 },
          viewport: { once: true, amount: 'some' },
          transition: { duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] },
        };

  return (
    <section
      id="companies"
      className="relative overflow-hidden border-b border-line-subtle bg-surface-muted py-20 lg:py-28"
    >
      {/* Subtle ambient decorative glow */}
      <div
        className="pointer-events-none absolute -top-32 right-0 h-80 w-80 rounded-full opacity-40 blur-3xl"
        style={{
          background:
            'radial-gradient(circle, rgba(200,162,74,0.18) 0%, rgba(245,247,250,0) 70%)',
        }}
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-6 lg:px-10">
        {/* Heading Block */}
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <motion.div
              {...headerMotion(0, 8)}
              className="mb-3.5 inline-flex items-center gap-3"
            >
              <span className="h-[2px] w-9 bg-gold-500" aria-hidden="true" />
              <span className="text-xs font-semibold uppercase tracking-[0.22em] text-gold-600">
                {companiesSection.eyebrow}
              </span>
            </motion.div>

            <motion.h2
              {...headerMotion(0.08, 12)}
              className="font-display text-3xl font-bold leading-[1.14] tracking-tight text-navy-900 sm:text-4xl lg:text-[2.65rem]"
            >
              {companiesSection.title}
            </motion.h2>
          </div>

          <motion.p
            {...headerMotion(0.16, 18)}
            className="max-w-md text-sm leading-relaxed text-ink-secondary sm:text-base"
          >
            {companiesSection.subtitle}
          </motion.p>
        </div>

        {/* Company Cards Grid: 1 col mobile, 2 cols tablet, 3 cols desktop */}
        <div className="mt-12 grid grid-cols-1 gap-7 md:grid-cols-2 lg:mt-14 lg:grid-cols-3 lg:gap-8">
          {companies.map((company, idx) => {
            const Icon = iconMap[company.icon] || Package;
            const isExternal = Boolean(company.externalUrl);
            const actionLabel = isExternal
              ? companiesSection.viewWebsiteLabel
              : companiesSection.viewServicesLabel;

            const cardClass =
              'group relative flex h-full cursor-pointer flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm shadow-navy-900/5 transition-all duration-300 ease-out hover:-translate-y-2 hover:border-gold-500 hover:shadow-2xl hover:shadow-navy-900/12 focus-visible:-translate-y-2 focus-visible:border-gold-500 focus-visible:shadow-2xl focus-visible:shadow-navy-900/12 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500';

            const innerContent = (
              <>
                {/* Top Photo Frame (16:10 consistent ratio) */}
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-navy-900">
                  {company.cardImage && (
                    <img
                      src={company.cardImage}
                      alt={company.cardImageAlt || company.name}
                      loading="lazy"
                      className={`h-full w-full object-cover object-center ${
                        shouldReduceMotion
                          ? ''
                          : 'transition-transform duration-500 ease-out group-hover:scale-105 group-focus-visible:scale-105'
                      }`}
                    />
                  )}

                  {/* Subtle dark gradient overlay for visual polish & crisp badge contrast */}
                  <div
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-navy-950/75 via-navy-900/15 to-transparent"
                    aria-hidden="true"
                  />

                  {/* Index pill (top-right) */}
                  <span className="absolute right-4 top-4 rounded-full border border-white/25 bg-navy-950/75 px-3 py-1 font-display text-xs font-bold tracking-widest text-gold-300 backdrop-blur-sm">
                    {company.index}
                  </span>

                  {/* Floating icon badge (bottom-left) */}
                  <span className="absolute bottom-4 left-4 flex h-11 w-11 items-center justify-center rounded-xl border border-gold-400/35 bg-navy-900/90 text-gold-400 shadow-lg backdrop-blur-sm transition-colors duration-300 group-hover:border-gold-500 group-hover:bg-gold-500 group-hover:text-navy-950 group-focus-visible:bg-gold-500 group-focus-visible:text-navy-950">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                </div>

                {/* Animated Gold Accent Line */}
                <span
                  className="h-[3px] w-full origin-left scale-x-0 bg-gradient-to-r from-navy-900 via-gold-500 to-gold-400 transition-transform duration-300 ease-out group-hover:scale-x-100 group-focus-visible:scale-x-100"
                  aria-hidden="true"
                />

                {/* Card Body */}
                <div className="flex flex-1 flex-col p-6 sm:p-7">
                  <p className="text-[0.7rem] font-semibold uppercase tracking-[0.18em] text-gold-600">
                    {company.heroTagline}
                  </p>

                  <h3 className="mt-2 font-display text-xl font-bold leading-snug tracking-tight text-navy-900 text-balance lg:text-[1.3rem]">
                    {company.name.endsWith('Pvt. Ltd.') ? (
                      <>
                        {company.name.slice(0, -'Pvt. Ltd.'.length)}
                        <span className="whitespace-nowrap">Pvt. Ltd.</span>
                      </>
                    ) : (
                      company.name
                    )}
                  </h3>

                  <p className="mt-3 flex-1 text-sm leading-relaxed text-ink-secondary sm:text-[0.95rem]">
                    {company.oneLineDescription}
                  </p>

                  <div className="mt-6 pt-1">
                    <span className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-navy-900 px-5 py-3 text-sm font-semibold text-white transition-all duration-200 group-hover:bg-gold-500 group-hover:text-navy-950 group-focus-visible:bg-gold-500 group-focus-visible:text-navy-950 sm:w-auto">
                      {actionLabel}
                      <ArrowRight
                        className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1.5 group-focus-visible:translate-x-1.5"
                        aria-hidden="true"
                      />
                    </span>
                  </div>
                </div>
              </>
            );

            return (
              <motion.div
                key={company.slug}
                {...(shouldReduceMotion
                  ? {}
                  : {
                      initial: { opacity: 0, y: 24 },
                      whileInView: { opacity: 1, y: 0 },
                      viewport: { once: true, amount: 'some' },
                      transition: {
                        duration: 0.58,
                        delay: idx * 0.1,
                        ease: [0.22, 1, 0.36, 1],
                      },
                    })}
                className="h-full"
              >
                {isExternal ? (
                  <a
                    href={company.externalUrl}
                    aria-label={`${company.name} — ${actionLabel}`}
                    className={cardClass}
                  >
                    {innerContent}
                  </a>
                ) : (
                  <Link
                    to={company.route}
                    aria-label={`${company.name} — ${actionLabel}`}
                    className={cardClass}
                  >
                    {innerContent}
                  </Link>
                )}
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
