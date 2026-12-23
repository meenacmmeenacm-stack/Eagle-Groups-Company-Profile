import { siteContent } from '../data/siteContent';
import { PageMeta } from '../components/PageMeta';
import { PageTransition } from '../components/PageTransition';
import { Hero } from '../components/Hero';
import { About } from '../components/About';
import { CompaniesOverview } from '../components/CompaniesOverview';
import { ServicesSection } from '../components/ServicesSection';
import { WhyChooseUs } from '../components/WhyChooseUs';

/**
 * Exact 7-section corporate homepage:
 * 1. Header and Navigation (persistent in App.jsx)
 * 2. Hero Banner
 * 3. About Eagle Group
 * 4. Our Three Companies (unchanged)
 * 5. Our Services
 * 6. Why Choose Eagle Group
 * 7. Footer (persistent in App.jsx)
 */
export function HomePage() {
  return (
    <PageTransition>
      <PageMeta
        title={siteContent.seo.homeTitle}
        description={siteContent.seo.homeDescription}
      />
      <Hero />
      <About />
      <CompaniesOverview />
      <ServicesSection />
      <WhyChooseUs />
    </PageTransition>
  );
}
