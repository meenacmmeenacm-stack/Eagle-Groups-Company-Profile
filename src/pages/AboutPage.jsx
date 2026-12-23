import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Award, Compass, HandHeart, ShieldCheck, Target, Users } from 'lucide-react';
import { siteContent } from '../data/siteContent';
import { useSiteData } from '../context/SiteDataContext';
import { PageMeta } from '../components/PageMeta';
import { PageTransition } from '../components/PageTransition';
import { Reveal } from '../components/Reveal';

const valueIcons = {
  integrity: ShieldCheck,
  quality: Award,
  teamwork: Users,
  community: HandHeart,
};

export function AboutPage() {
  const { about } = siteContent;
  const { companies } = useSiteData();

  return (
    <PageTransition>
      <PageMeta
        title="About Us — Eagle Groups"
        description="Learn about Eagle Group, our vision, mission, core values, and three specialized companies."
      />

      <section className="relative overflow-hidden bg-navy-900 pb-20 pt-32 text-white">
        <div className="bg-hero-grid pointer-events-none absolute inset-0 opacity-45" aria-hidden="true" />
        <div className="relative z-10 mx-auto max-w-7xl px-6 lg:px-10">
          <Link to="/" className="inline-flex items-center gap-2 text-xs font-semibold text-gold-400 hover:underline">
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Home
          </Link>
          <h1 className="mt-6 max-w-3xl font-display text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
            About Eagle Group
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
            Eagle Group is a diversified business group bringing together three specialized
            companies with expertise across industrial supplies, facility management, and
            technology solutions.
          </p>
        </div>
      </section>

      <section className="bg-white py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-6 lg:px-10">
          <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
            <Reveal className="lg:col-span-6">
              <h2 className="font-display text-3xl font-bold text-navy-900">Group Overview</h2>
              <div className="mt-5 space-y-4 text-base leading-relaxed text-ink-secondary">
                <p>
                  Through our group companies, we aim to deliver dependable products, professional
                  services, and effective business support tailored to practical operational needs.
                </p>
                <p>
                  Each company operates with focused domain expertise while sharing the same
                  commitment to honesty, safety, fair pricing, and on-time execution.
                </p>
              </div>
              <dl className="mt-8 grid grid-cols-1 gap-6 border-t border-line-subtle pt-7 sm:grid-cols-2">
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wider text-ink-secondary">
                    Headquarters
                  </dt>
                  <dd className="mt-1 font-display text-sm font-bold text-navy-900">
                    Wilson Garden, Bengaluru, Karnataka
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wider text-ink-secondary">
                    Operating Focus
                  </dt>
                  <dd className="mt-1 font-display text-sm font-bold text-navy-900">
                    Supplies · Facility Solutions · Technology
                  </dd>
                </div>
              </dl>
            </Reveal>

            <Reveal delay={0.1} className="lg:col-span-6">
              <div className="overflow-hidden rounded-2xl border border-line-subtle bg-navy-900 shadow-lg">
                <img
                  src="/images/about-corporate.jpg"
                  alt="Business team meeting and handshake in a modern office"
                  className="aspect-[3/2] w-full object-cover"
                />
              </div>
            </Reveal>
          </div>

          <div className="mt-16 grid gap-6 md:grid-cols-2">
            <div className="rounded-2xl bg-navy-900 p-8 text-white">
              <div className="flex items-center gap-3">
                <Compass className="h-5 w-5 text-gold-400" aria-hidden="true" />
                <h3 className="font-display text-xl font-bold text-gold-400">{about.vision.label}</h3>
              </div>
              <p className="mt-4 text-base leading-relaxed text-slate-200">{about.vision.text}</p>
            </div>
            <div className="rounded-2xl border border-gold-500/40 bg-surface-muted p-8 text-navy-900">
              <div className="flex items-center gap-3">
                <Target className="h-5 w-5 text-gold-600" aria-hidden="true" />
                <h3 className="font-display text-xl font-bold text-navy-900">{about.mission.label}</h3>
              </div>
              <p className="mt-4 text-base leading-relaxed text-ink-secondary">{about.mission.text}</p>
            </div>
          </div>

          <div className="mt-16">
            <h2 className="font-display text-2xl font-bold text-navy-900">Our Core Values</h2>
            <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {about.values.map((v) => {
                const Icon = valueIcons[v.id] || ShieldCheck;
                return (
                  <div key={v.id} className="rounded-2xl border border-line-subtle bg-white p-6">
                    <Icon className="h-6 w-6 text-gold-600" aria-hidden="true" />
                    <h3 className="mt-4 font-display text-lg font-bold text-navy-900">{v.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-ink-secondary">{v.description}</p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-16 border-t border-line-subtle pt-14">
            <h2 className="font-display text-2xl font-bold text-navy-900">Group Structure</h2>
            <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
              {companies.map((c) => {
                const href = c.externalUrl || c.route;
                const isExt = Boolean(c.externalUrl);
                const inner = (
                  <>
                    <h3 className="font-display text-lg font-bold text-navy-900">{c.name}</h3>
                    <p className="mt-2 text-sm text-ink-secondary">{c.oneLineDescription}</p>
                    <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-gold-700">
                      {isExt ? 'Visit Official Website' : 'View Services'}
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </>
                );
                return isExt ? (
                  <a key={c.slug} href={href} className="block rounded-2xl border border-line-subtle bg-surface-muted p-6 hover:border-gold-500">
                    {inner}
                  </a>
                ) : (
                  <Link key={c.slug} to={href} className="block rounded-2xl border border-line-subtle bg-surface-muted p-6 hover:border-gold-500">
                    {inner}
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </PageTransition>
  );
}
