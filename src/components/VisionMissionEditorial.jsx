import { useEffect, useRef } from 'react';
import { gsap } from '../lib/gsap';
import './VisionMissionEditorial.css';

function CompassIllustration() {
  return (
    <svg
      viewBox="0 0 64 64"
      className="h-10 w-10 shrink-0 sm:h-11 sm:w-11"
      fill="none"
      aria-hidden="true"
    >
      <circle
        cx="32"
        cy="32"
        r="27"
        stroke="#C5A34A"
        strokeWidth="1.25"
        strokeDasharray="3 4"
        className="vm-compass-ring"
      />
      <circle cx="32" cy="32" r="22" stroke="#C5A34A" strokeWidth="1.35" opacity="0.7" />
      {/* Cardinal ticks */}
      <path d="M32 6v5M32 53v5M6 32h5M53 32h5" stroke="#C5A34A" strokeWidth="1.5" strokeLinecap="round" />
      {/* Animated needle */}
      <g className="vm-compass-needle">
        <polygon points="32,12 36.5,32 27.5,32" fill="#C5A34A" />
        <polygon points="32,52 36.5,32 27.5,32" fill="#10243F" opacity="0.88" />
        <circle cx="32" cy="32" r="2.8" fill="#FAF9F5" stroke="#C5A34A" strokeWidth="1.25" />
      </g>
    </svg>
  );
}

function TargetIllustration() {
  return (
    <svg
      viewBox="0 0 64 64"
      className="h-10 w-10 shrink-0 sm:h-11 sm:w-11"
      fill="none"
      aria-hidden="true"
    >
      <circle
        cx="32"
        cy="32"
        r="26"
        stroke="#E6C873"
        strokeWidth="1.15"
        opacity="0.55"
        className="vm-target-pulse"
      />
      <circle
        cx="32"
        cy="32"
        r="17"
        stroke="#D8B45A"
        strokeWidth="1.4"
        opacity="0.8"
        className="vm-target-pulse vm-target-pulse--delay"
      />
      <path
        d="M32 4v8M32 52v8M4 32h8M52 32h8"
        stroke="#D8B45A"
        strokeWidth="1.35"
        strokeLinecap="round"
        opacity="0.7"
      />
      <circle cx="32" cy="32" r="8.5" stroke="#F0DC9E" strokeWidth="1.5" />
      <circle cx="32" cy="32" r="3.8" fill="#D8B45A" />
    </svg>
  );
}

