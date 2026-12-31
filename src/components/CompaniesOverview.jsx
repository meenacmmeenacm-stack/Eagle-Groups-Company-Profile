import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useSiteData } from '../context/SiteDataContext';
import { gsap } from '../lib/gsap';

const DEFAULT_LOGOS = {
  'eagle-enterprises': '/eagle-enterprises-logo.jpg',
  'eagle-global-facility-solution': '/eagle-crest.png',
  'eagle-vision-tech': '/eagle-crest.png',
};

const LEGACY_CARD_IMAGE_OVERRIDES = {
  '/images/company-enterprises.svg': '/images/company-enterprises-clean.jpg',
  '/images/company-facility.svg': '/images/company-facility-clean.jpg',
  '/images/company-vision-tech.svg': '/images/company-vision-tech-digital.jpg',
};

// Automatically upgrade legacy seeded Eagle Vision Tech copy that still mentions CCTV/networking
// while still respecting any new custom copy saved from the Admin Panel.
const LEGACY_TAGLINE_OVERRIDES = {
  'security systems, networking & digital tech': 'Digital Solutions, Software & IT Support',
};

const LEGACY_DESCRIPTION_OVERRIDES = {
  'cctv surveillance, networking, it support, software, and modern websites.':
    'Custom software, business websites, cloud solutions, and responsive IT support.',
};

/**
 * Premium "Our Group Companies" showcase on the homepage.
 * - Three cards in one row on desktop, two on tablet, stacked on mobile
 * - Uses actual existing company names, logos, images, descriptions & URLs:
 *     01 Eagle Enterprises -> /eagle-enterprises
 *     02 Eagle Global Facility Solution Pvt. Ltd. -> https://eagle-fms.com/
 *     03 Eagle Vision Tech -> https://eaglevisiontech.in/
 * - GSAP ScrollTrigger staggered entrance honoring prefers-reduced-motion
 */
