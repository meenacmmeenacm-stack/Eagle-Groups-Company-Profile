import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Box, Building2, ChevronDown, FileText, Handshake, LayoutDashboard, Menu, MessageSquareHeart, Presentation, X } from 'lucide-react';
import { siteContent } from '../data/siteContent';
import { useSiteData } from '../context/SiteDataContext';
import { gsap, ScrollTrigger } from '../lib/gsap';
import { EagleLogo } from './EagleLogo';

export function Navbar() {
  const { pathname, hash } = useLocation();
  const { companies } = useSiteData();
  const [isScrolled, setIsScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState('home');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [aboutMenuOpen, setAboutMenuOpen] = useState(false);
  const [companiesMenuOpen, setCompaniesMenuOpen] = useState(false);
  const [brochureMenuOpen, setBrochureMenuOpen] = useState(false);
  const [whyChooseMenuOpen, setWhyChooseMenuOpen] = useState(false);
  const aboutDropdownRef = useRef(null);
  const dropdownRef = useRef(null);
  const brochureDropdownRef = useRef(null);
  const whyChooseDropdownRef = useRef(null);
  const progressBarRef = useRef(null);
  const shouldReduceMotion = useReducedMotion();

  const isHome = pathname === '/';

  useEffect(() => {
    if (shouldReduceMotion || !progressBarRef.current) return undefined;
    const bar = progressBarRef.current;
    gsap.set(bar, { scaleX: 0, transformOrigin: 'left center' });
    const tween = gsap.to(bar, {
      scaleX: 1,
      ease: 'none',
      scrollTrigger: {
        trigger: document.documentElement,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.25,
      },
    });
    return () => {
      tween.scrollTrigger?.kill();
      tween.kill();
      ScrollTrigger.refresh();
    };
  }, [pathname, shouldReduceMotion]);

  // Smooth active-section tracking on the homepage via ScrollTrigger.
  // Delayed slightly so AnimatePresence finishes mounting homepage sections
  // when navigating back from sub-pages.
  useEffect(() => {
    if (!isHome) return undefined;
    let triggers = [];
    const timer = window.setTimeout(() => {
      const ids = ['home', 'about', 'why-choose-us', 'companies', 'feedback', 'contact'];
      triggers = ids
        .map((id) => {
          const el = document.getElementById(id);
          if (!el) return null;
          return ScrollTrigger.create({
            trigger: el,
            start: 'top 45%',
            end: 'bottom 45%',
            onEnter: () => setActiveSection(id),
            onEnterBack: () => setActiveSection(id),
          });
        })
        .filter(Boolean);
    }, 320);

    return () => {
      window.clearTimeout(timer);
      triggers.forEach((t) => t.kill());
    };
  }, [isHome]);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 24);
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setAboutMenuOpen(false);
    setCompaniesMenuOpen(false);
    setBrochureMenuOpen(false);
    setWhyChooseMenuOpen(false);
  }, [pathname, hash]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (aboutDropdownRef.current && !aboutDropdownRef.current.contains(event.target)) {
        setAboutMenuOpen(false);
      }
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setCompaniesMenuOpen(false);
      }
      if (brochureDropdownRef.current && !brochureDropdownRef.current.contains(event.target)) {
        setBrochureMenuOpen(false);
      }
      if (whyChooseDropdownRef.current && !whyChooseDropdownRef.current.contains(event.target)) {
        setWhyChooseMenuOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setMobileOpen(false);
        setAboutMenuOpen(false);
        setCompaniesMenuOpen(false);
        setBrochureMenuOpen(false);
        setWhyChooseMenuOpen(false);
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
    `relative whitespace-nowrap py-2 text-[13px] font-medium transition-colors duration-200 2xl:text-sm ${active ? 'text-gold-700' : 'text-navy-900 hover:text-gold-700'
    }`;

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${isScrolled || mobileOpen
        ? 'border-b border-slate-200 bg-white/98 shadow-md shadow-navy-900/5 backdrop-blur-md'
        : 'border-b border-slate-200/80 bg-white/95 backdrop-blur-md'
        }`}
    >
      {/* Subtle gold scroll progress bar */}
      <div
        ref={progressBarRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-gold-600 via-gold-400 to-gold-300"
        style={{ transform: 'scaleX(0)', transformOrigin: 'left center' }}
      />
      <nav
        aria-label="Primary navigation"
        className="mx-auto flex h-[5.25rem] w-full max-w-[1480px] items-center justify-between gap-3 px-4 sm:px-5 xl:px-5 2xl:px-10"
      >
        <Link
          to="/"
          aria-label={siteContent.brand.logoAriaLabel}
          className="group shrink-0 rounded-md py-1 focus-visible:outline-offset-4"
        >
          <EagleLogo name={siteContent.brand.name} subtitle={siteContent.brand.tagline} variant="dark" />
        </Link>

        {/* Desktop Links — single line fit across laptop & desktop widths */}
        <div className="hidden min-w-0 shrink-0 items-center xl:flex">
          <ul className="flex flex-nowrap items-center gap-2.5 xl:gap-3 2xl:gap-5">
            <li>
              <Link to="/" className={navLinkClass(isHome && activeSection === 'home')}>
                Home
              </Link>
            </li>
            {/* About Us Dropdown + Page Link (matches Our Companies dropdown design) */}
            <li
              ref={aboutDropdownRef}
              className="relative"
              onMouseEnter={() => setAboutMenuOpen(true)}
              onMouseLeave={() => setAboutMenuOpen(false)}
            >
              <Link
                to="/about"
                onClick={() => setAboutMenuOpen(false)}
                aria-haspopup="menu"
                aria-expanded={aboutMenuOpen}
                className={`${navLinkClass(
                  pathname === '/about' ||
                    pathname.startsWith('/about/') ||
                    (isHome && activeSection === 'about')
                )} inline-flex items-center gap-1`}
              >
                <span>About Us</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-200 ${aboutMenuOpen ? 'rotate-180 text-gold-400' : ''
                    }`}
                  aria-hidden="true"
                />
              </Link>

              <AnimatePresence>
                {aboutMenuOpen && (
                  <motion.div
                    role="menu"
                    initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
                    transition={{ duration: shouldReduceMotion ? 0 : 0.18 }}
                    className="absolute left-0 top-full w-80 pt-3"
                  >
                    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white p-2 shadow-xl shadow-navy-900/10">
                      <Link
                        to="/about/industries-we-serve"
                        role="menuitem"
                        onClick={() => setAboutMenuOpen(false)}
                        className={`flex items-start gap-3 rounded-lg px-3.5 py-3 transition-colors hover:bg-slate-50 hover:text-gold-700 ${
                          pathname === '/about/industries-we-serve'
                            ? 'bg-slate-50 text-gold-700'
                            : 'text-navy-900'
                        }`}
                      >
                        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-gold-500/25 bg-gold-500/10 text-gold-700">
                          <Building2 className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <span className="min-w-0">
                          <p className="font-display text-sm font-semibold">Industries We Serve</p>
                          <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                            Explore the industries and business sectors served by Eagle Groups.
                          </p>
                        </span>
                      </Link>
                      <Link
                        to="/about/our-clients"
                        role="menuitem"
                        onClick={() => setAboutMenuOpen(false)}
                        className={`mt-1 flex items-start gap-3 rounded-lg px-3.5 py-3 transition-colors hover:bg-slate-50 hover:text-gold-700 ${
                          pathname === '/about/our-clients'
                            ? 'bg-slate-50 text-gold-700'
                            : 'text-navy-900'
                        }`}
                      >
                        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-gold-500/25 bg-gold-500/10 text-gold-700">
                          <Handshake className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <span className="min-w-0">
                          <p className="font-display text-sm font-semibold">Our Clients</p>
                          <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                            Discover the companies and business partners who trust Eagle Groups India.
                          </p>
                        </span>
                      </Link>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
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
                className={`${navLinkClass(isHome && activeSection === 'companies')} inline-flex items-center gap-1`}
              >
                <span>Our Companies</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-200 ${companiesMenuOpen ? 'rotate-180 text-gold-400' : ''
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
                    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white p-2 shadow-xl shadow-navy-900/10">
                      {companies.map((company) => {
                        const cls =
                          'block rounded-lg px-4 py-3 text-navy-900 transition-colors hover:bg-slate-50 hover:text-gold-700';
                        const body = (
                          <>
                            <p className="font-display text-sm font-semibold">{company.name}</p>
                            <p className="mt-0.5 text-xs text-slate-500">{company.heroTagline}</p>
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

            {/* Brochure Dropdown (Company Brochure & 3D Company Profile) */}
            <li
              ref={brochureDropdownRef}
              className="relative"
              onMouseEnter={() => setBrochureMenuOpen(true)}
              onMouseLeave={() => setBrochureMenuOpen(false)}
            >
              <button
                type="button"
                onClick={() => setBrochureMenuOpen((prev) => !prev)}
                aria-haspopup="menu"
                aria-expanded={brochureMenuOpen}
                className={`${navLinkClass(
                  pathname === '/company-profile-download' ||
                    pathname === '/brochures' ||
                    pathname === '/3d-company-profile' ||
                    pathname === '/company-presentations'
                )} inline-flex cursor-pointer items-center gap-1`}
              >
                <span>Brochure</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-200 ${
                    brochureMenuOpen ? 'rotate-180 text-gold-400' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              <AnimatePresence>
                {brochureMenuOpen && (
                  <motion.div
                    role="menu"
                    initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
                    transition={{ duration: shouldReduceMotion ? 0 : 0.18 }}
                    className="absolute left-0 top-full w-80 pt-3"
                  >
                    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white p-2 shadow-xl shadow-navy-900/10">
                      <Link
                        to="/company-profile-download"
                        role="menuitem"
                        onClick={() => setBrochureMenuOpen(false)}
                        className={`flex items-start gap-3 rounded-lg px-3.5 py-3 transition-colors hover:bg-slate-50 hover:text-gold-700 ${
                          pathname === '/company-profile-download' || pathname === '/brochures'
                            ? 'bg-slate-50 text-gold-700'
                            : 'text-navy-900'
                        }`}
                      >
                        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-gold-500/25 bg-gold-500/10 text-gold-700">
                          <FileText className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <span className="min-w-0">
                          <p className="font-display text-sm font-semibold">Company Brochure</p>
                          <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                            View and download the official Eagle Groups company brochure.
                          </p>
                        </span>
                      </Link>
                      <Link
                        to="/3d-company-profile"
                        role="menuitem"
                        onClick={() => setBrochureMenuOpen(false)}
                        className={`mt-1 flex items-start gap-3 rounded-lg px-3.5 py-3 transition-colors hover:bg-slate-50 hover:text-gold-700 ${
                          pathname === '/3d-company-profile'
                            ? 'bg-slate-50 text-gold-700'
                            : 'text-navy-900'
                        }`}
                      >
                        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-gold-500/25 bg-gold-500/10 text-gold-700">
                          <Box className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <span className="min-w-0">
                          <p className="font-display text-sm font-semibold">3D Company Profile</p>
                          <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                            Explore the interactive 3D Eagle Groups company profile presentation.
                          </p>
                        </span>
                      </Link>
                      <Link
                        to="/company-presentations"
                        role="menuitem"
                        onClick={() => setBrochureMenuOpen(false)}
                        className={`mt-1 flex items-start gap-3 rounded-lg px-3.5 py-3 transition-colors hover:bg-slate-50 hover:text-gold-700 ${
                          pathname === '/company-presentations'
                            ? 'bg-slate-50 text-gold-700'
                            : 'text-navy-900'
                        }`}
                      >
                        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-gold-500/25 bg-gold-500/10 text-gold-700">
                          <Presentation className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <span className="min-w-0">
                          <p className="font-display text-sm font-semibold">Company Presentations</p>
                          <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                            View and download Eagle Groups corporate presentations.
                          </p>
                        </span>
                      </Link>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </li>
            {/* Why Choose Us Dropdown (Feedback) */}
            <li
              ref={whyChooseDropdownRef}
              className="relative"
              onMouseEnter={() => setWhyChooseMenuOpen(true)}
              onMouseLeave={() => setWhyChooseMenuOpen(false)}
              onFocus={() => setWhyChooseMenuOpen(true)}
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget)) {
                  setWhyChooseMenuOpen(false);
                }
              }}
            >
              <Link
                to="/#why-choose-us"
                onClick={() => setWhyChooseMenuOpen(false)}
                aria-haspopup="menu"
                aria-expanded={whyChooseMenuOpen}
                className={`${navLinkClass(
                  pathname === '/feedback' || (isHome && activeSection === 'why-choose-us')
                )} inline-flex items-center gap-1`}
              >
                <span>Why Choose Us</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-200 ${
                    whyChooseMenuOpen ? 'rotate-180 text-gold-400' : ''
                  }`}
                  aria-hidden="true"
                />
              </Link>

              <AnimatePresence>
                {whyChooseMenuOpen && (
                  <motion.div
                    role="menu"
                    initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
                    transition={{ duration: shouldReduceMotion ? 0 : 0.18 }}
                    className="absolute left-0 top-full w-80 pt-3"
                  >
                    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white p-2 shadow-xl shadow-navy-900/10">
                      <Link
                        to="/feedback"
                        role="menuitem"
                        onClick={() => setWhyChooseMenuOpen(false)}
                        className={`flex items-start gap-3 rounded-lg px-3.5 py-3 transition-colors hover:bg-slate-50 hover:text-gold-700 ${
                          pathname === '/feedback'
                            ? 'bg-slate-50 text-gold-700'
                            : 'text-navy-900'
                        }`}
                      >
                        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-gold-500/25 bg-gold-500/10 text-gold-700">
                          <MessageSquareHeart className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <span className="min-w-0">
                          <p className="font-display text-sm font-semibold">Feedback</p>
                          <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                            Share your experience and read approved client testimonials.
                          </p>
                        </span>
                      </Link>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </li>
            <li>
              <Link
                to="/escalation-matrix"
                className={navLinkClass(pathname === '/escalation-matrix')}
              >
                Escalation Matrix
              </Link>
            </li>
            <li>
              <Link
                to="/#feedback"
                className={navLinkClass(isHome && activeSection === 'feedback')}
              >
                Feedback
              </Link>
            </li>
            <li>
              <Link to="/#contact" className={navLinkClass(isHome && activeSection === 'contact')}>
                Contact
              </Link>
            </li>
            <li className="shrink-0">
              <Link
                to="/admin"
                aria-label="Open Eagle Groups admin panel"
                className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-navy-900 bg-navy-900 px-3.5 py-2 text-[13px] font-semibold text-white shadow-sm transition-all duration-200 hover:border-gold-500 hover:bg-gold-500 hover:text-navy-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 focus-visible:ring-offset-2 2xl:gap-2 2xl:px-4 2xl:text-sm"
              >
                <LayoutDashboard className="h-3.5 w-3.5 2xl:h-4 2xl:w-4" aria-hidden="true" />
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
          className="inline-flex h-11 w-11 items-center justify-center rounded-md border border-slate-200 bg-slate-50 text-navy-900 transition-colors hover:border-gold-500 hover:text-gold-700 xl:hidden"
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
            className="max-h-[calc(100svh-5.5rem)] overflow-y-auto border-t border-slate-200 bg-white/98 backdrop-blur-md xl:hidden"
          >
            <div className="mx-auto w-full max-w-[1480px] px-4 pb-8 pt-4 sm:px-5 xl:px-5 2xl:px-10">
              <div className="flex flex-col divide-y divide-slate-200">
                <Link to="/" className="py-3.5 text-base font-medium text-navy-900">Home</Link>
                <div className="flex flex-col py-1">
                  <Link
                    to="/about"
                    className={`py-2.5 text-base font-medium ${pathname === '/about' ? 'text-gold-700' : 'text-navy-900'}`}
                  >
                    About Us
                  </Link>
                  <Link
                    to="/about/industries-we-serve"
                    className={`border-l-2 border-gold-500/40 py-2 pl-4 text-sm ${
                      pathname === '/about/industries-we-serve'
                        ? 'font-semibold text-gold-700'
                        : 'text-slate-600 hover:text-gold-700'
                    }`}
                  >
                    <span className="flex items-center gap-2 font-medium">
                      <Building2 className="h-3.5 w-3.5 text-gold-600" aria-hidden="true" />
                      Industries We Serve
                    </span>
                    <span className="mt-0.5 block pl-5 text-xs text-slate-500">
                      Explore the industries and business sectors served by Eagle Groups.
                    </span>
                  </Link>
                  <Link
                    to="/about/our-clients"
                    className={`border-l-2 border-gold-500/40 py-2 pl-4 text-sm ${
                      pathname === '/about/our-clients'
                        ? 'font-semibold text-gold-700'
                        : 'text-slate-600 hover:text-gold-700'
                    }`}
                  >
                    <span className="flex items-center gap-2 font-medium">
                      <Handshake className="h-3.5 w-3.5 text-gold-600" aria-hidden="true" />
                      Our Clients
                    </span>
                    <span className="mt-0.5 block pl-5 text-xs text-slate-500">
                      Discover the companies and business partners who trust Eagle Groups India.
                    </span>
                  </Link>
                </div>
                <Link to="/#companies" className="py-3.5 text-base font-medium text-navy-900">Our Companies</Link>
                <div className="flex flex-col py-1">
                  <span
                    className={`py-2.5 text-base font-medium ${
                      pathname === '/company-profile-download' ||
                      pathname === '/brochures' ||
                      pathname === '/3d-company-profile' ||
                      pathname === '/company-presentations'
                        ? 'text-gold-700'
                        : 'text-navy-900'
                    }`}
                  >
                    Brochure
                  </span>
                  <Link
                    to="/company-profile-download"
                    className={`border-l-2 border-gold-500/40 py-2 pl-4 text-sm ${
                      pathname === '/company-profile-download' || pathname === '/brochures'
                        ? 'font-semibold text-gold-700'
                        : 'text-slate-600 hover:text-gold-700'
                    }`}
                  >
                    <span className="flex items-center gap-2 font-medium">
                      <FileText className="h-3.5 w-3.5 text-gold-600" aria-hidden="true" />
                      Company Brochure
                    </span>
                    <span className="mt-0.5 block pl-5 text-xs text-slate-500">
                      View and download the official Eagle Groups company brochure.
                    </span>
                  </Link>
                  <Link
                    to="/3d-company-profile"
                    className={`border-l-2 border-gold-500/40 py-2 pl-4 text-sm ${
                      pathname === '/3d-company-profile'
                        ? 'font-semibold text-gold-700'
                        : 'text-slate-600 hover:text-gold-700'
                    }`}
                  >
                    <span className="flex items-center gap-2 font-medium">
                      <Box className="h-3.5 w-3.5 text-gold-600" aria-hidden="true" />
                      3D Company Profile
                    </span>
                    <span className="mt-0.5 block pl-5 text-xs text-slate-500">
                      Explore the interactive 3D Eagle Groups company profile presentation.
                    </span>
                  </Link>
                  <Link
                    to="/company-presentations"
                    className={`border-l-2 border-gold-500/40 py-2 pl-4 text-sm ${
                      pathname === '/company-presentations'
                        ? 'font-semibold text-gold-700'
                        : 'text-slate-600 hover:text-gold-700'
                    }`}
                  >
                    <span className="flex items-center gap-2 font-medium">
                      <Presentation className="h-3.5 w-3.5 text-gold-600" aria-hidden="true" />
                      Company Presentations
                    </span>
                    <span className="mt-0.5 block pl-5 text-xs text-slate-500">
                      View and download Eagle Groups corporate presentations.
                    </span>
                  </Link>
                </div>
                <div className="flex flex-col py-1">
                  <Link
                    to="/#why-choose-us"
                    className={`py-2.5 text-base font-medium ${
                      pathname === '/feedback' || (isHome && activeSection === 'why-choose-us')
                        ? 'text-gold-700'
                        : 'text-navy-900'
                    }`}
                  >
                    Why Choose Us
                  </Link>
                  <Link
                    to="/feedback"
                    className={`border-l-2 border-gold-500/40 py-2 pl-4 text-sm ${
                      pathname === '/feedback'
                        ? 'font-semibold text-gold-700'
                        : 'text-slate-600 hover:text-gold-700'
                    }`}
                  >
                    <span className="flex items-center gap-2 font-medium">
                      <MessageSquareHeart className="h-3.5 w-3.5 text-gold-600" aria-hidden="true" />
                      Feedback
                    </span>
                    <span className="mt-0.5 block pl-5 text-xs text-slate-500">
                      Share your experience and read approved client testimonials.
                    </span>
                  </Link>
                </div>
                <Link
                  to="/escalation-matrix"
                  className={`py-3.5 text-base font-medium ${pathname === '/escalation-matrix' ? 'text-gold-700' : 'text-navy-900'}`}
                >
                  Escalation Matrix
                </Link>
                <Link
                  to="/#feedback"
                  className={`py-3.5 text-base font-medium ${isHome && activeSection === 'feedback' ? 'text-gold-700' : 'text-navy-900'}`}
                >
                  Feedback
                </Link>
                <Link to="/#contact" className="py-3.5 text-base font-medium text-navy-900">Contact</Link>
              </div>
              <Link
                to="/admin"
                aria-label="Open Eagle Groups admin panel"
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-navy-900 px-5 py-3.5 text-base font-semibold text-white transition-colors hover:bg-gold-500 hover:text-navy-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400"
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
