import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ChevronDown, LayoutDashboard, Menu, X } from 'lucide-react';
import { siteContent } from '../data/siteContent';
import { EagleLogo } from './EagleLogo';

export function Navbar() {
  const { pathname, hash } = useLocation();
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [companiesMenuOpen, setCompaniesMenuOpen] = useState(false);
  const [resourcesMenuOpen, setResourcesMenuOpen] = useState(false);
  const dropdownRef = useRef(null);
  const resourcesDropdownRef = useRef(null);
  const shouldReduceMotion = useReducedMotion();

  const isHome = pathname === '/';

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 24);
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setCompaniesMenuOpen(false);
    setResourcesMenuOpen(false);
  }, [pathname, hash]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setCompaniesMenuOpen(false);
      }
      if (resourcesDropdownRef.current && !resourcesDropdownRef.current.contains(event.target)) {
        setResourcesMenuOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setMobileOpen(false);
        setCompaniesMenuOpen(false);
        setResourcesMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  const navLinkClass = (active) =>
    `relative whitespace-nowrap py-2 text-sm font-medium transition-colors duration-200 ${
      active ? 'text-gold-400' : 'text-slate-100 hover:text-gold-300'
    }`;

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
        isScrolled || mobileOpen
          ? 'border-b border-white/10 bg-navy-900/98 shadow-lg shadow-navy-950/25 backdrop-blur-md'
          : 'border-b border-white/10 bg-navy-900/80 backdrop-blur-sm'
      }`}
    >
      <nav
        aria-label="Primary navigation"
        className="mx-auto flex h-20 w-full max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 xl:px-10"
      >
        <Link
          to="/"
          aria-label={siteContent.brand.logoAriaLabel}
          className="group shrink-0 rounded-md py-1 focus-visible:outline-offset-4"
        >
          <EagleLogo name={siteContent.brand.name} subtitle="" variant="light" />
        </Link>

        {/* Desktop Links */}
        <div className="hidden shrink-0 items-center xl:flex">
          <ul className="flex items-center gap-4 2xl:gap-6">
            <li>
              <Link to="/" className={navLinkClass(isHome && (!hash || hash === '#home'))}>
                Home
              </Link>
            </li>
            <li>
              <Link to="/about" className={navLinkClass(pathname === '/about')}>
                About Us
              </Link>
            </li>

            {/* Our Companies Dropdown + Anchor */}
            <li
              ref={dropdownRef}
              className="relative"
              onMouseEnter={() => setCompaniesMenuOpen(true)}
              onMouseLeave={() => setCompaniesMenuOpen(false)}
            >
              <Link
                to="/#companies"
                onClick={() => setCompaniesMenuOpen(false)}
                className={`${navLinkClass(isHome && hash === '#companies')} inline-flex items-center gap-1`}
              >
                <span>Our Companies</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-200 ${
                    companiesMenuOpen ? 'rotate-180 text-gold-400' : ''
                  }`}
                  aria-hidden="true"
                />
              </Link>

              <AnimatePresence>
                {companiesMenuOpen && (
                  <motion.div
                    role="menu"
                    initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
                    transition={{ duration: shouldReduceMotion ? 0 : 0.18 }}
                    className="absolute left-0 top-full w-80 pt-3"
                  >
                    <div className="overflow-hidden rounded-xl border border-white/10 bg-navy-950/98 p-2 shadow-2xl">
                      {siteContent.companies.map((company) => {
                        const cls =
                          'block rounded-lg px-4 py-3 text-slate-200 transition-colors hover:bg-white/8 hover:text-white';
                        const body = (
                          <>
                            <p className="font-display text-sm font-semibold">{company.name}</p>
                            <p className="mt-0.5 text-xs text-slate-400">{company.heroTagline}</p>
                          </>
                        );
                        return company.externalUrl ? (
                          <a
                            key={company.slug}
                            href={company.externalUrl}
                            role="menuitem"
                            onClick={() => setCompaniesMenuOpen(false)}
                            className={cls}
                          >
                            {body}
                          </a>
                        ) : (
                          <Link
                            key={company.slug}
                            to={company.route}
                            role="menuitem"
                            onClick={() => setCompaniesMenuOpen(false)}
                            className={cls}
                          >
                            {body}
                          </Link>
                        );
                      })}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </li>

            <li
              ref={resourcesDropdownRef}
              className="relative"
              onMouseEnter={() => setResourcesMenuOpen(true)}
              onMouseLeave={() => setResourcesMenuOpen(false)}
            >
              <button
                type="button"
                onClick={() => setResourcesMenuOpen((value) => !value)}
                aria-expanded={resourcesMenuOpen}
                className={`${navLinkClass(['/company-profile-download', '/brochures', '/visiting-cards'].includes(pathname))} inline-flex items-center gap-1`}
              >
                <span>Resources</span>
                <ChevronDown className={`h-3.5 w-3.5 transition-transform duration-200 ${resourcesMenuOpen ? 'rotate-180 text-gold-400' : ''}`} aria-hidden="true" />
              </button>
              <AnimatePresence>
                {resourcesMenuOpen && (
                  <motion.div role="menu" initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 6 }} transition={{ duration: shouldReduceMotion ? 0 : 0.18 }} className="absolute left-0 top-full w-72 pt-3">
                    <div className="overflow-hidden rounded-xl border border-white/10 bg-navy-950/98 p-2 shadow-2xl">
                      {[
                        ['/brochures', 'Brochures', 'Company profile and corporate documents'],
                        ['/company-profile-download', 'Company Profile', 'Profile, brochure, and presentations'],
                        ['/visiting-cards', 'Visiting Cards', 'Employee Front and Back cards'],
                      ].map(([to, label, description]) => (
                        <Link key={to} to={to} role="menuitem" onClick={() => setResourcesMenuOpen(false)} className={`block rounded-lg px-4 py-3 transition-colors hover:bg-white/8 hover:text-white ${pathname === to ? 'bg-gold-500/15 text-gold-300 ring-1 ring-gold-500/40' : 'text-slate-200'}`}>
                          <p className="font-display text-sm font-semibold">{label}</p>
                          <p className="mt-0.5 text-xs text-slate-400">{description}</p>
                        </Link>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </li>
            <li>
              <Link
                to="/#why-choose-us"
                className={navLinkClass(isHome && hash === '#why-choose-us')}
              >
                Why Choose Us
              </Link>
            </li>
            <li>
              <Link to="/#contact" className={navLinkClass(isHome && hash === '#contact')}>
                Contact Us
              </Link>
            </li>
            <li>
              <Link
                to="/admin"
                aria-label="Open Eagle Groups admin panel"
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-gold-500/70 bg-gold-500/10 px-3.5 py-2 text-sm font-semibold text-gold-300 shadow-sm transition-all duration-200 hover:border-gold-400 hover:bg-gold-500 hover:text-navy-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 focus-visible:ring-offset-2 focus-visible:ring-offset-navy-900"
              >
                <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                Admin Panel
              </Link>
            </li>
          </ul>
        </div>

        {/* Mobile Hamburger */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-controls="mobile-nav-drawer"
          aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          className="inline-flex h-11 w-11 items-center justify-center rounded-md border border-white/15 bg-white/5 text-white transition-colors hover:border-gold-500 hover:text-gold-400 xl:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </nav>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            id="mobile-nav-drawer"
            initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="max-h-[calc(100svh-5rem)] overflow-y-auto border-t border-white/10 bg-navy-950/98 backdrop-blur-md xl:hidden"
          >
            <div className="mx-auto w-full max-w-[1440px] px-4 pb-8 pt-4 sm:px-6 xl:px-10">
              <div className="flex flex-col divide-y divide-white/10">
                <Link to="/" className="py-3.5 text-base font-medium text-white">Home</Link>
                <Link to="/about" className="py-3.5 text-base font-medium text-white">About Us</Link>
                <Link to="/brochures" aria-current={pathname === '/brochures' ? 'page' : undefined} className={`py-3.5 text-base font-medium ${pathname === '/brochures' ? 'text-gold-400' : 'text-white'}`}>Brochures</Link>
                <Link to="/company-profile-download" className="py-3.5 text-base font-medium text-white">Company Profile</Link>
                <Link to="/visiting-cards" className="py-3.5 text-base font-medium text-white">Visiting Cards</Link>
                <Link to="/#companies" className="py-3.5 text-base font-medium text-white">Our Companies</Link>
                <Link to="/#why-choose-us" className="py-3.5 text-base font-medium text-white">Why Choose Us</Link>
                <Link to="/#contact" className="py-3.5 text-base font-medium text-white">Contact Us</Link>
              </div>
              <Link
                to="/admin"
                aria-label="Open Eagle Groups admin panel"
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-gold-500/70 bg-gold-500/10 px-5 py-3.5 text-base font-semibold text-gold-300 transition-colors hover:bg-gold-500 hover:text-navy-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400"
              >
                <LayoutDashboard className="h-5 w-5" aria-hidden="true" />
                Admin Panel
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
