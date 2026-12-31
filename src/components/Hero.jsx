import { useEffect, useRef } from 'react';
import { ArrowRight, ChevronDown } from 'lucide-react';
import { gsap, ScrollTrigger } from '../lib/gsap';
import { HeroWingBackground } from './HeroWingBackground';

export function Hero() {
  const sectionRef = useRef(null);
  const bgImageRef = useRef(null);
  const transitionScrimRef = useRef(null);
  const eyebrowRef = useRef(null);
  const headingLine1Ref = useRef(null);
  const headingLine2Ref = useRef(null);
  const dividerRef = useRef(null);
  const descriptionRef = useRef(null);
  const ctaRef = useRef(null);
  const contentGroupRef = useRef(null);
  const scrollHintRef = useRef(null);
  const scrollDotRef = useRef(null);

  useEffect(() => {
    if (!sectionRef.current) return undefined;

    const mm = gsap.matchMedia();

    // Full choreography only when reduced motion is not requested
    mm.add(
      {
        desktop: '(min-width: 768px) and (prefers-reduced-motion: no-preference)',
        mobile: '(max-width: 767px) and (prefers-reduced-motion: no-preference)',
      },
      (context) => {
        const { desktop } = context.conditions;

        // -----------------------------------------------------------------
        // 1. Entrance timeline (load): heading upward mask reveal, desc, CTA
        // -----------------------------------------------------------------
        const introTl = gsap.timeline({ defaults: { ease: 'power3.out' } });

        introTl
          .from(eyebrowRef.current, {
            opacity: 0,
            y: 16,
            duration: 0.65,
          })
          .from(
            [headingLine1Ref.current, headingLine2Ref.current],
            {
              yPercent: 112,
              opacity: 0,
              duration: 0.9,
              stagger: 0.14,
              ease: 'power4.out',
            },
            '-=0.35'
          )
          .from(
            dividerRef.current,
            {
              scaleX: 0,
              opacity: 0,
              duration: 0.65,
              transformOrigin: 'center center',
            },
            '-=0.45'
          )
          .from(
            descriptionRef.current,
            {
              opacity: 0,
              y: 18,
              duration: 0.72,
            },
            '-=0.38'
          )
          .from(
            ctaRef.current,
            {
              opacity: 0,
              y: 16,
              scale: 0.96,
              duration: 0.65,
            },
            '-=0.4'
          )
          .from(
            scrollHintRef.current,
            {
              opacity: 0,
              y: 18,
              duration: 0.65,
            },
            '-=0.35'
          );

        // Subtle, calm pulse on the scroll indicator dot
        if (scrollDotRef.current) {
          gsap.to(scrollDotRef.current, {
            y: 6,
            opacity: 0.4,
            duration: 1.5,
            repeat: -1,
            yoyo: true,
            ease: 'sine.inOut',
          });
        }

        // -----------------------------------------------------------------
        // 2. Pinned scroll-scrubbed timeline: zoom bg, fade content,
        //    dark scrim transition into #about (#070d18)
        // -----------------------------------------------------------------
        const scrollTl = gsap.timeline({
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top top',
            end: desktop ? '+=95%' : '+=55%',
            pin: true,
            anticipatePin: 1,
            scrub: 0.85,
            invalidateOnRefresh: true,
          },
        });

        // Slowly zoom & drift corporate building background while scrolling
        scrollTl.to(
          bgImageRef.current,
          {
            scale: desktop ? 1.24 : 1.16,
            yPercent: desktop ? 8 : 5,
            ease: 'none',
          },
          0
        );

        // Smooth transition scrim fading hero gently toward clean white #about
        scrollTl.to(
          transitionScrimRef.current,
          {
            opacity: 0.72,
            ease: 'power1.inOut',
          },
          0.1
        );

        // Hero content moves upward & fades out cleanly during scroll
        scrollTl.to(
          contentGroupRef.current,
          {
            y: desktop ? -96 : -56,
            opacity: 0,
            scale: 0.97,
            ease: 'power2.in',
          },
          0
        );

        // Scroll indicator exits first
        scrollTl.to(
          scrollHintRef.current,
          {
            y: 18,
            opacity: 0,
            duration: 0.35,
            ease: 'power1.in',
          },
          0
        );
      },
      sectionRef.current
    );

    // Refresh ScrollTrigger once images/fonts settle so pin spacing is exact
    const refreshId = window.setTimeout(() => ScrollTrigger.refresh(), 250);

    return () => {
      window.clearTimeout(refreshId);
      mm.revert();
    };
  }, []);

  return (
    <section
      id="home"
      ref={sectionRef}
      className="relative flex min-h-[100svh] flex-col justify-between overflow-x-clip overflow-y-hidden bg-[#101e35] pt-[5.25rem] text-white"
    >
      {/* Full-bleed corporate building background with GSAP scrubbed zoom */}
      <img
        ref={bgImageRef}
        src="/images/hero-corporate.jpg"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full scale-[1.03] object-cover object-center will-change-transform"
      />

      {/* Clean, clear deep navy overlay so the building stays crisp and vivid */}
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0e1f38]/76 via-[#102542]/60 to-[#0f213b]/80"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(16,37,66,0.12)_0%,rgba(10,22,40,0.62)_85%)]"
        aria-hidden="true"
      />

      {/* Smooth scroll-transition scrim blending seamlessly into dark-navy Visiting Card banner */}
      <div
        ref={transitionScrimRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#102542]/50 via-[#101e35]/78 to-[#101e35] opacity-0 will-change-[opacity]"
      />

      {/* Subtle animated wing SVG */}
      <HeroWingBackground />

      {/* Main Centered Cinematic Content */}
      <div
        ref={contentGroupRef}
        className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center px-5 py-14 text-center will-change-transform sm:px-8 lg:py-20"
      >
        <div
          ref={eyebrowRef}
          className="mb-6 inline-flex items-center gap-3"
        >
          <span className="h-[2px] w-9 bg-gold-500" aria-hidden="true" />
          <span className="text-[0.68rem] font-semibold uppercase tracking-[0.22em] text-gold-400 sm:text-xs">
            Supplies · Facility Solutions · Technology
          </span>
        </div>

        {/* Masked upward text reveal heading */}
        <h1 className="font-display text-[1.4rem] font-extrabold uppercase leading-[1.1] tracking-[0.03em] text-white sm:text-4xl md:text-[2.95rem] lg:text-[3.75rem] xl:text-[4.25rem]">
          <span className="block overflow-hidden pb-1">
            <span ref={headingLine1Ref} className="block whitespace-nowrap will-change-transform">
              BUILDING TRUST THROUGH
            </span>
          </span>
          <span className="block overflow-hidden pb-1">
            <span
              ref={headingLine2Ref}
              className="text-gold-gradient block whitespace-nowrap will-change-transform"
            >
              EXCELLENCE &amp; INNOVATION
            </span>
          </span>
        </h1>

        <span
          ref={dividerRef}
          aria-hidden="true"
          className="gold-hairline mt-6 block h-[2px] w-40 will-change-transform sm:w-56"
        />

        <p
          ref={descriptionRef}
          className="mt-6 max-w-2xl text-base leading-relaxed text-slate-200/95 sm:text-lg"
        >
          Eagle Group unites three specialized companies — Eagle Enterprises, Eagle Global
          Facility Solution Pvt. Ltd., and Eagle Vision Tech — delivering dependable industrial
          supplies, integrated facility management, and modern technology solutions.
        </p>

        <div
          ref={ctaRef}
          className="mt-9 flex w-full flex-col items-center justify-center gap-4 will-change-transform sm:w-auto sm:flex-row"
        >
          <a
            href="#about"
            className="group inline-flex w-full items-center justify-center gap-2.5 rounded-full bg-gold-500 px-8 py-4 text-sm font-bold uppercase tracking-[0.12em] text-[#050911] shadow-[0_14px_40px_-10px_rgba(208,172,81,0.65)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-gold-300 sm:w-auto"
          >
            Explore More
            <ArrowRight
              className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
              aria-hidden="true"
            />
          </a>

          <a
            href="#companies"
            className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-gold-500/45 bg-[#050911]/60 px-8 py-4 text-sm font-semibold uppercase tracking-[0.12em] text-gold-300 backdrop-blur-md transition-all duration-300 hover:-translate-y-0.5 hover:border-gold-300 hover:bg-gold-500/15 hover:text-white sm:w-auto"
          >
            Our Companies
          </a>
        </div>
      </div>

      {/* Scroll-Down Indicator */}
      <div className="relative z-10 mx-auto w-full max-w-6xl px-5 pb-8 sm:px-8">
        <div ref={scrollHintRef} className="flex justify-center will-change-transform">
          <a
            href="#visiting-cards"
            aria-label="Scroll down to Business Card section"
            className="group inline-flex flex-col items-center gap-1.5 text-gold-300/85 transition-colors hover:text-gold-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400"
          >
            <span className="text-[0.64rem] font-semibold uppercase tracking-[0.28em]">
              Scroll Down
            </span>
            <span className="flex h-9 w-6 items-start justify-center rounded-full border border-gold-400/60 p-1.5">
              <span
                ref={scrollDotRef}
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-gold-400 will-change-transform"
              />
            </span>
            <ChevronDown
              className="h-3.5 w-3.5 text-gold-400 transition-transform duration-200 group-hover:translate-y-0.5"
              aria-hidden="true"
            />
          </a>
        </div>
      </div>

      {/* Clean subtle white edge connecting smoothly into About Us */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-gold-500/70 via-gold-400 to-gold-500/70"
        aria-hidden="true"
      />
    </section>
  );
}
