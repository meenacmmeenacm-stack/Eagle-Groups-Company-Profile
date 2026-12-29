import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Box,
  CheckCircle2,
  Download,
  Eye,
  Loader2,
  Sparkles,
} from 'lucide-react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { formatDisplayDate, formatFileSize } from '../lib/uploadLimits';

gsap.registerPlugin(ScrollTrigger);

// Stylized continent dot clusters (normalized 0..1 coordinates) for a refined subtle global network map
const MAP_HUBS = [
  { x: 0.16, y: 0.34, label: 'NA' },
  { x: 0.24, y: 0.64, label: 'SA' },
  { x: 0.49, y: 0.28, label: 'EU' },
  { x: 0.56, y: 0.42, label: 'ME' },
  { x: 0.53, y: 0.61, label: 'AF' },
  { x: 0.69, y: 0.46, label: 'IN', primary: true }, // Bengaluru HQ anchor
  { x: 0.78, y: 0.35, label: 'EA' },
  { x: 0.84, y: 0.7, label: 'AU' },
];

const MAP_ARCS = [
  [5, 2],
  [5, 3],
  [5, 6],
  [5, 7],
  [5, 4],
  [2, 0],
  [0, 1],
  [2, 3],
  [3, 6],
];

function GlobalNetworkCanvas({ mouseRef, reducedMotion }) {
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

    // Seed delicate background landmass dot-grid using elliptical continent blobs
    const continents = [
      { cx: 0.19, cy: 0.32, rx: 0.11, ry: 0.13 }, // North America
      { cx: 0.25, cy: 0.64, rx: 0.055, ry: 0.14 }, // South America
      { cx: 0.5, cy: 0.28, rx: 0.085, ry: 0.08 }, // Europe
      { cx: 0.52, cy: 0.56, rx: 0.075, ry: 0.15 }, // Africa
      { cx: 0.72, cy: 0.36, rx: 0.16, ry: 0.14 }, // Asia / India
      { cx: 0.84, cy: 0.71, rx: 0.06, ry: 0.07 }, // Australia
    ];

    const step = isMobile ? 28 : 22;
    const mapDots = [];
    for (let px = step; px < width - step; px += step) {
      for (let py = step; py < height - step; py += step) {
        const nx = px / width;
        const ny = py / height;
        const inside = continents.some((c) => {
          const dx = (nx - c.cx) / c.rx;
          const dy = (ny - c.cy) / c.ry;
          return dx * dx + dy * dy <= 1.0 + 0.12 * Math.sin(nx * 24 + ny * 18);
        });
        if (inside) {
          mapDots.push({ nx, ny });
        }
      }
    }

    // Floating champagne-gold dust particles
    const particleCount = isMobile ? 16 : 32;
    const particles = Array.from({ length: particleCount }, (_, i) => ({
      x: ((i * 0.6180339) % 1) * width,
      y: ((i * 0.381966) % 1) * height,
      r: 0.9 + (i % 4) * 0.5,
      vy: 0.09 + (i % 5) * 0.045,
      phase: i * 0.85,
      alpha: 0.18 + (i % 4) * 0.09,
    }));

    const renderFrame = (timeSec) => {
      ctx.clearRect(0, 0, width, height);

      const mx = mouseRef.current?.x ?? 0;
      const my = mouseRef.current?.y ?? 0;
      const ox = mx * 6;
      const oy = my * 4;

      // 1. Soft ice-blue continental dot matrix
      ctx.fillStyle = 'rgba(206, 224, 244, 0.16)';
      for (const dot of mapDots) {
        ctx.beginPath();
        ctx.arc(dot.nx * width + ox * 0.4, dot.ny * height + oy * 0.4, 1.35, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. Curved global connection arcs + traveling golden signals
      ctx.lineWidth = 1;
      MAP_ARCS.forEach(([ai, bi], idx) => {
        const a = MAP_HUBS[ai];
        const b = MAP_HUBS[bi];
        const ax = a.x * width + ox;
        const ay = a.y * height + oy;
        const bx = b.x * width + ox;
        const by = b.y * height + oy;
        const midX = (ax + bx) / 2;
        const midY = (ay + by) / 2 - Math.hypot(bx - ax, by - ay) * 0.2;

        ctx.strokeStyle = 'rgba(232, 198, 112, 0.34)';
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.quadraticCurveTo(midX, midY, bx, by);
        ctx.stroke();

        if (!reducedMotion) {
          const t = (timeSec * (0.14 + (idx % 3) * 0.03) + idx * 0.23) % 1;
          const u = 1 - t;
          const sx = u * u * ax + 2 * u * t * midX + t * t * bx;
          const sy = u * u * ay + 2 * u * t * midY + t * t * by;
          const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, 7);
          sg.addColorStop(0, 'rgba(246, 226, 162, 0.96)');
          sg.addColorStop(1, 'rgba(216, 180, 90, 0)');
          ctx.fillStyle = sg;
          ctx.beginPath();
          ctx.arc(sx, sy, 7, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      // 3. Pulsing hub nodes
      MAP_HUBS.forEach((hub, idx) => {
        const hx = hub.x * width + ox;
        const hy = hub.y * height + oy;
        const pulse = reducedMotion ? 1 : 0.72 + 0.28 * Math.sin(timeSec * 2 + idx);
        const haloR = hub.primary ? 18 : 11;
        const g = ctx.createRadialGradient(hx, hy, 0, hx, hy, haloR);
        g.addColorStop(0, hub.primary ? `rgba(240, 206, 118, ${(0.68 * pulse).toFixed(3)})` : `rgba(216, 180, 90, ${(0.42 * pulse).toFixed(3)})`);
        g.addColorStop(1, 'rgba(216, 180, 90, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(hx, hy, haloR, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = hub.primary ? '#f3e2ae' : 'rgba(220, 236, 250, 0.78)';
        ctx.beginPath();
        ctx.arc(hx, hy, hub.primary ? 3.4 : 2.2, 0, Math.PI * 2);
        ctx.fill();
      });

      // 4. Floating soft champagne-gold particles
      for (const p of particles) {
        if (!reducedMotion) {
          p.y -= p.vy;
          if (p.y < -12) {
            p.y = height + 10;
            p.x = ((p.x / width + 0.21) % 1) * width;
          }
        }
        const glow = reducedMotion ? 1 : 0.55 + 0.45 * Math.sin(timeSec * 1.4 + p.phase);
        const pg = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 3.4);
        pg.addColorStop(0, `rgba(216, 180, 90, ${(p.alpha * glow * 1.4).toFixed(3)})`);
        pg.addColorStop(1, 'rgba(216, 180, 90, 0)');
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 3.4, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const tick = (now) => {
      if (!isVisible) return;
      renderFrame(now * 0.001);
      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        isVisible = entries.some((e) => e.isIntersecting);
        if (isVisible) {
          if (reducedMotion) renderFrame(0);
          else if (!rafId) rafId = window.requestAnimationFrame(tick);
        } else if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      },
      { threshold: 0.05 }
    );

    const onResize = () => {
      resize();
      if (reducedMotion) renderFrame(0);
    };

    observer.observe(canvas);
    window.addEventListener('resize', onResize);
    renderFrame(0);
    if (!reducedMotion) rafId = window.requestAnimationFrame(tick);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', onResize);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [mouseRef, reducedMotion]);

  return <canvas ref={canvasRef} aria-hidden="true" className="p3d-network-canvas" />;
}

export function CompanyProfile3DHero({
  displayTitle,
  downloadFilename,
  fileBytes,
  updatedAt,
  loading,
  htmlContent,
  downloading,
  downloadPct,
  statusMsg,
  onPreview,
  onDownload,
}) {
  const heroRef = useRef(null);
  const mouseTargetRef = useRef({ x: 0, y: 0 });
  const mouseCurrentRef = useRef({ x: 0, y: 0 });
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e) => setReducedMotion(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  // Mouse-responsive parallax
  useEffect(() => {
    const el = heroRef.current;
    if (!el || reducedMotion) return undefined;
    if (window.matchMedia('(pointer: coarse)').matches) return undefined;

    let rafId = 0;
    const loop = () => {
      const c = mouseCurrentRef.current;
      const t = mouseTargetRef.current;
      c.x += (t.x - c.x) * 0.055;
      c.y += (t.y - c.y) * 0.055;
      el.style.setProperty('--mx', c.x.toFixed(4));
      el.style.setProperty('--my', c.y.toFixed(4));
      rafId = window.requestAnimationFrame(loop);
    };

    const onMove = (e) => {
      const r = el.getBoundingClientRect();
      mouseTargetRef.current.x = Math.max(-1, Math.min(1, ((e.clientX - r.left) / Math.max(1, r.width)) * 2 - 1));
      mouseTargetRef.current.y = Math.max(-1, Math.min(1, ((e.clientY - r.top) / Math.max(1, r.height)) * 2 - 1));
    };

    const onLeave = () => {
      mouseTargetRef.current.x = 0;
      mouseTargetRef.current.y = 0;
    };

    el.addEventListener('pointermove', onMove, { passive: true });
    el.addEventListener('pointerleave', onLeave, { passive: true });
    rafId = window.requestAnimationFrame(loop);

    return () => {
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
      window.cancelAnimationFrame(rafId);
    };
  }, [reducedMotion]);

  // Smooth GSAP entrance & scroll-based reveal animations
  useEffect(() => {
    const el = heroRef.current;
    if (!el) return undefined;

    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.fromTo(
        '.p3d-enter',
        { y: 24, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.85,
          stagger: 0.09,
          ease: 'power3.out',
          clearProps: 'transform',
        }
      );

      gsap.fromTo(
        '.p3d-stage-enter',
        { y: 28, opacity: 0, scale: 0.94 },
        {
          y: 0,
          opacity: 1,
          scale: 1,
          duration: 1.05,
          delay: 0.12,
          ease: 'power3.out',
          clearProps: 'transform',
        }
      );

      gsap.to('.p3d-scroll-stage', {
        y: -24,
        ease: 'none',
        scrollTrigger: {
          trigger: el,
          start: 'top top',
          end: 'bottom top',
          scrub: 0.7,
        },
      });
    }, el);

    return () => mm.revert();
  }, []);

  return (
    <section
      ref={heroRef}
      className="p3d-scope pb-16 pt-28 sm:pb-20 sm:pt-32 lg:pb-24 lg:pt-36"
    >
      {/* Background atmospheric layers */}
      <div aria-hidden="true" className="p3d-ambient" />
      <div aria-hidden="true" className="p3d-grid" />
      <GlobalNetworkCanvas mouseRef={mouseCurrentRef} reducedMotion={reducedMotion} />
      <div aria-hidden="true" className="p3d-sheen" />

      <div className="relative z-10 mx-auto max-w-7xl px-6 antialiased lg:px-10">
        {/* Back to Website */}
        <div className="p3d-enter mb-8">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-1.5 text-xs font-semibold tracking-[0.02em] text-white shadow-sm backdrop-blur-md transition-all duration-300 hover:border-[#D8B45A] hover:bg-white/15 hover:text-[#F3E2AE]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Website
          </Link>
        </div>

        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-10">
          {/* Left Column: Copy & Primary Actions */}
          <div className="lg:col-span-6">
            <div className="p3d-enter mb-4 inline-flex items-center gap-2.5 rounded-full border border-[#D8B45A]/45 bg-[#D8B45A]/15 px-3.5 py-1.5 text-[0.68rem] font-bold uppercase tracking-[0.22em] text-[#F3E2AE] shadow-sm backdrop-blur-md">
              <Box className="h-3.5 w-3.5 text-[#E6C873]" aria-hidden="true" />
              Interactive 3D Presentation
            </div>

            <h1 className="p3d-enter font-display text-4xl font-extrabold leading-[1.06] tracking-[-0.025em] text-white drop-shadow-[0_2px_18px_rgba(4,10,20,0.38)] sm:text-5xl lg:text-[3.4rem]">
              Eagle Groups{' '}
              <span className="p3d-gold-text font-editorial italic font-semibold tracking-[0.005em]">
                3D Company
              </span>{' '}
              Profile
            </h1>

            <p className="p3d-enter mt-5 max-w-xl text-base leading-[1.7] text-[#E3ECF5] sm:text-[1.06rem]">
              Experience our complete interactive corporate profile in a glass-crafted 3D
              presentation — explore online or download the self-contained HTML file for offline
              viewing anytime.
            </p>

            {/* Primary CTA Buttons (exact preserved functionality) */}
            <div className="p3d-enter mt-8 flex flex-col gap-3.5 sm:flex-row sm:flex-wrap">
              <button
                type="button"
                disabled={loading || !htmlContent}
                onClick={onPreview}
                className="p3d-btn-primary inline-flex items-center justify-center gap-2.5 rounded-full px-8 py-3.5 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Eye className="h-4 w-4 text-[#0D1B2F]" aria-hidden="true" />
                Preview 3D Profile
              </button>

              <button
                type="button"
                disabled={loading || downloading || !htmlContent}
                onClick={onDownload}
                className="p3d-btn-gold inline-flex items-center justify-center gap-2.5 rounded-full px-8 py-3.5 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-60"
              >
                {downloading ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Download className="h-4 w-4" aria-hidden="true" />
                )}
                {downloading
                  ? `Downloading… ${downloadPct > 0 ? `${downloadPct}%` : ''}`
                  : 'Download 3D Profile'}
              </button>
            </div>

            {/* File metadata pill */}
            {!loading && fileBytes > 0 && (
              <div className="p3d-enter mt-5 inline-flex flex-wrap items-center gap-x-2.5 gap-y-1 rounded-2xl border border-white/15 bg-white/8 px-4 py-2 font-numeric text-xs text-[#DCE6F0] shadow-sm backdrop-blur-md">
                <Sparkles className="h-3.5 w-3.5 text-[#E6C873]" aria-hidden="true" />
                <span className="font-semibold text-white">{downloadFilename}</span>
                <span aria-hidden="true">·</span>
                <span>Self-contained HTML (Offline Ready)</span>
                <span aria-hidden="true">·</span>
                <span>{formatFileSize(fileBytes)}</span>
                {updatedAt && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>Updated {formatDisplayDate(updatedAt)}</span>
                  </>
                )}
              </div>
            )}

            {/* Download progress bar */}
            {downloading && (
              <div className="mt-4 max-w-md">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/15">
                  <div
                    className="h-full bg-gradient-to-r from-[#F3E2AE] to-[#D8B45A] transition-all duration-200"
                    style={{ width: `${Math.max(8, downloadPct)}%` }}
                  />
                </div>
              </div>
            )}

            {/* Download Success / Error Status */}
            {statusMsg && (
              <div
                role="status"
                aria-live="polite"
                className={`mt-5 flex max-w-xl items-start gap-2.5 rounded-2xl border px-4 py-3 text-sm font-medium shadow-sm backdrop-blur-md ${
                  statusMsg.type === 'success'
                    ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-100'
                    : 'border-red-400/40 bg-red-500/15 text-red-100'
                }`}
              >
                {statusMsg.type === 'success' ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" aria-hidden="true" />
                ) : (
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-300" aria-hidden="true" />
                )}
                <p>{statusMsg.text}</p>
              </div>
            )}
          </div>

          {/* Right Column: Floating 3D Brochure, Golden Orbit Rings, Floating Cards & Podium */}
          <div className="p3d-stage-enter p3d-scroll-stage lg:col-span-6">
            <div className="p3d-stage-wrap">
              {/* Soft champagne-gold light halo */}
              <div aria-hidden="true" className="p3d-stage-halo" />

              {/* Rotating golden orbit rings */}
              <div aria-hidden="true" className="p3d-orbit-system">
                <div className="p3d-orbit-ring p3d-orbit-ring--1">
                  <span className="p3d-orbit-dot" />
                </div>
                <div className="p3d-orbit-ring p3d-orbit-ring--2">
                  <span className="p3d-orbit-dot" />
                </div>
                <div className="p3d-orbit-ring p3d-orbit-ring--3" />
              </div>

              {/* Floating Architectural Image Cards */}
              <div
                aria-hidden="true"
                className="p3d-float-card p3d-float-card--1"
              >
                <img
                  src="/images/p3d-arch-facade.jpg"
                  alt=""
                  className="h-20 w-full rounded-[10px] object-cover sm:h-24"
                  loading="eager"
                />
                <p className="mt-1.5 px-1 text-[9px] font-bold uppercase tracking-[0.14em] text-[#162A42]">
                  Corporate Vision
                </p>
              </div>

              <div
                aria-hidden="true"
                className="p3d-float-card p3d-float-card--2"
              >
                <img
                  src="/images/p3d-arch-atrium.jpg"
                  alt=""
                  className="h-20 w-full rounded-[10px] object-cover sm:h-24"
                  loading="eager"
                />
                <p className="mt-1.5 px-1 text-[9px] font-bold uppercase tracking-[0.14em] text-[#162A42]">
                  Global Standards
                </p>
              </div>

              <div
                aria-hidden="true"
                className="p3d-float-card p3d-float-card--3"
              >
                <img
                  src="/images/escalation-hero-light.jpg"
                  alt=""
                  className="h-16 w-full rounded-[10px] object-cover"
                  loading="eager"
                />
                <p className="mt-1.5 px-1 text-[9px] font-bold uppercase tracking-[0.14em] text-[#9C7620]">
                  3 Group Divisions
                </p>
              </div>

              {/* Floating 3D Company Profile Brochure */}
              <div
                className="p3d-book-anchor cursor-pointer"
                role="button"
                tabIndex={0}
                aria-label="Preview 3D Company Profile"
                onClick={() => {
                  if (!loading && htmlContent) onPreview();
                }}
                onKeyDown={(e) => {
                  if ((e.key === 'Enter' || e.key === ' ') && !loading && htmlContent) {
                    e.preventDefault();
                    onPreview();
                  }
                }}
              >
                <div className="p3d-book">
                  {/* Front Hardcover */}
                  <div className="p3d-book-front flex flex-col items-center justify-between p-5 text-center">
                    <div className="w-full">
                      <div className="mx-auto mb-2.5 h-[1px] w-16 bg-gradient-to-r from-transparent via-[#D8B45A] to-transparent" />
                      <p className="text-[9px] font-bold uppercase tracking-[0.26em] text-[#E9CF87]">
                        Eagle Groups
                      </p>
                    </div>

                    <div className="relative flex flex-col items-center">
                      <div className="flex h-20 w-20 items-center justify-center rounded-full border border-[#D8B45A]/55 bg-white/95 p-2 shadow-[0_8px_24px_rgba(216,180,90,0.28)] sm:h-24 sm:w-24">
                        <img
                          src="/eagle-crest.png"
                          alt="Eagle Groups crest"
                          className="h-full w-full object-contain"
                        />
                      </div>
                      <h2 className="mt-4 font-display text-lg font-extrabold leading-tight tracking-tight text-white sm:text-xl">
                        {displayTitle.includes('—') ? 'Company Profile' : displayTitle}
                      </h2>
                      <p className="mt-1 font-editorial text-xs italic text-[#F3E2AE]">
                        Interactive 3D Edition
                      </p>
                    </div>

                    <div className="w-full border-t border-[#D8B45A]/30 pt-2.5">
                      <p className="text-[8px] font-semibold uppercase tracking-[0.22em] text-slate-300">
                        One Group · Multiple Solutions
                      </p>
                    </div>

                    <div aria-hidden="true" className="p3d-book-gloss" />
                  </div>

                  {/* Back Cover */}
                  <div aria-hidden="true" className="p3d-book-back" />

                  {/* Book Spine */}
                  <div aria-hidden="true" className="p3d-book-spine">
                    <span>Eagle Groups · 3D Profile</span>
                  </div>

                  {/* Layered Ivory Page Stack */}
                  <div aria-hidden="true" className="p3d-book-pages" />
                  <div aria-hidden="true" className="p3d-book-top" />
                </div>
              </div>

              {/* Premium 3D Podium Beneath the Brochure */}
              <div aria-hidden="true" className="p3d-podium">
                <div className="p3d-podium-light-beam" />
                <div className="p3d-podium-shadow" />
                <div className="p3d-podium-base" />
                <div className="p3d-podium-top" />
                <div className="p3d-podium-ring" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom champagne-gold divider */}
      <div
        aria-hidden="true"
        className="p3d-divider pointer-events-none absolute inset-x-0 bottom-0 h-[2px]"
      />
    </section>
  );
}
