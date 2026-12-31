import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence, MotionConfig } from 'framer-motion';
import { siteContent } from './data/siteContent';
import { SiteDataProvider } from './context/SiteDataContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { ScrollManager } from './components/ScrollManager';
import { GlobalScrollEffects } from './components/GlobalScrollEffects';
import { HomePage } from './pages/HomePage';

// Code-split secondary pages & the full Admin Suite for faster initial homepage load
const AboutPage = lazy(() =>
  import('./pages/AboutPage').then((m) => ({ default: m.AboutPage }))
);
const IndustriesWeServePage = lazy(() =>
  import('./pages/IndustriesWeServePage').then((m) => ({
    default: m.IndustriesWeServePage,
  }))
);
const OurClientsPage = lazy(() =>
  import('./pages/OurClientsPage').then((m) => ({
    default: m.OurClientsPage,
  }))
);
const LegalPage = lazy(() =>
  import('./pages/LegalPage').then((m) => ({ default: m.LegalPage }))
);
const CompanyServicePage = lazy(() =>
  import('./pages/CompanyServicePage').then((m) => ({ default: m.CompanyServicePage }))
);
const CompanyProfileDownloadPage = lazy(() =>
  import('./pages/CompanyProfileDownloadPage').then((m) => ({
    default: m.CompanyProfileDownloadPage,
  }))
);
const CompanyPresentationsPage = lazy(() =>
  import('./pages/CompanyPresentationsPage').then((m) => ({
    default: m.CompanyPresentationsPage,
  }))
);
const EscalationMatrixPage = lazy(() =>
  import('./pages/EscalationMatrixPage').then((m) => ({
    default: m.EscalationMatrixPage,
  }))
);
const CompanyProfile3DPage = lazy(() =>
  import('./pages/CompanyProfile3DPage').then((m) => ({
    default: m.CompanyProfile3DPage,
  }))
);
const VisitingCardsPage = lazy(() =>
  import('./pages/VisitingCardsPage').then((m) => ({
    default: m.VisitingCardsPage,
  }))
);
const FeedbackPage = lazy(() =>
  import('./pages/FeedbackPage').then((m) => ({
    default: m.FeedbackPage,
  }))
);
const AdminPage = lazy(() =>
  import('./pages/AdminPage').then((m) => ({ default: m.AdminPage }))
);

function RouteLoadingFallback() {
  return (
    <div
      className="flex min-h-[60svh] items-center justify-center bg-[#070d18] text-sm font-semibold text-gold-400"
      role="status"
      aria-live="polite"
    >
      Loading…
    </div>
  );
}

function AppRoutes() {
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith('/admin');

  return (
    <div className="flex min-h-screen flex-col bg-white text-ink-primary">
      {!isAdminRoute && (
        <>
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-md focus:bg-gold-500 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-navy-950 focus:shadow-lg"
          >
            {siteContent.brand.skipToContentLabel}
          </a>
          <Navbar />
        </>
      )}

      <main id="main-content" className="flex-1">
        <Suspense fallback={<RouteLoadingFallback />}>
          <AnimatePresence mode="wait">
            <Routes location={location} key={location.pathname}>
              <Route path="/" element={<HomePage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/about/industries-we-serve" element={<IndustriesWeServePage />} />
              <Route path="/about/our-clients" element={<OurClientsPage />} />
              <Route path="/company-profile-download" element={<CompanyProfileDownloadPage />} />
              <Route path="/brochures" element={<CompanyProfileDownloadPage />} />
              <Route path="/company-presentations" element={<CompanyPresentationsPage />} />
              <Route path="/escalation-matrix" element={<EscalationMatrixPage />} />
              <Route path="/3d-company-profile" element={<CompanyProfile3DPage />} />
              <Route path="/visiting-cards" element={<VisitingCardsPage />} />
              <Route path="/feedback" element={<FeedbackPage />} />
              <Route path="/privacy-policy" element={<LegalPage type="privacy" />} />
              <Route path="/terms-and-conditions" element={<LegalPage type="terms" />} />
              {siteContent.companies.map((company) => (
                <Route
                  key={company.slug}
                  path={company.route}
                  element={<CompanyServicePage companySlug={company.slug} />}
                />
              ))}
              <Route path="/admin/*" element={<AdminPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </AnimatePresence>
        </Suspense>
      </main>

      {!isAdminRoute && <Footer />}
      {!isAdminRoute && <GlobalScrollEffects />}
    </div>
  );
}

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <SiteDataProvider>
        <BrowserRouter>
          <ScrollManager />
          <AppRoutes />
        </BrowserRouter>
      </SiteDataProvider>
    </MotionConfig>
  );
}

export default App;
