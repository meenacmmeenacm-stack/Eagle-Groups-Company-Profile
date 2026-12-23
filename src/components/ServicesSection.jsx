import { Link } from 'react-router-dom';
import { ArrowRight, Building2, Check, Cpu, Package } from 'lucide-react';
import { Reveal } from './Reveal';

const SERVICE_GROUPS = [
  {
    slug: 'eagle-enterprises',
    company: 'Eagle Enterprises',
    icon: Package,
    href: '/eagle-enterprises',
    isExternal: false,
    services: [
      'Industrial Supplies',
      'General Trading',
      'Procurement',
      'Project Support',
    ],
  },
  {
    slug: 'eagle-global-facility-solution',
    company: 'Eagle Global Facility Solutions Pvt. Ltd.',
    icon: Building2,
    href: 'https://eagle-fms.com/',
    isExternal: true,
    services: [
      'Housekeeping Services',
      'Security Staffing',
      'Facility Maintenance',
      'Manpower Supply',
    ],
  },
  {
    slug: 'eagle-vision-tech',
    company: 'Eagle Vision Tech',
    icon: Cpu,
    href: 'https://eaglevisiontech.in/',
    isExternal: true,
    services: [
      'CCTV Surveillance',
      'Networking Solutions',
      'IT Support',
      'Software and Website Development',
    ],
  },
];

export function ServicesSection() {
  return (
    <section
      id="services"
      className="relative border-b border-line-subtle bg-white py-20 lg:py-28"
    >
      <div className="mx-auto max-w-7xl px-6 lg:px-10">
        <Reveal className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="mb-3.5 inline-flex items-center gap-3">
              <span className="h-[2px] w-9 bg-gold-500" aria-hidden="true" />
              <span className="text-xs font-semibold uppercase tracking-[0.22em] text-gold-600">
                Our Services
              </span>
            </div>
            <h2 className="font-display text-3xl font-bold leading-tight tracking-tight text-navy-900 sm:text-4xl">
              Our Business Solutions
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-ink-secondary sm:text-base">
            Through our specialized group companies, we provide a range of products and services
            designed to support diverse business and operational requirements.
          </p>
        </Reveal>

        <div className="mt-12 grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3">
          {SERVICE_GROUPS.map((group, idx) => {
            const Icon = group.icon;
            const btnClass =
              'group/btn inline-flex w-full items-center justify-center gap-2 rounded-lg bg-navy-900 px-5 py-3 text-sm font-semibold text-white transition-colors duration-200 hover:bg-gold-500 hover:text-navy-950 sm:w-auto';

            return (
              <Reveal key={group.slug} delay={idx * 0.08} className="h-full">
                <article className="flex h-full flex-col rounded-2xl border border-line-subtle bg-surface-muted p-7 transition-all duration-300 hover:-translate-y-1 hover:border-gold-500/70 hover:bg-white hover:shadow-xl hover:shadow-navy-900/8">
                  <div className="flex items-center gap-3.5">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-navy-900 text-gold-400">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <h3 className="font-display text-lg font-bold leading-snug text-navy-900 text-balance">
                      {group.company}
                    </h3>
                  </div>

                  <ul className="mt-6 flex-1 space-y-3 border-t border-line-subtle pt-5">
                    {group.services.map((service) => (
                      <li key={service} className="flex items-start gap-2.5 text-sm text-navy-900">
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gold-500/15 text-gold-700">
                          <Check className="h-3 w-3" aria-hidden="true" />
                        </span>
                        <span>{service}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-7 pt-1">
                    {group.isExternal ? (
                      <a href={group.href} className={btnClass}>
                        View Services
                        <ArrowRight
                          className="h-4 w-4 transition-transform duration-200 group-hover/btn:translate-x-1"
                          aria-hidden="true"
                        />
                      </a>
                    ) : (
                      <Link to={group.href} className={btnClass}>
                        View Services
                        <ArrowRight
                          className="h-4 w-4 transition-transform duration-200 group-hover/btn:translate-x-1"
                          aria-hidden="true"
                        />
                      </Link>
                    )}
                  </div>
                </article>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
