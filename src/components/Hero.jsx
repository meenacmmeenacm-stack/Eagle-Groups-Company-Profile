import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { HeroWingBackground } from './HeroWingBackground';

export function Hero() {
  const shouldReduceMotion = useReducedMotion();

  const fadeUp = (delay = 0) =>
    shouldReduceMotion
      ? {}
      : {
          initial: { opacity: 0, y: 20 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.65, delay, ease: [0.22, 1, 0.36, 1] },
        };

  const heroImages = [
    {
      src: '/images/company-enterprises.svg',
      alt: 'Warehouse professional checking inventory between tall industrial storage racks',
      label: 'Supplies',
    },
    {
      src: '/images/company-facility.svg',
      alt: 'Facility technician servicing rooftop air-conditioning equipment',
      label: 'Facility Solutions',
    },
    {
      src: '/images/company-vision-tech.svg',
      alt: 'Technology professional reviewing server racks and network connections',
      label: 'Technology',
    },
  ];

  const heroStats = [
    { value: '2018', label: 'Established' },
    { value: '4', label: 'Branches' },
    { value: '100+', label: 'Clients' },
    { value: '8+', label: 'States Served' },
  ];

  return (
    <section
      id="home"
      className="relative flex min-h-[82svh] flex-col justify-start overflow-hidden bg-navy-900 pt-20 text-white"
    >
      {/* Realistic corporate architecture background with subtle zoom */}
      <motion.img
        src="/images/hero-corporate.jpg"
        alt=""
        aria-hidden="true"
        initial={shouldReduceMotion ? {} : { scale: 1.07 }}
        animate={shouldReduceMotion ? {} : { scale: 1 }}
        transition={{ duration: 1.8, ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
      />

      {/* Deep navy overlay for executive contrast */}
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-navy-950/94 via-navy-900/86 to-navy-900/68"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-navy-950/60 via-transparent to-navy-950/85"
        aria-hidden="true"
      />

      {/* Subtle animated wing line accent */}
      <HeroWingBackground />

      <div className="relative z-10 mx-auto grid w-full max-w-[1440px] items-start gap-x-12 gap-y-10 px-4 pb-12 pt-4 sm:px-6 sm:pb-14 sm:pt-6 lg:grid-cols-12 lg:gap-x-10 lg:pb-16 lg:pt-8 xl:px-10 xl:pb-20 xl:pt-10">
        <div className="max-w-3xl lg:col-span-6">
          <motion.div {...fadeUp(0.06)} className="mb-6 inline-flex items-center gap-3">
            <span className="h-[2px] w-10 bg-gold-500" aria-hidden="true" />
            <span className="text-xs font-semibold uppercase tracking-[0.22em] text-gold-400">
              Supplies · Facility Solutions · Technology
            </span>
          </motion.div>

          <motion.h1
            {...fadeUp(0.14)}
            className="font-display text-4xl font-bold leading-[1.09] tracking-tight text-white text-balance sm:text-5xl lg:text-[3.15rem] xl:text-[3.55rem]"
          >
            One Trusted Group. Three Specialized Companies. Multiple Solutions.
          </motion.h1>

          <motion.p
            {...fadeUp(0.24)}
            className="mt-6 max-w-2xl text-base leading-relaxed text-slate-200 sm:text-lg"
          >
            Eagle Group brings together specialized expertise across industrial supplies,
            facility management, and technology solutions, delivering dependable business
            solutions through its group companies.
          </motion.p>

          <motion.div
            {...fadeUp(0.34)}
            className="mt-10 flex flex-col gap-4 sm:flex-row sm:items-center"
          >
            <a
              href="#companies"
              className="group inline-flex w-full items-center justify-center gap-2.5 rounded-md bg-gold-500 px-7 py-3.5 text-sm font-semibold text-navy-950 transition-all duration-200 hover:bg-gold-400 sm:w-auto"
            >
              Explore Our Companies
              <ArrowRight
                className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
                aria-hidden="true"
              />
            </a>

            <a
              href="#contact"
              className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-white/30 bg-navy-950/40 px-7 py-3.5 text-sm font-semibold text-white backdrop-blur-sm transition-all duration-200 hover:border-gold-400 hover:bg-white/10 hover:text-gold-300 sm:w-auto"
            >
              Get in Touch
            </a>
          </motion.div>
        </div>

        {/* Three-company visual: helps visitors understand Eagle Group's
            supplies, facility, and technology businesses at a glance. */}
        <motion.div
          {...fadeUp(0.42)}
          className="relative mx-auto mt-3 w-full max-w-2xl lg:col-span-6 lg:mt-8 lg:max-w-none"
          aria-label="Eagle Group companies"
        >
          <div className="relative rounded-[2rem] border border-gold-500/25 bg-white/5 p-3 shadow-2xl shadow-navy-950/20 backdrop-blur-[2px] sm:p-4">
            <div className="grid grid-cols-3 items-stretch gap-2.5 sm:gap-4">
              {heroImages.map((image, index) => (
              <motion.figure
                key={image.src}
                {...fadeUp(0.48 + index * 0.1)}
                className="flex h-full flex-col overflow-hidden rounded-2xl border border-white/20 bg-navy-950/70 shadow-2xl shadow-navy-950/40"
              >
                <img
                  src={image.src}
                  alt={image.alt}
                  className="aspect-[421/488] w-full object-cover object-center"
                />
                <figcaption className="flex min-h-11 flex-1 items-center justify-center px-2 py-2.5 text-center text-[0.65rem] font-semibold uppercase leading-tight tracking-[0.1em] text-slate-100 sm:min-h-12 sm:px-3 sm:py-3 sm:text-xs">
                  {image.label}
                </figcaption>
              </motion.figure>
              ))}
            </div>
          </div>
          <p className="relative mt-4 text-center text-sm font-medium text-slate-200">
            Three specialized companies, working together under one trusted group.
          </p>
        </motion.div>

        <motion.div
          {...fadeUp(0.72)}
          className="grid grid-cols-2 gap-3 sm:gap-4 lg:col-span-12 lg:grid-cols-4"
          aria-label="Eagle Groups achievements"
        >
          {heroStats.map((stat, index) => (
            <motion.div
              key={stat.label}
              {...fadeUp(0.78 + index * 0.08)}
              className="group relative overflow-hidden rounded-[1.6rem] border border-gold-500/25 bg-navy-950/55 px-4 py-5 text-center shadow-xl shadow-navy-950/30 backdrop-blur-md transition-colors duration-300 hover:border-gold-400/60 hover:bg-navy-900/70 sm:py-6"
            >
              <span
                className="mx-auto mb-4 block h-[2px] w-10 bg-gold-500 transition-all duration-300 group-hover:w-14"
                aria-hidden="true"
              />
              <p className="font-display text-4xl font-bold leading-none tracking-tight text-gold-400 sm:text-5xl">
                {stat.value}
              </p>
              <p className="mt-3 text-xs font-semibold uppercase tracking-[0.16em] text-slate-100 sm:text-sm">
                {stat.label}
              </p>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
