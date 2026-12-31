import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useReducedMotion } from 'framer-motion';
import { ArrowUp } from 'lucide-react';
import { ScrollTrigger } from '../lib/gsap';

const RING_RADIUS = 20;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

/**
 * Global scroll animation experience applied consistently across the Home Page,
 * every public sub-page, and the footer (excluded on /admin):
 * 1. Bidirectional fade-up scroll-reveal on sections (including late/async-mounted sections).
 * 2. Staggered fade-up reveal on cards/articles inside sub-pages.
 * 3. Smooth floating Back-to-Top button with a live circular gold scroll-progress ring.
 * 4. Safe ScrollTrigger refresh after route transitions & async data settles.
 */
export function GlobalScrollEffects() {
  const { pathname } = useLocation();
  const shouldReduceMotion = useReducedMotion();
  const [progress, setProgress] = useState(0);
  const [showTop, setShowTop] = useState(false);

  // Track live scroll progress for the circular ring + back-to-top visibility
  useEffect(() => {
    let rafId = 0;

    const update = () => {
      const scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
      const docHeight =
        document.documentElement.scrollHeight - document.documentElement.clientHeight;
      const ratio = docHeight > 0 ? Math.min(1, Math.max(0, scrollTop / docHeight)) : 0;
      setProgress(ratio);
      setShowTop(scrollTop > 340);
      rafId = 0;
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [pathname]);

  // Apply smooth bidirectional scroll reveals on every public page (including async sections & cards)
  useEffect(() => {
    if (pathname.startsWith('/admin')) return undefined;
    if (typeof IntersectionObserver === 'undefined') return undefined;

    const isHome = pathname === '/';

    if (shouldReduceMotion) {
      document
        .querySelectorAll('.global-scroll-section, .global-scroll-item')
        .forEach((el) => el.classList.add('is-revealed'));
      return undefined;
    }

    const observed = new Set();
    let rafScan = 0;
    let refreshTimer = 0;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed');
          } else if (entry.boundingClientRect.top > window.innerHeight * 0.9) {
            // Replay smoothly when scrolling back down from above
            entry.target.classList.remove('is-revealed');
          }
        });
      },
      { threshold: 0.04, rootMargin: '0px 0px -24px 0px' }
    );

    const registerElement = (el, baseClass, delayMs = 0) => {
      if (observed.has(el)) return;
      observed.add(el);

      if (delayMs > 0) {
        el.style.setProperty('--gs-delay', `${delayMs}ms`);
      }

      const rect = el.getBoundingClientRect();
      const inOrAboveViewport = rect.top < window.innerHeight * 0.95;

      el.classList.add(baseClass);
      if (inOrAboveViewport) {
        el.classList.add('is-revealed');
      }

      observer.observe(el);
    };

    const registerAll = () => {
      const main = document.getElementById('main-content');
      if (main) {
        const sections = Array.from(main.querySelectorAll('section'));
        sections.forEach((sec, idx) => {
          // Keep hero above the fold immediately visible without layout movement
          if (idx === 0) return;
          if (sec.hasAttribute('data-no-global-reveal')) return;
          // Skip nested sections inside another section that is already animated
          if (sec.parentElement?.closest('section')) return;
          registerElement(sec, 'global-scroll-section');
        });

        // Stagger cards/articles on sub-pages (skip items with their own reveal classes)
        if (!isHome) {
          const articles = Array.from(main.querySelectorAll('article'));
          articles.forEach((card, idx) => {
            if (card.closest('[data-no-global-reveal]')) return;
            if (
              card.hasAttribute('data-no-global-reveal') ||
              card.classList.contains('fb-reveal') ||
              card.classList.contains('oc-reveal')
            ) {
              return;
            }
            registerElement(card, 'global-scroll-item', (idx % 6) * 55);
          });
        }
      }

      // Smoothly reveal the shared footer as visitors reach the bottom on every page
      const footer = document.querySelector('footer');
      if (footer && !footer.hasAttribute('data-no-global-reveal')) {
        registerElement(footer, 'global-scroll-section');
      }
    };

    const scheduleScan = (refreshGsap = false) => {
      if (rafScan) window.cancelAnimationFrame(rafScan);
      rafScan = window.requestAnimationFrame(() => {
        registerAll();
        rafScan = 0;
      });
      if (refreshGsap) {
        window.clearTimeout(refreshTimer);
        refreshTimer = window.setTimeout(() => ScrollTrigger.refresh(), 160);
      }
    };

    const t1 = window.setTimeout(() => scheduleScan(true), 110);
    const t2 = window.setTimeout(() => scheduleScan(true), 600);

    // Watch for async-loaded content (Supabase brochures, clients, escalation matrices, testimonials)
    const mainNode = document.getElementById('main-content');
    let mutObserver = null;
    if (mainNode && typeof MutationObserver !== 'undefined') {
      mutObserver = new MutationObserver(() => scheduleScan(false));
      mutObserver.observe(mainNode, { childList: true, subtree: true });
    }

    // Safety net: ensure any element scrolled past or visible at rest is never left hidden
    const onScrollSafety = () => {
      observed.forEach((el) => {
        if (!el.classList.contains('is-revealed')) {
          const r = el.getBoundingClientRect();
          if (r.top < window.innerHeight * 0.96 && r.bottom > 0) {
            el.classList.add('is-revealed');
          }
        }
      });
    };
    window.addEventListener('scroll', onScrollSafety, { passive: true });

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(refreshTimer);
      if (rafScan) window.cancelAnimationFrame(rafScan);
      mutObserver?.disconnect();
      observer.disconnect();
      window.removeEventListener('scroll', onScrollSafety);
    };
  }, [pathname, shouldReduceMotion]);

  if (pathname.startsWith('/admin')) return null;

  const strokeDashoffset = RING_CIRCUMFERENCE * (1 - progress);

  const handleBackToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: shouldReduceMotion ? 'auto' : 'smooth',
    });
  };

  return (
    <button
      type="button"
      onClick={handleBackToTop}
      aria-label="Scroll back to top"
      className={`fixed bottom-5 right-5 z-[55] inline-flex h-12 w-12 items-center justify-center rounded-full bg-navy-900/95 text-gold-300 shadow-[0_14px_30px_-10px_rgba(16,30,53,0.55)] backdrop-blur transition-all duration-300 hover:-translate-y-1 hover:bg-navy-900 hover:text-gold-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 focus-visible:ring-offset-2 sm:bottom-7 sm:right-7 ${
        showTop
          ? 'pointer-events-auto translate-y-0 scale-100 opacity-100'
          : 'pointer-events-none translate-y-4 scale-90 opacity-0'
      }`}
    >
      <svg
        className="pointer-events-none absolute inset-0 h-full w-full -rotate-90"
        viewBox="0 0 48 48"
        aria-hidden="true"
      >
        <circle
          cx="24"
          cy="24"
          r={RING_RADIUS}
          fill="none"
          stroke="rgba(231, 206, 136, 0.2)"
          strokeWidth="2.5"
        />
        <circle
          cx="24"
          cy="24"
          r={RING_RADIUS}
          fill="none"
          stroke="#d8b45a"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeDasharray={RING_CIRCUMFERENCE}
          strokeDashoffset={strokeDashoffset}
        />
      </svg>
      <ArrowUp className="relative z-10 h-4 w-4" aria-hidden="true" />
    </button>
  );
}
