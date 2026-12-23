import { siteContent } from '../data/siteContent';
import { PageMeta } from '../components/PageMeta';
import { PageTransition } from '../components/PageTransition';
import { Hero } from '../components/Hero';
import { About } from '../components/About';
import { CompaniesOverview } from '../components/CompaniesOverview';
import { WhyChooseUs } from '../components/WhyChooseUs';
import { VisitingCardsGallery } from '../components/VisitingCardsGallery';

/**
 * Corporate homepage:
 * 1. Header and Navigation (persistent in App.jsx)
 * 2. Hero Banner
 * 3. About Eagle Group
 * 4. Our Three Companies
 * 5. Published 3D manager visiting cards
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
      <VisitingCardsGallery />
      <WhyChooseUs />
    </PageTransition>
  );
}
