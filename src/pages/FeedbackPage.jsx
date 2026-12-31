import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  Building2,
  CheckCircle2,
  Loader2,
  Lock,
  Mail,
  MapPin,
  MessageSquareHeart,
  MessageSquareQuote,
  Phone,
  Send,
  ShieldCheck,
  Star,
  Tag,
  User,
} from 'lucide-react';
import { PageMeta } from '../components/PageMeta';
import { PageTransition } from '../components/PageTransition';
import { useSiteData } from '../context/SiteDataContext';
import { supabase } from '../lib/supabase';
import { formatDisplayDate } from '../lib/uploadLimits';
import {
  buildGoogleMapsDirectionsUrl,
  buildMailtoHref,
  buildTelHref,
  buildWhatsAppHref,
} from '../lib/contactUtils';
import './FeedbackPage.css';

const FEEDBACK_CATEGORIES = [
  'General',
  'Product / Supply Quality',
  'Facility Services',
  'IT & Security',
  'Customer Support',
  'Billing & Pricing',
  'Suggestion',
];

const DEPARTMENTS = [
  'Eagle Groups',
  'Eagle Enterprises',
  'Eagle Global Facility Solution Pvt. Ltd.',
  'Eagle Vision Tech',
  'Customer Support',
  'Operations & Site Management',
  'Accounts & Billing',
  'Other',
];

const RATING_LABELS = {
  1: 'Poor',
  2: 'Fair',
  3: 'Good',
  4: 'Very Good',
  5: 'Excellent',
};

const INITIAL_FORM = {
  customer_name: '',
  email: '',
  company_name: '',
  department: 'Eagle Groups',
  category: 'General',
  rating: 5,
  subject: '',
  message: '',
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i;
const DUPLICATE_STORAGE_KEY = 'eagle_feedback_recent_submission_v1';

function makeSubmissionFingerprint(form) {
  return [
    form.email.trim().toLowerCase(),
    form.rating,
    form.subject.trim().toLowerCase(),
    form.message.trim().toLowerCase().replace(/\s+/g, ' '),
  ].join('|');
}

function isMissingColumnError(err) {
  const code = err?.code || '';
  const msg = String(err?.message || '').toLowerCase();
  return (
    code === 'PGRST204' ||
    code === '42703' ||
    msg.includes('column') ||
    msg.includes('schema cache')
  );
}

function useInViewOnce(threshold = 0.12) {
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
      { threshold, rootMargin: '0px 0px -30px 0px' }
    );
    obs.observe(node);
    return () => obs.disconnect();
  }, [threshold]);

  return [ref, inView];
}

function StarDisplay({ rating = 5, size = 'h-4 w-4', animate = false }) {
  const safe = Math.max(1, Math.min(5, Math.round(Number(rating) || 5)));
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${safe} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((value, idx) => (
        <span
          key={value}
          className={animate ? 'fb-star-pop' : 'inline-flex'}
          style={animate ? { '--star-delay': `${idx * 65}ms` } : undefined}
        >
          <Star
            className={`${size} ${
              value <= safe ? 'fill-[#d0ac51] text-[#d0ac51]' : 'text-slate-300'
            }`}
            aria-hidden="true"
          />
        </span>
      ))}
    </span>
  );
}

