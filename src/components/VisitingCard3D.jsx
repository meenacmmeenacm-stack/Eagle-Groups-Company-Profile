import { useCallback, useId, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { BadgeCheck, Globe, ImageOff, Mail, MapPin, Phone, RotateCcw } from 'lucide-react';
import { EagleLogoMark } from './EagleLogo';
import { resolveVisitingCardDesign } from '../lib/visitingCardDesign';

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

function isLightHex(hex = '#ffffff') {
  const clean = String(hex).replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 175;
}

function photoShapeClass(shape) {
  if (shape === 'circle') return 'rounded-full';
  if (shape === 'square') return 'rounded-none';
  return 'rounded-[14%]';
}

function textAlignClass(alignment) {
  if (alignment === 'center') return 'text-center items-center';
  if (alignment === 'right') return 'text-right items-end';
  return 'text-left items-start';
}

function justifyAlignClass(alignment) {
  if (alignment === 'center') return 'justify-center';
  if (alignment === 'right') return 'justify-end';
  return 'justify-start';
}

function CardLogo({ card, title, sizeClass = 'h-[15cqi] w-[15cqi]' }) {
  if (card?.logo_url) {
    return (
      <span
        className={`flex shrink-0 items-center justify-center overflow-hidden rounded-[18%] bg-white p-[1.1cqi] shadow-md ring-1 ring-black/10 ${sizeClass}`}
      >
        <img
          src={card.logo_url}
          alt={`${title} logo`}
          className="h-full w-full object-contain"
          draggable="false"
        />
      </span>
    );
  }
  return <EagleLogoMark className={`${sizeClass} shrink-0 drop-shadow-md`} />;
}

function CardPhoto({ card, name, shape, accentColor, sizeClass = 'h-[17cqi] w-[14cqi]' }) {
  return (
    <img
      src={card.photo_url}
      alt={name}
      className={`${sizeClass} ${photoShapeClass(shape)} shrink-0 border-[0.55cqi] object-cover shadow-lg`}
      style={{ borderColor: accentColor }}
      draggable="false"
    />
  );
}

function ContactLine({ icon: Icon, value, textColor, iconBg, iconColor, alignment }) {
  if (!value) return null;
  const text = String(value).trim();
  if (!text) return null;
  const isSingleLine = text.length <= 42;
  return (
    <p
      className={`flex min-w-0 items-center gap-[1.8cqi] text-[clamp(0.48rem,2.2cqi,0.75rem)] font-medium leading-tight ${justifyAlignClass(
        alignment
      )}`}
      style={{ color: textColor }}
    >
      <span
        className="flex h-[4cqi] w-[4cqi] shrink-0 items-center justify-center rounded-full"
        style={{ backgroundColor: iconBg, color: iconColor }}
      >
        <Icon className="h-[2.4cqi] w-[2.4cqi]" aria-hidden="true" />
      </span>
      <span className={`min-w-0 leading-tight ${isSingleLine ? 'whitespace-nowrap' : 'break-words'}`}>
        {text}
      </span>
    </p>
  );
}

function TemplateBackdrop({ templateId, side, primary, secondary, accent, angle, photoPosition }) {
  const isFront = side === 'front';
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const gradId = `vc-grad-${templateId}-${side}-${uid}`;

  if (templateId === 'clean-white') {
    return (
      <div className="pointer-events-none absolute inset-0 bg-white" aria-hidden="true">
        <div
          className="absolute inset-y-0 left-0 w-[2.2cqi]"
          style={{ background: `linear-gradient(180deg, ${primary}, ${accent})` }}
        />
        <div
          className="absolute right-[4cqi] top-[4cqi] h-[16cqi] w-[16cqi] rounded-full opacity-15"
          style={{ background: `linear-gradient(${angle}deg, ${primary}, ${secondary})` }}
        />
        <div
          className="absolute bottom-0 right-0 h-[1.4cqi] w-full"
          style={{ backgroundColor: accent }}
        />
      </div>
    );
  }

  if (templateId === 'royal-center') {
    return (
      <div
        className="pointer-events-none absolute inset-0"
        style={{ background: `linear-gradient(${angle}deg, ${primary}, ${secondary})` }}
        aria-hidden="true"
      >
        <div
          className="absolute inset-[2.6cqi] rounded-[0.9rem] border-[0.35cqi] opacity-80"
          style={{ borderColor: accent }}
        />
        <div
          className="absolute inset-[4cqi] rounded-[0.7rem] border-[0.18cqi] opacity-40"
          style={{ borderColor: accent }}
        />
      </div>
    );
  }

  if (templateId === 'gold-premium') {
    return (
      <div
        className="pointer-events-none absolute inset-0"
        style={{ background: `linear-gradient(${angle}deg, ${primary}, ${secondary})` }}
        aria-hidden="true"
      >
        <div
          className="absolute inset-[2.2cqi] rounded-[0.95rem] border-[0.45cqi]"
          style={{ borderColor: accent }}
        />
        <div
          className="absolute left-0 top-0 h-[10cqi] w-[10cqi] border-l-[1cqi] border-t-[1cqi] opacity-90"
          style={{ borderColor: accent }}
        />
        <div
          className="absolute bottom-0 right-0 h-[10cqi] w-[10cqi] border-b-[1cqi] border-r-[1cqi] opacity-90"
          style={{ borderColor: accent }}
        />
      </div>
    );
  }

  if (templateId === 'modern-band') {
    return (
      <div className="pointer-events-none absolute inset-0 bg-white" aria-hidden="true">
        <div
          className="absolute inset-x-0 top-0"
          style={{
            height: isFront ? '34%' : '26%',
            background: `linear-gradient(${angle}deg, ${primary}, ${secondary})`,
          }}
        />
        <div
          className="absolute inset-x-0"
          style={{
            top: isFront ? '34%' : '26%',
            height: '1.1cqi',
            backgroundColor: accent,
          }}
        />
        <div
          className="absolute inset-x-0 bottom-0 h-[1.4cqi]"
          style={{ background: `linear-gradient(90deg, ${primary}, ${accent})` }}
        />
      </div>
    );
  }

  if (templateId === 'photo-profile') {
    const panelSide = photoPosition === 'left' ? 'left-0' : 'right-0';
    return (
      <div className="pointer-events-none absolute inset-0 bg-white" aria-hidden="true">
        <div
          className={`absolute inset-y-0 ${panelSide} w-[34%]`}
          style={{ background: `linear-gradient(${angle}deg, ${primary}, ${secondary})` }}
        />
        <div
          className="absolute inset-y-0 w-[0.9cqi]"
          style={{
            [photoPosition === 'left' ? 'left' : 'right']: '34%',
            backgroundColor: accent,
          }}
        />
      </div>
    );
  }

  if (templateId === 'angled-gradient') {
    return (
      <svg
        className="pointer-events-none absolute inset-0 h-full w-full"
        viewBox="0 0 700 400"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={primary} />
            <stop offset="100%" stopColor={secondary} />
          </linearGradient>
        </defs>
        <rect width="700" height="400" fill="#ffffff" />
        {isFront ? (
          <>
            <polygon points="0,0 265,0 0,210" fill={`url(#${gradId})`} />
            <polygon points="0,210 265,0 302,0 0,242" fill={accent} />
            <polygon points="700,400 455,400 700,205" fill={primary} />
            <polygon points="455,400 422,400 700,178 700,205" fill={accent} />
          </>
        ) : (
          <>
            <polygon points="700,0 480,0 700,165" fill={`url(#${gradId})`} />
            <polygon points="480,0 448,0 700,190 700,165" fill={accent} />
            <rect x="0" y="378" width="700" height="22" fill={primary} />
            <rect x="0" y="368" width="700" height="10" fill={accent} />
          </>
        )}
      </svg>
    );
  }

  // Default: 'executive-navy' curved corporate layout using custom gradient colors
  return (
    <svg
      className="pointer-events-none absolute inset-0 h-full w-full"
      viewBox="0 0 700 400"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={primary} />
          <stop offset="100%" stopColor={secondary} />
        </linearGradient>
      </defs>
      <rect width="700" height="400" fill="#ffffff" />
      {isFront ? (
        <>
          <path d="M0 0 H250 C190 58 118 92 0 118 Z" fill={`url(#${gradId})`} />
          <path d="M0 118 C118 92 190 58 250 0 H292 C224 82 132 126 0 156 Z" fill={accent} />
          <path d="M700 400 H452 C516 342 590 306 700 282 Z" fill={primary} />
          <path d="M700 282 C590 306 516 342 452 400 H410 C480 318 574 274 700 244 Z" fill={accent} />
          <circle cx="646" cy="54" r="34" fill="none" stroke={accent} strokeWidth="5" opacity="0.55" />
          <circle cx="54" cy="346" r="28" fill="none" stroke={primary} strokeWidth="5" opacity="0.22" />
        </>
      ) : (
        <>
          <path d="M700 0 H470 C532 50 604 82 700 104 Z" fill={`url(#${gradId})`} />
          <path d="M700 104 C604 82 532 50 470 0 H430 C496 74 586 114 700 140 Z" fill={accent} />
          <path d="M0 400 H238 C176 348 104 316 0 294 Z" fill={primary} />
          <path d="M0 294 C104 316 176 348 238 400 H278 C210 326 118 288 0 260 Z" fill={accent} />
          <circle cx="54" cy="52" r="30" fill="none" stroke={accent} strokeWidth="5" opacity="0.5" />
        </>
      )}
    </svg>
  );
}

function GeneratedFront({ card, companyName }) {
  const design = resolveVisitingCardDesign(card);
  const title = companyTitle(card, companyName);
  const slogan = card?.card_title?.trim();
  const tpl = design.template_id || 'executive-navy';
  const darkSurface = tpl === 'royal-center' || tpl === 'gold-premium';
  const primaryText = darkSurface
    ? design.text_color
    : isLightHex(design.text_color)
      ? design.primary_color
      : design.text_color;
  const subText = darkSurface ? design.accent_color : design.primary_color;

  const titleSize =
    title.length > 34
      ? 'text-[clamp(0.85rem,5cqi,1.65rem)]'
      : title.length > 24
        ? 'text-[clamp(0.95rem,5.8cqi,1.95rem)]'
        : 'text-[clamp(1.1rem,6.8cqi,2.25rem)]';

  const align = tpl === 'royal-center' ? 'center' : design.alignment;
  const logoAlign = tpl === 'royal-center' ? 'center' : design.logo_position;

  return (
    <div
      className="relative flex h-full w-full flex-col justify-center overflow-hidden px-[9cqi] py-[7cqi]"
      style={{
        fontFamily: design.font.family,
        color: primaryText,
      }}
      data-card-side="front"
      data-card-template={tpl}
    >
      <TemplateBackdrop
        templateId={tpl}
        side="front"
        primary={design.primary_color}
        secondary={design.secondary_color}
        accent={design.accent_color}
        angle={design.gradient_angle}
        photoPosition={design.photo_position}
      />

      <div
        className={`relative z-10 flex w-full flex-col ${textAlignClass(align)} ${
          tpl === 'modern-band' ? 'mt-[8cqi]' : ''
        } ${tpl === 'photo-profile' ? (design.photo_position === 'left' ? 'pl-[32%]' : 'pr-[32%]') : ''}`}
      >
        {design.show_logo && (
          <div className={`mb-[2.8cqi] flex w-full ${justifyAlignClass(logoAlign)}`}>
            <CardLogo card={card} title={title} sizeClass="h-[16cqi] w-[16cqi]" />
          </div>
        )}

        <h3 className={`max-w-full font-extrabold leading-tight tracking-tight ${titleSize}`}>
          {title}
        </h3>

        <span
          className="mt-[2.4cqi] h-[0.75cqi] w-[18cqi] rounded-full"
          style={{ backgroundColor: design.accent_color }}
          aria-hidden="true"
        />

        {slogan && (
          <p
            className="mt-[2.4cqi] max-w-[92%] text-[clamp(0.46rem,2cqi,0.7rem)] font-bold uppercase leading-relaxed tracking-[0.14em]"
            style={{ color: subText }}
          >
            {slogan}
          </p>
        )}
      </div>
    </div>
  );
}

function GeneratedBack({ card, companyName }) {
  const design = resolveVisitingCardDesign(card);
  const title = companyTitle(card, companyName);
  const name = card?.manager_name?.trim() || 'Employee Name';
  const designation = card?.designation?.trim() || 'Designation';
  const department = card?.department?.trim();
  const employeeId = card?.employee_id?.trim();
  const tpl = design.template_id || 'executive-navy';
  const showPhoto = Boolean(design.show_photo && card?.photo_url);

  const darkSurface = tpl === 'royal-center' || tpl === 'gold-premium';
  const mainText = darkSurface
    ? design.text_color
    : isLightHex(design.text_color)
      ? design.primary_color
      : design.text_color;
  const mutedText = darkSurface ? 'rgba(241,245,249,0.9)' : '#334155';
  const accentText = darkSurface ? design.accent_color : '#80611b';
  const iconBg = darkSurface ? design.accent_color : design.primary_color;
  const iconColor = darkSurface ? design.primary_color : design.accent_color;
  const align = design.alignment;

  if (tpl === 'photo-profile') {
    const isLeft = design.photo_position === 'left';
    return (
      <div
        className={`relative flex h-full w-full overflow-hidden ${isLeft ? 'flex-row' : 'flex-row-reverse'}`}
        style={{ fontFamily: design.font.family, color: mainText }}
        data-card-side="back"
        data-card-template={tpl}
      >
        <TemplateBackdrop
          templateId={tpl}
          side="back"
          primary={design.primary_color}
          secondary={design.secondary_color}
          accent={design.accent_color}
          angle={design.gradient_angle}
          photoPosition={design.photo_position}
        />

        {/* Colored Photo Panel */}
        <div className="relative z-10 flex w-[34%] shrink-0 flex-col items-center justify-center gap-[2.4cqi] p-[3.2cqi] text-center text-white">
          {showPhoto ? (
            <CardPhoto
              card={card}
              name={name}
              shape={design.photo_shape}
              accentColor={design.accent_color}
              sizeClass="h-[22cqi] w-[20cqi]"
            />
          ) : (
            <span
              className={`flex h-[18cqi] w-[18cqi] items-center justify-center border-[0.5cqi] text-[clamp(0.9rem,4.5cqi,1.6rem)] font-extrabold ${photoShapeClass(
                design.photo_shape
              )}`}
              style={{ borderColor: design.accent_color, color: design.accent_color }}
            >
              {initials(name)}
            </span>
          )}
          {design.show_logo && <CardLogo card={card} title={title} sizeClass="h-[8cqi] w-[8cqi]" />}
        </div>

        {/* Details Panel */}
        <div className={`relative z-10 flex flex-1 flex-col justify-center px-[5.5cqi] py-[5cqi] ${textAlignClass(align)}`}>
          <h3 className="text-[clamp(0.9rem,5.2cqi,1.75rem)] font-extrabold leading-tight tracking-tight">
            {name}
          </h3>
          <p
            className="mt-[1cqi] text-[clamp(0.5rem,2.4cqi,0.8rem)] font-bold uppercase tracking-[0.14em]"
            style={{ color: accentText }}
          >
            {designation}
            {department ? ` · ${department}` : ''}
          </p>
          {employeeId && (
            <p className="mt-[1.2cqi] inline-flex items-center gap-[1cqi] text-[clamp(0.46rem,2cqi,0.68rem)] font-bold uppercase tracking-[0.1em] opacity-80">
              <BadgeCheck className="h-[2.8cqi] w-[2.8cqi]" style={{ color: design.accent_color }} />
              ID · {employeeId}
            </p>
          )}
          <div className="mt-[3cqi] grid w-full gap-[1.1cqi]">
            <ContactLine icon={Phone} value={card?.phone} textColor={mutedText} iconBg={iconBg} iconColor={iconColor} alignment={align} />
            <ContactLine icon={Mail} value={card?.email} textColor={mutedText} iconBg={iconBg} iconColor={iconColor} alignment={align} />
            <ContactLine icon={Globe} value={card?.website} textColor={mutedText} iconBg={iconBg} iconColor={iconColor} alignment={align} />
            <ContactLine icon={MapPin} value={card?.address} textColor={mutedText} iconBg={iconBg} iconColor={iconColor} alignment={align} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="relative flex h-full w-full flex-col overflow-hidden px-[6.5cqi] py-[4.6cqi]"
      style={{
        fontFamily: design.font.family,
        color: mainText,
      }}
      data-card-side="back"
      data-card-template={tpl}
    >
      <TemplateBackdrop
        templateId={tpl}
        side="back"
        primary={design.primary_color}
        secondary={design.secondary_color}
        accent={design.accent_color}
        angle={design.gradient_angle}
        photoPosition={design.photo_position}
      />

      {/* Top header row */}
      <div
        className={`relative z-10 flex w-full shrink-0 items-center justify-between gap-[3cqi] ${
          tpl === 'modern-band' ? 'text-white' : ''
        } ${design.logo_position === 'right' ? 'flex-row-reverse' : ''}`}
      >
        <div
          className={`flex min-w-0 items-center gap-[2.2cqi] ${
            design.logo_position === 'center' ? 'w-full flex-col gap-[0.8cqi] text-center' : ''
          }`}
        >
          {design.show_logo && <CardLogo card={card} title={title} sizeClass="h-[9.5cqi] w-[9.5cqi]" />}
          <div className={design.logo_position === 'center' ? 'w-full min-w-0' : 'min-w-0'}>
            <p
              className={`text-[clamp(0.6rem,3cqi,1rem)] font-extrabold leading-tight ${
                title.length <= 32 ? 'whitespace-nowrap' : 'truncate'
              }`}
            >
              {title}
            </p>
            {card?.card_title?.trim() && (
              <p
                className="mt-[0.4cqi] whitespace-nowrap text-[clamp(0.42rem,1.9cqi,0.65rem)] font-bold uppercase tracking-[0.14em]"
                style={{ color: tpl === 'modern-band' || darkSurface ? design.accent_color : '#80611b' }}
              >
                {card.card_title.trim()}
              </p>
            )}
          </div>
        </div>

        {showPhoto && (
          <CardPhoto
            card={card}
            name={name}
            shape={design.photo_shape}
            accentColor={design.accent_color}
          />
        )}
      </div>

      {/* Name & designation */}
      <div
        className={`relative z-10 flex w-full shrink-0 flex-col gap-[1.1cqi] ${
          tpl === 'modern-band' ? 'mt-[6cqi]' : 'mt-[2.8cqi]'
        } ${textAlignClass(align)}`}
      >
        <h3
          className={`w-full text-[clamp(0.95rem,5.4cqi,1.8rem)] font-extrabold leading-[1.12] tracking-tight ${
            name.length <= 28 ? 'whitespace-nowrap' : ''
          }`}
        >
          {name}
        </h3>
        <p
          className={`w-full text-[clamp(0.52rem,2.6cqi,0.85rem)] font-bold uppercase leading-tight tracking-[0.14em] ${
            `${designation}${department ? ` · ${department}` : ''}`.length <= 40
              ? 'whitespace-nowrap'
              : ''
          }`}
          style={{ color: accentText }}
        >
          {designation}
          {department ? ` · ${department}` : ''}
        </p>
        {employeeId && (
          <p
            className="mt-[0.3cqi] inline-flex shrink-0 items-center justify-center gap-[1.1cqi] whitespace-nowrap rounded-full border px-[2.2cqi] py-[0.75cqi] text-[clamp(0.45rem,2cqi,0.66rem)] font-bold uppercase leading-none tracking-[0.12em]"
            style={{
              borderColor: design.accent_color,
              backgroundColor: darkSurface ? 'rgba(255,255,255,0.08)' : 'rgba(208,172,81,0.12)',
              color: mainText,
            }}
          >
            <BadgeCheck className="h-[2.8cqi] w-[2.8cqi] shrink-0" style={{ color: design.accent_color }} aria-hidden="true" />
            <span className="whitespace-nowrap">Employee ID · {employeeId}</span>
          </p>
        )}
      </div>

      {/* Contact lines */}
      <div className="relative z-10 mt-auto grid w-full shrink-0 gap-[1cqi] pb-[1.2cqi]">
        <ContactLine icon={Phone} value={card?.phone} textColor={mutedText} iconBg={iconBg} iconColor={iconColor} alignment={align} />
        <ContactLine icon={Mail} value={card?.email} textColor={mutedText} iconBg={iconBg} iconColor={iconColor} alignment={align} />
        <ContactLine icon={Globe} value={card?.website} textColor={mutedText} iconBg={iconBg} iconColor={iconColor} alignment={align} />
        <ContactLine icon={MapPin} value={card?.address} textColor={mutedText} iconBg={iconBg} iconColor={iconColor} alignment={align} />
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
      <TemplateBackdrop
        templateId="executive-navy"
        side={side}
        primary="#101e35"
        secondary="#263d63"
        accent="#d0ac51"
        angle={135}
        photoPosition="right"
      />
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

export function VisitingCardPair({ card, companyName = 'Eagle Groups', className = '', defaultMode = '3d-flip' }) {
  const [isFlipped, setIsFlipped] = useState(false);
  const [viewMode, setViewMode] = useState(defaultMode); // '3d-flip' | 'split'
  const shouldReduceMotion = useReducedMotion();

  const toggleFlip = useCallback(() => {
    setIsFlipped((prev) => !prev);
  }, []);

  const handleKeyDown = useCallback(
    (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        toggleFlip();
      }
    },
    [toggleFlip]
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 px-1">
        <div className="inline-flex rounded-lg border border-white/15 bg-navy-950/60 p-1">
          <button
            type="button"
            onClick={() => setViewMode('3d-flip')}
            className={`rounded-md px-3 py-1.5 text-xs font-bold transition-colors ${
              viewMode === '3d-flip' ? 'bg-gold-500 text-navy-950' : 'text-slate-300 hover:text-white'
            }`}
          >
            3D Flip View
          </button>
          <button
            type="button"
            onClick={() => setViewMode('split')}
            className={`rounded-md px-3 py-1.5 text-xs font-bold transition-colors ${
              viewMode === 'split' ? 'bg-gold-500 text-navy-950' : 'text-slate-300 hover:text-white'
            }`}
          >
            Side by Side
          </button>
        </div>

        {viewMode === '3d-flip' && (
          <button
            type="button"
            onClick={toggleFlip}
            className="inline-flex items-center gap-1.5 rounded-full border border-gold-500/45 bg-gold-500/15 px-3.5 py-1.5 text-xs font-bold text-gold-300 transition-colors hover:bg-gold-500 hover:text-navy-950"
          >
            <RotateCcw
              className={`h-3.5 w-3.5 transition-transform duration-500 ${isFlipped ? '-rotate-180' : ''}`}
              aria-hidden="true"
            />
            Flip Card ({isFlipped ? 'Back' : 'Front'})
          </button>
        )}
      </div>

      {viewMode === 'split' ? (
        <div className={className || 'grid grid-cols-1 gap-6 md:grid-cols-2'}>
          {['front', 'back'].map((side) => (
            <figure key={side} className="min-w-0">
              <VisitingCardFace card={card} companyName={companyName} side={side} />
              <figcaption className="mt-3 text-center text-xs font-bold uppercase tracking-[0.22em] text-gold-400">
                {side === 'front' ? 'Front Side' : 'Back Side'}
              </figcaption>
            </figure>
          ))}
        </div>
      ) : (
        <div className="mx-auto w-full max-w-xl">
          <div
            role="button"
            tabIndex={0}
            aria-label={`Flip visiting card for ${card?.manager_name || companyName}. Currently showing ${isFlipped ? 'back' : 'front'} side.`}
            onClick={toggleFlip}
            onKeyDown={handleKeyDown}
            className="group relative aspect-[1.75/1] w-full cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 focus-visible:ring-offset-4 focus-visible:ring-offset-navy-950"
            style={{ perspective: '1200px' }}
          >
            <motion.div
              className="relative h-full w-full"
              animate={{ rotateY: isFlipped ? 180 : 0 }}
              whileHover={shouldReduceMotion ? undefined : { scale: 1.02 }}
              transition={
                shouldReduceMotion
                  ? { duration: 0.01 }
                  : { type: 'spring', stiffness: 170, damping: 22, mass: 0.9 }
              }
              style={{ transformStyle: 'preserve-3d' }}
            >
              {/* Front Face */}
              <div
                className="absolute inset-0 h-full w-full"
                style={{
                  backfaceVisibility: 'hidden',
                  WebkitBackfaceVisibility: 'hidden',
                  transform: 'rotateY(0deg)',
                }}
              >
                <VisitingCardFace card={card} companyName={companyName} side="front" className="h-full" />
              </div>

              {/* Back Face */}
              <div
                className="absolute inset-0 h-full w-full"
                style={{
                  backfaceVisibility: 'hidden',
                  WebkitBackfaceVisibility: 'hidden',
                  transform: 'rotateY(180deg)',
                }}
              >
                <VisitingCardFace card={card} companyName={companyName} side="back" className="h-full" />
              </div>
            </motion.div>
          </div>

          <p className="mt-3 text-center text-xs font-bold uppercase tracking-[0.22em] text-gold-400">
            {isFlipped ? 'Back Side — Click card to show Front' : 'Front Side — Click card to flip to Back'}
          </p>
        </div>
      )}
    </div>
  );
}

// Backwards-compatible single-face export for thumbnails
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
