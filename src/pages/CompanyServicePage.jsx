import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Boxes,
  Briefcase,
  Building2,
  Calendar,
  ChevronRight,
  ClipboardCheck,
  Code2,
  Cpu,
  ExternalLink,
  Headphones,
  Info,
  Mail,
  MapPin,
  Network,
  Package,
  Phone,
  Repeat,
  Shield,
  Sparkles,
  Users,
  Video,
  Wrench,
} from 'lucide-react';
import { siteContent } from '../data/siteContent';
import { useSiteData } from '../context/SiteDataContext';
import {
  buildGoogleMapsDirectionsUrl,
  buildMailtoHref,
  buildTelHref,
  buildWhatsAppHref,
} from '../lib/contactUtils';
import { HeroWingBackground } from '../components/HeroWingBackground';
import { EnterprisesVideoHero } from '../components/EnterprisesVideoHero';
import { PageMeta } from '../components/PageMeta';
import { PageTransition } from '../components/PageTransition';
import { Reveal } from '../components/Reveal';
import { SampleVisual } from '../components/SampleVisual';
import { VisitingCardsGallery } from '../components/VisitingCardsGallery';
import { WhatsAppIcon } from '../components/WhatsAppIcon';

const companyIconMap = {
  package: Package,
  building: Building2,
  cpu: Cpu,
};

const serviceIconMap = {
  boxes: Boxes,
  repeat: Repeat,
  'clipboard-check': ClipboardCheck,
  briefcase: Briefcase,
  sparkles: Sparkles,
  shield: Shield,
  wrench: Wrench,
  users: Users,
  video: Video,
  network: Network,
  headphones: Headphones,
  code: Code2,
};

