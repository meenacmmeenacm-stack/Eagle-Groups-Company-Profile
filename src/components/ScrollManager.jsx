import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useReducedMotion } from 'framer-motion';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { ScrollTrigger } from '../lib/gsap';

const NAVBAR_OFFSET = 84; // 5.25rem fixed navbar height

/**
 * Scrolls to the top on route navigation, handles hash anchors reliably
 * (even across AnimatePresence route transitions and ScrollTrigger spacers),
 * and records real anonymous page views for public routes when Supabase is configured.
 */
export function ScrollManager() {
  const { pathname, hash, key } = useLocation();
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    if (isSupabaseConfigured && supabase && !pathname.startsWith('/admin')) {
      supabase
        .from('page_views')
        .insert([{ page_path: pathname }])
        .then(() => {})
        .catch(() => {});
    }
  }, [pathname]);

  useEffect(() => {
    if (!hash) {
      window.scrollTo({
        top: 0,
        left: 0,
        behavior: 'auto',
      });
      return undefined;
    }

    const targetId = hash.slice(1);
    let cancelled = false;
    let attempts = 0;
    let retryTimer = null;
    let settleTimer = null;

    const scrollToTarget = (element, behavior) => {
      const top = Math.max(0, element.getBoundingClientRect().top + window.scrollY - NAVBAR_OFFSET);
      window.scrollTo({ top, behavior });
    };

    const tryScroll = () => {
      if (cancelled) return;
      const element = document.getElementById(targetId);
      if (element) {
        ScrollTrigger.refresh();
        scrollToTarget(element, shouldReduceMotion ? 'auto' : 'smooth');

        // Re-align once if a lazy image or ScrollTrigger spacer adjusts height
        settleTimer = window.setTimeout(() => {
          if (cancelled) return;
          const elNow = document.getElementById(targetId);
          if (!elNow) return;
          const delta = Math.abs(elNow.getBoundingClientRect().top - NAVBAR_OFFSET);
          if (delta > 36) {
            ScrollTrigger.refresh();
            scrollToTarget(elNow, 'auto');
          }
        }, 550);
        return;
      }

      attempts += 1;
      if (attempts < 24) {
        retryTimer = window.setTimeout(tryScroll, 60);
      }
    };

    tryScroll();

    return () => {
      cancelled = true;
      if (retryTimer) window.clearTimeout(retryTimer);
      if (settleTimer) window.clearTimeout(settleTimer);
    };
  }, [pathname, hash, key, shouldReduceMotion]);

  return null;
}
