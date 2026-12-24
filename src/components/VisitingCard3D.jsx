import { useRef, useState } from 'react';
import { BadgeCheck, Globe, Mail, MapPin, Phone, Rotate3D } from 'lucide-react';
import { EagleLogoMark } from './EagleLogo';
import { resolveVisitingCardDesign } from '../lib/visitingCardDesign';

function initials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || 'EG';
}

function LogoBlock({ card, design, companyName, compact = false }) {
  if (!design.show_logo && !card?.display_company_name && !card?.card_title) return null;
  const title = card?.display_company_name?.trim() || companyName || 'Eagle Vision Tech';
  const justify =
    design.logo_position === 'center'
      ? 'justify-center text-center'
      : design.logo_position === 'right'
        ? 'justify-end text-right'
        : 'justify-start text-left';
  const titleSize =
    title.length > 32
      ? 'text-[clamp(0.62rem,3cqi,0.95rem)]'
      : title.length > 22
        ? 'text-[clamp(0.7rem,3.7cqi,1.1rem)]'
        : 'text-[clamp(0.8rem,4.4cqi,1.3rem)]';

  return (
    <div className={`relative z-10 flex min-w-0 items-center gap-[2.2cqi] ${justify}`}>
      {design.show_logo &&
        (card?.logo_url ? (
          <span
            className={`flex shrink-0 items-center justify-center overflow-hidden rounded-[18%] bg-white/95 p-[1cqi] shadow-md ring-1 ring-black/10 ${
              compact ? 'h-[10cqi] w-[10cqi]' : 'h-[12cqi] w-[12cqi]'
            }`}
          >
            <img
              src={card.logo_url}
              alt={`${title} logo`}
              className="h-full w-full object-contain"
              draggable="false"
            />
          </span>
        ) : (
          <EagleLogoMark
            className={`${compact ? 'h-[10cqi] w-[10cqi]' : 'h-[12cqi] w-[12cqi]'} shrink-0 drop-shadow-md`}
          />
        ))}
      <span className="min-w-0">
        <span className={`block whitespace-nowrap font-extrabold leading-tight tracking-tight ${titleSize}`}>
          {title}
        </span>
        {card?.card_title?.trim() && (
          <span
            className="mt-[0.7cqi] block truncate text-[clamp(0.48rem,2.2cqi,0.72rem)] font-semibold uppercase tracking-[0.16em]"
            style={{ color: design.accent_color }}
          >
            {card.card_title.trim()}
          </span>
        )}
      </span>
    </div>
  );
}

function PhotoBlock({ card, design, large = false }) {
  if (!design.show_photo) return null;
  const shapeClass =
    design.photo_shape === 'circle'
      ? 'rounded-full'
      : design.photo_shape === 'square'
        ? 'rounded-[8%]'
        : 'rounded-[18%]';
  const sizeClass = large ? 'h-[30cqi] w-[24cqi]' : 'h-[24cqi] w-[20cqi]';

  if (card?.photo_url) {
    return (
      <img
        src={card.photo_url}
        alt={card.manager_name || 'Employee'}
        className={`${sizeClass} ${shapeClass} shrink-0 object-cover shadow-xl`}
        style={{ border: `0.55cqi solid ${design.accent_color}` }}
        draggable="false"
      />
    );
  }

  if (design.template.layout !== 'photo') return null;
  return (
    <div
      className={`${sizeClass} ${shapeClass} flex shrink-0 items-center justify-center font-extrabold shadow-xl`}
      style={{
        background: `linear-gradient(${design.gradient_angle}deg, ${design.accent_color}, ${design.secondary_color})`,
        color: design.text_color,
        border: `0.55cqi solid ${design.accent_color}`,
        fontSize: 'clamp(1.2rem,8cqi,2.6rem)',
      }}
      aria-hidden="true"
    >
      {initials(card?.manager_name)}
    </div>
  );
}

function ContactLine({ icon: Icon, children, design }) {
  if (!children) return null;
  return (
    <p className="flex min-w-0 items-start gap-[1.6cqi] text-[clamp(0.52rem,2.45cqi,0.8rem)] font-medium leading-snug opacity-95">
      <Icon
        className="mt-[0.2cqi] h-[3.4cqi] w-[3.4cqi] shrink-0"
        style={{ color: design.accent_color }}
      />
      <span className="min-w-0 break-words">{children}</span>
    </p>
  );
}

