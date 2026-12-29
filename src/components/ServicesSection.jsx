import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Boxes,
  Briefcase,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Code2,
  Cpu,
  Headphones,
  Network,
  Package,
  Repeat,
  ShieldCheck,
  Sparkles,
  Users,
  Video,
  Wrench,
} from 'lucide-react';
import { useSiteData } from '../context/SiteDataContext';
import { gsap } from '../lib/gsap';

const COMPANY_ICONS = {
  'eagle-enterprises': Package,
  'eagle-global-facility-solution': Building2,
  'eagle-vision-tech': Cpu,
};

const COMPANY_IMAGES = {
  'eagle-enterprises': '/images/company-enterprises.svg',
  'eagle-global-facility-solution': '/images/company-facility.svg',
  'eagle-vision-tech': '/images/company-vision-tech.svg',
};

const SERVICE_ICONS = {
  boxes: Boxes,
  repeat: Repeat,
  'clipboard-check': ClipboardCheck,
  briefcase: Briefcase,
  sparkles: Sparkles,
  shield: ShieldCheck,
  wrench: Wrench,
  users: Users,
  video: Video,
  network: Network,
  headphones: Headphones,
  code: Code2,
};

/**
 * Executive dark navy / obsidian / gold Services showcase on the homepage.
 * Displays ALL existing services from every Eagle Group company with relevant
 * images, service icons, clip-path image reveals, and staggered GSAP ScrollTrigger animations.
 */
