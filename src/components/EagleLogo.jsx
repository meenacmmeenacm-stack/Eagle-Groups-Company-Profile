import { siteContent } from '../data/siteContent';

/**
 * Brand logo using the user's uploaded golden eagle laurel crest
 * (cleanly cropped with transparent outer background for crisp display on deep navy).
 */
export function EagleLogoMark({ className = 'h-14 w-14' }) {
  return (
    <img
      src={siteContent.brand.logoSrc}
      alt={siteContent.brand.logoAlt}
      className={`object-contain select-none ${className}`}
      width="64"
      height="64"
    />
  );
}

export function EagleLogo({
  name = siteContent.brand.name,
  subtitle = siteContent.brand.tagline,
  variant = 'light',
  className = '',
  showSubtitle = true,
}) {
  const textColor = variant === 'light' ? 'text-white' : 'text-navy-900';
  const subColor = variant === 'light' ? 'text-gold-400' : 'text-gold-700';

  return (
    <span className={`inline-flex items-center gap-2.5 sm:gap-3 ${className}`}>
      <EagleLogoMark className="h-12 w-12 shrink-0 transition-transform duration-300 group-hover:scale-105 sm:h-14 sm:w-14 2xl:h-16 2xl:w-16" />
      <span className="flex flex-col leading-tight whitespace-nowrap">
        <span
          className={`font-display text-lg font-extrabold tracking-tight sm:text-[1.32rem] 2xl:text-2xl ${textColor}`}
        >
          {name}
        </span>
        {showSubtitle && subtitle && (
          <span
            className={`mt-0.5 text-[0.56rem] font-semibold uppercase tracking-[0.12em] sm:text-[0.6rem] 2xl:text-[0.66rem] 2xl:tracking-[0.16em] ${subColor}`}
          >
            {subtitle}
          </span>
        )}
      </span>
    </span>
  );
}
