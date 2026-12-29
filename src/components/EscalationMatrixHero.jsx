import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Download, Eye, Loader2 } from 'lucide-react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const HERO_IMAGE_SRC = '/images/escalation-hero-light.jpg';

/**
 * Lightweight animated communication network + floating champagne-gold particles.
 * Draws fine connecting lines, glowing pulsing nodes, subtle signal beads traveling
 * along escalation pathways, and slow rising gold dust motes.
 */
function CommunicationNetworkCanvas({ mouseRef, reducedMotion }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let rafId = 0;
    let isVisible = true;
    let width = 0;
    let height = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    const isMobile = width < 768;
    const nodeCount = isMobile ? 16 : 30;
    const particleCount = isMobile ? 22 : 44;

    // Seed structured-yet-organic escalation nodes (weighted softly toward the right half)
    const nodes = Array.from({ length: nodeCount }, (_, idx) => {
      const biasRight = idx % 3 !== 0;
      const baseX = biasRight
        ? 0.42 + ((idx * 0.291) % 0.54)
        : 0.08 + ((idx * 0.371) % 0.42);
      const baseY = 0.14 + ((idx * 0.217 + (idx % 4) * 0.11) % 0.74);
      const isGold = idx % 2 === 0;
      return {
        x: baseX * width,
        y: baseY * height,
        baseX,
        baseY,
        vx: (Math.sin(idx * 2.13) * 0.14 + 0.02) * (idx % 2 === 0 ? 1 : -1),
        vy: (Math.cos(idx * 1.77) * 0.12) * (idx % 3 === 0 ? 1 : -1),
        radius: isGold ? 2.1 + (idx % 3) * 0.85 : 1.7 + (idx % 2) * 0.7,
        isGold,
        phase: idx * 0.9,
      };
    });

    // Subtle rising champagne-gold particles
    const particles = Array.from({ length: particleCount }, (_, idx) => ({
      x: ((idx * 0.6180339) % 1) * width,
      y: ((idx * 0.381966) % 1) * height,
      r: 0.8 + (idx % 4) * 0.55,
      vy: 0.12 + (idx % 5) * 0.055,
      drift: (idx % 2 === 0 ? 1 : -1) * (0.06 + (idx % 3) * 0.04),
      alpha: 0.22 + (idx % 5) * 0.11,
      phase: idx * 0.7,
    }));

    // Traveling luminous pulses representing communication escalation
    const pulses = Array.from({ length: isMobile ? 4 : 8 }, (_, idx) => ({
      a: idx % nodeCount,
      b: (idx * 3 + 2) % nodeCount,
      t: (idx * 0.19) % 1,
      speed: 0.0028 + (idx % 4) * 0.0009,
    }));

    const renderFrame = (timeSec) => {
      ctx.clearRect(0, 0, width, height);

      const mx = mouseRef.current?.x ?? 0;
      const my = mouseRef.current?.y ?? 0;
      const pointerX = (0.5 + mx * 0.5) * width;
      const pointerY = (0.5 + my * 0.5) * height;
      const maxLinkDist = isMobile ? 128 : 168;

      // Update positions gently
      if (!reducedMotion) {
        for (const n of nodes) {
          n.x += n.vx;
          n.y += n.vy;
          const minX = n.baseX * width - 48;
          const maxX = n.baseX * width + 48;
          const minY = n.baseY * height - 34;
          const maxY = n.baseY * height + 34;
          if (n.x < minX || n.x > maxX || n.x < 16 || n.x > width - 16) n.vx *= -1;
          if (n.y < minY || n.y > maxY || n.y < 16 || n.y > height - 16) n.vy *= -1;
        }
        for (const p of particles) {
          p.y -= p.vy;
          p.x += Math.sin(timeSec * 0.6 + p.phase) * p.drift;
          if (p.y < -12) {
            p.y = height + 10;
            p.x = ((p.x / width + 0.17) % 1) * width;
          }
        }
      }

      // Draw fine network connecting lines
      ctx.lineWidth = 0.85;
      for (let i = 0; i < nodes.length; i += 1) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j += 1) {
          const b = nodes[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const dist = Math.hypot(dx, dy);
          if (dist < maxLinkDist) {
            const strength = 1 - dist / maxLinkDist;
            const goldLink = a.isGold || b.isGold;
            ctx.strokeStyle = goldLink
              ? `rgba(228, 194, 108, ${(strength * 0.34).toFixed(3)})`
              : `rgba(206, 224, 242, ${(strength * 0.22).toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }

        // Subtle pointer highlight links (desktop interactive touch)
        if (!reducedMotion && !isMobile) {
          const pdx = a.x - pointerX;
          const pdy = a.y - pointerY;
          const pDist = Math.hypot(pdx, pdy);
          if (pDist < 175) {
            const s = 1 - pDist / 175;
            ctx.strokeStyle = `rgba(232, 198, 112, ${(s * 0.42).toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(pointerX, pointerY);
            ctx.stroke();
          }
        }
      }

      // Draw glowing signal pulses traveling along network connections
      if (!reducedMotion) {
        for (const pulse of pulses) {
          pulse.t += pulse.speed;
          if (pulse.t >= 1) {
            pulse.t = 0;
            pulse.a = pulse.b;
            let bestIdx = (pulse.a + 1) % nodes.length;
            let bestDist = Infinity;
            const origin = nodes[pulse.a];
            for (let k = 0; k < nodes.length; k += 1) {
              if (k === pulse.a) continue;
              const d = Math.hypot(origin.x - nodes[k].x, origin.y - nodes[k].y);
              if (d > 48 && d < maxLinkDist * 1.15 && d < bestDist && Math.random() > 0.35) {
                bestDist = d;
                bestIdx = k;
              }
            }
            pulse.b = bestIdx;
          }
          const start = nodes[pulse.a];
          const end = nodes[pulse.b];
          const d = Math.hypot(start.x - end.x, start.y - end.y);
          if (d < maxLinkDist * 1.3) {
            const px = start.x + (end.x - start.x) * pulse.t;
            const py = start.y + (end.y - start.y) * pulse.t;
            const g = ctx.createRadialGradient(px, py, 0, px, py, 9);
            g.addColorStop(0, 'rgba(216, 180, 90, 0.92)');
            g.addColorStop(0.45, 'rgba(216, 180, 90, 0.28)');
            g.addColorStop(1, 'rgba(216, 180, 90, 0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(px, py, 9, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // Draw glowing nodes
      for (const n of nodes) {
        const twinkle = reducedMotion ? 1 : 0.78 + 0.22 * Math.sin(timeSec * 1.9 + n.phase);
        const haloRadius = n.radius * 4.2;
        const halo = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, haloRadius);
        if (n.isGold) {
          halo.addColorStop(0, `rgba(235, 200, 112, ${(0.58 * twinkle).toFixed(3)})`);
          halo.addColorStop(0.5, `rgba(216, 180, 90, ${(0.18 * twinkle).toFixed(3)})`);
          halo.addColorStop(1, 'rgba(216, 180, 90, 0)');
        } else {
          halo.addColorStop(0, `rgba(214, 232, 248, ${(0.45 * twinkle).toFixed(3)})`);
          halo.addColorStop(0.55, `rgba(180, 210, 238, ${(0.12 * twinkle).toFixed(3)})`);
          halo.addColorStop(1, 'rgba(180, 210, 238, 0)');
        }
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(n.x, n.y, haloRadius, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = n.isGold
          ? `rgba(244, 216, 138, ${(0.95 * twinkle).toFixed(3)})`
          : `rgba(220, 236, 250, ${(0.78 * twinkle).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw floating champagne-gold particles
      for (const p of particles) {
        const glow = reducedMotion ? 1 : 0.55 + 0.45 * Math.sin(timeSec * 1.4 + p.phase);
        const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 3.1);
        grad.addColorStop(0, `rgba(216, 180, 90, ${(p.alpha * glow * 1.35).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(216, 180, 90, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 3.1, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const tick = (nowMs) => {
      if (!isVisible) return;
      renderFrame(nowMs * 0.001);
      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const handleResize = () => {
      const prevW = width || 1;
      const prevH = height || 1;
      resize();
      for (const n of nodes) {
        n.x = (n.x / prevW) * width;
        n.y = (n.y / prevH) * height;
      }
      for (const p of particles) {
        p.x = (p.x / prevW) * width;
        p.y = (p.y / prevH) * height;
      }
      if (reducedMotion) renderFrame(0);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        isVisible = entries.some((entry) => entry.isIntersecting);
        if (isVisible) {
          if (reducedMotion) {
            renderFrame(0);
          } else if (!rafId) {
            rafId = window.requestAnimationFrame(tick);
          }
        } else if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      },
      { threshold: 0.05 }
    );

    observer.observe(canvas);
    window.addEventListener('resize', handleResize);
    renderFrame(0);
    if (!reducedMotion) {
      rafId = window.requestAnimationFrame(tick);
    }

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', handleResize);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [mouseRef, reducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="esc-network-canvas"
    />
  );
}

export function EscalationMatrixHero({
  hasDoc = false,
  loading = false,
  kind = null,
  onPreview,
  onDownload,
}) {
  const heroRef = useRef(null);
  const mouseTargetRef = useRef({ x: 0, y: 0 });
  const mouseCurrentRef = useRef({ x: 0, y: 0 });
  const [imageFailed, setImageFailed] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  // Watch reduced-motion preference dynamically
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e) => setReducedMotion(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  // Smooth mouse-responsive parallax via lerped CSS custom properties
  useEffect(() => {
    const el = heroRef.current;
    if (!el || reducedMotion) return undefined;

    let rafId = 0;
    const isCoarse = window.matchMedia('(pointer: coarse)').matches;
    if (isCoarse) return undefined;

    const animateParallax = () => {
      const cur = mouseCurrentRef.current;
      const tgt = mouseTargetRef.current;
      cur.x += (tgt.x - cur.x) * 0.055;
      cur.y += (tgt.y - cur.y) * 0.055;
      el.style.setProperty('--mx', cur.x.toFixed(4));
      el.style.setProperty('--my', cur.y.toFixed(4));
      rafId = window.requestAnimationFrame(animateParallax);
    };

    const handleMove = (e) => {
      const rect = el.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      const ny = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;
      mouseTargetRef.current.x = Math.max(-1, Math.min(1, nx));
      mouseTargetRef.current.y = Math.max(-1, Math.min(1, ny));
    };

    const handleLeave = () => {
      mouseTargetRef.current.x = 0;
      mouseTargetRef.current.y = 0;
    };

    el.addEventListener('pointermove', handleMove, { passive: true });
    el.addEventListener('pointerleave', handleLeave, { passive: true });
    rafId = window.requestAnimationFrame(animateParallax);

    return () => {
      el.removeEventListener('pointermove', handleMove);
      el.removeEventListener('pointerleave', handleLeave);
      window.cancelAnimationFrame(rafId);
    };
  }, [reducedMotion]);

  // Entrance + scroll-triggered parallax animations (scoped cleanly to DOM element)
  useEffect(() => {
    const el = heroRef.current;
    if (!el) return undefined;

    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      // Smooth staggered fade-up entrance
      gsap.fromTo(
        '.esc-enter',
        { y: 22, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.85,
          stagger: 0.1,
          ease: 'power3.out',
          clearProps: 'transform',
        }
      );

      // Gentle GSAP scroll depth across towers, ribbons, and text
      gsap.to('.esc-scroll-parallax-bg', {
        yPercent: 12,
        ease: 'none',
        scrollTrigger: {
          trigger: el,
          start: 'top top',
          end: 'bottom top',
          scrub: 0.65,
        },
      });

      gsap.to('.esc-scroll-parallax-towers', {
        yPercent: -8,
        ease: 'none',
        scrollTrigger: {
          trigger: el,
          start: 'top top',
          end: 'bottom top',
          scrub: 0.65,
        },
      });

      gsap.to('.esc-scroll-parallax-ribbons', {
        yPercent: -14,
        xPercent: 2.5,
        ease: 'none',
        scrollTrigger: {
          trigger: el,
          start: 'top top',
          end: 'bottom top',
          scrub: 0.75,
        },
      });

      gsap.to('.esc-scroll-content', {
        y: -18,
        opacity: 0.82,
        ease: 'none',
        scrollTrigger: {
          trigger: el,
          start: 'top top',
          end: 'bottom top',
          scrub: 0.6,
        },
      });
    }, el);

    return () => mm.revert();
  }, []);

  return (
    <section
      ref={heroRef}
      className="esc-hero-scope pb-20 pt-32 sm:pb-24 sm:pt-36 lg:pb-28 lg:pt-40"
    >
      {/* Layer 1: Luminous white/ivory/blue-grey daylight wash */}
      <div aria-hidden="true" className="esc-hero-ambient" />

      {/* Layer 2: Crisp hairline architectural grid */}
      <div aria-hidden="true" className="esc-hero-grid" />

      {/* Layer 3: Architectural glass office-building background image + steel-blue tint */}
      {!imageFailed && (
        <div aria-hidden="true" className="esc-hero-photo-wrap esc-scroll-parallax-bg">
          <img
            src={HERO_IMAGE_SRC}
            alt=""
            className="esc-hero-photo"
            loading="eager"
            decoding="async"
            onError={() => setImageFailed(true)}
          />
        </div>
      )}
      <div aria-hidden="true" className="esc-hero-blue-tint" />

      {/* Layer 4: Realistic 3D glass office-building structures (CSS 3D perspective) */}
      <div aria-hidden="true" className="esc-tower-stage esc-scroll-parallax-towers">
        <div className="esc-tower esc-tower--3">
          <div className="esc-tower-face esc-tower-front">
            <span className="esc-tower-cap" />
          </div>
          <div className="esc-tower-face esc-tower-side" />
        </div>
        <div className="esc-tower esc-tower--2">
          <div className="esc-tower-face esc-tower-front">
            <span className="esc-tower-cap" />
          </div>
          <div className="esc-tower-face esc-tower-side" />
        </div>
        <div className="esc-tower esc-tower--1">
          <div className="esc-tower-face esc-tower-front">
            <span className="esc-tower-cap" />
          </div>
          <div className="esc-tower-face esc-tower-side" />
        </div>
        <div className="esc-tower esc-tower--4">
          <div className="esc-tower-face esc-tower-front">
            <span className="esc-tower-cap" />
          </div>
          <div className="esc-tower-face esc-tower-side" />
        </div>
      </div>

      {/* Layer 5: Flowing champagne-gold 3D ribbons */}
      <div aria-hidden="true" className="esc-ribbons-wrap esc-scroll-parallax-ribbons">
        <svg
          viewBox="0 0 1440 520"
          preserveAspectRatio="xMidYMid slice"
          className="h-full w-full"
        >
          <defs>
            <linearGradient id="escRibbonGradPrimary" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#D8B45A" stopOpacity="0" />
              <stop offset="22%" stopColor="#F0DC9E" stopOpacity="0.46" />
              <stop offset="52%" stopColor="#D8B45A" stopOpacity="0.68" />
              <stop offset="78%" stopColor="#F7EBC4" stopOpacity="0.54" />
              <stop offset="100%" stopColor="#B88E2E" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="escRibbonGradShadow" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#0E1B2B" stopOpacity="0" />
              <stop offset="48%" stopColor="#0E1B2B" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#0E1B2B" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="escRibbonGradSoft" x1="100%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#D8B45A" stopOpacity="0" />
              <stop offset="30%" stopColor="#C8DDF0" stopOpacity="0.26" />
              <stop offset="62%" stopColor="#D8B45A" stopOpacity="0.38" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="escRibbonGradHighlight" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
              <stop offset="50%" stopColor="#FFF8E2" stopOpacity="0.96" />
              <stop offset="100%" stopColor="#D8B45A" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Soft architectural shadow ribbon for 3D lift */}
          <path
            className="esc-ribbon-path esc-ribbon-flow-1"
            d="M -60 404 C 240 286, 490 462, 820 302 C 1070 182, 1260 278, 1520 148"
            fill="none"
            stroke="url(#escRibbonGradShadow)"
            strokeWidth="22"
            strokeLinecap="round"
            transform="translate(0, 14)"
          />

          {/* Ribbon 1 — main champagne-gold 3D silk wave */}
          <path
            className="esc-ribbon-path esc-ribbon-flow-1"
            d="M -60 404 C 240 286, 490 462, 820 302 C 1070 182, 1260 278, 1520 148"
            fill="none"
            stroke="url(#escRibbonGradPrimary)"
            strokeWidth="12"
            strokeLinecap="round"
          />
          <path
            className="esc-ribbon-path esc-ribbon-flow-1 esc-ribbon-sheen"
            d="M -60 404 C 240 286, 490 462, 820 302 C 1070 182, 1260 278, 1520 148"
            fill="none"
            stroke="url(#escRibbonGradHighlight)"
            strokeWidth="3.2"
            strokeLinecap="round"
          />

          {/* Ribbon 2 — ivory/blue-grey & gold intersecting ribbon */}
          <path
            className="esc-ribbon-path esc-ribbon-flow-2"
            d="M -40 468 C 300 398, 560 198, 920 264 C 1170 310, 1320 188, 1510 92"
            fill="none"
            stroke="url(#escRibbonGradSoft)"
            strokeWidth="16"
            strokeLinecap="round"
          />
          <path
            className="esc-ribbon-path esc-ribbon-flow-2"
            d="M -40 468 C 300 398, 560 198, 920 264 C 1170 310, 1320 188, 1510 92"
            fill="none"
            stroke="url(#escRibbonGradPrimary)"
            strokeWidth="2.4"
            strokeLinecap="round"
          />

          {/* Ribbon 3 — delicate high filigree gold thread */}
          <path
            className="esc-ribbon-path esc-ribbon-flow-3"
            d="M 160 510 C 460 330, 740 160, 1080 120 C 1260 98, 1380 122, 1500 56"
            fill="none"
            stroke="url(#escRibbonGradPrimary)"
            strokeWidth="1.6"
            strokeLinecap="round"
            opacity="0.72"
          />
          <path
            className="esc-ribbon-path esc-ribbon-flow-3 esc-ribbon-sheen--delay"
            d="M 160 510 C 460 330, 740 160, 1080 120 C 1260 98, 1380 122, 1500 56"
            fill="none"
            stroke="url(#escRibbonGradHighlight)"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      </div>

      {/* Layer 6: Soft floating golden light reflections */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <span
          className="esc-orb"
          style={{
            top: '18%',
            right: '30%',
            width: '180px',
            height: '180px',
            background: 'radial-gradient(circle, rgba(216, 180, 90, 0.16) 0%, rgba(216, 180, 90, 0) 70%)',
          }}
        />
        <span
          className="esc-orb"
          style={{
            bottom: '12%',
            right: '14%',
            width: '220px',
            height: '220px',
            animationDelay: '-4s',
            background: 'radial-gradient(circle, rgba(164, 200, 232, 0.24) 0%, rgba(164, 200, 232, 0) 72%)',
          }}
        />
      </div>

      {/* Layer 7: Animated communication network lines, glowing nodes & floating gold particles */}
      <CommunicationNetworkCanvas mouseRef={mouseCurrentRef} reducedMotion={reducedMotion} />

      {/* Layer 8: Soft diagonal daylight sweep */}
      <div aria-hidden="true" className="esc-hero-sheen" />

      {/* Layer 9: Gentle ivory scrim preserving razor-sharp headline legibility */}
      <div aria-hidden="true" className="esc-text-scrim" />

      {/* Foreground Hero Content (preserves exact existing copy & navigation) */}
      <div className="esc-scroll-content relative z-10 mx-auto max-w-7xl px-6 antialiased lg:px-10">
        <div className="esc-enter">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-1.5 text-xs font-semibold tracking-[0.02em] text-white shadow-sm backdrop-blur-sm transition-all duration-300 hover:border-[#D8B45A] hover:bg-white/15 hover:text-[#F3E2AE]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Home
          </Link>
        </div>

        <div className="mt-9 max-w-3xl">
          <div className="esc-enter mb-4 inline-flex items-center gap-3.5">
            <span
              className="h-[2px] w-11 rounded-full bg-gradient-to-r from-[#E6C873] to-[#C69A38]"
              aria-hidden="true"
            />
            <span className="font-display text-[11px] font-semibold uppercase tracking-[0.28em] text-[#EAD183]">
              Eagle Groups
            </span>
          </div>

          <h1 className="esc-enter font-display text-[2.65rem] font-extrabold leading-[1.06] tracking-[-0.025em] text-white drop-shadow-[0_2px_18px_rgba(10,20,36,0.3)] sm:text-6xl lg:text-[4.25rem]">
            Escalation{' '}
            <span className="esc-gold-word font-editorial italic font-semibold tracking-[0.005em]">
              Matrix
            </span>
          </h1>

          <p className="esc-enter mt-5 max-w-[34rem] text-[1.02rem] font-normal leading-[1.68] tracking-[-0.005em] text-[#EDF3F9]/95 sm:text-[1.15rem]">
            Official communication and escalation reference document for Eagle Groups.
          </p>

          {/* Properly aligned Preview & Download action buttons */}
          <div className="esc-enter mt-8 flex flex-col gap-3.5 sm:flex-row sm:flex-wrap sm:items-center">
            <button
              type="button"
              disabled={loading || !hasDoc}
              onClick={(e) => onPreview?.(e)}
              className="inline-flex min-w-[172px] items-center justify-center gap-2.5 rounded-full bg-gradient-to-r from-[#F3E2AD] via-[#D8B45A] to-[#C39732] px-7 py-3.5 font-display text-sm font-bold tracking-[0.015em] text-[#0D1B2F] shadow-[0_14px_32px_-10px_rgba(216,180,90,0.52)] transition-all duration-250 hover:-translate-y-0.5 hover:brightness-105 hover:shadow-[0_18px_36px_-10px_rgba(216,180,90,0.68)] disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:translate-y-0"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
              <span>Preview</span>
            </button>

            <button
              type="button"
              disabled={loading || !hasDoc}
              onClick={() => onDownload?.()}
              className="inline-flex min-w-[172px] items-center justify-center gap-2.5 rounded-full border-[1.5px] border-[#E6C873]/70 bg-white/10 px-7 py-3.5 font-display text-sm font-bold tracking-[0.015em] text-white shadow-[0_14px_28px_-12px_rgba(4,10,20,0.4)] backdrop-blur-md transition-all duration-250 hover:-translate-y-0.5 hover:border-white hover:bg-white hover:text-[#0D1B2F] disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:translate-y-0"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>{kind === 'pdf' ? 'Download PDF' : 'Download'}</span>
            </button>
          </div>

          {!loading && !hasDoc && (
            <p className="esc-enter mt-3.5 text-xs font-medium tracking-[0.015em] text-[#DCE6F0]/80">
              Official document is pending publication. Please check back shortly or contact our Bengaluru office.
            </p>
          )}

          <div className="esc-enter mt-8 flex items-center gap-3" aria-hidden="true">
            <span className="h-[1px] w-16 bg-gradient-to-r from-[#E6C873] to-transparent" />
            <span className="h-1.5 w-1.5 rounded-full bg-[#E6C873] shadow-[0_0_12px_rgba(230,200,115,0.85)]" />
            <span className="h-[1px] w-8 bg-white/30" />
          </div>
        </div>
      </div>

      {/* Elegant bottom champagne-gold & blue-grey divider */}
      <div
        aria-hidden="true"
        className="esc-hero-divider pointer-events-none absolute inset-x-0 bottom-0 h-[2px]"
      />
    </section>
  );
}