export function VisionMissionEditorial({
  visionLabel = 'Our Vision',
  missionLabel = 'Our Mission',
  visionText = 'To be a trusted group known for dependable service in every market we enter.',
  missionText = 'To deliver on time, at a fair price, with safety and honesty.',
}) {
  const bandRef = useRef(null);
  const visionRef = useRef(null);
  const missionRef = useRef(null);
  const dividerVRef = useRef(null);
  const dividerHRef = useRef(null);

  const isDefaultVision =
    visionText.trim().toLowerCase() ===
    'to be a trusted group known for dependable service in every market we enter.';
  const isDefaultMission =
    missionText.trim().toLowerCase() ===
    'to deliver on time, at a fair price, with safety and honesty.';

  useEffect(() => {
    const el = bandRef.current;
    if (!el) return undefined;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return undefined;

    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      if (visionRef.current) {
        gsap.fromTo(
          Array.from(visionRef.current.children),
          { x: -26, y: 14, opacity: 0.25 },
          {
            x: 0,
            y: 0,
            opacity: 1,
            duration: 0.85,
            stagger: 0.09,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: el,
              start: 'top 84%',
              toggleActions: 'play none none none',
            },
          }
        );
      }

      if (missionRef.current) {
        gsap.fromTo(
          Array.from(missionRef.current.children),
          { x: 26, y: 14, opacity: 0.25 },
          {
            x: 0,
            y: 0,
            opacity: 1,
            duration: 0.85,
            stagger: 0.09,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: el,
              start: 'top 84%',
              toggleActions: 'play none none none',
            },
          }
        );
      }

      if (dividerVRef.current) {
        gsap.fromTo(
          dividerVRef.current,
          { scaleY: 0 },
          {
            scaleY: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: el,
              start: 'top 88%',
              end: 'center 55%',
              scrub: 0.65,
            },
          }
        );
      }

      if (dividerHRef.current) {
        gsap.fromTo(
          dividerHRef.current,
          { scaleX: 0 },
          {
            scaleX: 1,
            duration: 0.9,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: el,
              start: 'top 80%',
              toggleActions: 'play none none none',
            },
          }
        );
      }
    }, el);

    return () => mm.revert();
  }, []);

  return (
    <div
      ref={bandRef}
      aria-label="Our Vision and Our Mission"
      className="vm-editorial-band mt-12 grid grid-cols-1 items-stretch rounded-2xl border border-[#e7e2d3]/80 md:grid-cols-[1.04fr_0.96fr]"
    >
      {/* LEFT SIDE – OUR VISION (Clean Ivory Editorial Canvas) */}
      <article className="vm-vision-panel justify-start px-6 py-9 sm:px-9 sm:py-10 lg:px-11 lg:py-11">
        {/* Subtle animated orbital corner motif replacing 01 */}
        <svg viewBox="0 0 148 148" fill="none" className="vm-corner-motif" aria-hidden="true">
          <circle cx="74" cy="74" r="56" stroke="#C5A34A" strokeWidth="1" strokeDasharray="4 6" opacity="0.32" className="vm-corner-spin" />
          <circle cx="74" cy="74" r="38" stroke="#C5A34A" strokeWidth="0.9" opacity="0.22" className="vm-corner-pulse" />
        </svg>

        <div ref={visionRef} className="relative z-10 flex h-full max-w-md flex-col">
          <div className="flex items-center gap-3">
            <CompassIllustration />
            <div className="flex items-center gap-2.5">
              <span className="h-px w-7 bg-[#C5A34A]" aria-hidden="true" />
              <span className="text-[0.66rem] font-bold uppercase tracking-[0.24em] text-[#9f7c28]">
                Guiding Direction
              </span>
            </div>
          </div>

          <h3 className="mt-4 font-display text-2xl font-extrabold leading-tight tracking-tight text-[#10243F] sm:text-[1.9rem] lg:text-[2.1rem]">
            {visionLabel}
          </h3>

          <blockquote className="mt-3 font-editorial text-[1.05rem] italic leading-[1.58] text-[#10243F] sm:text-[1.16rem]">
            {isDefaultVision ? (
              <>
                “To be a{' '}
                <span className="font-semibold text-[#9f7c28]">trusted group</span>{' '}
                known for{' '}
                <span className="font-semibold text-[#9f7c28]">dependable service</span>{' '}
                in every market we enter.”
              </>
            ) : (
              <>“{visionText}”</>
            )}
          </blockquote>

          <span
            aria-hidden="true"
            className="vm-accent-rule mt-5 block h-[1.5px] w-12 bg-gradient-to-r from-[#C5A34A] to-transparent"
          />
        </div>
      </article>

      {/* Mobile refined horizontal gold divider */}
      <div
        ref={dividerHRef}
        aria-hidden="true"
        className="vm-divider-h md:hidden"
      />

      {/* Desktop/Tablet thin vertical gold dividing line drawing on scroll */}
      <div
        aria-hidden="true"
        className="pointer-events-none hidden md:block"
        style={{
          position: 'absolute',
          top: 0,
          bottom: 0,
          left: '52%',
          transform: 'translateX(-50%)',
          zIndex: 20,
          width: '2px',
        }}
      >
        <div ref={dividerVRef} className="vm-divider-v left-0" />
        <span className="vm-divider-spark" />
      </div>

      {/* RIGHT SIDE – OUR MISSION (Deep Navy Editorial Canvas with Gold Accents) */}
      <article className="vm-mission-panel justify-start px-6 py-9 sm:px-9 sm:py-10 lg:px-11 lg:py-11">
        {/* Subtle animated orbital corner motif replacing 02 */}
        <svg viewBox="0 0 148 148" fill="none" className="vm-corner-motif" aria-hidden="true">
          <circle cx="74" cy="74" r="56" stroke="#E6C873" strokeWidth="1" strokeDasharray="4 6" opacity="0.28" className="vm-corner-spin--rev" />
          <circle cx="74" cy="74" r="38" stroke="#D8B45A" strokeWidth="0.9" opacity="0.2" className="vm-corner-pulse" />
        </svg>

        <div ref={missionRef} className="relative z-10 flex h-full max-w-md flex-col">
          <div className="flex items-center gap-3">
            <TargetIllustration />
            <div className="flex items-center gap-2.5">
              <span className="h-px w-7 bg-[#D8B45A]" aria-hidden="true" />
              <span className="text-[0.66rem] font-bold uppercase tracking-[0.24em] text-[#E6C873]">
                Everyday Purpose
              </span>
            </div>
          </div>

          <h3 className="mt-4 font-display text-2xl font-extrabold leading-tight tracking-tight text-white sm:text-[1.9rem] lg:text-[2.1rem]">
            {missionLabel}
          </h3>

          <blockquote className="mt-3 font-editorial text-[1.05rem] italic leading-[1.58] text-slate-100 sm:text-[1.16rem]">
            {isDefaultMission ? (
              <>
                “To deliver{' '}
                <span className="font-semibold text-[#E6C873]">on time</span>, at a
                fair price, with{' '}
                <span className="font-semibold text-[#E6C873]">safety and honesty</span>.”
              </>
            ) : (
              <>“{missionText}”</>
            )}
          </blockquote>

          <span
            aria-hidden="true"
            className="vm-accent-rule mt-5 block h-[1.5px] w-12 bg-gradient-to-r from-[#D8B45A] to-transparent"
          />
        </div>
      </article>
    </div>
  );
}
