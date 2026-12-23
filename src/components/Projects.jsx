import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, Info, MapPin } from 'lucide-react';
import { siteContent } from '../data/siteContent';
import { useSiteData } from '../context/SiteDataContext';
import { Reveal } from './Reveal';
import { SampleVisual } from './SampleVisual';

export function Projects() {
  const { projects } = siteContent;
  const { homeProjects, companies } = useSiteData();
  const hasSamples = homeProjects.some((item) => item.isSample);

  return (
    <section
      id="projects"
      className="relative border-t border-line-subtle bg-surface-muted py-24 lg:py-32"
    >
      <div className="mx-auto max-w-7xl px-6 lg:px-10">
        <Reveal className="max-w-2xl">
          <div className="mb-4 flex items-center gap-3">
            <span className="h-[1px] w-8 bg-gold-600" aria-hidden="true" />
            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-600">
              {projects.eyebrow}
            </span>
          </div>
          <h2 className="font-display text-3xl font-bold leading-tight tracking-tight text-navy-900 sm:text-4xl">
            {projects.title}
          </h2>
          <p className="mt-4 text-base leading-relaxed text-ink-secondary">
            {projects.subtitle}
          </p>
        </Reveal>

        {hasSamples && (
          <Reveal delay={0.08} className="mt-8">
            <div className="flex items-start gap-3 rounded-xl border border-gold-500/45 bg-gold-500/10 px-5 py-4 text-sm text-navy-900">
              <Info className="mt-0.5 h-5 w-5 shrink-0 text-gold-700" aria-hidden="true" />
              <p className="leading-relaxed">{projects.noticeText}</p>
            </div>
          </Reveal>
        )}

        <div className="mt-12 grid grid-cols-1 gap-7 lg:grid-cols-3">
          {homeProjects.map((project, idx) => (
            <Reveal key={project.id} delay={0.08 * idx} className="h-full">
              <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-line-subtle bg-white shadow-sm transition-shadow duration-300 hover:shadow-lg hover:shadow-navy-900/6">
                <div className="relative aspect-[16/9] overflow-hidden bg-navy-900">
                  <SampleVisual type={project.visualType} />
                  {project.isSample && (
                    <div className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full border border-gold-400/60 bg-navy-950/90 px-3 py-1 text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-gold-300 backdrop-blur-sm">
                      <span className="h-1.5 w-1.5 rounded-full bg-gold-400" aria-hidden="true" />
                      {projects.sampleBadge}
                    </div>
                  )}
                </div>

                <div className="flex flex-1 flex-col p-7">
                  <p className="text-xs font-semibold uppercase tracking-[0.15em] text-gold-600">
                    {project.division}
                  </p>
                  <h3 className="mt-2 font-display text-xl font-bold tracking-tight text-navy-900">
                    {project.title}
                  </h3>
                  <p className="mt-1 text-xs font-medium text-ink-secondary">
                    {project.category}
                  </p>

                  <p className="mt-4 flex-1 text-sm leading-relaxed text-ink-secondary">
                    {project.scope}
                  </p>

                  <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-line-subtle pt-5 text-xs">
                    <div className="flex items-start gap-2">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold-600" aria-hidden="true" />
                      <div>
                        <dt className="font-semibold text-navy-900">
                          {projects.labels.location}
                        </dt>
                        <dd className="mt-0.5 text-ink-secondary">{project.location || '—'}</dd>
                      </div>
                    </div>
                    <div className="flex items-start gap-2">
                      <Calendar className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold-600" aria-hidden="true" />
                      <div>
                        <dt className="font-semibold text-navy-900">
                          {projects.labels.year}
                        </dt>
                        <dd className="mt-0.5 text-ink-secondary">{project.year || '—'}</dd>
                      </div>
                    </div>
                  </dl>

                  {(() => {
                    const matched = companies.find((c) => c.slug === project.companySlug);
                    const externalUrl = matched?.externalUrl;
                    return externalUrl ? (
                      <a
                        href={externalUrl}
                        className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-navy-900 transition-colors hover:text-gold-700"
                      >
                        View website
                        <ArrowRight
                          className="h-4 w-4 text-gold-600 transition-transform duration-200 group-hover:translate-x-1"
                          aria-hidden="true"
                        />
                      </a>
                    ) : (
                      <Link
                        to={project.route}
                        className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-navy-900 transition-colors hover:text-gold-700"
                      >
                        {projects.labels.viewCompany}
                        <ArrowRight
                          className="h-4 w-4 text-gold-600 transition-transform duration-200 group-hover:translate-x-1"
                          aria-hidden="true"
                        />
                      </Link>
                    );
                  })()}
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
