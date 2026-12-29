import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Building2,
  CalendarClock,
  ChevronDown,
  Compass,
  HandHeart,
  MapPin,
  ShieldCheck,
  Target,
  Users,
} from 'lucide-react';
import { siteContent } from '../data/siteContent';
import { useSiteData } from '../context/SiteDataContext';
import { gsap } from '../lib/gsap';
import { PageMeta } from '../components/PageMeta';
import { PageTransition } from '../components/PageTransition';
import './AboutPage.css';

const valueIcons = {
  integrity: ShieldCheck,
  quality: Award,
  teamwork: Users,
  community: HandHeart,
};

const DEFAULT_LOGOS = {
  'eagle-enterprises': '/eagle-enterprises-logo.jpg',
  'eagle-global-facility-solution': '/eagle-crest.png',
  'eagle-vision-tech': '/eagle-crest.png',
};

// Strictly verified figures already published across the Eagle Groups site
const VERIFIED_STATS = [
  { id: 'established', icon: CalendarClock, target: 2018, start: 2000, suffix: '', label: 'Established', note: 'Wilson Garden, Bengaluru' },
  { id: 'companies', icon: Building2, target: 3, start: 0, suffix: '', label: 'Group Companies', note: 'Specialized Divisions' },
  { id: 'branches', icon: MapPin, target: 4, start: 0, suffix: '', label: 'Branches', note: 'Active Operations' },
  { id: 'clients', icon: Users, target: 100, start: 0, suffix: '+', label: 'Clients Served', note: 'Across 8+ States' },
];

// Strictly factual company journey milestones
const COMPANY_JOURNEY = [
  {
    id: 'founded',
    badge: '2018',
    icon: CalendarClock,
    title: 'Established in Bengaluru',
    description:
      'Started operations in Wilson Garden, Bengaluru, built around honest communication, safety, fair pricing, and reliable delivery.',
  },
  {
    id: 'group',
    badge: '3 Companies',
    icon: Building2,
    title: 'Specialized Group Structure',
    description:
      'United Eagle Enterprises, Eagle Global Facility Solution Pvt. Ltd., and Eagle Vision Tech under shared values and accountability.',
  },
  {
    id: 'presence',
    badge: '4 Branches',
    icon: MapPin,
    title: 'Multi-State Footprint',
    description:
      'Grew to 4 branches supporting 100+ clients across 8+ states in industrial supplies, facility management, and IT solutions.',
  },
  {
    id: 'future',
    badge: 'Ongoing',
    icon: ShieldCheck,
    title: 'Focused on Long-Term Trust',
    description:
      'Continuing to strengthen execution standards, client responsiveness, and sustainable partnerships across every sector we serve.',
  },
];

function handleCardTilt(e) {
  const el = e.currentTarget;
  const rect = el.getBoundingClientRect();
  const x = (e.clientX - rect.left) / rect.width;
  const y = (e.clientY - rect.top) / rect.height;
  el.style.setProperty('--rx', `${((0.5 - y) * 7).toFixed(2)}deg`);
  el.style.setProperty('--ry', `${((x - 0.5) * 7).toFixed(2)}deg`);
}

function resetCardTilt(e) {
  const el = e.currentTarget;
  el.style.setProperty('--rx', '0deg');
  el.style.setProperty('--ry', '0deg');
}

