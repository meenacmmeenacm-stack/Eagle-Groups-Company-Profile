import { useEffect, useRef, useState } from 'react';
import {
  Award,
  Handshake,
  Lightbulb,
  ShieldCheck,
  UserCheck,
  Users,
} from 'lucide-react';
import './WhyChooseUs.css';

const REASONS = [
  {
    number: '01',
    title: 'Quality Excellence',
    description: 'Commitment to maintaining high standards across our business operations.',
    icon: Award,
  },
  {
    number: '02',
    title: 'Customer Satisfaction',
    description: 'Focus on building long-term customer relationships.',
    icon: Users,
  },
  {
    number: '03',
    title: 'Innovation & Growth',
    description: 'Continuous improvement and forward-thinking solutions.',
    icon: Lightbulb,
  },
  {
    number: '04',
    title: 'Experienced Team',
    description: 'Professional people working towards shared goals.',
    icon: UserCheck,
  },
  {
    number: '05',
    title: 'Trusted Partnerships',
    description: 'Building reliable and lasting business relationships.',
    icon: Handshake,
  },
  {
    number: '06',
    title: 'Professional Commitment',
    description: 'Delivering dependable service with responsibility.',
    icon: ShieldCheck,
  },
];

export function WhyChooseUs() {
  const sectionRef = useRef(null);
  const [inView, setInView] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const node = sectionRef.current;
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

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1 }
    );
    observer.observe(node);

    return () => observer.disconnect();
  }, []);

  return (
    <section
      id="why-choose-us"
      ref={sectionRef}
      aria-labelledby="why-choose-heading"
      className={`wcu-showcase-section relative z-10 scroll-mt-[5.25rem] overflow-x-clip border-y border-[#e7e2d3] py-8 sm:py-10 lg:py-12 ${
        inView ? 'wcu-in' : ''
      }`}
    >
      <div className="mx-auto w-full max-w-7xl px-6 lg:px-10">
        {/* Accessible heading & intro equivalent (visual left side stays untouched in image) */}
        <h2 id="why-choose-heading" className="sr-only">
          Why Choose Eagle Groups?
        </h2>
        <p className="sr-only">
          We combine expertise, innovation and a customer-first approach to deliver reliable,
          sustainable and long-term business solutions.
        </p>

        <div className="wcu-showcase-frame mx-auto w-full max-w-[calc((100svh-7.5rem)*2)]">
          {/* LEFT SIDE — Kept 100% identical (building image, watermark, heading, gold curve & crest) */}
          <div className="wcu-left-visual">
            <img
              src="/images/why-choose-us-clean.jpg"
              alt="Why Choose Eagle Groups? Quality Excellence, Customer Satisfaction, Innovation & Growth, Experienced Team, Trusted Partnerships, and Professional Commitment."
              width={1774}
              height={887}
              loading="lazy"
              className="wcu-bg-img block select-none"
            />

            {/* Official Eagle Groups India golden laurel crest in matching architectural perspective */}
            <span className="wcu-crest-anchor" aria-hidden="true">
              <img
                src="/images/eagle-groups-india-logo.png"
                alt=""
                loading="lazy"
                className="wcu-crest-img"
              />
            </span>
          </div>

          {/* RIGHT SIDE — Seamless interactive 6-item timeline replacing the baked-in static right half */}
          <div className="wcu-right-panel" aria-label="Six reasons to choose Eagle Groups">
            {/* Continuous vertical gold timeline line */}
            <div className="wcu-timeline-line" aria-hidden="true">
              <span className="wcu-runner-beam" />
            </div>

            <ol className="wcu-list">
              {REASONS.map((item, idx) => {
                const Icon = item.icon;
                const isActive = activeIndex === idx;
                const showDivider = idx < REASONS.length - 1 && !isActive && activeIndex !== idx + 1;

                return (
                  <li key={item.number} className="wcu-list-item">
                    {/* Timeline dot positioned on the vertical gold line */}
                    <span
                      aria-hidden="true"
                      className={`wcu-timeline-dot ${isActive ? 'is-active' : ''}`}
                    >
                      {isActive && <span className="wcu-dot-glow-ring" />}
                    </span>

                    {/* Interactive card button — hover, tap, or keyboard focus moves the highlight */}
                    <button
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onFocus={() => setActiveIndex(idx)}
                      onClick={() => setActiveIndex(idx)}
                      aria-pressed={isActive}
                      className={`wcu-item-card ${isActive ? 'is-active' : ''}`}
                    >
                      {/* Subtle sheen sweep shown only inside the active navy card */}
                      <span className="wcu-active-sheen" aria-hidden="true" />

                      <span className="wcu-icon-badge" aria-hidden="true">
                        <Icon className="wcu-icon-svg" strokeWidth={1.75} />
                      </span>

                      <span className="wcu-number">{item.number}</span>

                      <span className="wcu-vdivider" aria-hidden="true" />

                      <span className="wcu-text">
                        <span className="wcu-title">{item.title}</span>
                        <span className="wcu-desc">{item.description}</span>
                      </span>
                    </button>

                    {/* Subtle horizontal separator between inactive adjacent items */}
                    <span
                      aria-hidden="true"
                      className={`wcu-row-sep ${showDivider ? 'is-visible' : ''}`}
                    />
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
