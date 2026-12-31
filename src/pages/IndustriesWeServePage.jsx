import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  ChevronRight,
  Mail,
  Phone,
} from 'lucide-react';
import { useSiteData } from '../context/SiteDataContext';
import { buildMailtoHref, buildTelHref, buildWhatsAppHref } from '../lib/contactUtils';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { PageMeta } from '../components/PageMeta';
import { PageTransition } from '../components/PageTransition';
import './IndustriesWeServePage.css';

// Default 8 industry sector categories (overridden when published rows exist in Supabase)
const DEFAULT_INDUSTRIES = [
  {
    id: 'ind-it-offices',
    name: 'IT & Corporate Offices',
    description:
      'Workspace management, office supplies, software solutions, web development, and IT support for modern corporate workspaces.',
    image_url: '/images/sector-it-corporate.jpg',
  },
  {
    id: 'ind-healthcare',
    name: 'Healthcare',
    description:
      'Hygienic facility upkeep, dependable support staffing, and reliable procurement for healthcare environments.',
    image_url: '/images/p3d-arch-atrium.jpg',
  },
  {
    id: 'ind-manufacturing',
    name: 'Manufacturing',
    description:
      'Scheduled material staging, procurement support, security staffing, and surveillance for production sites.',
    image_url: '/images/industries-enterprises.jpg',
  },
  {
    id: 'ind-retail',
    name: 'Retail & Commercial',
    description:
      'Clean commercial premises, access control support, Wi-Fi connectivity, and camera coverage for retail spaces.',
    image_url: '/images/sector-retail-commercial.jpg',
  },
  {
    id: 'ind-education',
    name: 'Education',
    description:
      'Operational consumables, campus housekeeping, security deployment, and preventive maintenance.',
    image_url: '/images/p3d-arch-facade.jpg',
  },
  {
    id: 'ind-residential',
    name: 'Residential',
    description:
      'Organized daily housekeeping, vigilant gate security, visitor logging, and shared-facility maintenance.',
    image_url: '/images/sector-residential.jpg',
  },
  {
    id: 'ind-hospitality',
    name: 'Hospitality',
    description:
      'Presentation-ready premises care, trained utility manpower, and responsive operational coordination.',
    image_url: '/images/sector-hospitality.jpg',
  },
  {
    id: 'ind-industrial',
    name: 'Industrial Facilities',
    description:
      'Bulk commercial trading, warehouse maintenance, round-the-clock security, and structured site cabling.',
    image_url: '/images/enterprises-hero-poster.jpg',
  },
];

// Automatically upgrade legacy seeded sector image paths to the new realistic photos
// while still respecting any new custom image uploaded from the Admin Panel.
const SECTOR_IMAGE_OVERRIDES = {
  '/images/industries-vision-tech.jpg': '/images/sector-it-corporate.jpg',
  '/images/about-corporate.jpg': '/images/sector-retail-commercial.jpg',
  '/images/industries-facility.jpg': '/images/sector-residential.jpg',
  '/images/hero-corporate.jpg': '/images/sector-hospitality.jpg',
};

// Automatically upgrade legacy seeded descriptions that still mention CCTV/networking
// while still respecting any new custom description saved from the Admin Panel.
const SECTOR_DESCRIPTION_OVERRIDES = {
  'Integrated housekeeping, office supplies, networking, CCTV, and IT support for modern corporate workspaces.':
    'Workspace management, office supplies, software solutions, web development, and IT support for modern corporate workspaces.',
};

function useInViewOnce(threshold = 0.08) {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      setInView(true);
      return undefined;
    }
    if (typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return undefined;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setInView(true);
          obs.disconnect();
        }
      },
      { threshold, rootMargin: '0px 0px -24px 0px' }
    );
    obs.observe(node);
    return () => obs.disconnect();
  }, [threshold]);

  return [ref, inView];
}