export function AboutPage() {
  const { about } = siteContent;
  const { companies } = useSiteData();

  const rootRef = useRef(null);
  const heroRef = useRef(null);
  const heroBgRef = useRef(null);
  const heroContentRef = useRef(null);
  const introTextRef = useRef(null);
  const introImageWrapRef = useRef(null);
  const introImageRef = useRef(null);
  const statsGridRef = useRef(null);
  const statValRefs = useRef([]);
  const mvGridRef = useRef(null);
  const valuesGridRef = useRef(null);
  const companiesGridRef = useRef(null);
  const timelineWrapRef = useRef(null);
  const timelineLineRef = useRef(null);
  const timelineItemsRef = useRef(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return undefined;

    const mm = gsap.matchMedia();
    let statsObserver = null;

    // Strictly scoped to this About Us DOM subtree — cleaned up cleanly on route leave
    mm.add(
      {
        desktop: '(min-width: 1024px) and (prefers-reduced-motion: no-preference)',
        mobile: '(max-width: 1023px) and (prefers-reduced-motion: no-preference)',
      },
      (context) => {
        const { desktop } = context.conditions;

        // 1. Hero entrance + scrubbed background parallax
        if (heroContentRef.current) {
          gsap.fromTo(
            Array.from(heroContentRef.current.children),
            { y: 28 },
            { y: 0, duration: 0.8, stagger: 0.1, ease: 'power3.out', clearProps: 'transform' }
          );
        }
        if (heroBgRef.current && heroRef.current) {
          gsap.fromTo(
            heroBgRef.current,
            { yPercent: -5, scale: 1.08 },
            {
              yPercent: 10,
              scale: 1.02,
              ease: 'none',
              scrollTrigger: {
                trigger: heroRef.current,
                start: 'top top',
                end: 'bottom top',
                scrub: 0.75,
              },
            }
          );
        }

        // 2. Company introduction staggered text + smooth clipped sliding image
        if (introTextRef.current) {
          gsap.fromTo(
            Array.from(introTextRef.current.children),
            { y: 24, x: desktop ? -20 : 0 },
            {
              y: 0,
              x: 0,
              duration: 0.7,
              stagger: 0.08,
              ease: 'power2.out',
              scrollTrigger: {
                trigger: introTextRef.current,
                start: 'top 86%',
                toggleActions: 'play none none reverse',
              },
            }
          );
        }
        if (introImageWrapRef.current) {
          gsap.fromTo(
            introImageWrapRef.current,
            { clipPath: 'inset(7% 0% 7% 0% round 16px)', x: desktop ? 26 : 0 },
            {
              clipPath: 'inset(0% 0% 0% 0% round 16px)',
              x: 0,
              ease: 'power2.out',
              scrollTrigger: {
                trigger: introImageWrapRef.current,
                start: 'top 90%',
                end: 'top 42%',
                scrub: 0.7,
              },
            }
          );
        }
        if (introImageRef.current && introImageWrapRef.current) {
          gsap.fromTo(
            introImageRef.current,
            { yPercent: -5, scale: 1.1 },
            {
              yPercent: 5,
              scale: 1.02,
              ease: 'none',
              scrollTrigger: {
                trigger: introImageWrapRef.current,
                start: 'top bottom',
                end: 'bottom top',
                scrub: 0.8,
              },
            }
          );
        }

        // 3. Mission & Vision progressive reveal
        if (mvGridRef.current) {
          gsap.fromTo(
            Array.from(mvGridRef.current.children),
            { y: 26 },
            {
              y: 0,
              duration: 0.7,
              stagger: 0.14,
              ease: 'power2.out',
              scrollTrigger: {
                trigger: mvGridRef.current,
                start: 'top 86%',
                toggleActions: 'play none none reverse',
              },
            }
          );
        }

        // 4. Core values staggered reveal
        if (valuesGridRef.current) {
          gsap.fromTo(
            Array.from(valuesGridRef.current.children),
            { y: 24, scale: 0.96 },
            {
              y: 0,
              scale: 1,
              duration: 0.62,
              stagger: 0.09,
              ease: 'power2.out',
              scrollTrigger: {
                trigger: valuesGridRef.current,
                start: 'top 88%',
                toggleActions: 'play none none reverse',
              },
            }
          );
        }

        // 5. Group Companies staggered reveal
        if (companiesGridRef.current) {
          gsap.fromTo(
            Array.from(companiesGridRef.current.children),
            { y: 30 },
            {
              y: 0,
              duration: 0.7,
              stagger: 0.12,
              ease: 'power2.out',
              scrollTrigger: {
                trigger: companiesGridRef.current,
                start: 'top 88%',
                toggleActions: 'play none none reverse',
              },
            }
          );
        }

        // 6. Company Journey vertical timeline progressive line + alternating items
        if (timelineWrapRef.current && timelineLineRef.current) {
          gsap.fromTo(
            timelineLineRef.current,
            { scaleY: 0, transformOrigin: 'top center' },
            {
              scaleY: 1,
              ease: 'none',
              scrollTrigger: {
                trigger: timelineWrapRef.current,
                start: 'top 80%',
                end: 'bottom 58%',
                scrub: 0.6,
              },
            }
          );
        }
        if (timelineItemsRef.current) {
          Array.from(timelineItemsRef.current.children).forEach((row, idx) => {
            const card = row.querySelector('[data-journey-card]');
            const dot = row.querySelector('[data-journey-dot]');
            if (card) {
              gsap.fromTo(
                card,
                { x: desktop ? (idx % 2 === 0 ? -30 : 30) : 14, y: 18 },
                {
                  x: 0,
                  y: 0,
                  duration: 0.68,
                  ease: 'power2.out',
                  scrollTrigger: {
                    trigger: row,
                    start: 'top 86%',
                    toggleActions: 'play none none reverse',
                  },
                }
              );
            }
            if (dot) {
              gsap.fromTo(
                dot,
                { scale: 0.7 },
                {
                  scale: 1,
                  duration: 0.45,
                  ease: 'back.out(1.7)',
                  scrollTrigger: {
                    trigger: row,
                    start: 'top 86%',
                    toggleActions: 'play none none reverse',
                  },
                }
              );
            }
          });
        }

      },
      root
    );

    // IntersectionObserver-triggered verified statistic counters
    if (statsGridRef.current && typeof IntersectionObserver !== 'undefined') {
      let counted = false;
      statsObserver = new IntersectionObserver(
        (entries) => {
          if (counted || !entries.some((e) => e.isIntersecting)) return;
          counted = true;
          statsObserver.disconnect();

          gsap.fromTo(
            Array.from(statsGridRef.current.children),
            { y: 22 },
            { y: 0, duration: 0.65, stagger: 0.08, ease: 'power2.out', clearProps: 'transform' }
          );

          statValRefs.current.forEach((node, idx) => {
            if (!node) return;
            const { start, target, suffix } = VERIFIED_STATS[idx];
            const counter = { val: start };
            gsap.to(counter, {
              val: target,
              duration: 1.4,
              delay: idx * 0.1,
              ease: 'power2.out',
              snap: { val: 1 },
              onUpdate: () => {
                node.textContent = `${Math.round(counter.val)}${suffix}`;
              },
            });
          });
        },
        { threshold: 0.15, rootMargin: '40px 0px' }
      );
      statsObserver.observe(statsGridRef.current);
    }

    return () => {
      statsObserver?.disconnect();
      mm.revert();
    };
  }, []);

  return (
    <PageTransition>
      <PageMeta
        title="About Us — Eagle Groups"
        description="Learn about Eagle Groups, our vision, mission, core values, journey, and three specialized companies."
      />

      <div ref={rootRef} className="about-us-page">
        {/* 1. FULL-SCREEN HERO SECTION */}
        <section
          ref={heroRef}
          className="relative flex min-h-[100svh] flex-col justify-between overflow-hidden bg-navy-900 pb-10 pt-28 text-white"
        >
          <img
            ref={heroBgRef}
            src="/images/hero-corporate.jpg"
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-50 will-change-transform"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0d1d35]/85 via-[#102542]/74 to-[#0b192f]/92"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-28 top-16 h-96 w-96 rounded-full opacity-25 blur-3xl"
            style={{ background: 'radial-gradient(circle, #d0ac51 0%, transparent 70%)' }}
          />

          <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-1 flex-col justify-center px-6 lg:px-10">
            <div ref={heroContentRef} className="max-w-3xl">
              <Link
                to="/"
                className="about-cta-btn inline-flex items-center gap-2 text-xs font-semibold text-gold-400 hover:text-gold-300 hover:underline"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Back to Home
              </Link>

              <div className="mt-8 flex items-center gap-3">
                <span className="h-[2px] w-12 bg-gold-500" aria-hidden="true" />
                <span className="text-xs font-bold uppercase tracking-[0.26em] text-gold-400">
                  Eagle Groups · Who We Are
                </span>
              </div>

              <h1 className="mt-5 font-display text-4xl font-extrabold leading-[1.06] tracking-tight sm:text-6xl lg:text-[4.25rem]">
                About{' '}
                <span className="font-editorial italic font-semibold tracking-normal text-gold-gradient">
                  Eagle Group
                </span>
              </h1>

              <p className="mt-6 max-w-2xl text-base leading-relaxed text-slate-200 sm:text-lg">
                A diversified Bengaluru business group uniting three specialized companies across
                industrial supplies, integrated facility management, and practical technology
                solutions.
              </p>

              <div className="mt-9 flex flex-wrap gap-4">
                <a
                  href="#about-intro"
                  className="about-cta-btn inline-flex items-center gap-2 rounded-full bg-gold-500 px-7 py-3.5 text-sm font-bold text-navy-950 shadow-lg hover:bg-gold-300"
                >
                  Discover Our Story
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
                <a
                  href="#about-companies"
                  className="about-cta-btn inline-flex items-center gap-2 rounded-full border border-gold-400/50 bg-white/5 px-7 py-3.5 text-sm font-semibold text-white backdrop-blur hover:border-gold-300 hover:bg-white/10"
                >
                  Our Group Companies
                </a>
              </div>
            </div>
          </div>

          {/* Animated Scroll-Down Indicator */}
          <div className="relative z-10 mt-10 flex justify-center">
            <a
              href="#about-intro"
              aria-label="Scroll down to Company Introduction"
              className="group inline-flex flex-col items-center gap-1.5 text-gold-300/90 hover:text-gold-200"
            >
              <span className="text-[0.62rem] font-semibold uppercase tracking-[0.28em]">
                Scroll Down
              </span>
              <span className="flex h-9 w-6 items-start justify-center rounded-full border border-gold-400/60 p-1.5">
                <span
                  aria-hidden="true"
                  className="about-scroll-dot h-1.5 w-1.5 rounded-full bg-gold-400"
                />
              </span>
              <ChevronDown className="h-3.5 w-3.5 text-gold-400" aria-hidden="true" />
            </a>
          </div>
        </section>

        {/* 2. COMPANY INTRODUCTION */}
        <section id="about-intro" className="bg-white py-20 lg:py-28">
          <div className="mx-auto max-w-7xl px-6 lg:px-10">
            <div className="grid gap-12 lg:grid-cols-12 lg:items-center lg:gap-16">
              <div ref={introTextRef} className="lg:col-span-6">
                <div className="mb-3 inline-flex items-center gap-3">
                  <span className="h-[2px] w-9 bg-gold-500" aria-hidden="true" />
                  <span className="text-xs font-bold uppercase tracking-[0.22em] text-gold-700">
                    Group Overview
                  </span>
                </div>
                <h2 className="font-display text-3xl font-extrabold tracking-tight text-navy-900 sm:text-4xl">
                  Built on Dependability, Honesty &amp; Practical Execution
                </h2>
                <p className="mt-5 text-base leading-relaxed text-slate-600">
                  Through our group companies, we deliver dependable products, professional
                  facility operations, and effective IT support tailored to everyday commercial and
                  institutional requirements.
                </p>
                <p className="mt-4 text-base leading-relaxed text-slate-600">
                  Each company operates with focused domain expertise while sharing the same core
                  commitment to honesty, safety, fair pricing, and on-time delivery.
                </p>
                <dl className="mt-8 grid grid-cols-1 gap-3.5 border-t border-slate-200 pt-7">
                  <div className="rounded-xl border border-slate-200/80 bg-[#f8fafc] px-5 py-4">
                    <dt className="text-[0.68rem] font-bold uppercase tracking-[0.18em] text-gold-700">
                      Headquarters
                    </dt>
                    <dd className="mt-1.5 font-display text-sm font-bold leading-snug text-navy-900">
                      Wilson Garden, Bengaluru, Karnataka
                    </dd>
                  </div>
                  <div className="rounded-xl border border-slate-200/80 bg-[#f8fafc] px-5 py-4">
                    <dt className="text-[0.68rem] font-bold uppercase tracking-[0.18em] text-gold-700">
                      Operating Focus
                    </dt>
                    <dd className="mt-2.5 flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center rounded-full border border-navy-900/15 bg-white px-3 py-1 font-display text-xs font-bold text-navy-900 shadow-sm">
                        Supplies
                      </span>
                      <span className="inline-flex items-center rounded-full border border-navy-900/15 bg-white px-3 py-1 font-display text-xs font-bold text-navy-900 shadow-sm">
                        Facility Solutions
                      </span>
                      <span className="inline-flex items-center rounded-full border border-navy-900/15 bg-white px-3 py-1 font-display text-xs font-bold text-navy-900 shadow-sm">
                        Technology
                      </span>
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="lg:col-span-6">
                <div className="relative mx-auto max-w-xl lg:max-w-none">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-4 -right-4 hidden h-3/4 w-3/4 rounded-3xl border-2 border-gold-500/45 sm:block"
                  />
                  <div
                    ref={introImageWrapRef}
                    className="about-img-frame relative aspect-[3/2] w-full overflow-hidden rounded-2xl border border-slate-200 bg-navy-900 shadow-2xl shadow-navy-900/15 will-change-[clip-path,transform]"
                  >
                    <img
                      ref={introImageRef}
                      src="/images/about-corporate.jpg"
                      alt="Business team meeting and handshake in a modern office"
                      loading="lazy"
                      className="about-img-zoom h-full w-full object-cover will-change-transform"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3. VERIFIED COMPANY STATISTICS */}
        <section
          id="about-stats"
          aria-label="Eagle Groups verified statistics"
          className="border-y border-slate-200 bg-[#f5f7fa] py-16 lg:py-20"
        >
          <div className="mx-auto max-w-7xl px-6 lg:px-10">
            <div
              ref={statsGridRef}
              className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4"
            >
              {VERIFIED_STATS.map((stat, idx) => {
                const Icon = stat.icon;
                return (
                  <div
                    key={stat.id}
                    onMouseMove={handleCardTilt}
                    onMouseLeave={resetCardTilt}
                    className="about-tilt-card flex flex-col items-center rounded-2xl border border-slate-200 bg-white px-5 py-8 text-center shadow-sm"
                  >
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-gold-500/35 bg-gold-500/12 text-gold-700">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <p
                      ref={(el) => {
                        statValRefs.current[idx] = el;
                      }}
                      className="font-numeric mt-4 text-4xl font-bold tracking-tight text-navy-900 sm:text-[2.75rem]"
                    >
                      {stat.target}
                      {stat.suffix}
                    </p>
                    <p className="mt-2 text-xs font-bold uppercase tracking-[0.2em] text-gold-700">
                      {stat.label}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">{stat.note}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 4. MISSION, VISION & CORE VALUES */}
        <section id="about-mvv" className="bg-white py-20 lg:py-28">
          <div className="mx-auto max-w-7xl px-6 lg:px-10">
            <div className="mx-auto max-w-2xl text-center">
              <span className="text-xs font-bold uppercase tracking-[0.24em] text-gold-700">
                Purpose &amp; Principles
              </span>
              <h2 className="mt-2.5 font-display text-3xl font-extrabold tracking-tight text-navy-900 sm:text-4xl">
                Mission, Vision &amp; Core Values
              </h2>
            </div>

            <div ref={mvGridRef} className="mt-12 grid gap-6 md:grid-cols-2">
              <article
                onMouseMove={handleCardTilt}
                onMouseLeave={resetCardTilt}
                className="about-tilt-card rounded-2xl border border-navy-800 bg-gradient-to-br from-[#101e35] to-[#1a345c] p-8 text-white shadow-lg sm:p-10"
              >
                <div className="flex items-center gap-3.5">
                  <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-gold-400/45 bg-gold-500/15 text-gold-400">
                    <Compass className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <h3 className="font-display text-2xl font-bold text-gold-300">
                    {about.vision.label}
                  </h3>
                </div>
                <p className="font-editorial mt-6 text-lg italic leading-relaxed text-slate-100 sm:text-xl">
                  “{about.vision.text}”
                </p>
              </article>

              <article
                onMouseMove={handleCardTilt}
                onMouseLeave={resetCardTilt}
                className="about-tilt-card rounded-2xl border border-gold-500/45 bg-[#f8fafc] p-8 text-navy-900 shadow-sm sm:p-10"
              >
                <div className="flex items-center gap-3.5">
                  <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-gold-500/40 bg-gold-500/15 text-gold-700">
                    <Target className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <h3 className="font-display text-2xl font-bold text-navy-900">
                    {about.mission.label}
                  </h3>
                </div>
                <p className="font-editorial mt-6 text-lg italic leading-relaxed text-navy-900 sm:text-xl">
                  “{about.mission.text}”
                </p>
              </article>
            </div>

            <div
              ref={valuesGridRef}
              className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4"
            >
              {about.values.map((v) => {
                const Icon = valueIcons[v.id] || ShieldCheck;
                return (
                  <div
                    key={v.id}
                    onMouseMove={handleCardTilt}
                    onMouseLeave={resetCardTilt}
                    className="about-tilt-card rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
                  >
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-gold-500/35 bg-gold-500/12 text-gold-700">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <h3 className="mt-4 font-display text-lg font-bold text-navy-900">{v.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">{v.description}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 5. OUR GROUP COMPANIES */}
        <section id="about-companies" className="border-t border-slate-200 bg-[#f5f7fa] py-20 lg:py-28">
          <div className="mx-auto max-w-7xl px-6 lg:px-10">
            <div className="max-w-2xl">
              <div className="mb-3 inline-flex items-center gap-3">
                <span className="h-[2px] w-9 bg-gold-500" aria-hidden="true" />
                <span className="text-xs font-bold uppercase tracking-[0.22em] text-gold-700">
                  Three Specialized Divisions
                </span>
              </div>
              <h2 className="font-display text-3xl font-extrabold tracking-tight text-navy-900 sm:text-4xl">
                Our Group Companies
              </h2>
            </div>

            <div
              ref={companiesGridRef}
              className="mt-12 grid grid-cols-1 gap-7 md:grid-cols-3"
            >
              {companies.map((c, idx) => {
                const href = c.externalUrl || c.route;
                const isExt = Boolean(c.externalUrl);
                const logoSrc = c.fullLogoSrc || DEFAULT_LOGOS[c.slug] || '/eagle-crest.png';

                const inner = (
                  <>
                    <div className="about-img-frame relative aspect-[16/11] w-full overflow-hidden bg-slate-100">
                      {c.cardImage && (
                        <img
                          src={c.cardImage}
                          alt={c.cardImageAlt || c.name}
                          loading="lazy"
                          className="about-img-zoom h-full w-full object-cover"
                        />
                      )}
                      <span className="absolute right-3 top-3 rounded-full bg-navy-900/85 px-2.5 py-1 font-numeric text-xs font-bold text-gold-300 backdrop-blur">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <div className="absolute bottom-3 left-4 flex h-12 w-12 items-center justify-center rounded-xl border border-gold-400/60 bg-white p-1 shadow-md">
                        <img
                          src={logoSrc}
                          alt={`${c.name} logo`}
                          className="h-full w-full object-contain"
                          loading="lazy"
                        />
                      </div>
                    </div>

                    <div className="flex flex-1 flex-col p-6">
                      <p className="text-[0.68rem] font-bold uppercase tracking-[0.18em] text-gold-700">
                        {c.heroTagline}
                      </p>
                      <h3 className="mt-1.5 font-display text-lg font-bold text-navy-900">
                        {c.name}
                      </h3>
                      <p className="mt-2.5 flex-1 text-sm leading-relaxed text-slate-600">
                        {c.oneLineDescription}
                      </p>
                      <span className="about-cta-btn mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-navy-900 group-hover:text-gold-700">
                        {isExt ? 'Visit Official Website' : 'View Services'}
                        <ArrowRight
                          className="h-4 w-4 transition-transform group-hover:translate-x-1"
                          aria-hidden="true"
                        />
                      </span>
                    </div>
                  </>
                );

                return isExt ? (
                  <a
                    key={c.slug}
                    href={href}
                    className="about-company-card group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
                  >
                    {inner}
                  </a>
                ) : (
                  <Link
                    key={c.slug}
                    to={href}
                    className="about-company-card group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
                  >
                    {inner}
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        {/* 6. COMPANY JOURNEY VERTICAL TIMELINE */}
        <section id="about-journey" className="bg-white py-20 lg:py-28">
          <div className="mx-auto max-w-6xl px-6 lg:px-10">
            <div className="mx-auto max-w-2xl text-center">
              <span className="text-xs font-bold uppercase tracking-[0.24em] text-gold-700">
                Our Journey
              </span>
              <h2 className="mt-2.5 font-display text-3xl font-extrabold tracking-tight text-navy-900 sm:text-4xl">
                Key Milestones
              </h2>
            </div>

            <div ref={timelineWrapRef} className="relative mt-14">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-4 left-5 top-4 w-[3px] rounded-full bg-slate-200 lg:left-1/2 lg:-translate-x-1/2"
              />
              <span
                ref={timelineLineRef}
                aria-hidden="true"
                className="pointer-events-none absolute bottom-4 left-5 top-4 w-[3px] rounded-full bg-gradient-to-b from-gold-400 via-gold-500 to-navy-900 will-change-transform lg:left-1/2 lg:-translate-x-1/2"
              />

              <div ref={timelineItemsRef} className="space-y-10 lg:space-y-14">
                {COMPANY_JOURNEY.map((item, idx) => {
                  const Icon = item.icon;
                  const isEven = idx % 2 === 0;
                  return (
                    <div
                      key={item.id}
                      className="relative grid grid-cols-1 pl-14 lg:grid-cols-2 lg:gap-14 lg:pl-0"
                    >
                      <span
                        data-journey-dot
                        aria-hidden="true"
                        className="absolute left-0 top-5 z-10 flex h-11 w-11 items-center justify-center rounded-full border-4 border-white bg-navy-900 text-gold-400 shadow-lg will-change-transform lg:left-1/2 lg:-translate-x-1/2"
                      >
                        <Icon className="h-4 w-4" />
                      </span>

                      <div className={isEven ? 'lg:col-start-1 lg:pr-4' : 'lg:col-start-2 lg:pl-4'}>
                        <article
                          data-journey-card
                          className="about-timeline-card rounded-2xl border border-slate-200 bg-[#f8fafc] p-6 shadow-sm will-change-transform sm:p-7"
                        >
                          <span className="inline-block rounded-full border border-gold-500/40 bg-gold-500/12 px-3 py-1 font-numeric text-xs font-bold uppercase tracking-[0.14em] text-gold-700">
                            {item.badge}
                          </span>
                          <h3 className="mt-3 font-display text-xl font-bold text-navy-900">
                            {item.title}
                          </h3>
                          <p className="mt-2 text-sm leading-relaxed text-slate-600">
                            {item.description}
                          </p>
                        </article>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      </div>
    </PageTransition>
  );
}
