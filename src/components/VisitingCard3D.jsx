import { useRef, useState } from 'react';
import { Mail, MapPin, Phone, Rotate3D } from 'lucide-react';
import { EagleLogoMark } from './EagleLogo';

function GeneratedFace({ card, companyName, side }) {
  const isBack = side === 'back';
  const displayCompanyName = companyName || 'Eagle Vision Tech';
  const companyNameClass =
    displayCompanyName.length > 28
      ? 'text-[0.8rem] sm:text-base'
      : displayCompanyName.length > 20
        ? 'text-[0.92rem] sm:text-lg'
        : 'text-base sm:text-xl';
  return (
    <div
      className={`relative flex h-full w-full flex-col justify-between overflow-hidden p-4 text-white sm:p-6 ${
        isBack
          ? 'bg-[radial-gradient(circle_at_85%_15%,rgba(208,172,81,0.35),transparent_34%),linear-gradient(135deg,#0a1424,#162946_58%,#101e35)]'
          : 'bg-[radial-gradient(circle_at_90%_0%,rgba(208,172,81,0.28),transparent_36%),linear-gradient(135deg,#101e35,#0a1424_62%,#162946)]'
      }`}
    >
      <div className="pointer-events-none absolute -right-16 -top-20 h-48 w-48 rounded-full border border-gold-500/25" />
      <div className="pointer-events-none absolute -bottom-24 -left-16 h-56 w-56 rounded-full border border-white/10" />
      <div className="relative flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          <EagleLogoMark className="h-9 w-9 shrink-0 sm:h-11 sm:w-11" />
          <span
            className={`min-w-0 whitespace-nowrap font-display font-bold leading-tight tracking-tight text-white ${companyNameClass}`}
          >
            {displayCompanyName}
          </span>
        </div>
        <span className="max-w-[32%] shrink-0 truncate rounded-full border border-gold-500/50 bg-gold-500/10 px-2 py-1 text-[0.52rem] sm:px-2.5 sm:text-[0.58rem] font-bold uppercase tracking-[0.14em] text-gold-300">
          {isBack ? 'Connect' : card?.designation || 'Designation'}
        </span>
      </div>

      {isBack ? (
        <div className="relative space-y-2 text-xs text-slate-200 sm:text-sm">
          {card?.phone && (
            <p className="flex items-center gap-2">
              <Phone className="h-4 w-4 text-gold-400" /> {card.phone}
            </p>
          )}
          {card?.email && (
            <p className="flex items-center gap-2 break-all">
              <Mail className="h-4 w-4 shrink-0 text-gold-400" /> {card.email}
            </p>
          )}
          <p className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-gold-400" /> Bengaluru, Karnataka
          </p>
        </div>
      ) : (
        <div className="relative">
          <p className="font-display text-xl font-bold leading-tight sm:text-3xl">
            {card?.manager_name || 'Your Name'}
          </p>
          {card?.department && (
            <p className="mt-1 text-xs font-semibold uppercase tracking-[0.18em] text-gold-400 sm:text-sm">
              {card.department}
            </p>
          )}
          <div className="mt-4 h-0.5 w-16 bg-gold-500" />
        </div>
      )}
    </div>
  );
}

export function VisitingCard3D({
  card,
  companyName = 'Eagle Vision Tech',
  flipped = false,
  onFlip,
  interactive = true,
  className = '',
}) {
  const frameRef = useRef(null);
  const [tilt, setTilt] = useState({ x: 0, y: 0, glareX: 50, glareY: 50, active: false });

  const handlePointerMove = (event) => {
    if (!interactive || event.pointerType === 'touch') return;
    const rect = frameRef.current?.getBoundingClientRect();
    if (!rect) return;
    const px = (event.clientX - rect.left) / rect.width;
    const py = (event.clientY - rect.top) / rect.height;
    setTilt({
      x: (0.5 - py) * 10,
      y: (px - 0.5) * 14,
      glareX: px * 100,
      glareY: py * 100,
      active: true,
    });
  };

  const resetTilt = () => setTilt({ x: 0, y: 0, glareX: 50, glareY: 50, active: false });
  const rotateY = (flipped ? 180 : 0) + (flipped ? -tilt.y : tilt.y);

  return (
    <div className={`visiting-card-scene ${className}`}>
      <div
        ref={frameRef}
        role={onFlip ? 'button' : undefined}
        tabIndex={onFlip ? 0 : undefined}
        aria-label={
          onFlip
            ? `${card?.manager_name || 'Manager'} visiting card. Activate to flip to the ${flipped ? 'front' : 'back'}.`
            : undefined
        }
        aria-pressed={onFlip ? flipped : undefined}
        onClick={onFlip}
        onKeyDown={(event) => {
          if (onFlip && (event.key === 'Enter' || event.key === ' ')) {
            event.preventDefault();
            onFlip();
          }
        }}
        onPointerMove={handlePointerMove}
        onPointerLeave={resetTilt}
        className={`group relative aspect-[1.75/1] w-full select-none rounded-[1.35rem] outline-none ${
          onFlip ? 'cursor-pointer focus-visible:ring-4 focus-visible:ring-gold-500/50' : ''
        }`}
      >
        <div
          className="visiting-card-inner absolute inset-0"
          style={{
            transform: `rotateX(${tilt.x}deg) rotateY(${rotateY}deg) scale(${tilt.active ? 1.018 : 1})`,
            transitionDuration: tilt.active ? '140ms' : '850ms',
          }}
        >
          <div className="visiting-card-face visiting-card-front shadow-[0_28px_55px_-18px_rgba(10,20,36,0.62)]">
            {card?.front_image_url ? (
              <img
                src={card.front_image_url}
                alt={`${card.manager_name || 'Manager'} visiting card front`}
                className="h-full w-full object-cover"
                draggable="false"
              />
            ) : (
              <GeneratedFace card={card} companyName={companyName} side="front" />
            )}
          </div>

          <div className="visiting-card-face visiting-card-back shadow-[0_28px_55px_-18px_rgba(10,20,36,0.62)]">
            {card?.back_image_url ? (
              <img
                src={card.back_image_url}
                alt={`${card.manager_name || 'Manager'} visiting card back`}
                className="h-full w-full object-cover"
                draggable="false"
              />
            ) : (
              <GeneratedFace card={card} companyName={companyName} side="back" />
            )}
          </div>

          <div
            className="pointer-events-none absolute inset-0 rounded-[1.35rem] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
            style={{
              background: `radial-gradient(circle at ${tilt.glareX}% ${tilt.glareY}%, rgba(255,255,255,0.34), rgba(255,255,255,0.08) 28%, transparent 55%)`,
              transform: 'translateZ(2px)',
            }}
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute inset-0 rounded-[1.35rem] ring-1 ring-inset ring-white/25"
            style={{ transform: 'translateZ(3px)' }}
            aria-hidden="true"
          />
        </div>

        {onFlip && (
          <span className="pointer-events-none absolute bottom-3 right-3 z-10 inline-flex items-center gap-1.5 rounded-full bg-navy-950/80 px-3 py-1.5 text-[0.65rem] font-bold uppercase tracking-[0.12em] text-gold-300 opacity-0 shadow-lg backdrop-blur transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100">
            <Rotate3D className="h-3.5 w-3.5" /> Flip card
          </span>
        )}
      </div>
      <div className="mx-auto mt-5 h-4 w-3/4 rounded-[50%] bg-navy-950/25 blur-xl" aria-hidden="true" />
    </div>
  );
}
