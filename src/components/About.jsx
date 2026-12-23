import { Link } from 'react-router-dom';
import { ArrowRight, Compass, Target } from 'lucide-react';
import { siteContent } from '../data/siteContent';
import { Reveal } from './Reveal';

export function About() {
  const { about } = siteContent;

  return (
    <section id="about" className="relative bg-white py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-6 lg:px-10">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-16">
          {/* Left: Company introduction, group structure, Mission, Vision, Core values */}
          <Reveal className="lg:col-span-6">
            <div className="mb-4 flex items-center gap-3">
              <span className="h-[2px] w-9 bg-gold-500" aria-hidden="true" />
              <span className="text-xs font-semibold uppercase tracking-[0.22em] text-gold-600">
                Group Overview
              </span>
            </div>

            <h2 className="font-display text-3xl font-bold leading-tight tracking-tight text-navy-900 sm:text-4xl">
              About Eagle Group
            </h2>

            <p className="mt-5 text-base leading-relaxed text-ink-secondary">
              Eagle Group is a diversified business group bringing together three specialized
              companies with expertise across industrial supplies, facility management, and
              technology solutions. Through our group companies, we aim to deliver dependable
              products, professional services, and effective business support.
            </p>

            <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-navy-900/10 bg-navy-900 p-5 text-white">
                <div className="flex items-center gap-2 text-gold-400">
                  <Target className="h-4 w-4" aria-hidden="true" />
                  <h3 className="font-display text-sm font-bold">{about.mission.label}</h3>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-200">{about.mission.text}</p>
              </div>
              <div className="rounded-xl border border-gold-500/40 bg-surface-muted p-5 text-navy-900">
                <div className="flex items-center gap-2 text-gold-600">
                  <Compass className="h-4 w-4" aria-hidden="true" />
                  <h3 className="font-display text-sm font-bold">{about.vision.label}</h3>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
                  {about.vision.text}
                </p>
              </div>
            </div>

            <div className="mt-6">
              <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-ink-secondary">
                Core Values
              </h3>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {about.values.map((v) => (
                  <span
                    key={v.id}
                    className="rounded-full border border-line-subtle bg-surface-muted px-3.5 py-1.5 text-xs font-semibold text-navy-900"
                  >
                    {v.title}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-8">
              <Link
                to="/about"
                className="group inline-flex items-center gap-2 rounded-md bg-navy-900 px-6 py-3 text-sm font-semibold text-white transition-colors duration-200 hover:bg-gold-500 hover:text-navy-950"
              >
                Read More
                <ArrowRight
                  className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </Link>
            </div>
          </Reveal>

          {/* Right: Realistic corporate business image with subtle gold decorative element */}
          <Reveal delay={0.12} className="lg:col-span-6">
            <div className="relative">
              <div
                className="pointer-events-none absolute -bottom-4 -right-4 h-2/3 w-2/3 rounded-2xl border-2 border-gold-500/45"
                aria-hidden="true"
              />
              <div className="relative overflow-hidden rounded-2xl border border-line-subtle bg-navy-900 shadow-xl shadow-navy-900/10">
                <img
                  src="/images/about-corporate.jpg"
                  alt="Diverse business team collaborating and shaking hands in a modern corporate office"
                  loading="lazy"
                  className="aspect-[3/2] w-full object-cover"
                />
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