export function CompanyServicePage({ companySlug }) {
  const shouldReduceMotion = useReducedMotion();
  const { companies, settings } = useSiteData();
  const { howWeWork, servicePageLabels } = siteContent;

  const company = companies.find((item) => item.slug === companySlug) || companies[0];
  const CompanyIcon = companyIconMap[company.icon] || Package;
  const otherCompanies = companies.filter((item) => item.slug !== company.slug);
  const enquiryHref = `/?company=${company.slug}#contact`;
  const whatsAppHref = buildWhatsAppHref(
    settings.whatsappNumber || settings.phone,
    `Hello Eagle Groups, I would like to enquire about ${company.name}.`
  );
  const directionsHref = buildGoogleMapsDirectionsUrl(settings.address);
  const hasSamples = company.sampleReferences.some((ref) => ref.is_sample !== false);

  const fadeUp = (delay = 0) =>
    shouldReduceMotion
      ? {}
      : {
          initial: { opacity: 0, y: 18 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.58, delay, ease: [0.22, 1, 0.36, 1] },
        };

  return (
    <PageTransition>
      <PageMeta title={company.pageTitle} description={company.metaDescription} />

      {/* Company Hero — background video on /eagle-enterprises ONLY */}
      {company.slug === 'eagle-enterprises' ? (
        <EnterprisesVideoHero company={company} />
      ) : (
      <section className="relative overflow-hidden bg-navy-900 pb-20 pt-32 text-white lg:pb-24 lg:pt-36">
        <div
          className="bg-hero-grid pointer-events-none absolute inset-0 opacity-55"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-navy-950/60 via-transparent to-navy-950/80"
          aria-hidden="true"
        />
        <HeroWingBackground />

        <div className="relative z-10 mx-auto max-w-7xl px-6 lg:px-10">
          <nav
            aria-label="Breadcrumb"
            className="mb-8 flex flex-wrap items-center gap-2 text-xs font-medium text-slate-300"
          >
            <Link to="/" className="transition-colors hover:text-gold-400">
              {siteContent.nav.homeLabel}
            </Link>
            <ChevronRight className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
            <span className="text-gold-400" aria-current="page">
              {company.name}
            </span>
          </nav>

          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <motion.div {...fadeUp(0.04)} className="inline-flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gold-500/15 text-gold-400">
                  <CompanyIcon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-400">
                  {company.index} · {company.heroTagline}
                </span>
              </motion.div>

              <motion.h1
                {...fadeUp(0.12)}
                className={`mt-6 font-display font-bold leading-[1.12] tracking-tight text-white text-balance ${
                  company.name.length > 26
                    ? 'text-3xl sm:text-4xl lg:text-[3.1rem]'
                    : 'text-4xl sm:text-5xl lg:text-[3.5rem]'
                }`}
              >
                {company.name.endsWith('Pvt. Ltd.') ? (
                  <>
                    {company.name.slice(0, -'Pvt. Ltd.'.length)}
                    <span className="whitespace-nowrap">Pvt. Ltd.</span>
                  </>
                ) : (
                  company.name
                )}
              </motion.h1>

              <motion.p
                {...fadeUp(0.22)}
                className="mt-6 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg"
              >
                {company.heroDescription}
              </motion.p>

              <motion.div
                {...fadeUp(0.32)}
                className="mt-9 flex flex-col gap-4 sm:flex-row sm:items-center"
              >
                <Link
                  to={enquiryHref}
                  className="group inline-flex items-center justify-center gap-2.5 rounded-md bg-gold-500 px-7 py-3.5 text-sm font-semibold text-navy-950 transition-all duration-200 hover:bg-gold-400 focus-visible:outline-gold-300"
                >
                  {servicePageLabels.enquireButtonPrefix} {company.shortName}
                  <ArrowRight
                    className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </Link>

                <a
                  href={whatsAppHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-md border border-[#1D8F4D]/70 bg-[#1D8F4D]/20 px-6 py-3.5 text-sm font-semibold text-[#77EA9E] transition-colors hover:bg-[#1D8F4D] hover:text-white"
                >
                  <WhatsAppIcon className="h-4 w-4" />
                  {servicePageLabels.whatsAppLabel}
                </a>
              </motion.div>
            </div>

            <motion.div
              {...fadeUp(0.24)}
              className="flex justify-start lg:col-span-4 lg:justify-end"
            >
              {company.fullLogoSrc ? (
                <figure className="w-full max-w-[270px] overflow-hidden rounded-2xl border border-gold-500/40 bg-white p-5 shadow-2xl shadow-navy-950/50">
                  <img
                    src={company.fullLogoSrc}
                    alt={company.fullLogoAlt}
                    className="mx-auto h-auto w-full object-contain"
                  />
                  <figcaption className="mt-2 text-center text-[0.7rem] font-medium text-ink-secondary">
                    {servicePageLabels.officialLogoCaption}
                  </figcaption>
                </figure>
              ) : (
                <div className="hidden aspect-[16/10] w-full max-w-[360px] overflow-hidden rounded-2xl border border-gold-500/35 bg-navy-950/60 shadow-2xl shadow-navy-950/40 lg:block">
                  <SampleVisual type={company.visualType} />
                </div>
              )}
            </motion.div>
          </div>
        </div>
      </section>
      )}

      {/* Services List */}
      <section id="services-list" className="bg-white py-20 lg:py-28">
        <div className="mx-auto max-w-7xl px-6 lg:px-10">
          <Reveal className="max-w-2xl">
            <div className="mb-3 flex items-center gap-3">
              <span className="h-[1px] w-8 bg-gold-600" aria-hidden="true" />
              <span className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-600">
                {servicePageLabels.servicesEyebrow}
              </span>
            </div>
            <h2 className="font-display text-3xl font-bold tracking-tight text-navy-900 sm:text-4xl">
              {servicePageLabels.servicesTitle}
            </h2>
            <p className="mt-4 text-base leading-relaxed text-ink-secondary">
              {servicePageLabels.servicesSubtitle}
            </p>
          </Reveal>

          {company.services.length === 0 ? (
            <p className="mt-10 rounded-xl border border-line-subtle bg-surface-muted p-6 text-sm text-ink-secondary">
              No services listed yet. Add services for {company.name} from the Admin portal.
            </p>
          ) : (
            <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:gap-7">
              {company.services.map((service, idx) => {
                const Icon = serviceIconMap[service.icon] || Briefcase;
                return (
                  <Reveal key={service.id} delay={idx * 0.06} className="h-full">
                    <article className="group flex h-full gap-5 rounded-2xl border border-line-subtle bg-white p-7 shadow-sm transition-all duration-200 hover:border-gold-500/60 hover:shadow-lg hover:shadow-navy-900/6">
                      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-navy-900 text-gold-400 transition-colors duration-200 group-hover:bg-gold-500 group-hover:text-navy-950">
                        <Icon className="h-6 w-6" aria-hidden="true" />
                      </span>
                      <div>
                        <h3 className="font-display text-xl font-bold tracking-tight text-navy-900">
                          {service.title}
                        </h3>
                        <p className="mt-2.5 text-sm leading-relaxed text-ink-secondary sm:text-[0.95rem]">
                          {service.description}
                        </p>
                      </div>
                    </article>
                  </Reveal>
                );
              })}
            </div>
          )}

          {/* Live Contact Details Card on Every Services Page */}
          <Reveal delay={0.1} className="mt-12">
            <div className="rounded-2xl border border-line-subtle bg-surface-muted p-6 sm:p-8">
              <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
                <div className="space-y-4">
                  <h3 className="font-display text-lg font-bold text-navy-900">
                    {servicePageLabels.directContactHeading}
                  </h3>
                  <div className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-3 sm:gap-6">
                    <div className="flex items-start gap-2.5">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold-600" aria-hidden="true" />
                      <span className="leading-relaxed text-ink-secondary">
                        {settings.address}
                      </span>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <Phone className="mt-0.5 h-4 w-4 shrink-0 text-gold-600" aria-hidden="true" />
                      <a
                        href={buildTelHref(settings.phone)}
                        className="font-semibold text-navy-900 hover:text-gold-700 hover:underline"
                      >
                        {settings.phone}
                      </a>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <Mail className="mt-0.5 h-4 w-4 shrink-0 text-gold-600" aria-hidden="true" />
                      <a
                        href={buildMailtoHref(settings.email, `Enquiry — ${company.name}`)}
                        className="break-all font-semibold text-navy-900 hover:text-gold-700 hover:underline"
                      >
                        {settings.email}
                      </a>
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 flex-col gap-3 sm:flex-row lg:flex-col">
                  <a
                    href={whatsAppHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 rounded-md bg-[#1D8F4D] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#177840]"
                  >
                    <WhatsAppIcon className="h-4 w-4" />
                    {servicePageLabels.whatsAppLabel}
                  </a>
                  <a
                    href={directionsHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 rounded-md border border-navy-900/20 bg-white px-5 py-2.5 text-xs font-semibold text-navy-900 transition-colors hover:border-gold-500"
                  >
                    {servicePageLabels.getDirectionsLabel}
                    <ExternalLink className="h-3.5 w-3.5 text-gold-600" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <VisitingCardsGallery companySlug={company.slug} companyName={company.name} showcase={false} />

      {/* How We Work — 5 Steps */}
      <section className="relative overflow-hidden bg-navy-900 py-20 text-white lg:py-24">
        <div
          className="bg-hero-grid pointer-events-none absolute inset-0 opacity-40"
          aria-hidden="true"
        />
        <div className="relative z-10 mx-auto max-w-7xl px-6 lg:px-10">
          <Reveal className="max-w-2xl">
            <div className="mb-3 flex items-center gap-3">
              <span className="h-[1px] w-8 bg-gold-500" aria-hidden="true" />
              <span className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-400">
                {howWeWork.eyebrow}
              </span>
            </div>
            <h2 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
              {howWeWork.title}
            </h2>
            <p className="mt-4 text-base leading-relaxed text-slate-300">
              {howWeWork.subtitle}
            </p>
          </Reveal>

          <ol className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-5">
            {howWeWork.steps.map((step, idx) => (
              <Reveal key={step.number} delay={idx * 0.06} as="li" className="h-full">
                <div className="flex h-full flex-col rounded-xl border border-white/10 bg-navy-800/70 p-6 backdrop-blur-sm">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-gold-500 font-display text-xs font-bold text-navy-950">
                    {step.number}
                  </span>
                  <h3 className="mt-5 font-display text-base font-bold tracking-tight text-white">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-300 sm:text-sm">
                    {step.description}
                  </p>
                </div>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* Project & Sample References */}
      <section className="border-b border-line-subtle bg-surface-muted py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-6 lg:px-10">
          <Reveal className="max-w-2xl">
            <div className="mb-3 flex items-center gap-3">
              <span className="h-[1px] w-8 bg-gold-600" aria-hidden="true" />
              <span className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-600">
                {servicePageLabels.samplesEyebrow}
              </span>
            </div>
            <h2 className="font-display text-3xl font-bold tracking-tight text-navy-900 sm:text-4xl">
              {servicePageLabels.samplesTitle}
            </h2>
          </Reveal>

          {hasSamples && (
            <Reveal delay={0.08} className="mt-7">
              <div className="flex items-start gap-3 rounded-xl border border-gold-500/45 bg-gold-500/10 px-5 py-4 text-sm text-navy-900">
                <Info className="mt-0.5 h-5 w-5 shrink-0 text-gold-700" aria-hidden="true" />
                <p className="leading-relaxed">{servicePageLabels.sampleNotice}</p>
              </div>
            </Reveal>
          )}

          {company.sampleReferences.length === 0 ? (
            <p className="mt-10 rounded-xl border border-line-subtle bg-white p-6 text-sm text-ink-secondary">
              No project references added yet for {company.name}.
            </p>
          ) : (
            <div className="mt-10 grid grid-cols-1 gap-7 md:grid-cols-2">
              {company.sampleReferences.map((sample, idx) => (
                <Reveal key={sample.id} delay={idx * 0.08} className="h-full">
                  <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-line-subtle bg-white shadow-sm">
                    <div className="relative aspect-[16/8] overflow-hidden bg-navy-900">
                      <SampleVisual type={company.visualType} />
                      {sample.is_sample !== false && (
                        <div className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full border border-gold-400/60 bg-navy-950/90 px-3 py-1 text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-gold-300 backdrop-blur-sm">
                          <span className="h-1.5 w-1.5 rounded-full bg-gold-400" aria-hidden="true" />
                          {servicePageLabels.sampleBadge}
                        </div>
                      )}
                    </div>
                    <div className="flex flex-1 flex-col p-7">
                      <p className="text-xs font-semibold uppercase tracking-[0.15em] text-gold-600">
                        {sample.category}
                      </p>
                      <h3 className="mt-2 font-display text-xl font-bold text-navy-900">
                        {sample.title}
                      </h3>
                      <p className="mt-3 flex-1 text-sm leading-relaxed text-ink-secondary">
                        {sample.scope}
                      </p>
                      <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-line-subtle pt-4 text-xs">
                        <div className="flex items-start gap-2">
                          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold-600" aria-hidden="true" />
                          <div>
                            <dt className="font-semibold text-navy-900">
                              {servicePageLabels.locationLabel}
                            </dt>
                            <dd className="mt-0.5 text-ink-secondary">{sample.location || '—'}</dd>
                          </div>
                        </div>
                        <div className="flex items-start gap-2">
                          <Calendar className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold-600" aria-hidden="true" />
                          <div>
                            <dt className="font-semibold text-navy-900">
                              {servicePageLabels.timelineLabel}
                            </dt>
                            <dd className="mt-0.5 text-ink-secondary">{sample.year || '—'}</dd>
                          </div>
                        </div>
                      </dl>
                    </div>
                  </article>
                </Reveal>
              ))}
            </div>
          )}

          {/* Direct Enquiry Band */}
          <Reveal delay={0.1} className="mt-14">
            <div className="flex flex-col items-start justify-between gap-6 rounded-2xl border border-gold-500/35 bg-navy-900 p-8 text-white sm:p-10 md:flex-row md:items-center">
              <div className="max-w-xl">
                <h3 className="font-display text-2xl font-bold tracking-tight text-white">
                  {servicePageLabels.enquireBandTitle}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-300 sm:text-base">
                  {servicePageLabels.enquireBandSubtitle}
                </p>
              </div>
              <Link
                to={enquiryHref}
                className="group inline-flex shrink-0 items-center justify-center gap-2.5 rounded-md bg-gold-500 px-7 py-3.5 text-sm font-semibold text-navy-950 transition-all duration-200 hover:bg-gold-400 focus-visible:outline-gold-300"
              >
                {servicePageLabels.enquireButtonPrefix} {company.shortName}
                <ArrowRight
                  className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Links to Other Two Companies + Back to Home */}
      <section className="bg-white py-20">
        <div className="mx-auto max-w-7xl px-6 lg:px-10">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-600">
                {servicePageLabels.otherCompaniesEyebrow}
              </p>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-navy-900 sm:text-3xl">
                {servicePageLabels.otherCompaniesTitle}
              </h2>
            </div>

            <Link
              to="/"
              className="inline-flex items-center gap-2 text-sm font-semibold text-navy-900 transition-colors hover:text-gold-700"
            >
              <ArrowLeft className="h-4 w-4 text-gold-600" aria-hidden="true" />
              {servicePageLabels.backToHome}
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
            {otherCompanies.map((other) => {
              const OtherIcon = companyIconMap[other.icon] || Package;
              const isExternal = Boolean(other.externalUrl);
              const cardClass =
                'group flex h-full cursor-pointer flex-col justify-between rounded-2xl border border-line-subtle bg-surface-muted p-7 transition-all duration-200 hover:-translate-y-1 hover:border-gold-500/70 hover:bg-white hover:shadow-lg hover:shadow-navy-900/8 focus-visible:border-gold-500 focus-visible:ring-2 focus-visible:ring-gold-500';
              const inner = (
                <>
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-navy-900 text-gold-400 transition-colors group-hover:bg-gold-500 group-hover:text-navy-950">
                        <OtherIcon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <span className="font-display text-xs font-bold tracking-widest text-slate-400 group-hover:text-gold-600">
                        {other.index}
                      </span>
                    </div>
                    <h3 className="mt-5 font-display text-xl font-bold text-navy-900">
                      {other.name}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                      {other.oneLineDescription}
                    </p>
                  </div>

                  <span className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-navy-900 group-hover:text-gold-700">
                    {isExternal ? 'View website' : servicePageLabels.viewServicesLabel}
                    <ArrowRight
                      className="h-4 w-4 text-gold-600 transition-transform duration-200 group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </span>
                </>
              );

              return isExternal ? (
                <a key={other.slug} href={other.externalUrl} className={cardClass}>
                  {inner}
                </a>
              ) : (
                <Link key={other.slug} to={other.route} className={cardClass}>
                  {inner}
                </Link>
              );
            })}
          </div>
        </div>
      </section>
    </PageTransition>
  );
}
