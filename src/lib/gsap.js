import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

// Performance-first defaults for smooth desktop, tablet & mobile scrolling
gsap.config({
  force3D: true,
  nullTargetWarn: false,
});

ScrollTrigger.config({
  // Prevents jank/pin-jump when mobile browser URL bars expand/collapse
  ignoreMobileResize: true,
});

export { gsap, ScrollTrigger };
