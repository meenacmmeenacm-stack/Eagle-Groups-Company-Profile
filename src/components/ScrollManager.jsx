import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useReducedMotion } from 'framer-motion';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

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
      // Small delay allows AnimatePresence route transition to mount target element
      const timer = setTimeout(() => {
        const element = document.getElementById(targetId);
        if (element) {
          element.scrollIntoView({ behavior: shouldReduceMotion ? 'auto' : 'smooth' });
        }
      }, 120);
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
