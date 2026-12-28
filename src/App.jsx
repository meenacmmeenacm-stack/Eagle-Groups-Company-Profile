import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence, MotionConfig } from 'framer-motion';
import { siteContent } from './data/siteContent';
import { SiteDataProvider } from './context/SiteDataContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { ScrollManager } from './components/ScrollManager';
import { HomePage } from './pages/HomePage';
import { AboutPage } from './pages/AboutPage';
import { LegalPage } from './pages/LegalPage';
import { CompanyServicePage } from './pages/CompanyServicePage';
import { CompanyProfileDownloadPage } from './pages/CompanyProfileDownloadPage';
import { VisitingCardsPage } from './pages/VisitingCardsPage';
import { AdminPage } from './pages/AdminPage';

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
        <AnimatePresence mode="wait">
          <Routes location={location} key={location.pathname}>
            <Route path="/" element={<HomePage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/company-profile-download" element={<CompanyProfileDownloadPage />} />
            <Route path="/brochures" element={<CompanyProfileDownloadPage />} />
            <Route path="/visiting-cards" element={<VisitingCardsPage />} />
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
      </main>

      {!isAdminRoute && <Footer />}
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
