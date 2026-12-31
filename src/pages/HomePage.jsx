import { useEffect } from 'react';
import { siteContent } from '../data/siteContent';
import { useSiteData } from '../context/SiteDataContext';
import { ScrollTrigger } from '../lib/gsap';
import { PageMeta } from '../components/PageMeta';
import { PageTransition } from '../components/PageTransition';
import { Hero } from '../components/Hero';
import { About } from '../components/About';
import { WhyChooseUs } from '../components/WhyChooseUs';
import { CompaniesOverview } from '../components/CompaniesOverview';
import { HomeCompanyProfileSection } from '../components/HomeCompanyProfileSection';
import { HomeFeedbackSection } from '../components/HomeFeedbackSection';
import { Contact } from '../components/Contact';
import { VisitingCardsGallery } from '../components/VisitingCardsGallery';

/**
 * Corporate homepage:
 * 1. Hero Banner
 * 2. Visiting Cards (interactive 3D showcase directly below Hero)
 * 3. Company Profile (About Eagle Group)
 * 4. Why Choose Eagle Group?
 * 5. Our Group Companies
 * 6. Company Profile PDFs (3D brochure mockup — hidden if empty)
 * 7. Customer Feedback (animated midnight-navy editorial spotlight)
 * 8. Contact (details + Supabase enquiry form + map)
 */
export function HomePage() {
  const { loading, brochures } = useSiteData();

  useEffect(() => {
    const id = window.setTimeout(() => {
      ScrollTrigger.refresh();
    }, 180);
    return () => window.clearTimeout(id);
  }, [loading, brochures.length]);

  return (
    <PageTransition>
      <PageMeta
        title={siteContent.seo.homeTitle}
        description={siteContent.seo.homeDescription}
      />
      <Hero />
      <VisitingCardsGallery />
      <About />
      <WhyChooseUs />
      <CompaniesOverview />
      <HomeCompanyProfileSection />
      <HomeFeedbackSection />
      <Contact />
    </PageTransition>
  );
}
