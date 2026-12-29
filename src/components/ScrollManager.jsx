import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useReducedMotion } from 'framer-motion';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { ScrollTrigger } from '../lib/gsap';

/**
 * Scrolls to the top on route navigation, handles hash anchors,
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
    if (hash) {
      const targetId = hash.slice(1);
      // Wait for AnimatePresence route transition & pinned Hero ScrollTrigger spacer
      const timer = setTimeout(() => {
        ScrollTrigger.refresh();
        const element = document.getElementById(targetId);
        if (element) {
          element.scrollIntoView({ behavior: shouldReduceMotion ? 'auto' : 'smooth' });
        }
      }, 280);
      return () => clearTimeout(timer);
    }

    window.scrollTo({
      top: 0,
      left: 0,
      behavior: 'auto',
    });
    return undefined;
  }, [pathname, hash, key, shouldReduceMotion]);

  return null;
}
