import { Link } from 'react-router-dom';
import { ExternalLink, Lock, Mail, MapPin, Phone } from 'lucide-react';
import { siteContent } from '../data/siteContent';
import { useSiteData } from '../context/SiteDataContext';
import {
  buildGoogleMapsDirectionsUrl,
  buildMailtoHref,
  buildTelHref,
  buildWhatsAppHref,
} from '../lib/contactUtils';
import { EagleLogo } from './EagleLogo';
import { WhatsAppIcon } from './WhatsAppIcon';

export function Footer() {
  const { brand } = siteContent;
  const { settings, companies } = useSiteData();

  const quickLinks = [
    { label: 'Home', to: '/' },
    { label: 'About Us', to: '/about' },
    { label: 'Our Companies', to: '/#companies' },
    { label: 'Brochures', to: '/brochures' },
    { label: 'Visiting Cards', to: '/visiting-cards' },
    { label: 'Why Choose Us', to: '/#why-choose-us' },
    { label: 'Contact Us', to: '/#contact' },
  ];

  const whatsAppHref = buildWhatsAppHref(settings.whatsappNumber || settings.phone);
  const directionsHref = buildGoogleMapsDirectionsUrl(settings.address);

  return (
    <footer id="contact" className="bg-navy-900 text-slate-300">
      <div
        className="h-[3px] w-full bg-gradient-to-r from-navy-900 via-gold-500 to-navy-900"
        aria-hidden="true"
      />

      <div className="mx-auto max-w-7xl px-6 py-16 lg:px-10 lg:py-20">
        <div className="grid grid-cols-1 gap-12 sm:grid-cols-2 lg:grid-cols-12">
          {/* Column 1: Eagle Group */}
          <div className="lg:col-span-4">
            <Link to="/" aria-label={brand.logoAriaLabel} className="group inline-flex py-1">
              <EagleLogo name={brand.name} subtitle="" variant="light" />
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-slate-300">
              {settings.footer_summary ||
                'A diversified business group bringing together specialized expertise across industrial supplies, facility management, and technology solutions.'}
            </p>

            {/* Real direct action icons */}
            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <a
                href={whatsAppHref}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Chat on WhatsApp"
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-[#66E595] transition-colors hover:border-[#1D8F4D] hover:bg-[#1D8F4D] hover:text-white"
              >
                <WhatsAppIcon className="h-4 w-4" />
              </a>
              <a
                href={buildTelHref(settings.phone)}
                aria-label="Call Eagle Group"
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-gold-400 transition-colors hover:border-gold-500 hover:bg-gold-500 hover:text-navy-950"
              >
                <Phone className="h-4 w-4" aria-hidden="true" />
              </a>
              <a
                href={buildMailtoHref(settings.email)}
                aria-label="Email Eagle Group"
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-gold-400 transition-colors hover:border-gold-500 hover:bg-gold-500 hover:text-navy-950"
              >
                <Mail className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </div>

          {/* Column 2: Quick Links */}
          <div className="lg:col-span-2">
            <h3 className="font-display text-xs font-bold uppercase tracking-[0.2em] text-gold-400">
              Quick Links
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

          {/* Column 3: Our Companies */}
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
                  <span className="leading-relaxed text-slate-200">{settings.address}</span>
                  <a
                    href={directionsHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-gold-400 hover:underline"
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

        <div className="mt-14 flex flex-col gap-4 border-t border-white/10 pt-8 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between">
          <p>Copyright © 2026 Eagle Group. All Rights Reserved.</p>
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
              className="inline-flex items-center gap-1 text-slate-500 transition-colors hover:text-gold-400"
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
