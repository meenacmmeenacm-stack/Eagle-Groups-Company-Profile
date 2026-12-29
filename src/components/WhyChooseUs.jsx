import { useEffect, useRef, useState } from 'react';
import './WhyChooseUs.css';

const REASONS = [
  {
    number: '01',
    title: 'Quality Excellence',
    description: 'Commitment to maintaining high standards across our business operations.',
    cy: '10.99%',
    top: '5.5%',
    height: '11%',
  },
  {
    number: '02',
    title: 'Customer Satisfaction',
    description: 'Focus on building long-term customer relationships.',
    cy: '26.04%',
    top: '20.5%',
    height: '11%',
  },
  {
    number: '03',
    title: 'Innovation & Growth',
    description: 'Continuous improvement and forward-thinking solutions.',
    cy: '41.26%',
    top: '35.8%',
    height: '11%',
  },
  {
    number: '04',
    title: 'Experienced Team',
    description: 'Professional people working towards shared goals.',
    cy: '57.38%',
    top: '51.8%',
    height: '11%',
  },
  {
    number: '05',
    title: 'Trusted Partnerships',
    description: 'Building reliable and lasting business relationships.',
    cy: '73.45%',
    top: '66.8%',
    height: '13.3%',
    highlighted: true,
  },
  {
    number: '06',
    title: 'Professional Commitment',
    description: 'Delivering dependable service with responsibility.',
    cy: '88.56%',
    top: '83.0%',
    height: '11%',
  },
];

export function WhyChooseUs() {
  const sectionRef = useRef(null);
  const [inView, setInView] = useState(false);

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
      className={`wcu-showcase-section relative z-10 overflow-x-clip border-y border-[#e7e2d3] py-8 sm:py-10 lg:py-12 ${
        inView ? 'wcu-in' : ''
      }`}
    >
      <div className="mx-auto w-full max-w-7xl px-6 lg:px-10">
        {/* Accessible text equivalent */}
        <h2 id="why-choose-heading" className="sr-only">
          Why Choose Eagle Groups?
        </h2>
        <p className="sr-only">
          We combine expertise, innovation and a customer-first approach to deliver reliable,
          sustainable and long-term business solutions.
        </p>
        <ol className="sr-only">
          {REASONS.map((item) => (
            <li key={item.number}>
              {item.number} – {item.title}: {item.description}
            </li>
          ))}
        </ol>

        <div className="wcu-showcase-frame mx-auto w-full max-w-[calc((100svh-7.5rem)*2)]">
          {/* Cleaned Why Choose Us infographic with old wing emblem removed */}
          <img
            src="/images/why-choose-us-clean.jpg"
            alt="Why Choose Eagle Groups? Quality Excellence, Customer Satisfaction, Innovation & Growth, Experienced Team, Trusted Partnerships, and Professional Commitment."
            width={1774}
            height={887}
            loading="lazy"
            className="block h-auto w-full select-none object-contain"
          />

          {/* Official Eagle Groups golden laurel crest in matching architectural perspective */}
          <span className="wcu-crest-anchor" aria-hidden="true">
            <img
              src="/eagle-crest.png"
              alt=""
              loading="lazy"
              className="wcu-crest-img"
            />
          </span>

          {/* RIGHT-SIDE ANIMATIONS: Traveling vertical gold beam */}
          <div className="wcu-runner-track" aria-hidden="true">
            <span className="wcu-runner-beam" />
          </div>

          {/* RIGHT-SIDE ANIMATIONS: Cascading dot ripples, badge halos & hover bands */}
          {REASONS.map((item, idx) => {
            const stagger = `${0.8 + idx * 0.62}s`;
            return (
              <div key={item.number} className="contents">
                <span
                  aria-hidden="true"
                  className="wcu-dot-ripple"
                  style={{ top: item.cy, animationDelay: stagger }}
                />
                <span
                  aria-hidden="true"
                  className="wcu-badge-halo"
                  style={{ top: item.cy, animationDelay: stagger }}
                />
                {!item.highlighted && (
                  <div
                    aria-hidden="true"
                    className="wcu-row-hover"
                    style={{ top: item.top, height: item.height }}
                  />
                )}
              </div>
            );
          })}

          {/* Row 05 – Trusted Partnerships breathing gold sheen */}
          <div className="wcu-row5-sheen-wrap" aria-hidden="true">
            <span className="wcu-row5-sheen" />
          </div>
        </div>
      </div>
    </section>
  );
}