function GeneratedFace({ card, companyName, side }) {
  const design = resolveVisitingCardDesign(card);
  const isBack = side === 'back';
  const layout = design.template.layout;
  const alignment = layout === 'center' ? 'center' : design.alignment;
  const alignClass =
    alignment === 'center' ? 'items-center text-center' : alignment === 'right' ? 'items-end text-right' : 'items-start text-left';
  const photoFirst = design.photo_position === 'left';
  const name = card?.manager_name?.trim() || 'Your Name';
  const designation = card?.designation?.trim() || 'Designation';
  const department = card?.department?.trim();
  const employeeId = card?.employee_id?.trim();

  return (
    <div
      className="relative flex h-full w-full flex-col overflow-hidden p-[5.2cqi]"
      style={{
        background: `radial-gradient(circle at 88% 8%, ${design.accent_color}42, transparent 34%), linear-gradient(${design.gradient_angle}deg, ${design.primary_color} 0%, ${design.secondary_color} 100%)`,
        color: design.text_color,
        fontFamily: design.font.family,
      }}
    >
      {layout === 'band' && (
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-[4.2cqi]"
          style={{ background: `linear-gradient(90deg, ${design.accent_color}, transparent)` }}
          aria-hidden="true"
        />
      )}
      {layout === 'light' && (
        <div
          className="pointer-events-none absolute inset-y-0 left-0 w-[2.2cqi]"
          style={{ backgroundColor: design.accent_color }}
          aria-hidden="true"
        />
      )}
      {layout === 'split' && (
        <div
          className="pointer-events-none absolute -right-[16cqi] -top-[22cqi] h-[58cqi] w-[58cqi] rotate-12 rounded-[22%] opacity-20"
          style={{ backgroundColor: design.accent_color }}
          aria-hidden="true"
        />
      )}
      {layout === 'framed' && (
        <div
          className="pointer-events-none absolute inset-[2.4cqi] rounded-[4.5cqi] border opacity-80"
          style={{ borderColor: design.accent_color }}
          aria-hidden="true"
        />
      )}
      <div
        className="pointer-events-none absolute -bottom-[24cqi] -left-[18cqi] h-[52cqi] w-[52cqi] rounded-full border opacity-25"
        style={{ borderColor: design.accent_color }}
        aria-hidden="true"
      />

      <LogoBlock card={card} design={design} companyName={companyName} compact={isBack} />

      {isBack ? (
        <div className={`relative z-10 mt-[4cqi] flex min-h-0 flex-1 flex-col justify-between gap-[3cqi] ${alignClass}`}>
          <div>
            <p className="text-[clamp(0.85rem,5cqi,1.55rem)] font-extrabold leading-tight">{name}</p>
            <p
              className="mt-[1cqi] text-[clamp(0.52rem,2.5cqi,0.78rem)] font-bold uppercase tracking-[0.16em]"
              style={{ color: design.accent_color }}
            >
              {designation}
              {department ? ` · ${department}` : ''}
              {employeeId ? ` · ID ${employeeId}` : ''}
            </p>
          </div>
          <div className={`grid w-full gap-[1.7cqi] ${alignment === 'center' ? 'justify-items-center' : ''}`}>
            <ContactLine icon={Phone} design={design}>{card?.phone}</ContactLine>
            <ContactLine icon={Mail} design={design}>{card?.email}</ContactLine>
            <ContactLine icon={Globe} design={design}>{card?.website}</ContactLine>
            <ContactLine icon={MapPin} design={design}>{card?.address || 'Bengaluru, Karnataka'}</ContactLine>
          </div>
        </div>
      ) : (
        <>
          <div
            className={`relative z-10 mt-[3.5cqi] flex min-h-0 flex-1 items-center gap-[4cqi] ${
              layout === 'center' ? 'flex-col justify-center' : photoFirst ? 'flex-row' : 'flex-row-reverse'
            }`}
          >
            <PhotoBlock card={card} design={design} large={layout === 'photo'} />
            <div className={`flex min-w-0 flex-1 flex-col ${alignClass}`}>
              <p className="max-w-full text-[clamp(1rem,6.2cqi,2rem)] font-extrabold leading-[1.05] tracking-tight">
                {name}
              </p>
              <p
                className="mt-[1.5cqi] text-[clamp(0.55rem,2.7cqi,0.86rem)] font-bold uppercase leading-snug tracking-[0.16em]"
                style={{ color: design.accent_color }}
              >
                {designation}
                {department ? ` · ${department}` : ''}
              </p>
              {employeeId && (
                <span
                  className="mt-[2.4cqi] inline-flex items-center gap-[1.2cqi] rounded-full border px-[2.4cqi] py-[1cqi] text-[clamp(0.48rem,2.2cqi,0.7rem)] font-bold uppercase tracking-[0.12em]"
                  style={{ borderColor: `${design.accent_color}99`, color: design.text_color }}
                >
                  <BadgeCheck className="h-[3cqi] w-[3cqi]" style={{ color: design.accent_color }} />
                  Employee ID · {employeeId}
                </span>
              )}
              <span
                className="mt-[3cqi] h-[0.65cqi] w-[16cqi] rounded-full"
                style={{ backgroundColor: design.accent_color }}
                aria-hidden="true"
              />
            </div>
          </div>

          {(card?.phone || card?.email || card?.website || card?.address) && (
            <div
              className={`relative z-10 mt-[2.5cqi] flex flex-wrap gap-x-[4cqi] gap-y-[1.2cqi] border-t pt-[2.4cqi] text-[clamp(0.48rem,2.25cqi,0.72rem)] font-medium leading-snug ${
                alignment === 'center' ? 'justify-center text-center' : alignment === 'right' ? 'justify-end text-right' : 'justify-start text-left'
              }`}
              style={{ borderColor: `${design.accent_color}55` }}
            >
              {card?.phone && <span>{card.phone}</span>}
              {card?.email && <span className="break-all">{card.email}</span>}
              {card?.website && <span>{card.website}</span>}
              {card?.address && <span className="max-w-full truncate">{card.address}</span>}
            </div>
          )}
        </>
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