export function FeedbackPage() {
  const { settings } = useSiteData();
  const [form, setForm] = useState(INITIAL_FORM);
  const [hoverRating, setHoverRating] = useState(0);
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitState, setSubmitState] = useState({ status: 'idle', message: '' });
  const [testimonials, setTestimonials] = useState([]);
  const [loadingTestimonials, setLoadingTestimonials] = useState(true);
  const [activeCategory, setActiveCategory] = useState('All');
  const inFlightRef = useRef(false);

  const heroRef = useRef(null);
  const rafRef = useRef(0);
  const [formRef, formInView] = useInViewOnce(0.08);
  const [asideRef, asideInView] = useInViewOnce(0.08);
  const [testimonialsRef, testimonialsInView] = useInViewOnce(0.08);

  const handleHeroMouseMove = useCallback((event) => {
    const node = heroRef.current;
    if (!node) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const rect = node.getBoundingClientRect();
    const nx = (event.clientX - rect.left) / rect.width - 0.5;
    const ny = (event.clientY - rect.top) / rect.height - 0.5;
    window.cancelAnimationFrame(rafRef.current);
    rafRef.current = window.requestAnimationFrame(() => {
      node.style.setProperty('--fb-mx', `${(-nx * 14).toFixed(1)}px`);
      node.style.setProperty('--fb-my', `${(-ny * 8).toFixed(1)}px`);
    });
  }, []);

  const handleHeroMouseLeave = useCallback(() => {
    const node = heroRef.current;
    if (!node) return;
    window.cancelAnimationFrame(rafRef.current);
    node.style.setProperty('--fb-mx', '0px');
    node.style.setProperty('--fb-my', '0px');
  }, []);

  useEffect(() => () => window.cancelAnimationFrame(rafRef.current), []);

  const loadTestimonials = useCallback(async () => {
    if (!supabase) {
      setLoadingTestimonials(false);
      return;
    }
    setLoadingTestimonials(true);
    try {
      // 1. Prefer safe public view (never exposes email even at DB level)
      let res = await supabase
        .from('public_feedback')
        .select(
          'id, customer_name, company_name, department, category, rating, subject, message, created_at'
        )
        .order('created_at', { ascending: false });

      if (res.error) {
        // 2. Fallback to strict non-email select on public.feedback (approved + visible only)
        res = await supabase
          .from('feedback')
          .select(
            'id, customer_name, company_name, department, category, rating, subject, message, created_at'
          )
          .eq('status', 'Approved')
          .eq('is_visible', true)
          .order('created_at', { ascending: false });
      }

      if (res.error && isMissingColumnError(res.error)) {
        // 3. Fallback for base Migration 003 schema (before Migration 015 is run)
        res = await supabase
          .from('feedback')
          .select('id, customer_name, category, rating, message, created_at')
          .eq('status', 'Approved')
          .eq('is_visible', true)
          .order('created_at', { ascending: false });
      }

      if (!res.error) {
        setTestimonials(res.data || []);
      }
    } catch {
      // Fail gracefully without exposing errors to visitors
    } finally {
      setLoadingTestimonials(false);
    }
  }, []);

  useEffect(() => {
    loadTestimonials();
  }, [loadTestimonials]);

  const scrollToForm = useCallback(() => {
    const el = document.getElementById('feedback-form');
    if (el) {
      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    }
  }, []);

  const validate = (values) => {
    const errors = {};
    const name = values.customer_name.trim();
    const email = values.email.trim();
    const message = values.message.trim();

    if (!name) errors.customer_name = 'Please enter your full name.';
    else if (name.length > 120) errors.customer_name = 'Name must be 120 characters or fewer.';

    if (email && !EMAIL_RE.test(email)) errors.email = 'Please enter a valid email address.';
    else if (email.length > 160) errors.email = 'Email must be 160 characters or fewer.';

    if (values.company_name.trim().length > 160) {
      errors.company_name = 'Company name must be 160 characters or fewer.';
    }

    if (values.subject.trim().length > 200) {
      errors.subject = 'Subject must be 200 characters or fewer.';
    }

    const r = Number(values.rating);
    if (!Number.isInteger(r) || r < 1 || r > 5) {
      errors.rating = 'Please select a rating between 1 and 5 stars.';
    }

    if (message.length > 2000) errors.message = 'Message must be 2,000 characters or fewer.';

    return errors;
  };

  const handleChange = (field) => (event) => {
    const value = event.target.value;
    setForm((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: '' }));
    }
    if (submitState.status === 'error') {
      setSubmitState({ status: 'idle', message: '' });
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (inFlightRef.current) return;

    const errors = validate(form);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setSubmitState({
        status: 'error',
        message: 'Please correct the highlighted fields and try again.',
      });
      return;
    }

    // Prevent duplicate rapid/identical submissions from the same browser session
    const fingerprint = makeSubmissionFingerprint(form);
    try {
      const saved = window.sessionStorage.getItem(DUPLICATE_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed?.fp === fingerprint && Date.now() - Number(parsed.at || 0) < 120000) {
          setSubmitState({
            status: 'error',
            message: 'You already submitted this exact feedback recently. Thank you for sharing!',
          });
          return;
        }
      }
    } catch {
      // sessionStorage is optional
    }

    if (!supabase) {
      setSubmitState({
        status: 'error',
        message: 'Feedback service is temporarily unavailable. Please contact us directly.',
      });
      return;
    }

    inFlightRef.current = true;
    setSubmitState({ status: 'submitting', message: '' });

    try {
      const fullPayload = {
        customer_name: form.customer_name.trim(),
        email: form.email.trim(),
        company_name: form.company_name.trim(),
        department: form.department.trim(),
        category: form.category,
        rating: Number(form.rating),
        subject: form.subject.trim(),
        message: form.message.trim(),
        status: 'Pending',
        is_visible: false,
      };

      let { error } = await supabase.from('feedback').insert(fullPayload);

      // Safe fallback if Migration 015 hasn't been applied in Supabase yet
      if (error && isMissingColumnError(error)) {
        const extraLines = [];
        if (fullPayload.company_name) extraLines.push(`Company: ${fullPayload.company_name}`);
        if (fullPayload.department && fullPayload.department !== 'Eagle Groups') {
          extraLines.push(`Department: ${fullPayload.department}`);
        }
        if (fullPayload.subject) extraLines.push(`Subject: ${fullPayload.subject}`);
        const combinedMessage =
          extraLines.length > 0
            ? `${extraLines.join(' | ')}\n\n${fullPayload.message}`
            : fullPayload.message;

        const fallback = await supabase.from('feedback').insert({
          customer_name: fullPayload.customer_name,
          email: fullPayload.email,
          category: fullPayload.category,
          rating: fullPayload.rating,
          message: combinedMessage.slice(0, 2000),
          status: 'Pending',
          is_visible: false,
        });
        error = fallback.error;
      }

      if (error) throw error;

      try {
        window.sessionStorage.setItem(
          DUPLICATE_STORAGE_KEY,
          JSON.stringify({ fp: fingerprint, at: Date.now() })
        );
      } catch {
        // Ignore storage quota errors
      }

      setForm(INITIAL_FORM);
      setFieldErrors({});
      setActiveCategory('All');
      setSubmitState({
        status: 'success',
        message:
          'Thank you for your valuable feedback! It has been saved as Pending for review. Once an administrator approves it in the Admin Panel (Customers → Feedback), it will appear in Customer Testimonials and on the Home Page.',
      });
    } catch (err) {
      console.error('[Feedback Submit Error]', err);
      setSubmitState({
        status: 'error',
        message:
          err?.message || 'Unable to submit feedback right now. Please try again in a moment.',
      });
    } finally {
      inFlightRef.current = false;
    }
  };

  const filteredTestimonials = useMemo(() => {
    if (activeCategory === 'All') return testimonials;
    return testimonials.filter((item) => item.category === activeCategory);
  }, [testimonials, activeCategory]);

  const avgRating = useMemo(() => {
    if (testimonials.length === 0) return 0;
    const sum = testimonials.reduce((acc, item) => acc + (Number(item.rating) || 0), 0);
    return (sum / testimonials.length).toFixed(1);
  }, [testimonials]);

  const whatsAppHref = buildWhatsAppHref(settings.whatsappNumber || settings.phone);
  const telHref = buildTelHref(settings.phone);
  const mailHref = buildMailtoHref(settings.email);
  const mapsHref = buildGoogleMapsDirectionsUrl(settings.address);
  const displayedRating = hoverRating || Number(form.rating) || 5;

  const inputClass = (err, hasIcon = false) =>
    `mt-1.5 w-full rounded-xl border bg-[#FAF9F5] ${hasIcon ? 'pl-10 pr-4' : 'px-4'} py-3 text-sm text-navy-900 placeholder:text-slate-400 transition-all focus:bg-white focus:outline-none focus:ring-2 ${
      err
        ? 'border-red-400 focus:border-red-500 focus:ring-red-200'
        : 'border-[#dfd8c7] focus:border-gold-500 focus:ring-gold-500/20'
    }`;

  return (
    <PageTransition>
      <PageMeta
        title="Feedback — Eagle Groups"
        description="We value your feedback. Your feedback helps us improve our services and build stronger relationships."
      />

      <div className="fb-page min-h-screen overflow-x-clip bg-[#FAF9F5] text-navy-900">
        {/* 1. FULL-WIDTH HERO BANNER (matched to About Us slate-navy skyscraper backdrop) */}
        <section
          ref={heroRef}
          onMouseMove={handleHeroMouseMove}
          onMouseLeave={handleHeroMouseLeave}
          className="fb-hero flex items-center bg-navy-900 pt-[5.25rem]"
        >
          <img
            src="/images/hero-corporate.jpg"
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-50"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0d1d35]/85 via-[#102542]/74 to-[#0b192f]/92"
          />
          <img
            src="/images/feedback-hero-banner.jpg"
            alt="Glowing blue feedback speech bubbles with three stars on dark navy digital wave background"
            className="fb-hero-bg"
          />
          <div aria-hidden="true" className="fb-hero-glow" />
          <div aria-hidden="true" className="fb-hero-sheen" />

          {/* Subtle expanding wave rings behind the speech bubbles */}
          <div aria-hidden="true" className="fb-wave-ring hidden md:block" />
          <div aria-hidden="true" className="fb-wave-ring fb-wave-ring--delay hidden md:block" />

          {/* Delicate floating particles along the right wave region */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 hidden sm:block">
            <span className="fb-hero-spark h-1.5 w-1.5 bg-[#38bdf8]" style={{ right: '14%', bottom: '20%', '--sp-dur': '5.8s', '--sp-delay': '0s' }} />
            <span className="fb-hero-spark h-1 w-1 bg-[#e7ce88]" style={{ right: '22%', bottom: '16%', '--sp-dur': '6.6s', '--sp-delay': '1.1s' }} />
            <span className="fb-hero-spark h-1.5 w-1.5 bg-[#60a5fa]" style={{ right: '28%', bottom: '24%', '--sp-dur': '5.2s', '--sp-delay': '2.3s' }} />
            <span className="fb-hero-spark h-1 w-1 bg-[#38bdf8]" style={{ right: '9%', bottom: '28%', '--sp-dur': '6.2s', '--sp-delay': '0.7s' }} />
            <span className="fb-hero-spark h-1.5 w-1.5 bg-[#d0ac51]" style={{ right: '19%', bottom: '12%', '--sp-dur': '7s', '--sp-delay': '3.2s' }} />
            <span className="fb-hero-spark h-1 w-1 bg-[#bae6fd]" style={{ right: '32%', bottom: '18%', '--sp-dur': '6.1s', '--sp-delay': '1.8s' }} />
          </div>

          <div aria-hidden="true" className="fb-hero-scrim" />

          <div className="relative z-10 mx-auto w-full max-w-7xl px-6 py-14 sm:py-16 lg:px-10 lg:py-20">
            <div className="max-w-xl">
              <div className="mb-4 flex items-center gap-3">
                <span className="fb-hero-rule h-[2px] w-10 bg-gold-500" aria-hidden="true" />
                <span className="fb-hero-eyebrow font-display text-xs font-bold uppercase tracking-[0.26em] text-gold-400">
                  Eagle Groups · Feedback
                </span>
              </div>

              <h1 className="fb-hero-heading font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-[3.35rem]">
                We Value Your{' '}
                <span className="fb-hero-heading-gold font-editorial italic font-semibold tracking-normal text-gold-gradient">
                  Feedback
                </span>
              </h1>

              <p className="fb-hero-subtitle mt-4 max-w-lg text-base leading-relaxed text-slate-200 sm:text-lg">
                Your feedback helps us improve our services and build stronger relationships.
              </p>

              <button
                type="button"
                onClick={scrollToForm}
                className="fb-hero-btn mt-8 inline-flex items-center gap-2.5 rounded-full bg-gold-500 px-7 py-3.5 font-display text-sm font-bold text-navy-950 hover:bg-gold-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#050d1c]"
              >
                <span>Share Your Feedback</span>
                <ArrowDown className="fb-hero-arrow h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div
            aria-hidden="true"
            className="fb-hero-hairline pointer-events-none absolute inset-x-0 bottom-0 h-[2px] gold-hairline"
          />
        </section>

        {/* 2. FEEDBACK CATEGORIES STRIP */}
        <section
          aria-label="Feedback categories"
          className="border-b border-slate-200/80 bg-white py-4"
        >
          <div className="mx-auto flex max-w-7xl items-center gap-2 overflow-x-auto px-6 lg:px-10">
            <span className="mr-2 shrink-0 text-xs font-bold uppercase tracking-[0.18em] text-gold-700">
              Categories:
            </span>
            {FEEDBACK_CATEGORIES.map((category) => {
              const selected = form.category === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => {
                    setForm((prev) => ({ ...prev, category }));
                  }}
                  className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition-all duration-200 ${
                    selected
                      ? 'bg-navy-900 text-gold-300 shadow-sm'
                      : 'border border-slate-200 bg-slate-50 text-slate-700 hover:border-gold-500 hover:text-navy-900'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>
        </section>

        {/* 3. FORM + CONTACT INFORMATION */}
        <section id="feedback-form" className="scroll-mt-24 py-14 sm:py-20">
          <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-6 lg:grid-cols-12 lg:gap-12 lg:px-10">
            {/* LEFT: FEEDBACK SUBMISSION FORM — Structured Editorial Dossier */}
            <div
              ref={formRef}
              className={`fb-reveal lg:col-span-7 ${formInView ? 'fb-in' : ''}`}
            >
              <div className="relative overflow-hidden rounded-3xl border border-[#dfd8c7] bg-white shadow-[0_24px_60px_-28px_rgba(16,30,53,0.22)]">
                {/* Navy-Gold Header Band */}
                <div className="relative overflow-hidden bg-gradient-to-r from-[#0a1424] via-[#101e35] to-[#1a3154] px-6 py-6 text-white sm:px-9 sm:py-7">
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-gradient-to-r from-gold-600 via-gold-300 to-gold-600"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full bg-gold-500/15 blur-2xl"
                  />
                  <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5">
                      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-gold-400/50 bg-gold-500/15 text-gold-300 shadow-inner">
                        <MessageSquareHeart className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <div>
                        <p className="text-[0.65rem] font-bold uppercase tracking-[0.24em] text-gold-300">
                          Feedback Form
                        </p>
                        <h2 className="font-display text-2xl font-extrabold tracking-tight text-white">
                          Share Your Experience
                        </h2>
                      </div>
                    </div>
                    <span className="rounded-full border border-white/15 bg-white/10 px-3.5 py-1 text-[0.7rem] font-medium text-slate-200 backdrop-blur-sm">
                      Fields with <span className="font-bold text-gold-300">*</span> are required
                    </span>
                  </div>
                </div>

                {submitState.status === 'success' ? (
                  <div
                    role="status"
                    aria-live="polite"
                    className="m-6 rounded-2xl border border-emerald-200 bg-emerald-50/90 p-7 text-center sm:m-9"
                  >
                    <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-600 text-white shadow-lg shadow-emerald-600/20">
                      <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
                    </span>
                    <h3 className="mt-5 font-display text-2xl font-bold text-navy-900">
                      Thank You for Your Feedback!
                    </h3>
                    <p className="mx-auto mt-2.5 max-w-md text-sm leading-relaxed text-slate-700">
                      {submitState.message}
                    </p>
                    <div className="mt-6 flex flex-wrap justify-center gap-3">
                      <button
                        type="button"
                        onClick={() => setSubmitState({ status: 'idle', message: '' })}
                        className="rounded-full bg-navy-900 px-6 py-2.5 text-xs font-bold uppercase tracking-[0.1em] text-white transition-colors hover:bg-gold-500 hover:text-navy-950"
                      >
                        Submit Another Feedback
                      </button>
                      <a
                        href="#testimonials"
                        className="rounded-full border border-slate-300 bg-white px-6 py-2.5 text-xs font-bold uppercase tracking-[0.1em] text-navy-900 transition-colors hover:border-gold-500"
                      >
                        View Testimonials
                      </a>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} noValidate>
                    <div className="space-y-7 p-6 sm:p-9">
                      {submitState.status === 'error' && submitState.message && (
                        <div
                          role="alert"
                          className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
                        >
                          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                          <p>{submitState.message}</p>
                        </div>
                      )}

                      {/* Step 01 — Your Details */}
                      <div>
                        <div className="mb-4 flex items-center gap-2.5 border-b border-[#ece7d9] pb-2.5">
                          <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-navy-900 font-numeric text-[0.68rem] font-bold text-gold-300">
                            01
                          </span>
                          <span className="font-display text-xs font-bold uppercase tracking-[0.18em] text-navy-900">
                            Your Details
                          </span>
                        </div>

                        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                          <div>
                            <label
                              htmlFor="fb-name"
                              className="block text-[0.72rem] font-bold uppercase tracking-[0.12em] text-navy-900"
                            >
                              Full Name <span className="text-red-500">*</span>
                            </label>
                            <div className="relative">
                              <User
                                className="pointer-events-none absolute left-3.5 top-[calc(50%+3px)] h-4 w-4 -translate-y-1/2 text-gold-600"
                                aria-hidden="true"
                              />
                              <input
                                id="fb-name"
                                type="text"
                                autoComplete="name"
                                maxLength={120}
                                value={form.customer_name}
                                onChange={handleChange('customer_name')}
                                placeholder="Enter your full name"
                                className={inputClass(fieldErrors.customer_name, true)}
                              />
                            </div>
                            {fieldErrors.customer_name && (
                              <p className="mt-1 text-xs font-medium text-red-600">
                                {fieldErrors.customer_name}
                              </p>
                            )}
                          </div>

                          <div>
                            <label
                              htmlFor="fb-email"
                              className="block text-[0.72rem] font-bold uppercase tracking-[0.12em] text-navy-900"
                            >
                              Email Address{' '}
                              <span className="font-normal normal-case tracking-normal text-slate-400">
                                (optional)
                              </span>
                            </label>
                            <div className="relative">
                              <Mail
                                className="pointer-events-none absolute left-3.5 top-[calc(50%+3px)] h-4 w-4 -translate-y-1/2 text-gold-600"
                                aria-hidden="true"
                              />
                              <input
                                id="fb-email"
                                type="email"
                                autoComplete="email"
                                maxLength={160}
                                value={form.email}
                                onChange={handleChange('email')}
                                placeholder="you@company.com (optional)"
                                className={inputClass(fieldErrors.email, true)}
                              />
                            </div>
                            {fieldErrors.email && (
                              <p className="mt-1 text-xs font-medium text-red-600">
                                {fieldErrors.email}
                              </p>
                            )}
                          </div>

                          <div>
                            <label
                              htmlFor="fb-company"
                              className="block text-[0.72rem] font-bold uppercase tracking-[0.12em] text-navy-900"
                            >
                              Company Name
                            </label>
                            <div className="relative">
                              <Building2
                                className="pointer-events-none absolute left-3.5 top-[calc(50%+3px)] h-4 w-4 -translate-y-1/2 text-gold-600"
                                aria-hidden="true"
                              />
                              <input
                                id="fb-company"
                                type="text"
                                autoComplete="organization"
                                maxLength={160}
                                value={form.company_name}
                                onChange={handleChange('company_name')}
                                placeholder="Your organization (optional)"
                                className={inputClass(fieldErrors.company_name, true)}
                              />
                            </div>
                            {fieldErrors.company_name && (
                              <p className="mt-1 text-xs font-medium text-red-600">
                                {fieldErrors.company_name}
                              </p>
                            )}
                          </div>

                          <div>
                            <label
                              htmlFor="fb-department"
                              className="block text-[0.72rem] font-bold uppercase tracking-[0.12em] text-navy-900"
                            >
                              Company / Department
                            </label>
                            <select
                              id="fb-department"
                              value={form.department}
                              onChange={handleChange('department')}
                              className={inputClass(false)}
                            >
                              {DEPARTMENTS.map((dept) => (
                                <option key={dept} value={dept}>
                                  {dept}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      </div>

                      {/* Step 02 — Rating & Topic */}
                      <div>
                        <div className="mb-4 flex items-center gap-2.5 border-b border-[#ece7d9] pb-2.5">
                          <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-navy-900 font-numeric text-[0.68rem] font-bold text-gold-300">
                            02
                          </span>
                          <span className="font-display text-xs font-bold uppercase tracking-[0.18em] text-navy-900">
                            Rating &amp; Category
                          </span>
                        </div>

                        <div className="grid grid-cols-1 gap-5 sm:grid-cols-12 sm:items-end">
                          <div className="sm:col-span-7">
                            <span className="block text-[0.72rem] font-bold uppercase tracking-[0.12em] text-navy-900">
                              Star Rating <span className="text-red-500">*</span>
                            </span>
                            <div
                              role="radiogroup"
                              aria-label="Star rating"
                              onMouseLeave={() => setHoverRating(0)}
                              className="mt-1.5 flex h-[50px] items-center justify-between rounded-xl border border-gold-500/40 bg-gradient-to-r from-[#FAF9F5] to-[#f4efe0] px-4 shadow-sm"
                            >
                              <div className="flex items-center gap-1.5">
                                {[1, 2, 3, 4, 5].map((value, idx) => {
                                  const active = value <= displayedRating;
                                  return (
                                    <button
                                      key={value}
                                      type="button"
                                      role="radio"
                                      aria-checked={Number(form.rating) === value}
                                      aria-label={`${value} star${value > 1 ? 's' : ''} — ${RATING_LABELS[value]}`}
                                      onMouseEnter={() => setHoverRating(value)}
                                      onClick={() => setForm((prev) => ({ ...prev, rating: value }))}
                                      style={{ '--star-delay': `${idx * 70}ms` }}
                                      className="fb-star-pop rounded-full p-1 transition-transform hover:scale-125 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500"
                                    >
                                      <Star
                                        className={`h-5 w-5 transition-colors ${
                                          active
                                            ? 'fill-[#d0ac51] text-[#d0ac51] drop-shadow-[0_0_5px_rgba(208,172,81,0.45)]'
                                            : 'text-slate-300'
                                        }`}
                                        aria-hidden="true"
                                      />
                                    </button>
                                  );
                                })}
                              </div>
                              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-2.5 py-1 text-[0.7rem] font-bold text-navy-900 shadow-sm">
                                <span className="font-numeric text-gold-700">{displayedRating}/5</span>
                                <span className="hidden text-gold-700 sm:inline">
                                  · {RATING_LABELS[displayedRating]}
                                </span>
                              </span>
                            </div>
                            {fieldErrors.rating && (
                              <p className="mt-1 text-xs font-medium text-red-600">
                                {fieldErrors.rating}
                              </p>
                            )}
                          </div>

                          <div className="sm:col-span-5">
                            <label
                              htmlFor="fb-category"
                              className="block text-[0.72rem] font-bold uppercase tracking-[0.12em] text-navy-900"
                            >
                              Feedback Category
                            </label>
                            <select
                              id="fb-category"
                              value={form.category}
                              onChange={handleChange('category')}
                              className={`${inputClass(false)} h-[50px]`}
                            >
                              {FEEDBACK_CATEGORIES.map((cat) => (
                                <option key={cat} value={cat}>
                                  {cat}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      </div>

                      {/* Step 03 — Your Message */}
                      <div>
                        <div className="mb-4 flex items-center gap-2.5 border-b border-[#ece7d9] pb-2.5">
                          <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-navy-900 font-numeric text-[0.68rem] font-bold text-gold-300">
                            03
                          </span>
                          <span className="font-display text-xs font-bold uppercase tracking-[0.18em] text-navy-900">
                            Your Message
                          </span>
                        </div>

                        <div className="space-y-5">
                          <div>
                            <label
                              htmlFor="fb-subject"
                              className="block text-[0.72rem] font-bold uppercase tracking-[0.12em] text-navy-900"
                            >
                              Feedback Subject
                            </label>
                            <div className="relative">
                              <Tag
                                className="pointer-events-none absolute left-3.5 top-[calc(50%+3px)] h-4 w-4 -translate-y-1/2 text-gold-600"
                                aria-hidden="true"
                              />
                              <input
                                id="fb-subject"
                                type="text"
                                maxLength={200}
                                value={form.subject}
                                onChange={handleChange('subject')}
                                placeholder="Brief summary of your feedback (optional)"
                                className={inputClass(fieldErrors.subject, true)}
                              />
                            </div>
                            {fieldErrors.subject && (
                              <p className="mt-1 text-xs font-medium text-red-600">
                                {fieldErrors.subject}
                              </p>
                            )}
                          </div>

                          <div>
                            <div className="flex items-center justify-between">
                              <label
                                htmlFor="fb-message"
                                className="block text-[0.72rem] font-bold uppercase tracking-[0.12em] text-navy-900"
                              >
                                Feedback Message{' '}
                                <span className="font-normal normal-case tracking-normal text-slate-400">
                                  (optional)
                                </span>
                              </label>
                              <span className="font-numeric text-[0.7rem] font-semibold text-slate-400">
                                {form.message.length}/2000
                              </span>
                            </div>
                            <textarea
                              id="fb-message"
                              rows={4}
                              maxLength={2000}
                              value={form.message}
                              onChange={handleChange('message')}
                              placeholder="Tell us about your experience with our team, products, or services (optional)..."
                              className={`${inputClass(fieldErrors.message)} resize-y`}
                            />
                            {fieldErrors.message && (
                              <p className="mt-1 text-xs font-medium text-red-600">
                                {fieldErrors.message}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Anchored Submit Bar */}
                    <div className="flex flex-col gap-4 border-t border-[#ece7d9] bg-[#FAF9F5] px-6 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-9">
                      <p className="inline-flex items-center gap-2 text-xs text-slate-500">
                        <Lock className="h-3.5 w-3.5 shrink-0 text-gold-600" aria-hidden="true" />
                        <span>Reviewed before publishing · Email stays private</span>
                      </p>

                      <button
                        type="submit"
                        disabled={submitState.status === 'submitting'}
                        className="fb-submit-btn inline-flex w-full items-center justify-center gap-2.5 rounded-full bg-gradient-to-r from-[#0f223d] via-[#152d50] to-[#0f223d] px-8 py-3.5 text-sm font-bold uppercase tracking-[0.12em] text-gold-300 shadow-lg shadow-navy-900/20 transition-all hover:from-[#d8b45a] hover:via-[#e6c873] hover:to-[#c5a34a] hover:text-navy-950 disabled:cursor-wait disabled:opacity-65 sm:w-auto"
                      >
                        {submitState.status === 'submitting' ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                            Submitting…
                          </>
                        ) : (
                          <>
                            <Send className="h-4 w-4" aria-hidden="true" />
                            Submit Feedback
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>

            {/* RIGHT: COMPANY CONTACT INFORMATION & PRIVACY NOTE */}
            <aside
              ref={asideRef}
              style={{ '--fb-delay': '120ms' }}
              className={`fb-reveal space-y-6 lg:col-span-5 ${asideInView ? 'fb-in' : ''}`}
            >
              <div className="rounded-3xl border border-gold-500/30 bg-gradient-to-br from-[#0a1424] via-[#101e35] to-[#162946] p-7 text-white shadow-xl shadow-navy-900/20 sm:p-8">
                <div className="mb-3 flex items-center gap-3">
                  <span className="h-[2px] w-8 bg-gold-500" aria-hidden="true" />
                  <span className="text-[0.68rem] font-bold uppercase tracking-[0.22em] text-gold-400">
                    Reach Us Directly
                  </span>
                </div>
                <h2 className="font-display text-2xl font-bold text-white">
                  Company Contact Details
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
                  Have an urgent concern or prefer speaking with our team directly? Reach Eagle
                  Groups through any official channel below.
                </p>

                <ul className="mt-6 space-y-4">
                  {settings.phone && (
                    <li>
                      <a
                        href={telHref}
                        className="group flex items-start gap-3.5 rounded-2xl border border-white/10 bg-white/5 p-4 transition-colors hover:border-gold-500/55 hover:bg-white/10"
                      >
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gold-500/15 text-gold-400">
                          <Phone className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <div>
                          <p className="text-[0.65rem] font-bold uppercase tracking-[0.18em] text-gold-400">
                            Phone
                          </p>
                          <p className="mt-0.5 text-sm font-semibold text-white group-hover:text-gold-300">
                            {settings.phone}
                          </p>
                        </div>
                      </a>
                    </li>
                  )}

                  {settings.email && (
                    <li>
                      <a
                        href={mailHref}
                        className="group flex items-start gap-3.5 rounded-2xl border border-white/10 bg-white/5 p-4 transition-colors hover:border-gold-500/55 hover:bg-white/10"
                      >
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gold-500/15 text-gold-400">
                          <Mail className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-[0.65rem] font-bold uppercase tracking-[0.18em] text-gold-400">
                            Email
                          </p>
                          <p className="mt-0.5 break-all text-sm font-semibold text-white group-hover:text-gold-300">
                            {settings.email}
                          </p>
                        </div>
                      </a>
                    </li>
                  )}

                  {settings.address && (
                    <li>
                      <a
                        href={mapsHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group flex items-start gap-3.5 rounded-2xl border border-white/10 bg-white/5 p-4 transition-colors hover:border-gold-500/55 hover:bg-white/10"
                      >
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gold-500/15 text-gold-400">
                          <MapPin className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <div>
                          <p className="text-[0.65rem] font-bold uppercase tracking-[0.18em] text-gold-400">
                            Headquarters
                          </p>
                          <p className="mt-0.5 text-sm leading-relaxed text-slate-200 group-hover:text-white">
                            {settings.address}
                          </p>
                        </div>
                      </a>
                    </li>
                  )}
                </ul>

                {whatsAppHref && (
                  <a
                    href={whatsAppHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-gold-500/50 bg-gold-500/15 px-5 py-3 text-xs font-bold uppercase tracking-[0.14em] text-gold-300 transition-colors hover:bg-gold-500 hover:text-navy-950"
                  >
                    Chat on WhatsApp
                  </a>
                )}
              </div>

              <div className="rounded-3xl border border-gold-500/35 bg-white p-6 shadow-sm sm:p-7">
                <div className="flex items-start gap-3.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-navy-900 text-gold-400">
                    <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="font-display text-base font-bold text-navy-900">
                      Privacy &amp; Moderation
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                      Every submission is saved as <strong>Pending</strong> for review by our
                      administrators. Only approved testimonials are displayed publicly, and your
                      email address is <strong>never</strong> shown on the website.
                    </p>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        </section>

        {/* 4. PUBLIC APPROVED TESTIMONIALS */}
        <section
          id="testimonials"
          ref={testimonialsRef}
          aria-labelledby="testimonials-heading"
          className="border-t border-[#e7e2d3] bg-white py-16 sm:py-20"
        >
          <div className="mx-auto max-w-7xl px-6 lg:px-10">
            <div
              className={`fb-reveal flex flex-col gap-6 md:flex-row md:items-end md:justify-between ${
                testimonialsInView ? 'fb-in' : ''
              }`}
            >
              <div>
                <div className="mb-3 flex items-center gap-3">
                  <span className="h-[2px] w-9 bg-gold-500" aria-hidden="true" />
                  <span className="text-xs font-bold uppercase tracking-[0.24em] text-gold-700">
                    Client Voices
                  </span>
                </div>
                <h2
                  id="testimonials-heading"
                  className="font-display text-3xl font-extrabold tracking-tight text-navy-900 sm:text-4xl"
                >
                  Customer{' '}
                  <span className="font-editorial italic font-semibold tracking-normal text-gold-gradient-dark">
                    Testimonials
                  </span>
                </h2>
                <p className="mt-2 max-w-xl text-sm text-slate-600 sm:text-base">
                  Approved feedback shared by clients and partners across Eagle Groups.
                </p>
              </div>

              {testimonials.length > 0 && (
                <div className="inline-flex items-center gap-4 self-start rounded-2xl border border-gold-500/35 bg-[#FAF9F5] px-5 py-3.5 md:self-auto">
                  <div>
                    <p className="font-numeric text-2xl font-bold leading-none text-navy-900">
                      {avgRating}
                      <span className="text-sm font-medium text-slate-500">/5</span>
                    </p>
                    <p className="mt-1 text-[0.65rem] font-bold uppercase tracking-[0.16em] text-gold-700">
                      Average Rating
                    </p>
                  </div>
                  <div className="h-9 w-px bg-slate-300" aria-hidden="true" />
                  <div>
                    <StarDisplay rating={Math.round(Number(avgRating))} animate={testimonialsInView} />
                    <p className="mt-1 text-xs font-medium text-slate-600">
                      {testimonials.length} approved review{testimonials.length === 1 ? '' : 's'}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Category filter tabs */}
            {testimonials.length > 0 && (
              <div className="mt-8 flex flex-wrap gap-2">
                {['All', ...FEEDBACK_CATEGORIES].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setActiveCategory(cat)}
                    className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                      activeCategory === cat
                        ? 'bg-navy-900 text-gold-300'
                        : 'border border-slate-200 bg-white text-slate-600 hover:border-gold-500 hover:text-navy-900'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            )}

            {loadingTestimonials ? (
              <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="h-48 animate-pulse rounded-2xl border border-slate-200 bg-slate-100"
                  />
                ))}
              </div>
            ) : filteredTestimonials.length === 0 ? (
              <div
                className={`fb-reveal mt-10 rounded-3xl border border-dashed border-gold-500/40 bg-[#FAF9F5] p-12 text-center ${
                  testimonialsInView ? 'fb-in' : ''
                }`}
              >
                <MessageSquareQuote
                  className="mx-auto h-10 w-10 text-gold-600/80"
                  aria-hidden="true"
                />
                <h3 className="mt-4 font-display text-lg font-bold text-navy-900">
                  {testimonials.length === 0
                    ? 'Be the First to Share a Testimonial'
                    : 'No Testimonials in This Category Yet'}
                </h3>
                <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600">
                  {testimonials.length === 0
                    ? 'New feedback is saved as Pending for review. Once approved and published in Admin Panel → Customers → Feedback, it will appear here automatically.'
                    : 'Try selecting “All” to view all approved customer testimonials.'}
                </p>
              </div>
            ) : (
              <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {filteredTestimonials.map((item, idx) => (
                  <article
                    key={item.id}
                    style={{ '--fb-delay': `${idx * 80}ms` }}
                    className={`fb-reveal flex h-full flex-col rounded-2xl border border-[#e7e2d3] bg-[#FAF9F5] p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-gold-500/75 hover:bg-white hover:shadow-lg hover:shadow-navy-900/5 ${
                      testimonialsInView ? 'fb-in' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <StarDisplay rating={item.rating} animate={testimonialsInView} />
                      <span className="rounded-full border border-gold-500/35 bg-gold-500/12 px-2.5 py-0.5 text-[0.65rem] font-bold uppercase tracking-[0.08em] text-gold-700">
                        {item.category || 'General'}
                      </span>
                    </div>

                    {item.subject && (
                      <h3 className="mt-4 font-display text-base font-bold text-navy-900">
                        {item.subject}
                      </h3>
                    )}

                    {item.message?.trim() && (
                      <p className="mt-2.5 flex-1 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                        “{item.message}”
                      </p>
                    )}

                    <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-200 pt-4">
                      <div className="min-w-0">
                        <p className="truncate font-display text-sm font-bold text-navy-900">
                          {item.customer_name}
                        </p>
                        {item.company_name && (
                          <p className="mt-0.5 flex items-center gap-1 truncate text-xs font-medium text-slate-500">
                            <Building2
                              className="h-3 w-3 shrink-0 text-gold-600"
                              aria-hidden="true"
                            />
                            {item.company_name}
                          </p>
                        )}
                      </div>
                      {item.created_at && (
                        <span className="shrink-0 text-[0.7rem] font-medium text-slate-400">
                          {formatDisplayDate(item.created_at)}
                        </span>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </PageTransition>
  );
}
