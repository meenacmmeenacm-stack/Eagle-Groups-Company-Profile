import { motion, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion';

export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 90, damping: 24, mass: 0.25 });
  return (
    <motion.div
      aria-hidden="true"
      className="fixed inset-x-0 top-20 z-40 h-[3px] origin-left bg-gradient-to-r from-gold-700 via-gold-400 to-gold-600"
      style={{ scaleX }}
    />
  );
}

export function CinematicBackdrop({ image = '/images/hero-corporate.jpg' }) {
  const shouldReduceMotion = useReducedMotion();
  const { scrollY } = useScroll();
  const y = useTransform(scrollY, [0, 700], [0, shouldReduceMotion ? 0 : 90]);
  const scale = useTransform(scrollY, [0, 700], [1.08, shouldReduceMotion ? 1.08 : 1.18]);
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <motion.img src={image} alt="" className="h-full w-full object-cover opacity-30" style={{ y, scale }} />
      <div className="absolute inset-0 bg-[linear-gradient(105deg,rgba(10,20,36,0.98)_0%,rgba(16,30,53,0.92)_48%,rgba(16,30,53,0.62)_100%)]" />
      <div className="bg-hero-grid absolute inset-0 opacity-50" />
      <div className="cinematic-light-sweep absolute -inset-y-24 left-[-20%] w-1/3 rotate-12 bg-gradient-to-r from-transparent via-gold-400/10 to-transparent blur-2xl" />
      <div className="absolute -right-32 top-10 h-96 w-96 rounded-full bg-gold-500/15 blur-3xl" />
      <div className="absolute -left-32 bottom-0 h-80 w-80 rounded-full bg-blue-500/10 blur-3xl" />
    </div>
  );
}

export function Eyebrow({ children, light = true }) {
  return (
    <p className={`flex items-center gap-3 text-xs font-bold uppercase tracking-[0.28em] ${light ? 'text-gold-400' : 'text-gold-700'}`}>
      <span className="h-px w-10 bg-gold-500" aria-hidden="true" />
      {children}
    </p>
  );
}
