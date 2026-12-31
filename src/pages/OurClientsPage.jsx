import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Building2,
  CheckCircle2,
  ChevronRight,
  Eye,
  Handshake,
  Mail,
  Phone,
  Search,
  ShieldCheck,
  Smile,
  X,
} from 'lucide-react';
import { useSiteData } from '../context/SiteDataContext';
import { buildMailtoHref, buildTelHref, normalizeWebsiteUrl } from '../lib/contactUtils';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { PageMeta } from '../components/PageMeta';
import { PageTransition } from '../components/PageTransition';
import './OurClientsPage.css';

const PARTNERSHIP_PILLARS = [
  {
    icon: Award,
    title: 'Quality Service',
    description: 'Consistent workmanship, dependable supplies, and structured supervision at every site.',
  },
  {
    icon: ShieldCheck,
    title: 'Reliability',
    description: 'On-time execution and steady operational support built for everyday business continuity.',
  },
  {
    icon: Eye,
    title: 'Transparency',
    description: 'Clear quotations, honest communication, and accountable delivery from enquiry to support.',
  },
  {
    icon: Smile,
    title: 'Customer Satisfaction',
    description: 'Dedicated follow-through focused on solving real operational needs promptly.',
  },
  {
    icon: Handshake,
    title: 'Long-Term Collaboration',
    description: 'Working closely with clients and partners to build enduring, mutually trusted relationships.',
  },
];

function useInViewOnce(threshold = 0.08) {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const node = ref.current;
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
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setInView(true);
          obs.disconnect();
        }
      },
      { threshold, rootMargin: '0px 0px -24px 0px' }
    );
    obs.observe(node);
    return () => obs.disconnect();
  }, [threshold]);

  return [ref, inView];
}

function ClientLogoImage({ src, alt }) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return <Building2 className="h-9 w-9 text-navy-900/25" aria-hidden="true" />;
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className="h-full w-full object-contain"
    />
  );
}