export function ServicesSection() {
  const { companies } = useSiteData();
  const sectionRef = useRef(null);
  const topLineRef = useRef(null);
  const headerRef = useRef(null);
  const gridRef = useRef(null);

  useEffect(() => {
    if (!sectionRef.current) return undefined;

    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      // Gold top hairline sweep
      gsap.from(topLineRef.current, {
        scaleX: 0,
        transformOrigin: 'center center',
        duration: 0.95,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top 88%',
          once: true,
        },
      });

      // Heading block reveal
      if (headerRef.current) {
        gsap.from(headerRef.current.children, {
          y: 26,
          opacity: 0,
          duration: 0.78,
          stagger: 0.1,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: headerRef.current,
            start: 'top 85%',
            once: true,
          },
        });
      }

      // Company service cards stagger reveal
      const cards = sectionRef.current.querySelectorAll('[data-service-card]');
      if (cards.length) {
        gsap.from(cards, {
          y: 40,
          opacity: 0,
          duration: 0.78,
          stagger: 0.14,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: gridRef.current,
            start: 'top 82%',
            once: true,
          },
        });
      }

      // Smooth curtain reveal on each service banner image
      const images = sectionRef.current.querySelectorAll('[data-service-image]');
      if (images.length) {
        gsap.from(images, {
          clipPath: 'inset(0% 100% 0% 0%)',
          duration: 0.95,
          stagger: 0.15,
          ease: 'power3.inOut',
          scrollTrigger: {
            trigger: gridRef.current,
            start: 'top 80%',
            once: true,
          },
        });
      }

      // Stagger individual service items inside viewport
      const items = sectionRef.current.querySelectorAll('[data-service-item]');
      if (items.length) {
        gsap.from(items, {
          y: 16,
          opacity: 0,
          duration: 0.55,
          stagger: 0.06,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: gridRef.current,
            start: 'top 72%',
            once: true,
          },
        });
      }
    }, sectionRef.current);

    return () => mm.revert();
  }, [companies.length]);

  return (
    <section
      id="services"
      ref={sectionRef}
      className="relative overflow-hidden bg-[#050911] py-20 text-white lg:py-28"
    >
      <div className="bg-hero-grid pointer-events-none absolute inset-0 opacity-25" aria-hidden="true" />
      <div
        ref={topLineRef}
        className="pointer-events-none absolute inset-x-0 top-0 h-px gold-hairline will-change-transform"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -right-24 top-1/3 h-96 w-96 rounded-full opacity-20 blur-3xl"
        style={{ background: 'radial-gradient(circle, #d0ac51 0%, transparent 70%)' }}
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-6 lg:px-10">
        {/* Section Heading */}
        <div
          ref={headerRef}
          className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between"
        >
          <div className="max-w-2xl">
            <div className="mb-3.5 inline-flex items-center gap-3">
              <span className="h-[2px] w-10 bg-gold-500" aria-hidden="true" />
              <span className="text-xs font-semibold uppercase tracking-[0.24em] text-gold-400">
                Core Capabilities
              </span>
            </div>
            <h2 className="font-display text-3xl font-extrabold leading-[1.1] tracking-tight text-white sm:text-4xl lg:text-[2.75rem]">
              Our <span className="text-gold-gradient">Services</span>
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-slate-300 sm:text-base">
            Comprehensive business solutions delivered across industrial supplies, facility
            management, and technology by our three dedicated group companies.
          </p>
        </div>

        {/* Modern Service Cards Grid */}
        <div
          ref={gridRef}
          className="mt-14 grid grid-cols-1 gap-7 lg:grid-cols-3 lg:gap-8"
        >
          {companies.map((company, idx) => {
            const GroupIcon = COMPANY_ICONS[company.slug] || Building2;
            const imageSrc =
              company.cardImage || COMPANY_IMAGES[company.slug] || '/images/hero-corporate.jpg';
            const isExternal = Boolean(company.externalUrl);
            const servicesList = company.services || [];

            return (
              <article
                key={company.slug}
                data-service-card
                className="group flex h-full flex-col overflow-hidden rounded-2xl border border-gold-500/25 bg-gradient-to-b from-[#0e1c31] to-[#070d18] shadow-[0_22px_50px_-22px_rgba(0,0,0,0.75)] transition-all duration-300 will-change-transform hover:-translate-y-1.5 hover:border-gold-400/75 hover:shadow-[0_28px_60px_-20px_rgba(208,172,81,0.22)]"
              >
                {/* Header Image with Curtain Reveal */}
                <div
                  data-service-image
                  className="relative aspect-[16/9] w-full overflow-hidden bg-[#050911]"
                >
                  <img
                    src={imageSrc}
                    alt={`${company.name} services`}
                    loading="lazy"
                    className="h-full w-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                  <div
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0e1c31] via-[#0a1424]/45 to-transparent"
                    aria-hidden="true"
                  />
                  <div className="absolute inset-x-5 bottom-4 flex items-center justify-between gap-3">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-gold-400/50 bg-[#050911]/85 text-gold-400 shadow-lg backdrop-blur transition-colors duration-300 group-hover:bg-gold-500 group-hover:text-[#050911]">
                      <GroupIcon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="rounded-full border border-gold-400/40 bg-[#050911]/80 px-3 py-1 font-mono text-[0.7rem] font-bold tracking-widest text-gold-300 backdrop-blur">
                      0{idx + 1} · {servicesList.length} Services
                    </span>
                  </div>
                </div>

                {/* Company Title & All Services */}
                <div className="flex flex-1 flex-col p-6">
                  <p className="text-[0.68rem] font-semibold uppercase tracking-[0.2em] text-gold-400">
                    {company.heroTagline}
                  </p>
                  <h3 className="mt-1.5 font-display text-xl font-bold leading-snug text-white">
                    {company.name}
                  </h3>

                  <ul className="mt-5 flex-1 space-y-3 border-t border-gold-500/15 pt-5">
                    {servicesList.map((service) => {
                      const SvcIcon = SERVICE_ICONS[service.icon] || CheckCircle2;
                      return (
                        <li
                          key={service.id || service.title}
                          data-service-item
                          className="rounded-xl border border-white/8 bg-[#050911]/60 p-3.5 transition-colors duration-200 hover:border-gold-500/45 hover:bg-navy-900/75"
                        >
                          <div className="flex items-start gap-3">
                            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-gold-500/35 bg-gold-500/10 text-gold-400">
                              <SvcIcon className="h-4 w-4" aria-hidden="true" />
                            </span>
                            <div className="min-w-0">
                              <h4 className="font-display text-sm font-bold text-white">
                                {service.title}
                              </h4>
                              {service.description && (
                                <p className="mt-1 text-xs leading-relaxed text-slate-300">
                                  {service.description}
                                </p>
                              )}
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>

                  <div className="mt-6 pt-2">
                    {isExternal ? (
                      <a
                        href={company.externalUrl}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-gold-500/60 bg-gold-500/10 px-5 py-2.5 text-xs font-bold uppercase tracking-[0.12em] text-gold-300 transition-all duration-200 hover:bg-gold-500 hover:text-[#050911]"
                      >
                        Visit Official Website
                        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                      </a>
                    ) : (
                      <Link
                        to={company.route}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-gold-500 px-5 py-2.5 text-xs font-bold uppercase tracking-[0.12em] text-[#050911] transition-all duration-200 hover:bg-gold-300"
                      >
                        Explore All Services
                        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                      </Link>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-px gold-hairline"
        aria-hidden="true"
      />
    </section>
  );
}
