import { motion, useReducedMotion } from 'framer-motion';

/**
 * Reusable scroll-reveal wrapper.
 * Uses viewport amount: "some" so tall blocks on small mobile screens never remain hidden.
 */
export function Reveal({
  children,
  className = '',
  delay = 0,
  y = 20,
  as = 'div',
}) {
  const shouldReduceMotion = useReducedMotion();
  const Component = motion[as] || motion.div;

  if (shouldReduceMotion) {
    const Plain = as;
    return <Plain className={className}>{children}</Plain>;
  }

  return (
    <Component
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 'some' }}
      transition={{
        duration: 0.62,
        delay,
        ease: [0.22, 1, 0.36, 1],
      }}
      className={className}
    >
      {children}
    </Component>
  );
}
