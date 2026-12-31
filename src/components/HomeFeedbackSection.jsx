import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  MessageSquareHeart,
  Quote,
  ShieldCheck,
  Sparkles,
  Star,
  ThumbsUp,
} from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import './HomeFeedbackSection.css';

const RATING_LABELS = {
  1: 'Needs Improvement',
  2: 'Fair Experience',
  3: 'Good Service',
  4: 'Very Good',
  5: 'Excellent Experience!',
};

const FEEDBACK_PILLARS = [
  {
    icon: ShieldCheck,
    title: 'Quality of Service',
    desc: 'Help us maintain dependable standards across supplies, facilities, and technology.',
  },
  {
    icon: Sparkles,
    title: 'Timely Response',
    desc: 'Tell us how promptly our team addressed your inquiries and daily site needs.',
  },
  {
    icon: ThumbsUp,
    title: 'Partnership Experience',
    desc: 'Share suggestions that help us deliver stronger long-term value.',
  },
];

function formatShortDate(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleDateString('en-IN', {
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return '';
  }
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

export function HomeFeedbackSection() {
  const sectionRef = useRef(null);
  const shouldReduceMotion = useReducedMotion();
  const [inView, setInView] = useState(false);
  const [testimonials, setTestimonials] = useState([]);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [activeIndex, setActiveIndex] = useState(0);
  const [slideDir, setSlideDir] = useState(1);
  const [paused, setPaused] = useState(false);
  const [hoverStar, setHoverStar] = useState(0);
  const [selectedStar, setSelectedStar] = useState(5);

  // Trigger lightweight scroll-reveal animations once
  useEffect(() => {
    const node = sectionRef.current;
    if (!node) return undefined;
    if (shouldReduceMotion || typeof IntersectionObserver === 'undefined') {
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
      { threshold: 0.1 }
    );
    obs.observe(node);
    return () => obs.disconnect();
  }, [shouldReduceMotion]);

  // Load ONLY approved, publicly visible testimonials (never expose customer email addresses)
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return undefined;
    }
    let active = true;
    (async () => {
      try {
        let res = await supabase
          .from('public_feedback')
          .select('id, customer_name, company_name, department, category, rating, subject, message, created_at')
          .order('created_at', { ascending: false })
          .limit(6);

        if (res.error) {
          res = await supabase
            .from('feedback')
            .select('id, customer_name, company_name, department, category, rating, subject, message, created_at')
            .eq('status', 'Approved')
            .eq('is_visible', true)
            .order('created_at', { ascending: false })
            .limit(6);
        }

        if (res.error && isMissingColumnError(res.error)) {
          res = await supabase
            .from('feedback')
            .select('id, customer_name, category, rating, message, created_at')
            .eq('status', 'Approved')
            .eq('is_visible', true)
            .order('created_at', { ascending: false })
            .limit(6);
        }

        if (active && !res.error && Array.isArray(res.data)) {
          setTestimonials(res.data);
        }
      } catch {
        // Keep clean invitation state on transient errors
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  // Gentle auto-advance for approved testimonials
  useEffect(() => {
    if (testimonials.length <= 1 || paused || shouldReduceMotion) return undefined;
    const timer = window.setInterval(() => {
      setSlideDir(1);
      setActiveIndex((prev) => (prev + 1) % testimonials.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [testimonials.length, paused, shouldReduceMotion]);

  const currentStar = hoverStar || selectedStar;
  const activeItem = testimonials[activeIndex] || null;

  const goPrev = () => {
    if (testimonials.length <= 1) return;
    setSlideDir(-1);
    setActiveIndex((prev) => (prev - 1 + testimonials.length) % testimonials.length);
  };

  const goNext = () => {
    if (testimonials.length <= 1) return;
    setSlideDir(1);
    setActiveIndex((prev) => (prev + 1) % testimonials.length);
  };

  return (
    <section
      id="feedback"
      ref={sectionRef}
      aria-labelledby="home-feedback-heading"
      className={`home-feedback-section py-20 lg:py-28 ${inView ? 'hfb-in' : ''}`}
    >
      {/* Top & bottom gold hairline accents */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[2px] gold-hairline"
      />
      <div aria-hidden="true" className="hfb-grid-bg" />
      <div aria-hidden="true" className="hfb-ambient-glow" />
      <div aria-hidden="true" className="hfb-ambient-glow hfb-ambient-glow--left" />

      <div className="relative z-10 mx-auto max-w-7xl px-6 lg:px-10">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-14">
          {/* LEFT EDITORIAL COLUMN */}
          <div className="hfb-reveal-left lg:col-span-5">
            <div className="mb-4 inline-flex items-center gap-3">
              <span className="hfb-rule h-[2px] w-10 bg-gold-500" aria-hidden="true" />
              <span className="font-display text-xs font-bold uppercase tracking-[0.26em] text-gold-700">
                Customer Feedback
              </span>
            </div>

            <h2
              id="home-feedback-heading"
              className="font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-navy-900 sm:text-5xl"
            >
              Your Voice{' '}
              <span className="font-editorial italic font-semibold tracking-normal text-gold-gradient-dark">
                Matters.
              </span>
            </h2>

            <p className="mt-5 max-w-md text-sm leading-relaxed text-[#52647A] sm:text-base">
              Every review helps Eagle Groups strengthen service quality, response speed, and the
              long-term partnerships we build across Bengaluru and Karnataka.
            </p>

            {/* Interactive quick star rating preview */}
            <div className="mt-7 inline-flex flex-col gap-2 rounded-2xl border border-[#e7e2d3] bg-white px-5 py-3.5 shadow-sm">
              <div className="flex items-center gap-1.5" role="group" aria-label="Rate your experience">
                {[1, 2, 3, 4, 5].map((star) => {
                  const filled = star <= currentStar;
                  return (
                    <button
                      key={star}
                      type="button"
                      onMouseEnter={() => setHoverStar(star)}
                      onMouseLeave={() => setHoverStar(0)}
                      onFocus={() => setHoverStar(star)}
                      onBlur={() => setHoverStar(0)}
                      onClick={() => setSelectedStar(star)}
                      aria-label={`Select ${star} star${star === 1 ? '' : 's'}`}
                      aria-pressed={selectedStar === star}
                      className="hfb-star-btn rounded-full p-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500"
                    >
                      <Star
                        className={`h-6 w-6 transition-colors ${
                          filled
                            ? 'fill-[#d0ac51] text-[#d0ac51]'
                            : 'text-slate-300'
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  );
                })}
                <span className="ml-2 text-xs font-bold text-gold-700">
                  {RATING_LABELS[currentStar]}
                </span>
              </div>
            </div>

            {/* Primary & secondary CTAs */}
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                to="/feedback"
                className="hfb-cta-gold inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#f3e2ae] via-[#d8b45a] to-[#c39732] px-7 py-3.5 font-display text-sm font-bold text-[#07182e] shadow-md"
              >
                <MessageSquareHeart className="h-4 w-4" aria-hidden="true" />
                <span>Share Your Feedback</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>

              <Link
                to="/feedback#testimonials"
                className="inline-flex items-center gap-1.5 rounded-full border border-navy-900/20 bg-white px-5 py-3 text-xs font-semibold uppercase tracking-[0.12em] text-navy-900 shadow-sm transition-colors hover:border-gold-500 hover:text-gold-700"
              >
                View All Reviews
              </Link>
            </div>
          </div>

          {/* RIGHT SPOTLIGHT COLUMN */}
          <div
            className="hfb-reveal-right lg:col-span-7"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
          >
            <div className="hfb-glass-card rounded-3xl p-6 sm:p-9 lg:p-10">
              {/* Floating decorative gold quote mark */}
              <Quote
                aria-hidden="true"
                className="hfb-quote-float pointer-events-none absolute bottom-16 right-7 h-12 w-12 text-gold-500/18 sm:h-16 sm:w-16"
              />

              {loading ? (
                <div className="space-y-4 py-8">
                  <div className="h-5 w-32 animate-pulse rounded-full bg-slate-200" />
                  <div className="h-24 w-full animate-pulse rounded-xl bg-slate-100" />
                  <div className="flex items-center gap-3 pt-4">
                    <div className="h-11 w-11 animate-pulse rounded-full bg-slate-200" />
                    <div className="h-4 w-40 animate-pulse rounded bg-slate-200" />
                  </div>
                </div>
              ) : activeItem ? (
                <div className="relative z-10">
                  <AnimatePresence mode="wait" custom={slideDir}>
                    <motion.div
                      key={activeItem.id}
                      custom={slideDir}
                      initial={
                        shouldReduceMotion
                          ? { opacity: 1 }
                          : { opacity: 0, x: slideDir * 24 }
                      }
                      animate={{ opacity: 1, x: 0 }}
                      exit={
                        shouldReduceMotion
                          ? { opacity: 0 }
                          : { opacity: 0, x: -slideDir * 20 }
                      }
                      transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-1" aria-label={`${activeItem.rating || 5} out of 5 stars`}>
                          {[1, 2, 3, 4, 5].map((n, idx) => (
                            <span
                              key={n}
                              className="hfb-card-star"
                              style={{ '--hfb-star-delay': `${idx * 65}ms` }}
                            >
                              <Star
                                className={`h-4 w-4 ${
                                  n <= (Number(activeItem.rating) || 5)
                                    ? 'fill-[#d0ac51] text-[#d0ac51]'
                                    : 'text-slate-300'
                                }`}
                                aria-hidden="true"
                              />
                            </span>
                          ))}
                        </div>
                        {(activeItem.department || activeItem.category) && (
                          <span className="rounded-full border border-gold-500/35 bg-gold-500/12 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-gold-700">
                            {activeItem.department || activeItem.category}
                          </span>
                        )}
                      </div>

                      <div className="mt-6">
                        {activeItem.subject && (
                          <h3 className="font-display text-lg font-bold text-navy-900 sm:text-xl">
                            {activeItem.subject}
                          </h3>
                        )}
                        {activeItem.message?.trim() && (
                          <p className="mt-3 font-editorial text-xl italic leading-relaxed text-navy-900 sm:text-2xl">
                            &ldquo;{activeItem.message}&rdquo;
                          </p>
                        )}

                        <div className="mt-7 flex items-center gap-3.5 border-t border-slate-200 pt-5">
                          <span className="hfb-avatar-ring flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-gold-500/45 bg-navy-900 font-display text-sm font-bold text-gold-300">
                            {(activeItem.customer_name || 'C').charAt(0).toUpperCase()}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-display text-sm font-bold text-navy-900">
                              {activeItem.customer_name}
                            </p>
                            <p className="truncate text-xs text-[#52647A]">
                              {[activeItem.company_name, formatShortDate(activeItem.created_at)]
                                .filter(Boolean)
                                .join(' · ')}
                            </p>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  </AnimatePresence>

                  {testimonials.length > 1 && (
                    <div className="mt-6 border-t border-slate-200 pt-4">
                      {/* Subtle auto-advance progress bar */}
                      {!shouldReduceMotion && (
                        <div className="mb-4 h-[2px] w-full overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
                          <div
                            key={`${activeItem.id}-${activeIndex}`}
                            className={`hfb-progress-fill h-full w-full bg-gradient-to-r from-[#c5a34a] via-[#e6c873] to-[#c5a34a] ${
                              paused ? 'hfb-progress-fill--paused' : ''
                            }`}
                          />
                        </div>
                      )}

                      <div className="flex items-center justify-between gap-4">
                        <div className="flex items-center gap-2">
                          {testimonials.map((t, idx) => (
                            <button
                              key={t.id}
                              type="button"
                              onClick={() => {
                                setSlideDir(idx >= activeIndex ? 1 : -1);
                                setActiveIndex(idx);
                              }}
                              aria-label={`Show feedback ${idx + 1} of ${testimonials.length}`}
                              className={`h-2 rounded-full transition-all duration-300 ${
                                idx === activeIndex
                                  ? 'w-7 bg-gold-500'
                                  : 'w-2 bg-slate-300 hover:bg-gold-400'
                              }`}
                            />
                          ))}
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={goPrev}
                            aria-label="Previous feedback"
                            className="hfb-nav-arrow inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-300 bg-white text-navy-900 hover:border-gold-500 hover:bg-navy-900 hover:text-gold-300"
                          >
                            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={goNext}
                            aria-label="Next feedback"
                            className="hfb-nav-arrow inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-300 bg-white text-navy-900 hover:border-gold-500 hover:bg-navy-900 hover:text-gold-300"
                          >
                            <ChevronRight className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                /* Clean invitation view when no approved feedback has been published yet */
                <div className="relative z-10">
                  <span className="inline-flex items-center gap-2 rounded-full border border-gold-500/35 bg-gold-500/12 px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-gold-700">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    We&apos;re Listening
                  </span>

                  <h3 className="mt-4 font-display text-2xl font-bold leading-snug text-navy-900 sm:text-[1.7rem]">
                    Tell Us How We&apos;re Doing
                  </h3>
                  <p className="mt-2 max-w-lg text-sm leading-relaxed text-[#52647A]">
                    Approved customer feedback is featured right here automatically once reviewed
                    by our team. Share your experience to help us serve you even better.
                  </p>

                  <div className="mt-6 space-y-3">
                    {FEEDBACK_PILLARS.map(({ icon: Icon, title, desc }, idx) => (
                      <div
                        key={title}
                        style={{ '--hfb-delay': `${140 + idx * 90}ms` }}
                        className="hfb-stagger hfb-pillar flex items-start gap-4 rounded-2xl border border-[#e7e2d3] bg-[#FAF9F5] px-4 py-3.5"
                      >
                        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-gold-500/35 bg-navy-900 text-gold-300">
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <div>
                          <p className="font-display text-sm font-bold text-navy-900">{title}</p>
                          <p className="mt-0.5 text-xs leading-relaxed text-[#52647A]">{desc}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] gold-hairline"
      />
    </section>
  );
}
