import { BadgeCheck, Globe, ImageOff, Mail, MapPin, Phone } from 'lucide-react';
import { EagleLogoMark } from './EagleLogo';
import { resolveVisitingCardDesign } from '../lib/visitingCardDesign';

const NAVY = '#101e35';
const NAVY_DEEP = '#0a1424';
const GOLD = '#d0ac51';

function initials(name = '') {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join('') || 'EG'
  );
}

function companyTitle(card, companyName) {
  return card?.display_company_name?.trim() || companyName || 'Eagle Groups';
}

function CardLogo({ card, title, className = 'h-[18cqi] w-[18cqi]' }) {
  if (card?.logo_url) {
    return (
      <span
        className={`flex shrink-0 items-center justify-center overflow-hidden rounded-[18%] bg-white p-[1.2cqi] shadow-md ring-1 ring-navy-900/10 ${className}`}
      >
        <img src={card.logo_url} alt={`${title} logo`} className="h-full w-full object-contain" draggable="false" />
      </span>
    );
  }
  return <EagleLogoMark className={`${className} shrink-0 drop-shadow-md`} />;
}

function CurveAccents({ side }) {
  const isFront = side === 'front';
  return (
    <svg
      className="pointer-events-none absolute inset-0 h-full w-full"
      viewBox="0 0 700 400"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {isFront ? (
        <>
          <path d="M0 0 H250 C190 58 118 92 0 118 Z" fill={NAVY} />
          <path d="M0 118 C118 92 190 58 250 0 H292 C224 82 132 126 0 156 Z" fill={GOLD} />
          <path d="M700 400 H452 C516 342 590 306 700 282 Z" fill={NAVY_DEEP} />
          <path d="M700 282 C590 306 516 342 452 400 H410 C480 318 574 274 700 244 Z" fill={GOLD} />
          <circle cx="646" cy="54" r="34" fill="none" stroke={GOLD} strokeWidth="5" opacity="0.55" />
          <circle cx="54" cy="346" r="28" fill="none" stroke={NAVY} strokeWidth="5" opacity="0.22" />
        </>
      ) : (
        <>
          <path d="M700 0 H470 C532 50 604 82 700 104 Z" fill={NAVY} />
          <path d="M700 104 C604 82 532 50 470 0 H430 C496 74 586 114 700 140 Z" fill={GOLD} />
          <path d="M0 400 H238 C176 348 104 316 0 294 Z" fill={NAVY_DEEP} />
          <path d="M0 294 C104 316 176 348 238 400 H278 C210 326 118 288 0 260 Z" fill={GOLD} />
          <circle cx="54" cy="52" r="30" fill="none" stroke={GOLD} strokeWidth="5" opacity="0.5" />
        </>
      )}
    </svg>
  );
}

function GeneratedFront({ card, companyName }) {
  const design = resolveVisitingCardDesign(card);
  const title = companyTitle(card, companyName);
  const slogan = card?.card_title?.trim();
  const titleSize =
    title.length > 34
      ? 'text-[clamp(0.9rem,5.2cqi,1.7rem)]'
      : title.length > 24
        ? 'text-[clamp(1rem,6cqi,2rem)]'
        : 'text-[clamp(1.15rem,7cqi,2.35rem)]';

  return (
    <div
      className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-white px-[12cqi] py-[8cqi] text-center text-navy-900"
      style={{ fontFamily: design.font.family }}
      data-card-side="front"
    >
      <CurveAccents side="front" />
      <div className="relative z-10 flex flex-col items-center">
        {design.show_logo && <CardLogo card={card} title={title} />}
        <h3 className={`mt-[3.2cqi] max-w-full font-extrabold leading-tight tracking-tight ${titleSize}`}>
          {title}
        </h3>
        <span className="mt-[2.6cqi] h-[0.7cqi] w-[18cqi] rounded-full bg-gold-500" aria-hidden="true" />
        {slogan && (
          <p className="mt-[2.6cqi] max-w-[92%] text-[clamp(0.48rem,2.1cqi,0.72rem)] font-bold uppercase leading-relaxed tracking-[0.14em] text-gold-700">
            {slogan}
          </p>
        )}
      </div>
    </div>
  );
}

function ContactLine({ icon: Icon, children }) {
  if (!children) return null;
  return (
    <p className="flex min-w-0 items-start gap-[1.8cqi] text-[clamp(0.5rem,2.3cqi,0.78rem)] font-medium leading-snug text-slate-700">
      <span className="mt-[0.1cqi] flex h-[4.1cqi] w-[4.1cqi] shrink-0 items-center justify-center rounded-full bg-navy-900 text-gold-400">
        <Icon className="h-[2.7cqi] w-[2.7cqi]" aria-hidden="true" />
      </span>
      <span className="min-w-0 break-words pt-[0.55cqi]">{children}</span>
    </p>
  );
}

