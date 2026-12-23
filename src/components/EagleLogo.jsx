import { siteContent } from '../data/siteContent';

/**
 * Brand logo using the user's uploaded golden eagle laurel crest
 * (cleanly cropped with transparent outer background for crisp display on deep navy).
 */
export function EagleLogoMark({ className = 'h-11 w-11' }) {
  return (
    <img
      src={siteContent.brand.logoSrc}
      alt={siteContent.brand.logoAlt}
      className={`object-contain select-none ${className}`}
      width="44"
      height="44"
    />
  );
}

export function EagleLogo({
  name = siteContent.brand.name,
  subtitle = siteContent.brand.wordmarkSubtitle,
  variant = 'light',
  className = '',
  showSubtitle = true,
}) {
  const textColor = variant === 'light' ? 'text-white' : 'text-navy-900';
  const subColor = variant === 'light' ? 'text-gold-400' : 'text-gold-600';

  return (
    <span className={`inline-flex items-center gap-3 ${className}`}>
      <EagleLogoMark className="h-11 w-11 shrink-0 transition-transform duration-300 group-hover:scale-105 sm:h-12 sm:w-12" />
      <span className="flex flex-col leading-none">
        <span
          className={`font-display text-lg font-bold tracking-tight sm:text-xl ${textColor}`}
        >
          {name}
        </span>
        {showSubtitle && subtitle && (
          <span
            className={`mt-0.5 text-[0.65rem] font-semibold uppercase tracking-[0.22em] ${subColor}`}
          >
            {subtitle}
          </span>
        )}
      </span>
    </span>
  );
}
