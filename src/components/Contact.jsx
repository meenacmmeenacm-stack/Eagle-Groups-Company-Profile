import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  ExternalLink,
  Mail,
  MapPin,
  Phone,
  Send,
} from 'lucide-react';
import { getCompanyBySlug, siteContent } from '../data/siteContent';
import { useSiteData } from '../context/SiteDataContext';
import { supabase } from '../lib/supabase';
import {
  buildGoogleMapsDirectionsUrl,
  buildGoogleMapsEmbedUrl,
  buildMailtoHref,
  buildTelHref,
  buildWhatsAppHref,
} from '../lib/contactUtils';
import { gsap } from '../lib/gsap';
import { WhatsAppIcon } from './WhatsAppIcon';

export function Contact() {
  const { contact } = siteContent;
  const { settings } = useSiteData();
  const [searchParams] = useSearchParams();
  const companySlugParam = searchParams.get('company');
  const selectedCompany = getCompanyBySlug(companySlugParam);

  const sectionRef = useRef(null);
  const bgRef = useRef(null);
  const heroBlockRef = useRef(null);
  const gridRef = useRef(null);

  // Enquiry form state (submits securely to Supabase public.enquiries)
  const defaultCompanyOption = selectedCompany?.name || contact.fields.company.options[0];
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    company: defaultCompanyOption,
    message: '',
    website: '', // honeypot spam trap
  });
  const [submitting, setSubmitting] = useState(false);
  const [formResult, setFormResult] = useState(null); // { type: 'success'|'error', message }

  useEffect(() => {
    if (selectedCompany?.name) {
      setForm((prev) => ({ ...prev, company: selectedCompany.name }));
    }
  }, [selectedCompany?.name]);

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
  const mailtoUrl = buildMailtoHref(settings.email, subjectText);

  useEffect(() => {
    if (!sectionRef.current) return undefined;

    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      if (bgRef.current) {
        gsap.fromTo(
          bgRef.current,
          { yPercent: -6, scale: 1.08 },
          {
            yPercent: 6,
            scale: 1.04,
            ease: 'none',
            scrollTrigger: {
              trigger: sectionRef.current,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.7,
            },
          }
        );
      }

      if (heroBlockRef.current) {
        gsap.fromTo(
          heroBlockRef.current.children,
          { y: 22, opacity: 1 },
          {
            y: 0,
            opacity: 1,
            duration: 0.72,
            stagger: 0.08,
            ease: 'power2.out',
            immediateRender: false,
            clearProps: 'transform',
            scrollTrigger: {
              trigger: heroBlockRef.current,
              start: 'top bottom-=30',
              once: true,
            },
          }
        );
      }

      if (gridRef.current) {
        gsap.fromTo(
          gridRef.current.children,
          { y: 24, opacity: 1 },
          {
            y: 0,
            opacity: 1,
            duration: 0.7,
            stagger: 0.1,
            ease: 'power2.out',
            immediateRender: false,
            clearProps: 'transform',
            scrollTrigger: {
              trigger: gridRef.current,
              start: 'top bottom-=30',
              once: true,
            },
          }
        );
      }
    }, sectionRef.current);

    return () => mm.revert();
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;
    setFormResult(null);

    // Honeypot triggered -> quietly pretend success
    if (form.website.trim()) {
      setFormResult({
        type: 'success',
        message: contact.successMessage.body,
      });
      return;
    }

    const name = form.name.trim();
    const email = form.email.trim();
    const phone = form.phone.trim();
    const company = form.company.trim() || contact.fields.company.options[0];
    const message = form.message.trim();

    if (!name) {
      setFormResult({ type: 'error', message: contact.fields.name.requiredError });
      return;
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setFormResult({ type: 'error', message: contact.fields.email.invalidError });
      return;
    }
    if (phone.length > 40) {
      setFormResult({ type: 'error', message: 'Phone number must be 40 characters or fewer.' });
      return;
    }
    if (message.length < 5) {
      setFormResult({ type: 'error', message: contact.fields.message.requiredError });
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase.from('enquiries').insert([
        {
          name,
          email,
          phone,
          company,
          message,
          status: 'New',
        },
      ]);

      if (error) {
        console.error('[Enquiry Submit Error]', error);
        setFormResult({
          type: 'error',
          message:
            error.message ||
            'Unable to send your enquiry right now. Please try calling, emailing, or messaging us on WhatsApp.',
        });
        return;
      }

      setForm({
        name: '',
        email: '',
        phone: '',
        company: defaultCompanyOption,
        message: '',
        website: '',
      });
      setFormResult({
        type: 'success',
        message: contact.successMessage.body,
      });
    } catch {
      setFormResult({
        type: 'error',
        message:
          'Network error while sending your enquiry. Please try again or contact us on WhatsApp.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    'mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-navy-900 placeholder-slate-400 transition-colors focus:border-gold-500 focus:outline-none focus:ring-2 focus:ring-gold-500/20';

  return (
    <section
      id="contact"
      ref={sectionRef}
      className="relative overflow-hidden bg-[#f5f7fa] py-20 text-navy-900 lg:py-28"
    >
      {/* Keep ref attached cleanly without dark overlay */}
      <div ref={bgRef} className="pointer-events-none hidden" aria-hidden="true" />

      <div className="relative z-10 mx-auto max-w-7xl px-6 lg:px-10">
        {/* Top Executive CTA Header */}
        <div ref={heroBlockRef} className="mx-auto max-w-3xl text-center">
          <div className="mb-4 inline-flex items-center gap-3">
            <span className="h-[2px] w-8 bg-gold-500" aria-hidden="true" />
            <span className="text-xs font-semibold uppercase tracking-[0.24em] text-gold-700">
              {contact.eyebrow}
            </span>
            <span className="h-[2px] w-8 bg-gold-500" aria-hidden="true" />
          </div>

          <h2 className="font-numeric text-3xl font-bold uppercase leading-[1.06] tracking-[0.04em] text-navy-900 sm:text-5xl">
            LET&apos;S BUILD{' '}
            <span className="font-editorial italic font-semibold normal-case tracking-normal text-gold-gradient-dark">
              Something Great
            </span>
          </h2>

          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-600">
            {selectedCompany
              ? `Connect with our team to discuss your requirement for ${selectedCompany.name}.`
              : 'Partner with Eagle Group for dependable industrial supplies, facility solutions, and modern technology services. Send an enquiry below or reach us directly.'}
          </p>

          <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <a
              href="#enquiry-form"
              className="group inline-flex w-full items-center justify-center gap-2.5 rounded-full bg-navy-900 px-8 py-3.5 text-sm font-bold uppercase tracking-[0.12em] text-white shadow-md shadow-navy-900/15 transition-all duration-300 hover:-translate-y-0.5 hover:bg-gold-500 hover:text-navy-950 sm:w-auto"
            >
              Contact Us
              <ArrowRight
                className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
                aria-hidden="true"
              />
            </a>

            <a
              href={whatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#1D8F4D]/40 bg-white px-7 py-3.5 text-sm font-semibold text-[#15733D] shadow-sm transition-colors hover:bg-[#1D8F4D] hover:text-white sm:w-auto"
            >
              <WhatsAppIcon className="h-4 w-4" />
              {contact.whatsAppLabel}
            </a>
          </div>
        </div>

        {/* Form + Direct Contact Info */}
        <div ref={gridRef} className="mt-14 grid items-stretch gap-7 lg:grid-cols-12">
          {/* Left: Direct Contact Details */}
          <div className="flex lg:col-span-5">
            <div className="flex w-full flex-col justify-between rounded-2xl border border-slate-200 bg-white p-7 shadow-sm sm:p-8">
              <div>
                <h3 className="font-display text-lg font-bold text-navy-900">
                  {contact.detailsTitle}
                </h3>

                <dl className="mt-6 space-y-5">
                  <div className="flex items-start gap-3.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-gold-500/35 bg-gold-500/12 text-gold-700">
                      <MapPin className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-gold-700">
                        {contact.labels.address}
                      </dt>
                      <dd className="mt-1 text-sm font-medium leading-relaxed text-slate-700">
                        {settings.address}
                      </dd>
                    </div>
                  </div>

                  <div className="flex items-start gap-3.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-gold-500/35 bg-gold-500/12 text-gold-700">
                      <Phone className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-gold-700">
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
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-gold-500/35 bg-gold-500/12 text-gold-700">
                      <Mail className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-gold-700">
                        {contact.labels.email}
                      </dt>
                      <dd className="mt-1 break-all text-sm font-semibold">
                        <a
                          href={mailtoUrl}
                          className="text-navy-900 underline-offset-4 transition-colors hover:text-gold-700 hover:underline"
                        >
                          {settings.email}
                        </a>
                      </dd>
                    </div>
                  </div>

                  {settings.hours && (
                    <div className="flex items-start gap-3.5">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-gold-500/35 bg-gold-500/12 text-gold-700">
                        <Clock className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div>
                        <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-gold-700">
                          {contact.labels.hours}
                        </dt>
                        <dd className="mt-1 text-sm font-medium text-slate-700">
                          {settings.hours}
                        </dd>
                      </div>
                    </div>
                  )}
                </dl>
              </div>

              <div className="mt-8 border-t border-slate-200 pt-6">
                <a
                  href={directionsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-navy-900/20 bg-slate-50 px-5 py-3 text-xs font-bold uppercase tracking-[0.1em] text-navy-900 transition-colors hover:border-gold-500 hover:bg-gold-500 hover:text-navy-950"
                >
                  {contact.getDirectionsLabel}
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>

          {/* Right: Supabase-connected Enquiry Form */}
          <div className="flex lg:col-span-7">
            <form
              id="enquiry-form"
              onSubmit={handleSubmit}
              noValidate
              className="flex w-full flex-col justify-between rounded-2xl border border-slate-200 bg-white p-7 shadow-sm sm:p-8"
            >
              <div>
                <h3 className="font-display text-lg font-bold text-navy-900">Send an Enquiry</h3>
                <p className="mt-1 text-xs text-slate-500">
                  Submissions are saved securely and reviewed by the Eagle Group team.
                </p>

                {/* Honeypot spam trap */}
                <input
                  type="text"
                  name="website"
                  value={form.website}
                  onChange={(e) => setForm({ ...form, website: e.target.value })}
                  tabIndex={-1}
                  autoComplete="off"
                  aria-hidden="true"
                  className="hidden"
                />

                <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="enquiry-name" className="block text-xs font-semibold text-navy-900">
                      {contact.fields.name.label} *
                    </label>
                    <input
                      id="enquiry-name"
                      type="text"
                      required
                      maxLength={120}
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      placeholder={contact.fields.name.placeholder}
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="enquiry-email" className="block text-xs font-semibold text-navy-900">
                      {contact.fields.email.label} *
                    </label>
                    <input
                      id="enquiry-email"
                      type="email"
                      required
                      maxLength={160}
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      placeholder={contact.fields.email.placeholder}
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="enquiry-phone" className="flex items-center justify-between text-xs font-semibold text-navy-900">
                      <span>{contact.fields.phone.label}</span>
                      <span className="font-normal text-slate-500">{contact.fields.phone.optionalHint}</span>
                    </label>
                    <input
                      id="enquiry-phone"
                      type="tel"
                      maxLength={40}
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      placeholder={contact.fields.phone.placeholder}
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="enquiry-company" className="block text-xs font-semibold text-navy-900">
                      {contact.fields.company.label}
                    </label>
                    <select
                      id="enquiry-company"
                      value={form.company}
                      onChange={(e) => setForm({ ...form, company: e.target.value })}
                      className={inputClass}
                    >
                      {contact.fields.company.options.map((option) => (
                        <option key={option} value={option} className="bg-white text-navy-900">
                          {option}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label htmlFor="enquiry-message" className="block text-xs font-semibold text-navy-900">
                      {contact.fields.message.label} *
                    </label>
                    <textarea
                      id="enquiry-message"
                      rows={4}
                      required
                      maxLength={3000}
                      value={form.message}
                      onChange={(e) => setForm({ ...form, message: e.target.value })}
                      placeholder={contact.fields.message.placeholder}
                      className={`${inputClass} resize-y`}
                    />
                  </div>
                </div>

                {formResult && (
                  <div
                    role="status"
                    aria-live="polite"
                    className={`mt-5 flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium ${formResult.type === 'success'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      : 'border-red-200 bg-red-50 text-red-800'
                      }`}
                  >
                    {formResult.type === 'success' ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    ) : (
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    )}
                    <p>{formResult.message}</p>
                  </div>
                )}
              </div>

              <div className="mt-6">
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-navy-900 px-7 py-3.5 text-sm font-bold uppercase tracking-[0.1em] text-white transition-colors hover:bg-gold-500 hover:text-navy-950 disabled:cursor-wait disabled:opacity-60 sm:w-auto"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  {submitting ? contact.submittingLabel : contact.submitLabel}
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Embedded Google Map */}
        <div className="mt-7 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-3 border-b border-slate-200 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold-700" aria-hidden="true" />
              <p className="text-sm font-semibold text-navy-900">{contact.mapTitle}</p>
            </div>
            <a
              href={directionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-navy-900 px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-gold-500 hover:text-navy-950"
            >
              {contact.getDirectionsLabel}
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
          <div className="h-[300px] w-full bg-slate-100">
            <iframe
              title={contact.mapTitle}
              src={mapsEmbedUrl}
              className="h-full w-full border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
            />
          </div>
        </div>
      </div>
    </section>
  );
}
