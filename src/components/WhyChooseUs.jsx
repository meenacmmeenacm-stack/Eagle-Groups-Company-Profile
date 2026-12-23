import {
  Briefcase,
  Building2,
  ClipboardCheck,
  HeartHandshake,
  Layers,
  Puzzle,
} from 'lucide-react';
import { Reveal } from './Reveal';

const FEATURES = [
  {
    id: 'three-companies',
    icon: Building2,
    title: 'Three Specialized Companies',
    description: 'Dedicated companies with different business expertise.',
  },
  {
    id: 'multiple-solutions',
    icon: Layers,
    title: 'Multiple Business Solutions',
    description: 'Diverse products and services under one group.',
  },
  {
    id: 'professional-approach',
    icon: ClipboardCheck,
    title: 'Professional Approach',
    description: 'Focus on organized and responsible business operations.',
  },
  {
    id: 'customer-focused',
    icon: HeartHandshake,
    title: 'Customer-Focused Service',
    description: 'Understanding customer needs and requirements.',
  },
  {
    id: 'integrated-capabilities',
    icon: Puzzle,
    title: 'Integrated Business Capabilities',
    description: 'Access to multiple specialized business areas.',
  },
  {
    id: 'dependable-support',
    icon: Briefcase,
    title: 'Dependable Project Support',
    description: 'Business support across relevant operational requirements.',
  },
];

export function WhyChooseUs() {
  return (
    <section
      id="why-choose-us"
      className="relative bg-surface-muted py-20 lg:py-28"
    >
      <div className="mx-auto max-w-7xl px-6 lg:px-10">
        <Reveal className="mx-auto max-w-2xl text-center">
          <div className="mb-3.5 inline-flex items-center gap-3">
            <span className="h-[2px] w-8 bg-gold-500" aria-hidden="true" />
            <span className="text-xs font-semibold uppercase tracking-[0.22em] text-gold-600">
              Our Strengths
            </span>
            <span className="h-[2px] w-8 bg-gold-500" aria-hidden="true" />
          </div>
          <h2 className="font-display text-3xl font-bold leading-tight tracking-tight text-navy-900 sm:text-4xl">
            Why Choose Eagle Group?
          </h2>
          <p className="mt-4 text-base leading-relaxed text-ink-secondary">
            Our group structure brings together specialized business capabilities, enabling us to
            address different customer requirements through dedicated companies.
          </p>
        </Reveal>

        <div className="mt-14 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feat, idx) => {
            const Icon = feat.icon;
            return (
              <Reveal key={feat.id} delay={idx * 0.06} className="h-full">
                <div className="group flex h-full flex-col rounded-2xl border border-line-subtle bg-white p-7 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-gold-500/70 hover:shadow-xl hover:shadow-navy-900/8">
                  <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-navy-900 text-gold-400 transition-colors duration-300 group-hover:bg-gold-500 group-hover:text-navy-950">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-5 font-display text-lg font-bold text-navy-900">
                    {feat.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                    {feat.description}
                  </p>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
