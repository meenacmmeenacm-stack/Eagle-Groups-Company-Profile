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
  User,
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
  const [formResult, setFormResult] = useState(null); // { type: 'success'|'error', message, channel?, href?, label? }
  const [channel, setChannel] = useState('email'); // 'email' | 'whatsapp' | 'phone'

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
  const telHref = buildTelHref(settings.phone);

  // Build pre-filled quick-send links so clicking WhatsApp / Email beside Send Enquiry
  // carries over whatever details the visitor typed into the form.
  const enquiryLines = [
    form.name.trim() ? `Name: ${form.name.trim()}` : '',
    form.phone.trim() ? `Phone: ${form.phone.trim()}` : '',
    form.email.trim() ? `Email: ${form.email.trim()}` : '',
    form.company ? `Company: ${form.company}` : '',
    form.message.trim() ? `Message: ${form.message.trim()}` : '',
  ].filter(Boolean);
  const quickEnquiryBody =
    enquiryLines.length > 0
      ? `Hello Eagle Groups,\n\n${enquiryLines.join('\n')}`
      : whatsAppMessage;
  const quickWhatsAppUrl = buildWhatsAppHref(
    settings.whatsappNumber || settings.phone,
    quickEnquiryBody
  );
  const quickMailtoUrl = buildMailtoHref(
    settings.email,
    form.company ? `Enquiry — ${form.company}` : subjectText,
    quickEnquiryBody
  );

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
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setFormResult({ type: 'error', message: contact.fields.email.invalidError });
      return;
    }
    if (phone.length > 40) {
      setFormResult({ type: 'error', message: 'Phone number must be 40 characters or fewer.' });
      return;
    }
    if (message.length > 3000) {
      setFormResult({ type: 'error', message: 'Message must be 3,000 characters or fewer.' });
      return;
    }

    setSubmitting(true);
    try {
      const channelLabel =
        channel === 'whatsapp' ? 'WhatsApp' : channel === 'phone' ? 'Phone' : 'Email';
      const channelTarget =
        channel === 'email'
          ? settings.email
          : settings.whatsappNumber || settings.phone;
      const channelHref =
        channel === 'whatsapp'
          ? quickWhatsAppUrl
          : channel === 'phone'
          ? telHref
          : quickMailtoUrl;
      const messageWithChannel = message
        ? `[Sent via: ${channelLabel}]\n${message}`
        : `[Sent via: ${channelLabel}]`;

      const { error } = await supabase.from('enquiries').insert([
        {
          name,
          email,
          phone,
          company,
          message: messageWithChannel.slice(0, 3000),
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
        channel: channelLabel,
        href: channelHref,
        label:
          channel === 'whatsapp'
            ? 'Open WhatsApp'
            : channel === 'phone'
            ? `Call ${settings.phone}`
            : 'Open Email',
        message: `Enquiry saved and prepared to send via ${channelLabel}${
          channelTarget ? ` (${channelTarget})` : ''
        }.`,
      });

      // Trigger the selected contact channel smoothly
      if (channelHref && channelHref !== '#') {
        if (channel === 'whatsapp') {
          window.open(channelHref, '_blank', 'noopener,noreferrer');
        } else {
          window.location.href = channelHref;
        }
      }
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
    'mt-1.5 block w-full rounded-xl border border-[#dfd8c7] bg-[#FAF9F5] px-4 py-2.5 text-sm text-navy-900 placeholder-slate-400 transition-all focus:border-gold-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-gold-500/20';
  const inputIconClass =
    'mt-1.5 block w-full rounded-xl border border-[#dfd8c7] bg-[#FAF9F5] pl-10 pr-4 py-2.5 text-sm text-navy-900 placeholder-slate-400 transition-all focus:border-gold-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-gold-500/20';

  return (
    <section
      id="contact"
      ref={sectionRef}
      className="relative scroll-mt-[5.25rem] overflow-hidden bg-[#f5f7fa] py-20 text-navy-900 lg:py-28"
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

        {/* Unified Executive Split Contact Card */}
        <div
          ref={gridRef}
          className="mt-14 overflow-hidden rounded-3xl border border-[#dfd8c7] bg-white shadow-[0_26px_65px_-30px_rgba(16,30,53,0.22)] lg:grid lg:grid-cols-12"
        >
          {/* Left: Rich Deep Navy Direct Contact Column */}
          <div className="relative flex flex-col justify-between overflow-hidden bg-gradient-to-br from-[#0a1424] via-[#101e35] to-[#1a3154] p-7 text-white sm:p-9 lg:col-span-5">
            {/* Subtle warm gold corner glow & divider */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-14 -top-14 h-44 w-44 rounded-full bg-gold-500/15 blur-3xl"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-gold-600 via-gold-300 to-gold-600 lg:inset-y-0 lg:left-auto lg:right-0 lg:h-full lg:w-[2px] lg:bg-gradient-to-b"
            />

            <div className="relative z-10">
              <div className="mb-3 inline-flex items-center gap-2.5">
                <span className="h-[2px] w-7 bg-gold-400" aria-hidden="true" />
                <span className="text-[0.65rem] font-bold uppercase tracking-[0.24em] text-gold-300">
                  Reach Us Directly
                </span>
              </div>
              <h3 className="font-display text-2xl font-extrabold tracking-tight text-white">
                {contact.detailsTitle}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                Connect with our Bengaluru headquarters directly via call, email, or visit.
              </p>

              <dl className="mt-7 space-y-3.5">
                <div className="flex items-start gap-3.5 rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm transition-colors hover:border-gold-400/50 hover:bg-white/8">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-gold-400/35 bg-gold-500/15 text-gold-300">
                    <MapPin className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <dt className="text-[0.65rem] font-bold uppercase tracking-[0.18em] text-gold-300">
                      {contact.labels.address}
                    </dt>
                    <dd className="mt-1 text-sm leading-relaxed text-slate-100">
                      {settings.address}
                    </dd>
                  </div>
                </div>

                <a
                  href={buildTelHref(settings.phone)}
                  className="group flex items-start gap-3.5 rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm transition-colors hover:border-gold-400/55 hover:bg-white/10"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-gold-400/35 bg-gold-500/15 text-gold-300">
                    <Phone className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <dt className="text-[0.65rem] font-bold uppercase tracking-[0.18em] text-gold-300">
                      {contact.labels.phone}
                    </dt>
                    <dd className="mt-1 text-sm font-semibold text-white transition-colors group-hover:text-gold-300">
                      {settings.phone}
                    </dd>
                  </div>
                </a>

                <a
                  href={mailtoUrl}
                  className="group flex items-start gap-3.5 rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm transition-colors hover:border-gold-400/55 hover:bg-white/10"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-gold-400/35 bg-gold-500/15 text-gold-300">
                    <Mail className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <dt className="text-[0.65rem] font-bold uppercase tracking-[0.18em] text-gold-300">
                      {contact.labels.email}
                    </dt>
                    <dd className="mt-1 break-all text-sm font-semibold text-white transition-colors group-hover:text-gold-300">
                      {settings.email}
                    </dd>
                  </div>
                </a>

                {settings.hours && (
                  <div className="flex items-start gap-3.5 rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-gold-400/35 bg-gold-500/15 text-gold-300">
                      <Clock className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <dt className="text-[0.65rem] font-bold uppercase tracking-[0.18em] text-gold-300">
                        {contact.labels.hours}
                      </dt>
                      <dd className="mt-1 text-sm font-medium text-slate-100">
                        {settings.hours}
                      </dd>
                    </div>
                  </div>
                )}
              </dl>
            </div>

            <div className="relative z-10 mt-8 border-t border-white/12 pt-6">
              <a
                href={directionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-gold-400/60 bg-gold-500/15 px-5 py-3 text-xs font-bold uppercase tracking-[0.12em] text-gold-300 transition-colors hover:bg-gold-500 hover:text-navy-950"
              >
                {contact.getDirectionsLabel}
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>

          {/* Right: Elevated White Concierge Enquiry Form */}
          <div className="flex bg-white lg:col-span-7">
            <form
              id="enquiry-form"
              onSubmit={handleSubmit}
              noValidate
              className="flex w-full flex-col justify-between p-7 sm:p-9"
            >
              <div>
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#ece7d9] pb-5">
                  <div>
                    <p className="text-[0.65rem] font-bold uppercase tracking-[0.22em] text-gold-700">
                      Enquiry Desk
                    </p>
                    <h3 className="mt-1 font-display text-2xl font-extrabold tracking-tight text-navy-900">
                      Send an Enquiry
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                      Submissions are saved securely and reviewed by the Eagle Group team.
                    </p>
                  </div>
                  <span className="rounded-full border border-[#e7e2d3] bg-[#FAF9F5] px-3 py-1 text-[0.68rem] font-semibold text-navy-900">
                    <span className="text-red-500">*</span> Required
                  </span>
                </div>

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
                    <label htmlFor="enquiry-name" className="block text-[0.72rem] font-bold uppercase tracking-[0.1em] text-navy-900">
                      {contact.fields.name.label} <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gold-600" aria-hidden="true" />
                      <input
                        id="enquiry-name"
                        type="text"
                        required
                        maxLength={120}
                        value={form.name}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                        placeholder={contact.fields.name.placeholder}
                        className={inputIconClass}
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="enquiry-email" className="flex items-center justify-between text-[0.72rem] font-bold uppercase tracking-[0.1em] text-navy-900">
                      <span>{contact.fields.email.label}</span>
                      <span className="font-normal normal-case tracking-normal text-slate-400">Optional</span>
                    </label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gold-600" aria-hidden="true" />
                      <input
                        id="enquiry-email"
                        type="email"
                        maxLength={160}
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        placeholder={contact.fields.email.placeholder}
                        className={inputIconClass}
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="enquiry-phone" className="flex items-center justify-between text-[0.72rem] font-bold uppercase tracking-[0.1em] text-navy-900">
                      <span>{contact.fields.phone.label}</span>
                      <span className="font-normal normal-case tracking-normal text-slate-400">{contact.fields.phone.optionalHint}</span>
                    </label>
                    <div className="relative">
                      <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gold-600" aria-hidden="true" />
                      <input
                        id="enquiry-phone"
                        type="tel"
                        maxLength={40}
                        value={form.phone}
                        onChange={(e) => setForm({ ...form, phone: e.target.value })}
                        placeholder={contact.fields.phone.placeholder}
                        className={inputIconClass}
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="enquiry-company" className="block text-[0.72rem] font-bold uppercase tracking-[0.1em] text-navy-900">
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
                    <label htmlFor="enquiry-message" className="flex items-center justify-between text-[0.72rem] font-bold uppercase tracking-[0.1em] text-navy-900">
                      <span>{contact.fields.message.label}</span>
                      <span className="font-normal normal-case tracking-normal text-slate-400">Optional</span>
                    </label>
                    <textarea
                      id="enquiry-message"
                      rows={4}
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
                    className={`mt-5 flex flex-col gap-3 rounded-xl border px-4 py-3 text-sm font-medium sm:flex-row sm:items-center sm:justify-between ${formResult.type === 'success'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      : 'border-red-200 bg-red-50 text-red-800'
                      }`}
                  >
                    <div className="flex items-start gap-2.5">
                      {formResult.type === 'success' ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      ) : (
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      )}
                      <p>{formResult.message}</p>
                    </div>
                    {formResult.type === 'success' && formResult.href && formResult.href !== '#' && (
                      <a
                        href={formResult.href}
                        target={formResult.channel === 'WhatsApp' ? '_blank' : undefined}
                        rel={formResult.channel === 'WhatsApp' ? 'noopener noreferrer' : undefined}
                        className="inline-flex shrink-0 items-center justify-center rounded-full border border-emerald-300 bg-white px-3.5 py-1.5 text-xs font-bold text-emerald-800 transition-colors hover:bg-emerald-600 hover:text-white"
                      >
                        {formResult.label}
                      </a>
                    )}
                  </div>
                )}
              </div>

              {/* Channel chooser tray + dynamic Submit button */}
              <div className="mt-6 space-y-4 rounded-2xl border border-[#ece7d9] bg-[#FAF9F5] p-4 sm:p-5">
                <div>
                  <p className="text-[0.68rem] font-bold uppercase tracking-[0.16em] text-navy-900">
                    Choose how to send enquiry
                  </p>
                  <div
                    role="radiogroup"
                    aria-label="Send enquiry channel"
                    className="mt-2.5 grid grid-cols-3 gap-2.5"
                  >
                    {[
                      {
                        id: 'email',
                        label: 'Email',
                        activeClass: 'border-gold-500 bg-white text-navy-900 shadow-sm ring-2 ring-gold-500/20',
                        icon: <Mail className="h-4 w-4 shrink-0 text-gold-700" aria-hidden="true" />,
                      },
                      {
                        id: 'whatsapp',
                        label: 'WhatsApp',
                        activeClass: 'border-emerald-500 bg-emerald-50 text-emerald-800 shadow-sm ring-2 ring-emerald-500/20',
                        icon: <WhatsAppIcon className="h-4 w-4 shrink-0 text-emerald-600" />,
                      },
                      {
                        id: 'phone',
                        label: 'Phone',
                        activeClass: 'border-navy-900 bg-navy-900 text-white shadow-sm ring-2 ring-navy-900/15',
                        icon: (
                          <Phone
                            className={`h-4 w-4 shrink-0 ${channel === 'phone' ? 'text-gold-300' : 'text-gold-700'}`}
                            aria-hidden="true"
                          />
                        ),
                      },
                    ].map((opt) => {
                      const active = channel === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => setChannel(opt.id)}
                          className={`flex flex-col items-center justify-center gap-1 rounded-xl border px-3 py-2.5 text-center transition-all sm:flex-row sm:gap-2 ${
                            active
                              ? opt.activeClass
                              : 'border-[#e4dece] bg-white/70 text-slate-600 hover:border-gold-400 hover:bg-white'
                          }`}
                        >
                          {opt.icon}
                          <span className="text-xs font-bold">{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                  <p className="mt-2.5 text-xs text-slate-500">
                    Selected:{' '}
                    <span className="font-semibold text-navy-900">
                      {channel === 'whatsapp'
                        ? `WhatsApp (${settings.whatsappNumber || settings.phone})`
                        : channel === 'phone'
                        ? `Phone (${settings.phone})`
                        : `Email (${settings.email})`}
                    </span>
                    {' '}— saved to Admin Panel &amp; opens directly when submitted.
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#0f223d] via-[#152d50] to-[#0f223d] px-7 py-3.5 text-sm font-bold uppercase tracking-[0.1em] text-gold-300 shadow-lg shadow-navy-900/18 transition-all hover:from-[#d8b45a] hover:via-[#e6c873] hover:to-[#c5a34a] hover:text-navy-950 disabled:cursor-wait disabled:opacity-60 sm:w-auto"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  {submitting
                    ? contact.submittingLabel
                    : channel === 'whatsapp'
                    ? 'Send Enquiry via WhatsApp'
                    : channel === 'phone'
                    ? 'Send Enquiry & Call'
                    : 'Send Enquiry via Email'}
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