export function OurClientsPage() {
  const { settings } = useSiteData();
  const [clients, setClients] = useState([]);
  const [clientSearch, setClientSearch] = useState('');
  const [loading, setLoading] = useState(isSupabaseConfigured);

  const [clientsRef, clientsInView] = useInViewOnce(0.05);
  const [longTermRef, longTermInView] = useInViewOnce(0.08);
  const [ctaRef, ctaInView] = useInViewOnce(0.08);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return undefined;
    }

    let active = true;
    (async () => {
      try {
        const clRes = await supabase
          .from('clients')
          .select('id, name, logo_url, website_url, description, sort_order')
          .eq('is_published', true)
          .order('sort_order', { ascending: true })
          .order('created_at', { ascending: true });

        if (!active) return;
        if (!clRes.error && Array.isArray(clRes.data)) setClients(clRes.data);
      } catch {
        // Keep clean empty state on transient errors
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  const telHref = buildTelHref(settings.phone);
  const mailHref = buildMailtoHref(settings.email);

  const normalizedQuery = clientSearch.trim().toLowerCase();
  const filteredClients = useMemo(() => {
    if (!normalizedQuery) return clients;
    return clients.filter((client) => {
      const name = (client.name || '').trim().toLowerCase();
      return name.includes(normalizedQuery);
    });
  }, [clients, normalizedQuery]);

  return (
    <PageTransition>
      <PageMeta
        title="Our Clients & Partners — Eagle Groups India"
        description="Discover the companies, industries, and business partners who trust Eagle Groups India."
      />

      <div className="clients-page min-h-screen bg-white text-navy-900">
        {/* SECTION 1 — HERO BANNER (uploaded corporate buildings & handshake banner with live animations) */}
        <section className="oc-hero relative flex min-h-[380px] items-center overflow-hidden bg-[#001d45] pb-12 pt-[6.25rem] text-white sm:min-h-[430px] sm:pb-14 sm:pt-[6.75rem] lg:h-[470px] lg:pb-14 lg:pt-[5.5rem]">
          {/* Animated background layer (subtle slow zoom-in) */}
          <div
            aria-hidden="true"
            className="oc-hero-bg pointer-events-none absolute inset-0"
            style={{ backgroundImage: "url('/images/our-clients-hero-banner.jpg')" }}
          />
          {/* Subtle left-side navy gradient scrim for crisp mobile/tablet text contrast without hiding the handshake */}
          <div
            aria-hidden="true"
            className="oc-hero-scrim pointer-events-none absolute inset-0"
          />

          <div className="relative z-10 mx-auto w-full max-w-7xl px-6 lg:px-10">
            <nav
              aria-label="Breadcrumb"
              className="oc-hero-breadcrumb flex flex-wrap items-center gap-2 text-xs font-medium text-slate-200/90 sm:text-[13px]"
            >
              <Link to="/" className="transition-colors hover:text-gold-300">
                Home
              </Link>
              <ChevronRight className="h-3.5 w-3.5 text-slate-300/70" aria-hidden="true" />
              <Link to="/about" className="transition-colors hover:text-gold-300">
                About Us
              </Link>
              <ChevronRight className="h-3.5 w-3.5 text-slate-300/70" aria-hidden="true" />
              <span className="font-semibold text-gold-400">Our Clients</span>
            </nav>

            <div className="mt-7 max-w-2xl sm:mt-8">
              <div className="oc-hero-eyebrow mb-4 flex items-center gap-3.5">
                <span className="oc-hero-line h-[2px] w-10 origin-left bg-[#d9b655]" aria-hidden="true" />
                <span className="font-display text-xs font-bold uppercase tracking-[0.26em] text-[#e2c267]">
                  Eagle Groups India
                </span>
              </div>

              <h1 className="font-display text-[2rem] font-extrabold leading-[1.08] tracking-tight sm:text-[2.5rem] md:text-[2.8rem] lg:text-[3.5rem]">
                <span className="oc-hero-title-main inline-block text-white">
                  Our Clients &amp;
                </span>{' '}
                <span className="oc-hero-title-accent font-editorial inline-block italic font-semibold tracking-normal text-[#e2c05e]">
                  Partners
                </span>
              </h1>

              <p className="oc-hero-subtitle mt-4 max-w-xl text-base font-normal leading-relaxed text-slate-100/95 sm:mt-5 sm:text-lg lg:text-[1.2rem]">
                Building Strong Relationships. Delivering Excellence.
              </p>
            </div>
          </div>

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[3px] gold-hairline"
          />
        </section>

        {/* SECTION 2 — TRUSTED BY LEADING COMPANIES */}
        <section id="trusted-clients" className="bg-white py-14 lg:py-20">
          <div className="mx-auto max-w-7xl px-6 lg:px-10">
            <div className="mx-auto max-w-2xl text-center">
              <span className="text-xs font-bold uppercase tracking-[0.24em] text-gold-700">
                Client Portfolio
              </span>
              <h2 className="mt-2.5 font-display text-3xl font-extrabold tracking-tight text-navy-900 sm:text-4xl">
                Trusted By Leading Companies
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
                Organizations across commercial, industrial, residential, and institutional sectors
                rely on Eagle Groups India for dependable everyday execution.
              </p>
            </div>

            {/* Compact Client Search Bar */}
            {!loading && clients.length > 0 && (
              <div className="mx-auto mt-8 max-w-md">
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={clientSearch}
                    onChange={(e) => setClientSearch(e.target.value)}
                    placeholder="Search clients by name…"
                    aria-label="Search clients by name"
                    className="w-full rounded-full border border-slate-200 bg-white py-2.5 pl-11 pr-10 text-sm text-navy-900 shadow-sm transition-colors placeholder:text-slate-400 focus:border-gold-500 focus:outline-none focus:ring-2 focus:ring-gold-500/20"
                  />
                  {clientSearch && (
                    <button
                      type="button"
                      onClick={() => setClientSearch('')}
                      aria-label="Clear search"
                      className="absolute right-3 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-slate-100 hover:text-navy-900"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
                {normalizedQuery && (
                  <p className="mt-2.5 text-center text-xs text-slate-500">
                    Showing <strong className="font-semibold text-navy-900">{filteredClients.length}</strong> of{' '}
                    <strong className="font-semibold text-navy-900">{clients.length}</strong> client
                    {clients.length === 1 ? '' : 's'}
                  </p>
                )}
              </div>
            )}

            <div ref={clientsRef} className="mt-10">
              {loading ? (
                <div className="flex flex-wrap justify-center gap-4 sm:gap-5">
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                    <div
                      key={n}
                      className="h-[136px] w-[calc((100%-1rem)/2)] animate-pulse rounded-[14px] border border-slate-200 bg-slate-50 sm:h-[148px] md:w-[calc((100%-2.5rem)/3)] lg:w-[calc((100%-5rem)/5)]"
                    />
                  ))}
                </div>
              ) : filteredClients.length > 0 ? (
                <div className="oc-clients-grid flex flex-wrap justify-center gap-4 sm:gap-5">
                  {filteredClients.map((client, idx) => {
                    const href = normalizeWebsiteUrl(client.website_url);
                    const rawName = client.name?.trim() || '';
                    const isAutoPlaceholder = /^client\s+logo(\s+\d+)?$/i.test(rawName);
                    const hasName = Boolean(rawName) && !isAutoPlaceholder;
                    const altText = hasName ? `${rawName} logo` : 'Client logo';
                    const isVisible = clientsInView || Boolean(normalizedQuery);

                    const cls = `oc-logo-card oc-reveal flex h-[136px] w-[calc((100%-1rem)/2)] items-center justify-center rounded-[14px] border border-slate-200 bg-white p-6 sm:h-[148px] md:w-[calc((100%-2.5rem)/3)] lg:w-[calc((100%-5rem)/5)] ${
                      isVisible ? 'oc-in' : ''
                    }`;

                    const logoEl = <ClientLogoImage src={client.logo_url} alt={altText} />;

                    return href ? (
                      <a
                        key={client.id}
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={hasName ? rawName : undefined}
                        aria-label={hasName ? `Visit ${rawName}` : 'Client website'}
                        style={{ '--oc-delay': normalizedQuery ? '0ms' : `${Math.min(idx, 12) * 45}ms` }}
                        className={cls}
                      >
                        {logoEl}
                      </a>
                    ) : (
                      <div
                        key={client.id}
                        title={hasName ? rawName : undefined}
                        style={{ '--oc-delay': normalizedQuery ? '0ms' : `${Math.min(idx, 12) * 45}ms` }}
                        className={cls}
                      >
                        {logoEl}
                      </div>
                    );
                  })}
                </div>
              ) : clients.length > 0 ? (
                <div className="mx-auto max-w-md rounded-2xl border border-dashed border-slate-300 bg-[#FAF9F5] px-6 py-10 text-center">
                  <Search className="mx-auto h-8 w-8 text-slate-400" aria-hidden="true" />
                  <p className="mt-3 font-display text-base font-bold text-navy-900">
                    No matching clients found
                  </p>
                  <p className="mt-1 text-sm text-slate-600">
                    No client matches &ldquo;{clientSearch.trim()}&rdquo;.
                  </p>
                  <button
                    type="button"
                    onClick={() => setClientSearch('')}
                    className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-navy-900 px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-gold-500 hover:text-navy-950"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                    Clear Search
                  </button>
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-[#FAF9F5] px-6 py-10 text-center">
                  <Building2 className="mx-auto h-9 w-9 text-gold-600/80" aria-hidden="true" />
                  <p className="mt-3 font-display text-base font-bold text-navy-900">
                    Client logos are managed from the Admin Panel
                  </p>
                  <p className="mx-auto mt-1 max-w-lg text-sm text-slate-600">
                    Published client logos added in Admin Panel → Our Clients will appear here
                    automatically.
                  </p>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* SECTION 3 — LONG-TERM PARTNERSHIPS (Modern split layout) */}
        <section id="long-term-partnerships" className="border-t border-slate-200/80 bg-[#FAF9F5] py-20 lg:py-24">
          <div className="mx-auto max-w-7xl px-6 lg:px-10">
            <div
              ref={longTermRef}
              className={`oc-reveal grid items-center gap-12 lg:grid-cols-12 lg:gap-16 ${
                longTermInView ? 'oc-in' : ''
              }`}
            >
              <div className="lg:col-span-6">
                <div className="relative overflow-hidden rounded-2xl border border-slate-200 shadow-xl shadow-navy-900/10">
                  <img
                    src="/images/our-clients-partnership.jpg"
                    alt="Two business executives shaking hands in a modern executive conference room"
                    loading="lazy"
                    className="aspect-[4/3] w-full object-cover object-top"
                  />
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="mb-3 inline-flex items-center gap-3">
                  <span className="h-[2px] w-9 bg-gold-500" aria-hidden="true" />
                  <span className="text-xs font-bold uppercase tracking-[0.22em] text-gold-700">
                    Long-Term Partnerships
                  </span>
                </div>
                <h2 className="font-display text-3xl font-extrabold tracking-tight text-navy-900 sm:text-4xl">
                  Building Relationships That Last.
                </h2>
                <p className="mt-4 text-sm leading-relaxed text-slate-600 sm:text-base">
                  We measure success by repeat trust—delivering consistent service standards across
                  supplies, facility management, and technology support year after year.
                </p>

                <ul className="mt-8 divide-y divide-slate-200/80 border-y border-slate-200/80">
                  {PARTNERSHIP_PILLARS.map((item) => {
                    const Icon = item.icon;
                    return (
                      <li key={item.title} className="flex items-start gap-4 py-4">
                        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#FAF9F5] text-gold-700 ring-1 ring-gold-500/25">
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <div>
                          <h3 className="font-display text-sm font-bold text-navy-900">
                            {item.title}
                          </h3>
                          <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                            {item.description}
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 4 — FINAL CTA */}
        <section className="border-t border-slate-200/80 bg-white py-20 lg:py-24">
          <div className="mx-auto max-w-7xl px-6 lg:px-10">
            <div
              ref={ctaRef}
              className={`oc-reveal relative overflow-hidden rounded-3xl border border-gold-500/25 bg-gradient-to-br from-[#101e35] via-[#142847] to-[#0b172b] px-6 py-12 text-white shadow-2xl shadow-navy-900/20 sm:px-12 sm:py-16 ${
                ctaInView ? 'oc-in' : ''
              }`}
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-[2px] gold-hairline"
              />
              <div className="relative z-10 flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
                <div className="max-w-2xl">
                  <div className="mb-3 inline-flex items-center gap-3">
                    <span className="h-[2px] w-9 bg-gold-500" aria-hidden="true" />
                    <span className="text-xs font-bold uppercase tracking-[0.22em] text-gold-400">
                      Partner With Us
                    </span>
                  </div>
                  <h2 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
                    Let&apos;s Build a Successful Partnership Together.
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-slate-200 sm:text-base">
                    Speak with Eagle Groups India for reliable supplies, integrated facility
                    solutions, security staffing, networking, or IT support.
                  </p>
                </div>

                <div className="flex flex-wrap gap-3 lg:flex-col lg:items-stretch">
                  <Link
                    to="/#contact"
                    className="inline-flex items-center justify-center gap-2 rounded-full bg-gold-500 px-7 py-3.5 font-display text-sm font-bold text-navy-950 shadow-lg transition-all hover:-translate-y-0.5 hover:bg-gold-300"
                  >
                    Become Our Client
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <div className="flex flex-wrap gap-2.5 sm:flex-nowrap">
                    <Link
                      to="/#contact"
                      className="inline-flex flex-1 items-center justify-center whitespace-nowrap rounded-full border border-gold-400/50 bg-white/5 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:border-gold-300 hover:bg-white/10"
                    >
                      <CheckCircle2 className="mr-1.5 h-3.5 w-3.5 text-gold-400" aria-hidden="true" />
                      Request a Quote
                    </Link>
                    {telHref && (
                      <a
                        href={telHref}
                        className="inline-flex flex-1 items-center justify-center whitespace-nowrap rounded-full border border-gold-400/50 bg-white/5 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:border-gold-300 hover:bg-white/10"
                      >
                        <Phone className="mr-1.5 h-3.5 w-3.5 text-gold-400" aria-hidden="true" />
                        Contact Us
                      </a>
                    )}
                    {mailHref && (
                      <a
                        href={mailHref}
                        className="inline-flex items-center justify-center whitespace-nowrap rounded-full border border-gold-400/50 bg-white/5 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:border-gold-300 hover:bg-white/10"
                        aria-label="Email Eagle Groups"
                      >
                        <Mail className="h-3.5 w-3.5 text-gold-400" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </PageTransition>
  );
}