export function CompaniesOverview() {
  const { companies } = useSiteData();
  const sectionRef = useRef(null);
  const hairlineRef = useRef(null);
  const headerRef = useRef(null);
  const gridRef = useRef(null);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return undefined;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || typeof IntersectionObserver === 'undefined') {
      return undefined;
    }

    let animated = false;
    const observer = new IntersectionObserver(
      (entries) => {
        if (animated || !entries.some((entry) => entry.isIntersecting)) return;
        animated = true;
        observer.disconnect();

        if (hairlineRef.current) {
          gsap.fromTo(
            hairlineRef.current,
            { scaleX: 0, transformOrigin: 'center center' },
            { scaleX: 1, duration: 0.85, ease: 'power3.out', clearProps: 'transform' }
          );
        }
        if (headerRef.current) {
          gsap.fromTo(
            headerRef.current.children,
            { y: 20 },
            { y: 0, duration: 0.65, stagger: 0.08, ease: 'power2.out', clearProps: 'transform' }
          );
        }
        if (gridRef.current) {
          gsap.fromTo(
            gridRef.current.children,
            { y: 28 },
            { y: 0, duration: 0.72, stagger: 0.12, ease: 'power2.out', clearProps: 'transform' }
          );
        }
      },
      { threshold: 0.04, rootMargin: '80px 0px' }
    );
    observer.observe(el);

    return () => observer.disconnect();
  }, []);

  return (
    <section
      id="companies"
      ref={sectionRef}
      className="relative overflow-hidden bg-white py-20 text-navy-900 lg:py-28"
    >
      {/* Subtle top hairline */}
      <div
        ref={hairlineRef}
        className="pointer-events-none absolute inset-x-0 top-0 h-px gold-hairline will-change-transform"
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-6 lg:px-10">
        {/* Heading Block */}
        <div
          ref={headerRef}
          className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between"
        >
          <div className="max-w-2xl">
            <div className="mb-3.5 inline-flex items-center gap-3">
              <span className="h-[2px] w-10 bg-gold-500" aria-hidden="true" />
              <span className="text-xs font-semibold uppercase tracking-[0.24em] text-gold-700">
                One Group · Three Companies
              </span>
            </div>

            <h2 className="font-display text-3xl font-extrabold leading-[1.1] tracking-tight text-navy-900 sm:text-4xl lg:text-[2.9rem]">
              Our Group{' '}
              <span className="font-editorial italic font-semibold tracking-normal text-gold-gradient-dark">
                Companies
              </span>
            </h2>
          </div>

          <p className="max-w-md text-sm leading-relaxed text-slate-600 sm:text-base">
            Three specialized companies united under Eagle Group, each delivering dedicated
            expertise across supplies, facility management, and technology.
          </p>
        </div>

        {/* Three Company Cards Grid */}
        <div
          ref={gridRef}
          className="mt-14 grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3 lg:gap-8"
        >
          {companies.map((company, idx) => {
            const isExternal = Boolean(company.externalUrl);
            const logoSrc =
              company.fullLogoSrc || DEFAULT_LOGOS[company.slug] || '/eagle-crest.png';
            const cardImageSrc =
              LEGACY_CARD_IMAGE_OVERRIDES[company.cardImage] || company.cardImage;
            const cardImagePos =
              company.slug === 'eagle-vision-tech' &&
              LEGACY_CARD_IMAGE_OVERRIDES[company.cardImage]
                ? '40% 35%'
                : company.cardImagePosition || 'center';
            const cardIndex = String(idx + 1).padStart(2, '0');
            const normalizedTagline = (company.heroTagline || '').trim().toLowerCase();
            const normalizedDesc = (company.oneLineDescription || '').trim().toLowerCase();
            const displayTagline =
              LEGACY_TAGLINE_OVERRIDES[normalizedTagline] || company.heroTagline;
            const displayDescription =
              LEGACY_DESCRIPTION_OVERRIDES[normalizedDesc] || company.oneLineDescription;

            const cardClass =
              'group relative flex h-full cursor-pointer flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-300 ease-out hover:-translate-y-2 hover:border-gold-500 hover:shadow-xl hover:shadow-navy-900/10 focus-visible:-translate-y-2 focus-visible:border-gold-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500';

            const innerContent = (
              <>
                {/* Top animated gold accent edge */}
                <span
                  className="pointer-events-none absolute inset-x-0 top-0 z-20 h-[3px] origin-left scale-x-0 bg-gradient-to-r from-gold-600 via-gold-400 to-gold-500 transition-transform duration-500 ease-out group-hover:scale-x-100 group-focus-visible:scale-x-100"
                  aria-hidden="true"
                />

                {/* Industry-related visual with hover zoom */}
                <div className="relative aspect-[421/488] w-full overflow-hidden bg-slate-100">
                  {cardImageSrc && (
                    <img
                      src={cardImageSrc}
                      alt={company.cardImageAlt || company.name}
                      loading="lazy"
                      decoding="async"
                      style={{ objectPosition: cardImagePos }}
                      className="h-full w-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-105 group-focus-visible:scale-105"
                    />
                  )}
                  <div
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-navy-950/60 via-transparent to-transparent"
                    aria-hidden="true"
                  />

                  {/* Subtle company number pill */}
                  <span className="absolute right-4 top-4 rounded-full border border-white/60 bg-navy-900/80 px-3 py-1 font-numeric text-xs font-bold tracking-widest text-gold-300 backdrop-blur">
                    {cardIndex}
                  </span>

                  {/* Actual Company Logo badge */}
                  <div className="absolute bottom-4 left-5 flex h-14 w-14 items-center justify-center overflow-hidden rounded-xl border border-gold-400/60 bg-white p-1.5 shadow-lg shadow-navy-950/25 transition-transform duration-300 group-hover:scale-105">
                    <img
                      src={logoSrc}
                      alt={`${company.name} logo`}
                      className="h-full w-full object-contain"
                      loading="lazy"
                    />
                  </div>
                </div>

                {/* Gold divider rule */}
                <span
                  className="h-[1px] w-full bg-gradient-to-r from-gold-500/70 via-gold-300/40 to-transparent"
                  aria-hidden="true"
                />

                {/* Card Body */}
                <div className="flex flex-1 flex-col p-6 sm:p-7">
                  <p className="text-[0.68rem] font-semibold uppercase tracking-[0.2em] text-gold-700">
                    {displayTagline}
                  </p>

                  <h3 className="mt-2 font-display text-xl font-bold leading-snug tracking-tight text-navy-900 text-balance">
                    {company.name.endsWith('Pvt. Ltd.') ? (
                      <>
                        {company.name.slice(0, -'Pvt. Ltd.'.length)}
                        <span className="whitespace-nowrap">Pvt. Ltd.</span>
                      </>
                    ) : (
                      company.name
                    )}
                  </h3>

                  <p className="mt-3 flex-1 text-sm leading-relaxed text-slate-600">
                    {displayDescription}
                  </p>

                  <div className="mt-6 pt-1">
                    <span className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-navy-900 px-6 py-3 text-xs font-bold uppercase tracking-[0.12em] text-white shadow-sm transition-all duration-200 group-hover:bg-gold-500 group-hover:text-navy-950 group-focus-visible:bg-gold-500 group-focus-visible:text-navy-950 sm:w-auto">
                      Explore More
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
              <div key={company.slug} className="h-full will-change-transform">
                {isExternal ? (
                  <a
                    href={company.externalUrl}
                    aria-label={`${company.name} — Explore More`}
                    className={cardClass}
                  >
                    {innerContent}
                  </a>
                ) : (
                  <Link
                    to={company.route}
                    aria-label={`${company.name} — Explore More`}
                    className={cardClass}
                  >
                    {innerContent}
                  </Link>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
