import { useSearchParams } from 'react-router-dom';
import { Clock, ExternalLink, Mail, MapPin, Phone } from 'lucide-react';
import { getCompanyBySlug, siteContent } from '../data/siteContent';
import { useSiteData } from '../context/SiteDataContext';
import {
  buildGoogleMapsDirectionsUrl,
  buildGoogleMapsEmbedUrl,
  buildMailtoHref,
  buildTelHref,
  buildWhatsAppHref,
} from '../lib/contactUtils';
import { Reveal } from './Reveal';
import { WhatsAppIcon } from './WhatsAppIcon';

export function Contact() {
  const { contact } = siteContent;
  const { settings } = useSiteData();
  const [searchParams] = useSearchParams();
  const companySlugParam = searchParams.get('company');
  const selectedCompany = getCompanyBySlug(companySlugParam);

  const mapsEmbedUrl = buildGoogleMapsEmbedUrl(settings.address);
  const directionsUrl = buildGoogleMapsDirectionsUrl(settings.address);
  const subjectText = selectedCompany
    ? `Enquiry — ${selectedCompany.name}`
    : 'Enquiry — Eagle Groups';
  const whatsAppMessage = selectedCompany
    ? `Hello Eagle Groups, I would like to enquire about ${selectedCompany.name}.`
    : 'Hello Eagle Groups, I would like to enquire about your services.';
  const whatsAppUrl = buildWhatsAppHref(
    settings.whatsappNumber || settings.phone,
    whatsAppMessage
  );

  return (
    <section
      id="contact"
      className="relative border-t border-line-subtle bg-surface-muted py-24 lg:py-28"
    >
      <div className="mx-auto max-w-7xl px-6 lg:px-10">
        <Reveal className="max-w-2xl">
          <div className="mb-4 flex items-center gap-3">
            <span className="h-[1px] w-8 bg-gold-600" aria-hidden="true" />
            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-600">
              {contact.eyebrow}
            </span>
          </div>

          <h2 className="font-display text-3xl font-bold leading-tight tracking-tight text-navy-900 sm:text-4xl">
            {contact.title}
          </h2>

          <p className="mt-4 text-base leading-relaxed text-ink-secondary">
            {selectedCompany
              ? `Reach our team directly to discuss your requirement for ${selectedCompany.name}.`
              : 'Call, email, or message us on WhatsApp directly—or visit our Bengaluru office.'}
          </p>
        </Reveal>

        <div className="mt-12 grid items-stretch gap-8 lg:grid-cols-12">
          {/* Left Column: Direct Contact Details + Quick Actions */}
          <Reveal className="flex lg:col-span-5">
            <div className="flex w-full flex-col justify-between rounded-2xl border border-line-subtle bg-white p-7 shadow-sm sm:p-8">
              <div>
                <h3 className="font-display text-lg font-bold text-navy-900">
                  {contact.detailsTitle}
                </h3>

                <dl className="mt-6 space-y-5">
                  <div className="flex items-start gap-3.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-surface-muted text-gold-600">
                      <MapPin className="h-4.5 w-4.5" aria-hidden="true" />
                    </span>
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-secondary">
                        {contact.labels.address}
                      </dt>
                      <dd className="mt-1 text-sm font-medium leading-relaxed text-navy-900">
                        {settings.address}
                      </dd>
                    </div>
                  </div>

                  <div className="flex items-start gap-3.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-surface-muted text-gold-600">
                      <Phone className="h-4.5 w-4.5" aria-hidden="true" />
                    </span>
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-secondary">
                        {contact.labels.phone}
                      </dt>
                      <dd className="mt-1 text-sm font-semibold">
                        <a
                          href={buildTelHref(settings.phone)}
                          className="text-navy-900 underline-offset-4 transition-colors hover:text-gold-700 hover:underline"
                        >
                          {settings.phone}
                        </a>
                      </dd>
                    </div>
                  </div>

                  <div className="flex items-start gap-3.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-surface-muted text-gold-600">
                      <Mail className="h-4.5 w-4.5" aria-hidden="true" />
                    </span>
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-secondary">
                        {contact.labels.email}
                      </dt>
                      <dd className="mt-1 break-all text-sm font-semibold">
                        <a
                          href={buildMailtoHref(settings.email, subjectText)}
                          className="text-navy-900 underline-offset-4 transition-colors hover:text-gold-700 hover:underline"
                        >
                          {settings.email}
                        </a>
                      </dd>
                    </div>
                  </div>

                  {settings.hours && (
                    <div className="flex items-start gap-3.5">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-surface-muted text-gold-600">
                        <Clock className="h-4.5 w-4.5" aria-hidden="true" />
                      </span>
                      <div>
                        <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-secondary">
                          {contact.labels.hours}
                        </dt>
                        <dd className="mt-1 text-sm font-medium text-navy-900">
                          {settings.hours}
                        </dd>
                      </div>
                    </div>
                  )}
                </dl>
              </div>

              <div className="mt-8 flex flex-col gap-3 border-t border-line-subtle pt-6 sm:flex-row">
                <a
                  href={whatsAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-md bg-[#1D8F4D] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#177840]"
                >
                  <WhatsAppIcon className="h-4 w-4" />
                  {contact.whatsAppLabel}
                </a>
                <a
                  href={directionsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-md border border-navy-900/20 bg-surface-muted px-5 py-3 text-sm font-semibold text-navy-900 transition-colors hover:border-gold-500 hover:bg-white"
                >
                  {contact.getDirectionsLabel}
                  <ExternalLink className="h-3.5 w-3.5 text-gold-600" aria-hidden="true" />
                </a>
              </div>
            </div>
          </Reveal>

          {/* Right Column: Embedded Google Map */}
          <Reveal delay={0.1} className="flex lg:col-span-7">
            <div className="flex w-full flex-col overflow-hidden rounded-2xl border border-line-subtle bg-white shadow-sm">
              <div className="flex flex-col gap-3 border-b border-line-subtle px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold-600" aria-hidden="true" />
                  <p className="text-sm font-semibold text-navy-900">
                    {contact.mapTitle}
                  </p>
                </div>
                <a
                  href={directionsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-navy-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-gold-500 hover:text-navy-950"
                >
                  {contact.getDirectionsLabel}
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
              <div className="min-h-[340px] w-full flex-1 bg-surface-muted">
                <iframe
                  title={contact.mapTitle}
                  src={mapsEmbedUrl}
                  className="h-full min-h-[340px] w-full border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  allowFullScreen
                />
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
