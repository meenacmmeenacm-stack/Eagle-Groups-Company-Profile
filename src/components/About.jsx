import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  CalendarClock,
  MapPin,
  Users,
} from 'lucide-react';
import { siteContent } from '../data/siteContent';
import { supabase } from '../lib/supabase';
import { gsap } from '../lib/gsap';
import { VisionMissionEditorial } from './VisionMissionEditorial';

export function About() {
  const { about } = siteContent;
  const [liveAbout, setLiveAbout] = useState(null);

  const sectionRef = useRef(null);
  const topLineRef = useRef(null);
  const headerRef = useRef(null);
  const introColRef = useRef(null);
  const imageWrapRef = useRef(null);
  const imageRef = useRef(null);
  const frameRef = useRef(null);
  const statsSectionRef = useRef(null);
  const statNumberRefs = useRef([]);

  const yearsSince2018 = Math.max(1, new Date().getFullYear() - 2018);

  // Strictly verified figures only (no fabricated Projects Completed count)
  const verifiedStats = [
    {
      id: 'experience',
      icon: CalendarClock,
      target: yearsSince2018,
      suffix: '+',
      label: 'Years of Experience',
      note: 'Since 2018',
    },
    {
      id: 'companies',
      icon: Building2,
      target: 3,
      suffix: '',
      label: 'Group Companies',
      note: 'Specialized Divisions',
    },
    {
      id: 'clients',
      icon: Users,
      target: 100,
      suffix: '+',
      label: 'Happy Clients',
      note: 'Verified Base',
    },
    {
      id: 'states',
      icon: MapPin,
      target: 8,
      suffix: '+',
      label: 'States Served',
      note: '4 Branches',
    },
  ];

  // Reuse existing Admin -> About Us (`public.about_content` row id=1) when available
  useEffect(() => {
    if (!supabase) return undefined;
    let active = true;
    supabase
      .from('about_content')
      .select('intro, history, mission, vision, core_values, image_url')
      .eq('id', 1)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!active || error || !data) return;
        setLiveAbout(data);
      })
      .catch(() => { });
    return () => {
      active = false;
    };
  }, []);

  const introParagraph = liveAbout?.intro?.trim() || about.story[0];
  const overviewParagraph = liveAbout?.history?.trim() || about.story[1];
  const visionText = liveAbout?.vision?.trim() || about.vision.text;
  const missionText = liveAbout?.mission?.trim() || about.mission.text;
  const buildingImageSrc = liveAbout?.image_url?.trim() || '/images/hero-corporate.jpg';

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return undefined;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return undefined;

    const mm = gsap.matchMedia();

    // Scroll-scrubbed building image clip-path + parallax + gold frame drift
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      if (imageWrapRef.current) {
        gsap.fromTo(
          imageWrapRef.current,
          { clipPath: 'inset(6% 0% 6% 0% round 16px)' },
          {
            clipPath: 'inset(0% 0% 0% 0% round 16px)',
            ease: 'power2.out',
            scrollTrigger: {
              trigger: imageWrapRef.current,
              start: 'top 90%',
              end: 'top 42%',
              scrub: 0.65,
            },
          }
        );
      }

      if (imageRef.current && imageWrapRef.current) {
        gsap.fromTo(
          imageRef.current,
          { yPercent: -6, scale: 1.12 },
          {
            yPercent: 6,
            scale: 1.03,
            ease: 'none',
            scrollTrigger: {
              trigger: imageWrapRef.current,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.75,
            },
          }
        );
      }

      if (frameRef.current && imageWrapRef.current) {
        gsap.to(frameRef.current, {
          y: -20,
          x: 8,
          ease: 'none',
          scrollTrigger: {
            trigger: imageWrapRef.current,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.85,
          },
        });
      }
    }, sectionRef.current);

    // Safe IntersectionObserver reveals (y-only, zero opacity:0 traps)
    const observers = [];

    const observeReveal = (targetEl, getChildren, opts = {}) => {
      if (!targetEl || typeof IntersectionObserver === 'undefined') return;
      let done = false;
      const obs = new IntersectionObserver(
        (entries) => {
          if (done || !entries.some((e) => e.isIntersecting)) return;
          done = true;
          obs.disconnect();
          const nodes = getChildren(targetEl).filter(Boolean);
          if (nodes.length === 0) return;
          gsap.fromTo(
            nodes,
            { y: opts.y ?? 20 },
            {
              y: 0,
              duration: opts.duration ?? 0.65,
              stagger: opts.stagger ?? 0.08,
              ease: 'power2.out',
              clearProps: 'transform',
            }
          );
          opts.onEnter?.();
        },
        { threshold: 0.04, rootMargin: '80px 0px' }
      );
      obs.observe(targetEl);
      observers.push(obs);
    };

    observeReveal(headerRef.current, (node) => Array.from(node.children), {
      onEnter: () => {
        if (topLineRef.current) {
          gsap.fromTo(
            topLineRef.current,
            { scaleX: 0, transformOrigin: 'center center' },
            { scaleX: 1, duration: 0.85, ease: 'power3.out', clearProps: 'transform' }
          );
        }
      },
    });
    observeReveal(introColRef.current, (node) => Array.from(node.children), { stagger: 0.07 });

    // Statistics count-up from 0 to verified targets on viewport enter
    if (statsSectionRef.current && typeof IntersectionObserver !== 'undefined') {
      let counted = false;
      const statsObs = new IntersectionObserver(
        (entries) => {
          if (counted || !entries.some((e) => e.isIntersecting)) return;
          counted = true;
          statsObs.disconnect();

          const cards = Array.from(statsSectionRef.current.children);
          gsap.fromTo(
            cards,
            { y: 22 },
            { y: 0, duration: 0.62, stagger: 0.09, ease: 'power2.out', clearProps: 'transform' }
          );

          statNumberRefs.current.forEach((node, idx) => {
            if (!node) return;
            const { target, suffix } = verifiedStats[idx];
            const counter = { val: 0 };
            gsap.to(counter, {
              val: target,
              duration: 1.5,
              delay: idx * 0.1,
              ease: 'power2.out',
              snap: { val: 1 },
              onUpdate: () => {
                node.textContent = `${Math.round(counter.val)}${suffix}`;
              },
            });
          });
        },
        { threshold: 0.12, rootMargin: '60px 0px' }
      );
      statsObs.observe(statsSectionRef.current);
      observers.push(statsObs);
    }

    return () => {
      observers.forEach((o) => o.disconnect());
      mm.revert();
    };
  }, []);

  return (
    <section
      id="about"
      ref={sectionRef}
      aria-labelledby="company-profile-heading"
      className="relative overflow-x-clip bg-white py-20 text-navy-900 lg:py-24"
    >
      {/* Top animated gold hairline */}
      <div
        ref={topLineRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px gold-hairline will-change-transform"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-6 lg:px-10">
        {/* 1. COMPANY PROFILE HERO HEADER */}
        <div ref={headerRef} className="max-w-3xl">
          <div className="mb-4 inline-flex items-center gap-3">
            <span className="h-[2px] w-10 bg-gold-500" aria-hidden="true" />
            <span className="text-xs font-semibold uppercase tracking-[0.26em] text-gold-700">
              About Eagle Group
            </span>
          </div>

          <h2
            id="company-profile-heading"
            className="font-display text-3xl font-extrabold leading-[1.08] tracking-tight text-navy-900 sm:text-5xl"
          >
            Building Excellence.{' '}
            <span className="font-editorial italic font-semibold tracking-normal text-gold-gradient-dark">
              Creating Opportunities.
            </span>
          </h2>

          <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
            Discover Eagle Group, our vision, our values and our commitment to creating
            sustainable business growth.
          </p>
        </div>

        {/* 2. TWO-COLUMN LAYOUT: INTRODUCTION + CORPORATE BUILDING IMAGE */}
        <div className="mt-14 grid items-center gap-12 lg:grid-cols-12 lg:gap-16">
          {/* LEFT: Company Profile Intro & Read More */}
          <div ref={introColRef} className="lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-gold-500/40 bg-gold-500/10 px-4 py-1.5 text-[0.7rem] font-bold uppercase tracking-[0.2em] text-gold-700">
              Company Profile
            </div>

            <h3 className="mt-5 font-display text-2xl font-bold leading-snug text-navy-900 sm:text-3xl">
              {about.title}
            </h3>

            <p className="mt-5 text-base leading-relaxed text-slate-700">
              {introParagraph}
            </p>

            <p className="mt-4 text-sm leading-relaxed text-slate-600 sm:text-base">
              {overviewParagraph}
            </p>

            {/* Quick verified profile line — aligned, padded, balanced two-column panel */}
            <div className="mt-7 grid grid-cols-1 overflow-hidden rounded-xl border border-slate-200/90 bg-[#FAF9F5] sm:grid-cols-[0.82fr_1.18fr] sm:divide-x sm:divide-slate-200/90">
              <div className="flex flex-col justify-center px-5 py-4">
                <p className="text-[0.68rem] font-bold uppercase tracking-[0.18em] text-gold-700">
                  Headquarters
                </p>
                <p className="mt-1.5 text-sm font-semibold leading-snug text-navy-900">
                  Wilson Garden, Bengaluru
                </p>
              </div>
              <div className="flex flex-col justify-center border-t border-slate-200/90 px-5 py-4 sm:border-t-0">
                <p className="text-[0.68rem] font-bold uppercase tracking-[0.18em] text-gold-700">
                  Operating Focus
                </p>
                <p className="mt-1.5 text-sm font-semibold leading-snug text-navy-900">
                  Supplies · Facility Solutions · Technology
                </p>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                to="/about"
                className="group inline-flex items-center gap-2.5 rounded-full bg-navy-900 px-7 py-3.5 text-sm font-bold uppercase tracking-[0.1em] text-white shadow-md shadow-navy-900/15 transition-all duration-300 hover:-translate-y-0.5 hover:bg-gold-500 hover:text-navy-950"
              >
                Read More
                <ArrowRight
                  className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </Link>
              <a
                href="#companies"
                className="inline-flex items-center gap-2 rounded-full border border-navy-900/20 bg-white px-6 py-3.5 text-xs font-bold uppercase tracking-[0.12em] text-navy-900 transition-colors hover:border-gold-500 hover:bg-gold-500/10 hover:text-navy-950"
              >
                Explore Group Companies
              </a>
            </div>
          </div>

          {/* RIGHT: Premium Corporate Building Image with Gold Frame */}
          <div className="lg:col-span-6">
            <div className="relative mx-auto max-w-xl lg:max-w-none">
              <div
                ref={frameRef}
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-5 -right-5 hidden h-4/5 w-4/5 rounded-3xl border-2 border-gold-500/45 will-change-transform sm:block"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -left-3 -top-3 hidden h-20 w-20 rounded-tl-2xl border-l-2 border-t-2 border-gold-500/75 sm:block"
              />
              <div
                ref={imageWrapRef}
                className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 shadow-[0_24px_55px_-20px_rgba(16,30,53,0.28)] will-change-[clip-path] lg:aspect-[5/4.4]"
              >
                <img
                  ref={imageRef}
                  src={buildingImageSrc}
                  alt="Modern glass corporate headquarters building representing Eagle Group"
                  loading="lazy"
                  className="h-full w-full object-cover object-center will-change-transform"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-navy-950/82 via-navy-950/15 to-transparent"
                />
                <div className="pointer-events-none absolute inset-x-6 bottom-6 border-l-2 border-gold-400 pl-4">
                  <p className="text-[0.68rem] font-semibold uppercase tracking-[0.22em] text-gold-300">
                    Bengaluru, Karnataka · Est. 2018
                  </p>
                  <p className="mt-1 font-display text-lg font-bold text-white">
                    Three Specialized Companies. One Trusted Group.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 3. ANIMATED COMPANY STATISTICS (compact aligned corporate strip) */}
        <div
          ref={statsSectionRef}
          aria-label="Eagle Group key statistics"
          className="relative mt-10 grid w-full grid-cols-2 overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-[0_10px_28px_-20px_rgba(16,30,53,0.18)] lg:grid-cols-4"
        >
          {/* Subtle top gold hairline accent spanning full strip */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#C5A34A]/80 to-transparent"
          />

          {verifiedStats.map((stat, idx) => {
            const Icon = stat.icon;
            const borderClass = [
              idx % 2 === 1 ? 'border-l border-slate-200/80' : '',
              idx >= 2 ? 'border-t border-slate-200/80 lg:border-t-0' : '',
              idx >= 1 ? 'lg:border-l lg:border-slate-200/80' : '',
            ]
              .filter(Boolean)
              .join(' ');

            return (
              <div
                key={stat.id}
                className={`group flex flex-col items-center justify-center px-4 py-5 text-center transition-colors duration-300 hover:bg-[#FAF9F5] sm:px-5 sm:py-5 ${borderClass}`}
              >
                <span className="mb-2.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#C5A34A]/40 bg-[#C5A34A]/10 text-[#9f7c28] transition-colors duration-300 group-hover:border-[#10243F] group-hover:bg-[#10243F] group-hover:text-[#e4c36d]">
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                </span>

                <p
                  ref={(el) => {
                    statNumberRefs.current[idx] = el;
                  }}
                  className="font-numeric text-[1.75rem] font-bold leading-none tracking-tight text-[#10243F] tabular-nums sm:text-[2rem]"
                >
                  {stat.target}
                  {stat.suffix}
                </p>

                <span
                  aria-hidden="true"
                  className="my-2 block h-[1.5px] w-6 rounded-full bg-[#C5A34A] transition-all duration-300 group-hover:w-9"
                />

                <p className="text-[0.62rem] font-bold uppercase leading-snug tracking-[0.16em] text-[#10243F] sm:whitespace-nowrap sm:text-[0.64rem]">
                  {stat.label}
                </p>

                <p className="mt-0.5 text-[0.7rem] font-medium text-[#52647A]">
                  {stat.note}
                </p>
              </div>
            );
          })}
        </div>

        {/* 4. ASYMMETRIC EDITORIAL VISION & MISSION */}
        <VisionMissionEditorial
          visionLabel={about.vision.label}
          missionLabel={about.mission.label}
          visionText={visionText}
          missionText={missionText}
        />
      </div>

      {/* Subtle divider line flowing smoothly into Why Choose Us */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-slate-200"
      />
    </section>
  );
}
