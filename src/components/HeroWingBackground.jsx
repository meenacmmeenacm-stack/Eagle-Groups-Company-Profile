import { motion, useReducedMotion } from 'framer-motion';

/**
 * Subtle geometric wing-shaped SVG line that draws itself behind the hero headline.
 * Automatically renders statically when the user prefers reduced motion.
 */
export function HeroWingBackground() {
  const shouldReduceMotion = useReducedMotion();

  const paths = [
    {
      d: 'M -40 430 C 180 390, 390 285, 690 130 C 835 55, 965 20, 1140 12',
      opacity: 0.42,
      strokeWidth: 1.8,
      delay: 0.15,
      duration: 1.65,
    },
    {
      d: 'M 40 470 C 260 415, 455 315, 725 185 C 855 122, 975 96, 1120 88',
      opacity: 0.28,
      strokeWidth: 1.3,
      delay: 0.35,
      duration: 1.55,
    },
    {
      d: 'M 150 510 C 350 445, 520 355, 760 250 C 875 198, 975 178, 1085 172',
      opacity: 0.18,
      strokeWidth: 1.1,
      delay: 0.55,
      duration: 1.45,
    },
    {
      d: 'M 690 130 C 615 215, 540 285, 445 350',
      opacity: 0.16,
      strokeWidth: 1,
      delay: 0.85,
      duration: 1.1,
    },
  ];

  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden"
      aria-hidden="true"
    >
      {/* Subtle radial depth glow */}
      <div
        className="absolute -right-24 -top-24 h-[520px] w-[520px] rounded-full opacity-25 blur-3xl"
        style={{
          background:
            'radial-gradient(circle, rgba(200,162,74,0.38) 0%, rgba(11,26,48,0) 70%)',
        }}
      />

      <svg
        viewBox="0 0 1160 540"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="absolute right-[-8%] top-1/2 h-auto w-[125%] max-w-[1280px] -translate-y-1/2 sm:right-[-4%] sm:w-[105%] lg:right-0 lg:w-[86%]"
        preserveAspectRatio="xMidYMid meet"
      >
        <defs>
          <linearGradient id="wingGoldStroke" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#C8A24A" stopOpacity="0" />
            <stop offset="32%" stopColor="#C8A24A" stopOpacity="0.8" />
            <stop offset="78%" stopColor="#DFBF6D" stopOpacity="1" />
            <stop offset="100%" stopColor="#DFBF6D" stopOpacity="0.25" />
          </linearGradient>
        </defs>

        {paths.map((item, idx) => (
          <motion.path
            key={idx}
            d={item.d}
            stroke="url(#wingGoldStroke)"
            strokeWidth={item.strokeWidth}
            strokeLinecap="round"
            strokeOpacity={item.opacity}
            initial={
              shouldReduceMotion
                ? { pathLength: 1, opacity: 1 }
                : { pathLength: 0, opacity: 0 }
            }
            animate={{ pathLength: 1, opacity: 1 }}
            transition={
              shouldReduceMotion
                ? { duration: 0 }
                : {
                    pathLength: {
                      duration: item.duration,
                      delay: item.delay,
                      ease: [0.22, 1, 0.36, 1],
                    },
                    opacity: { duration: 0.5, delay: item.delay },
                  }
            }
          />
        ))}
      </svg>
    </div>
  );
}
