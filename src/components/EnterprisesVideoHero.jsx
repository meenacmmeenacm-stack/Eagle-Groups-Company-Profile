import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowDown, ArrowRight, ChevronRight, Pause, Play } from 'lucide-react';
import { siteContent } from '../data/siteContent';
import { useSiteData } from '../context/SiteDataContext';

/**
 * Full-bleed background video hero for /eagle-enterprises ONLY.
 * - Autoplay, muted, loop, playsInline, no player controls
 * - Fades in smoothly once ready to play
 * - Falls back to the crisp poster image while loading, on error, on mobile (<768px),
 *   and whenever the user prefers reduced motion
 * - Fixed minimum height prevents layout shifts
 * - Video URL, poster URL, headline, and tagline are editable from /admin
 */
export function EnterprisesVideoHero({ company }) {
  const { homeContent } = useSiteData();
  const posterSrc = homeContent.enterprises_poster_url || '/images/enterprises-hero-poster.jpg';
  const webmSrc = homeContent.enterprises_video_webm_url || '/videos/enterprises-hero.webm';
  const mp4Src = homeContent.enterprises_video_url || '/videos/enterprises-hero.mp4';
  const heroHeadline = homeContent.enterprises_headline || 'Eagle Enterprises';
  const heroTagline =
    homeContent.enterprises_tagline || 'Reliable supplies for growing businesses.';

  const videoRef = useRef(null);
  const shouldReduceMotion = useReducedMotion();
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 768px)').matches : false
  );
  const [canPlay, setCanPlay] = useState(false);
  const [videoError, setVideoError] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  const showVideo = isDesktop && !shouldReduceMotion && !videoError;

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const mq = window.matchMedia('(min-width: 768px)');
    const handleChange = (event) => setIsDesktop(event.matches);
    setIsDesktop(mq.matches);
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  useEffect(() => {
    if (!showVideo) {
      setCanPlay(false);
      return;
    }
    const videoEl = videoRef.current;
    if (!videoEl) return;
    if (isPaused) {
      videoEl.pause();
    } else {
      const playPromise = videoEl.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          // Ignore autoplay restriction rejections quietly; poster remains visible.
        });
      }
    }
  }, [showVideo, isPaused]);

  const togglePlayback = () => {
    setIsPaused((prev) => !prev);
  };

  const fadeUp = (delay = 0) =>
    shouldReduceMotion
      ? {}
      : {
          initial: { opacity: 0, y: 18 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.58, delay, ease: [0.22, 1, 0.36, 1] },
        };

  return (
    <section className="relative flex min-h-[540px] flex-col justify-center overflow-hidden bg-navy-900 pb-20 pt-28 text-white sm:min-h-[600px] lg:min-h-[640px]">
      {/* Poster image (always rendered first to prevent layout shifts & serve as fallback/mobile) */}
      <img
        src={posterSrc}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
      />

      {/* Desktop background video (hidden until ready, skipped on mobile & reduced motion) */}
      {showVideo && (
        <video
          key={`${webmSrc}|${mp4Src}`}
          ref={videoRef}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          poster={posterSrc}
          aria-hidden="true"
          tabIndex={-1}
          onCanPlay={() => setCanPlay(true)}
          onError={() => setVideoError(true)}
          className={`pointer-events-none absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-700 ease-out ${
            canPlay ? 'opacity-100' : 'opacity-0'
          }`}
        >
          {webmSrc && <source src={webmSrc} type="video/webm" />}
          {mp4Src && (
            <source src={mp4Src} type="video/mp4" onError={() => setVideoError(true)} />
          )}
        </video>
      )}

      {/* Navy gradient overlay — darker behind left-aligned text for strong readability */}
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-navy-950/92 via-navy-900/78 to-navy-900/45"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-navy-950/65 via-transparent to-navy-950/80"
        aria-hidden="true"
      />

      {/* Foreground Content */}
      <div className="relative z-10 mx-auto w-full max-w-7xl px-6 lg:px-10">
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

        <div className="max-w-2xl">
          <motion.h1
            {...fadeUp(0.08)}
            className="font-display text-4xl font-bold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-[3.75rem]"
          >
            {heroHeadline}
          </motion.h1>

          <motion.p
            {...fadeUp(0.18)}
            className="mt-5 max-w-xl text-lg leading-relaxed text-slate-200 sm:text-xl"
          >
            {heroTagline}
          </motion.p>

          <motion.div
            {...fadeUp(0.28)}
            className="mt-9 flex flex-col gap-4 sm:flex-row sm:items-center"
          >
            <a
              href="#services-list"
              className="group inline-flex items-center justify-center gap-2.5 rounded-md bg-gold-500 px-7 py-3.5 text-sm font-semibold text-navy-950 transition-all duration-200 hover:bg-gold-400 focus-visible:outline-gold-300"
            >
              View our services
              <ArrowDown
                className="h-4 w-4 transition-transform duration-200 group-hover:translate-y-0.5"
                aria-hidden="true"
              />
            </a>

            <Link
              to={`/?company=${company.slug}#contact`}
              className="group inline-flex items-center justify-center gap-2.5 rounded-md border border-white/30 bg-navy-950/40 px-7 py-3.5 text-sm font-semibold text-white backdrop-blur-sm transition-all duration-200 hover:border-gold-400 hover:bg-white/10 hover:text-gold-300"
            >
              Get a quote
              <ArrowRight
                className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
                aria-hidden="true"
              />
            </Link>
          </motion.div>
        </div>
      </div>

      {/* Small accessible pause / play control in bottom-right corner when video is playing */}
      {showVideo && canPlay && (
        <button
          type="button"
          onClick={togglePlayback}
          aria-pressed={isPaused}
          aria-label={isPaused ? 'Play background video' : 'Pause background video'}
          className="absolute bottom-5 right-5 z-20 inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-navy-950/75 text-white backdrop-blur-sm transition-colors hover:border-gold-400 hover:text-gold-400 focus-visible:outline-gold-300 sm:bottom-6 sm:right-6"
        >
          {isPaused ? (
            <Play className="h-4 w-4 translate-x-[1px]" aria-hidden="true" />
          ) : (
            <Pause className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      )}
    </section>
  );
}
