import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, Facebook, Instagram, Linkedin, Lock, Mail, MapPin, Phone, Youtube } from 'lucide-react';
import { siteContent } from '../data/siteContent';
import { useSiteData } from '../context/SiteDataContext';
import {
  buildGoogleMapsDirectionsUrl,
  buildMailtoHref,
  buildTelHref,
  buildWhatsAppHref,
} from '../lib/contactUtils';
import { gsap } from '../lib/gsap';
import { EagleLogo } from './EagleLogo';
import { WhatsAppIcon } from './WhatsAppIcon';

export function Footer() {
  const { brand } = siteContent;
  const { settings, companies } = useSiteData();
  const footerRef = useRef(null);
  const topLineRef = useRef(null);
  const columnsRef = useRef(null);

  const quickLinks = [
    { label: 'Home', to: '/' },
    { label: 'About Us', to: '/about' },
    { label: 'Our Companies', to: '/#companies' },
    { label: 'Brochure', to: '/company-profile-download' },
    { label: '3D Company Profile', to: '/3d-company-profile' },
    { label: 'Visiting Cards', to: '/visiting-cards' },
    { label: 'Why Choose Us', to: '/#why-choose-us' },
    { label: 'Escalation Matrix', to: '/escalation-matrix' },
    { label: 'Feedback', to: '/feedback' },
    { label: 'Contact', to: '/#contact' },
  ];

  const whatsAppHref = buildWhatsAppHref(settings.whatsappNumber || settings.phone);
  const directionsHref = buildGoogleMapsDirectionsUrl(settings.address);
  const socialLinks = [
    { key: 'facebook', label: 'Facebook', href: settings.facebook_url, icon: Facebook },
    { key: 'instagram', label: 'Instagram', href: settings.instagram_url, icon: Instagram },
    { key: 'linkedin', label: 'LinkedIn', href: settings.linkedin_url, icon: Linkedin },
    { key: 'youtube', label: 'YouTube', href: settings.youtube_url, icon: Youtube },
  ].filter((item) => Boolean(item.href && /^https?:\/\//i.test(item.href)));

  useEffect(() => {
    const footerEl = footerRef.current;
    if (!footerEl) return undefined;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || typeof IntersectionObserver === 'undefined') {
      return undefined;
    }

    let animated = false;
    const observer = new IntersectionObserver(
      (entries) => {
        if (animated || !entries.some((entry) => entry.isIntersecting)) return;
        animated = true;
        observer.disconnect();

        if (topLineRef.current) {
          gsap.fromTo(
            topLineRef.current,
            { scaleX: 0, transformOrigin: 'center center' },
            { scaleX: 1, duration: 0.85, ease: 'power3.out', clearProps: 'transform' }
          );
        }
        if (columnsRef.current) {
          gsap.fromTo(
            columnsRef.current.children,
            { y: 18 },
            {
              y: 0,
              duration: 0.65,
              stagger: 0.08,
              ease: 'power2.out',
              clearProps: 'transform',
            }
          );
        }
      },
      { threshold: 0.01, rootMargin: '120px 0px' }
    );
    observer.observe(footerEl);

    return () => observer.disconnect();
  }, []);

  return (
    <footer
      id="site-footer"
      ref={footerRef}
      className="relative z-20 w-full overflow-hidden bg-[#101e35] text-slate-200"
    >
      <div
        ref={topLineRef}
        className="h-[2px] w-full gold-hairline will-change-transform"
        aria-hidden="true"
      />

      <div className="mx-auto max-w-7xl px-6 py-16 lg:px-10 lg:py-20">
        <div
          ref={columnsRef}
          className="grid grid-cols-1 gap-12 sm:grid-cols-2 lg:grid-cols-12"
        >
          {/* Column 1: Eagle Group Logo & Direct Channels */}
          <div className="lg:col-span-4">
            <Link to="/" aria-label={brand.logoAriaLabel} className="group inline-flex py-1">
              <EagleLogo name={brand.name} subtitle={brand.tagline} variant="light" />
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-slate-300">
              {settings.footer_summary ||
                'A diversified business group bringing together specialized expertise across industrial supplies, facility management, and technology solutions.'}
            </p>

            {/* Social / direct contact channels */}
            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              <a
                href={whatsAppHref}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Chat on WhatsApp"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-gold-500/30 bg-navy-900/70 text-[#66E595] transition-all hover:border-[#1D8F4D] hover:bg-[#1D8F4D] hover:text-white"
              >
                <WhatsAppIcon className="h-4 w-4" />
              </a>
              <a
                href={buildTelHref(settings.phone)}
                aria-label="Call Eagle Group"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-gold-500/30 bg-navy-900/70 text-gold-400 transition-all hover:border-gold-400 hover:bg-gold-500 hover:text-[#050911]"
              >
                <Phone className="h-4 w-4" aria-hidden="true" />
              </a>
              <a
                href={buildMailtoHref(settings.email)}
                aria-label="Email Eagle Group"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-gold-500/30 bg-navy-900/70 text-gold-400 transition-all hover:border-gold-400 hover:bg-gold-500 hover:text-[#050911]"
              >
                <Mail className="h-4 w-4" aria-hidden="true" />
              </a>
              {socialLinks.map(({ key, label, href, icon: Icon }) => (
                <a
                  key={key}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Eagle Group on ${label}`}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-gold-500/30 bg-navy-900/70 text-gold-400 transition-all hover:border-gold-400 hover:bg-gold-500 hover:text-[#050911]"
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>

          {/* Column 2: Navigation Links */}
          <div className="lg:col-span-2">
            <h3 className="font-display text-xs font-bold uppercase tracking-[0.2em] text-gold-400">
              Navigation
            </h3>
            <ul className="mt-5 space-y-3">
              {quickLinks.map((link) => (
                <li key={link.label}>
                  <Link
                    to={link.to}
                    className="text-sm text-slate-300 transition-colors hover:text-gold-400"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Three Group Company Links */}
          <div className="lg:col-span-3">
            <h3 className="font-display text-xs font-bold uppercase tracking-[0.2em] text-gold-400">
              Our Companies
            </h3>
            <ul className="mt-5 space-y-3">
              {companies.map((company) => (
                <li key={company.slug}>
                  {company.externalUrl ? (
                    <a
                      href={company.externalUrl}
                      className="inline-flex items-center gap-1.5 text-sm text-slate-300 transition-colors hover:text-gold-400"
                    >
                      <span>{company.name}</span>
                    </a>
                  ) : (
                    <Link
                      to={company.route}
                      className="text-sm text-slate-300 transition-colors hover:text-gold-400"
                    >
                      {company.name}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </div>

          {/* Column 4: Contact Information */}
          <div className="lg:col-span-3">
            <h3 className="font-display text-xs font-bold uppercase tracking-[0.2em] text-gold-400">
              Contact Information
            </h3>
            <ul className="mt-5 space-y-4 text-sm">
              <li className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold-400" aria-hidden="true" />
                <div>
                  <span className="block leading-relaxed text-slate-200">{settings.address}</span>
                  <a
                    href={directionsHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-gold-400 hover:underline"
                  >
                    Get Directions
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-gold-400" aria-hidden="true" />
                <a
                  href={buildTelHref(settings.phone)}
                  className="text-slate-200 transition-colors hover:text-gold-400"
                >
                  {settings.phone}
                </a>
              </li>
              <li className="flex items-start gap-3">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-gold-400" aria-hidden="true" />
                <a
                  href={buildMailtoHref(settings.email)}
                  className="break-all text-slate-200 transition-colors hover:text-gold-400"
                >
                  {settings.email}
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-4 border-t border-gold-500/15 pt-8 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between">
          <p>
            {(settings.copyright_text || `Copyright © ${new Date().getFullYear()} Eagle Group. All Rights Reserved.`).replace(
              /\[year\]/gi,
              String(new Date().getFullYear())
            )}
          </p>
          <div className="flex flex-wrap items-center gap-5">
            <Link to="/privacy-policy" className="transition-colors hover:text-gold-400">
              Privacy Policy
            </Link>
            <Link to="/terms-and-conditions" className="transition-colors hover:text-gold-400">
              Terms and Conditions
            </Link>
            <Link
              to="/admin"
              rel="nofollow"
              className="inline-flex items-center gap-1 text-slate-400 transition-colors hover:text-gold-400"
            >
              <Lock className="h-3 w-3" aria-hidden="true" />
              Admin Login
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