function GeneratedBack({ card, companyName }) {
  const design = resolveVisitingCardDesign(card);
  const title = companyTitle(card, companyName);
  const name = card?.manager_name?.trim() || 'Employee Name';
  const designation = card?.designation?.trim() || 'Designation';
  const department = card?.department?.trim();
  const employeeId = card?.employee_id?.trim();
  const showPhoto = design.show_photo && card?.photo_url;

  return (
    <div
      className="relative flex h-full w-full flex-col overflow-hidden bg-white px-[7cqi] py-[4.4cqi] text-navy-900"
      style={{ fontFamily: design.font.family }}
      data-card-side="back"
    >
      <CurveAccents side="back" />
      <div className="relative z-10 flex items-start justify-between gap-[4cqi] pr-[18cqi]">
        <div className="flex min-w-0 items-center gap-[2.2cqi]">
          {design.show_logo && <CardLogo card={card} title={title} className="h-[10cqi] w-[10cqi]" />}
          <div className="min-w-0">
            <p className="truncate text-[clamp(0.62rem,3.2cqi,1.05rem)] font-extrabold leading-tight">
              {title}
            </p>
            {card?.card_title?.trim() && (
              <p className="mt-[0.5cqi] truncate text-[clamp(0.42rem,2cqi,0.66rem)] font-bold uppercase tracking-[0.16em] text-gold-700">
                {card.card_title.trim()}
              </p>
            )}
          </div>
        </div>
        {showPhoto && (
          <img
            src={card.photo_url}
            alt={name}
            className="h-[17cqi] w-[14cqi] shrink-0 rounded-[14%] border-[0.55cqi] border-gold-500 object-cover shadow-lg"
            draggable="false"
          />
        )}
      </div>

      <div className="relative z-10 mt-[2.2cqi] max-w-[88%]">
        <h3 className="text-[clamp(0.95rem,5.7cqi,1.9rem)] font-extrabold leading-[1.05] tracking-tight">
          {name}
        </h3>
        <p className="mt-[1.2cqi] text-[clamp(0.55rem,2.8cqi,0.9rem)] font-bold uppercase tracking-[0.16em] text-gold-700">
          {designation}
          {department ? ` · ${department}` : ''}
        </p>
        {employeeId && (
          <p className="mt-[1.4cqi] inline-flex items-center gap-[1.2cqi] rounded-full border border-gold-500/60 bg-gold-500/10 px-[2.4cqi] py-[0.9cqi] text-[clamp(0.46rem,2.1cqi,0.68rem)] font-bold uppercase tracking-[0.12em] text-navy-900">
            <BadgeCheck className="h-[3cqi] w-[3cqi] text-gold-700" aria-hidden="true" />
            Employee ID · {employeeId}
          </p>
        )}
      </div>

      <div className="relative z-10 mt-auto grid max-w-[94%] gap-[1.05cqi] pb-[1.2cqi] pl-[4.5cqi]">
        <ContactLine icon={Phone}>{card?.phone}</ContactLine>
        <ContactLine icon={Mail}>{card?.email}</ContactLine>
        <ContactLine icon={Globe}>{card?.website}</ContactLine>
        <ContactLine icon={MapPin}>{card?.address}</ContactLine>
      </div>
    </div>
  );
}

function PlaceholderFace({ side }) {
  const label = side === 'front' ? 'Front' : 'Back';
  return (
    <div
      className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-white px-[10cqi] text-center text-navy-900"
      data-card-side={side}
      data-card-placeholder="true"
    >
      <CurveAccents side={side} />
      <div className="relative z-10 flex flex-col items-center">
        <span className="flex h-[14cqi] w-[14cqi] items-center justify-center rounded-full bg-navy-900 text-gold-400">
          <ImageOff className="h-[7cqi] w-[7cqi]" aria-hidden="true" />
        </span>
        <p className="mt-[3cqi] text-[clamp(0.85rem,4.6cqi,1.5rem)] font-extrabold">
          {label} side not uploaded
        </p>
        <p className="mt-[1.4cqi] max-w-[80%] text-[clamp(0.52rem,2.5cqi,0.82rem)] font-medium leading-relaxed text-slate-600">
          This placeholder is shown instead of repeating the other side.
        </p>
      </div>
    </div>
  );
}

export function VisitingCardFace({ card, companyName = 'Eagle Groups', side = 'front', className = '' }) {
  const hasFrontUpload = Boolean(card?.front_image_url);
  const hasBackUpload = Boolean(card?.back_image_url);
  const hasAnyUpload = hasFrontUpload || hasBackUpload;
  const uploadedUrl = side === 'front' ? card?.front_image_url : card?.back_image_url;

  return (
    <div
      className={`visiting-card-scene relative aspect-[1.75/1] w-full overflow-hidden rounded-[1.35rem] bg-white shadow-[0_28px_55px_-18px_rgba(10,20,36,0.62)] ring-1 ring-navy-900/10 ${className}`}
    >
      {uploadedUrl ? (
        <img
          src={uploadedUrl}
          alt={`${card?.manager_name || 'Employee'} visiting card ${side}`}
          className="h-full w-full object-cover"
          draggable="false"
          data-card-side={side}
        />
      ) : hasAnyUpload ? (
        <PlaceholderFace side={side} />
      ) : side === 'front' ? (
        <GeneratedFront card={card} companyName={companyName} />
      ) : (
        <GeneratedBack card={card} companyName={companyName} />
      )}
    </div>
  );
}

export function VisitingCardPair({ card, companyName = 'Eagle Groups', className = '' }) {
  return (
    <div className={className || 'grid grid-cols-1 gap-6 md:grid-cols-2'}>
      {['front', 'back'].map((side) => (
        <figure key={side} className="min-w-0">
          <VisitingCardFace card={card} companyName={companyName} side={side} />
          <figcaption className="mt-3 text-center text-xs font-bold uppercase tracking-[0.22em] text-gold-400">
            {side === 'front' ? 'Front' : 'Back'}
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

// Backwards-compatible export for admin thumbnails. It now renders the
// correct single face instead of a flip container that could show both
// generated designs as near-identical panels.
export function VisitingCard3D({ card, companyName = 'Eagle Groups', flipped = false, className = '' }) {
  return (
    <VisitingCardFace
      card={card}
      companyName={companyName}
      side={flipped ? 'back' : 'front'}
      className={className}
    />
  );
}

export { initials as visitingCardInitials };