export function IndustriesWeServePage() {
  const { settings } = useSiteData();

  const heroRef = useRef(null);
  const rafRef = useRef(0);
  const [industries, setIndustries] = useState(DEFAULT_INDUSTRIES);
  const [sectorsRef, sectorsInView] = useInViewOnce(0.05);
  const [ctaRef, ctaInView] = useInViewOnce(0.1);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return undefined;
    let active = true;
    (async () => {
      try {
        const { data, error } = await supabase
          .from('client_industries')
          .select('id, name, description, image_url, sort_order')
          .eq('is_published', true)
          .order('sort_order', { ascending: true })
          .order('created_at', { ascending: true });
        if (!active || error || !Array.isArray(data) || data.length === 0) return;
        setIndustries(
          data.map((row) => ({
            ...row,
            image_url: SECTOR_IMAGE_OVERRIDES[row.image_url] || row.image_url,
            description: SECTOR_DESCRIPTION_OVERRIDES[row.description] || row.description,
          }))
        );
      } catch {
        // Keep default 8 industry sectors on transient errors
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleHeroMouseMove = useCallback((event) => {
    const node = heroRef.current;
    if (!node) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const rect = node.getBoundingClientRect();
    const nx = (event.clientX - rect.left) / rect.width - 0.5;
    const ny = (event.clientY - rect.top) / rect.height - 0.5;
    window.cancelAnimationFrame(rafRef.current);
    rafRef.current = window.requestAnimationFrame(() => {
      node.style.setProperty('--ind-mx', `${(nx * 14).toFixed(1)}px`);
      node.style.setProperty('--ind-my', `${(ny * 10).toFixed(1)}px`);
      node.style.setProperty('--ind-rx', `${(-ny * 4.5).toFixed(2)}deg`);
      node.style.setProperty('--ind-ry', `${(nx * 5.5).toFixed(2)}deg`);
    });
  }, []);

  const handleHeroMouseLeave = useCallback(() => {
    const node = heroRef.current;
    if (!node) return;
    window.cancelAnimationFrame(rafRef.current);
    node.style.setProperty('--ind-mx', '0px');
    node.style.setProperty('--ind-my', '0px');
    node.style.setProperty('--ind-rx', '0deg');
    node.style.setProperty('--ind-ry', '0deg');
  }, []);

  useEffect(() => () => window.cancelAnimationFrame(rafRef.current), []);

  const telHref = buildTelHref(settings.phone);
  const mailHref = buildMailtoHref(settings.email);
  const whatsAppHref = buildWhatsAppHref(settings.whatsappNumber || settings.phone);

  return (
    <PageTransition>
      <PageMeta
        title="Industries We Serve — About Us — Eagle Groups"
        description="Explore the industries and business sectors served by Eagle Enterprises, Eagle Global Facility Solution Pvt. Ltd., and Eagle Vision Tech."
      />

      <div className="industries-page min-h-screen bg-[#FAF9F5] text-navy-900">
        {/* 1. HERO BANNER — Matched to About Us slate-navy skyscraper background */}
        <section
          ref={heroRef}
          onMouseMove={handleHeroMouseMove}
          onMouseLeave={handleHeroMouseLeave}
          className="ind-hero relative overflow-hidden bg-navy-900 pb-14 pt-[6.75rem] text-white sm:pb-16 sm:pt-[7.5rem] lg:pb-20"
        >
          {/* Same corporate skyscraper backdrop & slate-navy gradient as About Us */}
          <img
            src="/images/hero-corporate.jpg"
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-50"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0d1d35]/85 via-[#102542]/74 to-[#0b192f]/92"
          />
          {/* Subtle diagonal cinematic sheen */}
          <div aria-hidden="true" className="ind-hero-sheen" />
          {/* Subtle brand-matched gold & navy ambient glows */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-24 top-1/4 h-80 w-80 rounded-full opacity-20 blur-3xl"
            style={{ background: 'radial-gradient(circle, #d0ac51 0%, transparent 70%)' }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-6 top-1/2 h-96 w-96 -translate-y-1/2 rounded-full opacity-18 blur-3xl"
            style={{
              background:
                'radial-gradient(circle, rgba(208, 172, 81, 0.25) 0%, rgba(56, 189, 248, 0.18) 45%, transparent 72%)',
            }}
          />

          <div className="relative z-10 mx-auto max-w-7xl px-6 lg:px-10">
            <nav
              aria-label="Breadcrumb"
              className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-300"
            >
              <Link
                to="/about"
                className="inline-flex items-center gap-1.5 font-semibold text-gold-400 transition-colors hover:text-gold-300 hover:underline"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                About Us
              </Link>
              <ChevronRight className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
              <span className="text-white">Industries We Serve</span>
            </nav>

            <div className="mt-8 grid items-center gap-10 lg:grid-cols-12 lg:gap-8">
              <div className="lg:col-span-6">
                <div className="ind-hero-eyebrow mb-4 flex items-center gap-3">
                  <span className="h-[2px] w-10 bg-gold-500" aria-hidden="true" />
                  <span className="font-display text-xs font-bold uppercase tracking-[0.26em] text-gold-400">
                    Eagle Groups · Business Sectors
                  </span>
                </div>

                <h1 className="ind-hero-heading font-display text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl lg:text-[3.5rem]">
                  Industries We{' '}
                  <span className="font-editorial italic font-semibold tracking-normal text-gold-gradient">
                    Serve
                  </span>
                </h1>

                <p className="ind-hero-desc mt-5 max-w-xl text-base leading-relaxed text-slate-200 sm:text-lg">
                  Explore the industries and business sectors served by Eagle Groups across Bengaluru
                  and Karnataka—backed by three specialized divisions in supplies &amp; trading,
                  facility management, and practical technology solutions.
                </p>

                <div className="ind-hero-cta mt-8 flex flex-wrap gap-4">
                  <a
                    href="#sectors-covered"
                    className="ind-gold-btn inline-flex items-center gap-2 rounded-full bg-gold-500 px-7 py-3.5 font-display text-sm font-bold text-navy-950 hover:bg-gold-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0c1c34]"
                  >
                    <span>Explore Industries</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                  <Link
                    to="/#contact"
                    className="inline-flex items-center gap-2 rounded-full border border-gold-400/50 bg-white/5 px-7 py-3.5 font-display text-sm font-semibold text-white backdrop-blur transition-all hover:-translate-y-0.5 hover:border-gold-300 hover:bg-white/10"
                  >
                    Contact Us
                  </Link>
                </div>
              </div>

              {/* Right-side connected industries artwork with live network animations */}
              <div className="ind-hero-art-wrap lg:col-span-6">
                <div className="ind-hero-art-tilt mx-auto w-full max-w-[600px]">
                  <div className="relative aspect-[837/581] w-full">
                    <img
                      src="/images/industries-hero-artwork.jpg"
                      alt="Connected industries network featuring aviation, healthcare, energy, manufacturing automation, and logistics"
                      className="ind-hero-art h-full w-full object-contain"
                    />

                    {/* Isometric rotating orbit ring centered on the glowing hub */}
                    <div aria-hidden="true" className="ind-hub-orbit" />

                    {/* Dual expanding energy pulse ripples radiating from central hub */}
                    <div aria-hidden="true" className="ind-hub-ring" />
                    <div aria-hidden="true" className="ind-hub-ring ind-hub-ring--delay" />

                    {/* Pixel-aligned SVG energy streams & glowing node pulses */}
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 837 581"
                      className="pointer-events-none absolute inset-0 h-full w-full"
                    >
                      <defs>
                        <filter id="ind-glow" x="-40%" y="-40%" width="180%" height="180%">
                          <feGaussianBlur stdDeviation="3.2" result="b" />
                          <feMerge>
                            <feMergeNode in="b" />
                            <feMergeNode in="SourceGraphic" />
                          </feMerge>
                        </filter>
                      </defs>

                      {/* 5 animated traveling energy pulses along hub-to-platform paths */}
                      <path
                        d="M 418 305 Q 315 290 225 225"
                        className="ind-stream ind-stream--1"
                        stroke="#38bdf8"
                        filter="url(#ind-glow)"
                      />
                      <path
                        d="M 418 305 Q 418 235 422 182"
                        className="ind-stream ind-stream--2"
                        stroke="#22d3ee"
                        filter="url(#ind-glow)"
                      />
                      <path
                        d="M 418 305 Q 525 280 615 225"
                        className="ind-stream ind-stream--3"
                        stroke="#f5c04e"
                        filter="url(#ind-glow)"
                      />
                      <path
                        d="M 418 305 Q 315 355 245 405"
                        className="ind-stream ind-stream--4"
                        stroke="#34d399"
                        filter="url(#ind-glow)"
                      />
                      <path
                        d="M 418 305 Q 515 365 605 415"
                        className="ind-stream ind-stream--5"
                        stroke="#60a5fa"
                        filter="url(#ind-glow)"
                      />

                      {/* Subtle pulsing halos on the 5 floating industry icon circles */}
                      <circle cx="282" cy="108" r="24" className="ind-icon-halo" stroke="#38bdf8" style={{ animationDelay: '0s' }} />
                      <circle cx="528" cy="114" r="24" className="ind-icon-halo" stroke="#22d3ee" style={{ animationDelay: '0.7s' }} />
                      <circle cx="718" cy="110" r="24" className="ind-icon-halo" stroke="#f5c04e" style={{ animationDelay: '1.4s' }} />
                      <circle cx="120" cy="292" r="24" className="ind-icon-halo" stroke="#34d399" style={{ animationDelay: '2.1s' }} />
                      <circle cx="740" cy="292" r="24" className="ind-icon-halo" stroke="#60a5fa" style={{ animationDelay: '2.8s' }} />
                    </svg>

                    {/* Rising ambient micro sparks around the connected network */}
                    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
                      <span className="ind-spark h-1.5 w-1.5 bg-[#38bdf8]" style={{ left: '30%', top: '42%', '--sp-dur': '5.4s', '--sp-delay': '0s' }} />
                      <span className="ind-spark h-1 w-1 bg-[#e7ce88]" style={{ left: '58%', top: '36%', '--sp-dur': '6.2s', '--sp-delay': '1.2s' }} />
                      <span className="ind-spark h-1.5 w-1.5 bg-[#22d3ee]" style={{ left: '47%', top: '58%', '--sp-dur': '4.8s', '--sp-delay': '0.5s' }} />
                      <span className="ind-spark h-1 w-1 bg-[#34d399]" style={{ left: '26%', top: '68%', '--sp-dur': '6s', '--sp-delay': '2.1s' }} />
                      <span className="ind-spark h-1.5 w-1.5 bg-[#d0ac51]" style={{ left: '72%', top: '40%', '--sp-dur': '5.8s', '--sp-delay': '1.8s' }} />
                      <span className="ind-spark h-1 w-1 bg-[#60a5fa]" style={{ left: '66%', top: '70%', '--sp-dur': '5.1s', '--sp-delay': '2.7s' }} />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div
            aria-hidden="true"
            className="ind-hero-hairline pointer-events-none absolute inset-x-0 bottom-0 h-[2px] gold-hairline"
          />
        </section>

        {/* 2. SECTORS COVERED — Image-based industries grid (moved from Our Clients) */}
        <section id="sectors-covered" className="border-b border-slate-200/80 bg-white py-20 lg:py-24">
          <div className="mx-auto max-w-7xl px-6 lg:px-10">
            <div className="max-w-2xl">
              <div className="mb-3 inline-flex items-center gap-3">
                <span className="h-[2px] w-9 bg-gold-500" aria-hidden="true" />
                <span className="text-xs font-bold uppercase tracking-[0.22em] text-gold-700">
                  Sectors Covered
                </span>
              </div>
              <h2 className="font-display text-3xl font-extrabold tracking-tight text-navy-900 sm:text-4xl">
                Key Industries We Support
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
                Reliable supplies, integrated facility care, security staffing, and practical IT
                solutions tailored to each sector.
              </p>
            </div>

            <div
              ref={sectorsRef}
              className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4"
            >
              {industries.map((industry, idx) => (
                <article
                  key={industry.id || industry.name}
                  style={{ '--ind-delay': `${idx * 45}ms` }}
                  className={`ind-sector-card ind-reveal group overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm ${sectorsInView ? 'ind-in' : ''
                    }`}
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
                    {industry.image_url ? (
                      <img
                        src={industry.image_url}
                        alt={industry.name}
                        loading="lazy"
                        className="ind-sector-img h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center bg-navy-900/5">
                        <Building2 className="h-8 w-8 text-navy-900/30" aria-hidden="true" />
                      </div>
                    )}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-navy-950/60 to-transparent"
                    />
                  </div>
                  <div className="p-5">
                    <h3 className="font-display text-base font-bold text-navy-900">
                      {industry.name}
                    </h3>
                    {industry.description && (
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                        {industry.description}
                      </p>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 3. CONTACT US CALL-TO-ACTION */}
        <section className="bg-[#FAF9F5] py-20 lg:py-24">
          <div className="mx-auto max-w-7xl px-6 lg:px-10">
            <div
              ref={ctaRef}
              className={`ind-reveal relative overflow-hidden rounded-3xl border border-gold-500/25 bg-gradient-to-br from-[#101e35] via-[#142847] to-[#0b172b] px-6 py-12 text-white shadow-2xl shadow-navy-900/20 sm:px-12 sm:py-16 ${ctaInView ? 'ind-in' : ''
                }`}
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-[2px] gold-hairline"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full opacity-20 blur-3xl"
                style={{ background: 'radial-gradient(circle, #d0ac51 0%, transparent 70%)' }}
              />
              <div className="relative z-10 flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
                <div className="max-w-2xl">
                  <div className="mb-3 inline-flex items-center gap-3">
                    <span className="h-[2px] w-9 bg-gold-500" aria-hidden="true" />
                    <span className="text-xs font-bold uppercase tracking-[0.22em] text-gold-400">
                      Work With Eagle Groups
                    </span>
                  </div>
                  <h2 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
                    Ready to discuss your sector requirement?
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-slate-200 sm:text-base">
                    Connect with our Bengaluru team for general supplies, facility management,
                    manpower staffing, software solutions, web development, or IT support.
                  </p>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap lg:flex-col lg:items-stretch">
                  <Link
                    to="/#contact"
                    className="inline-flex items-center justify-center gap-2 rounded-full bg-gold-500 px-7 py-3.5 font-display text-sm font-bold text-navy-950 shadow-lg transition-all hover:-translate-y-0.5 hover:bg-gold-300"
                  >
                    Contact Us
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <div className="flex flex-wrap gap-2.5 sm:flex-nowrap">
                    {telHref && (
                      <a
                        href={telHref}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-gold-400/45 bg-white/5 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:border-gold-300 hover:bg-white/10"
                      >
                        <Phone className="h-3.5 w-3.5 shrink-0 text-gold-400" aria-hidden="true" />
                        Call Us
                      </a>
                    )}
                    {mailHref && (
                      <a
                        href={mailHref}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-gold-400/45 bg-white/5 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:border-gold-300 hover:bg-white/10"
                      >
                        <Mail className="h-3.5 w-3.5 shrink-0 text-gold-400" aria-hidden="true" />
                        Email Us
                      </a>
                    )}
                    {whatsAppHref && (
                      <a
                        href={whatsAppHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-gold-400/45 bg-white/5 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:border-gold-300 hover:bg-white/10"
                      >
                        WhatsApp
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </PageTransition>
  );
}
