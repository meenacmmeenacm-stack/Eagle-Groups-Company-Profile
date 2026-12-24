import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { siteContent } from '../data/siteContent';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

const DEFAULT_HOME_CONTENT = {
  hero_eyebrow: siteContent.hero.eyebrow,
  hero_headline: siteContent.hero.headline,
  hero_tagline: siteContent.hero.tagline,
  hero_introduction: siteContent.hero.introduction,
  hero_primary_cta: siteContent.hero.primaryCta.label,
  hero_secondary_cta: siteContent.hero.secondaryCta.label,
  enterprises_headline: 'Eagle Enterprises',
  enterprises_tagline: 'Reliable supplies for growing businesses.',
  enterprises_video_url: '/videos/enterprises-hero.mp4',
  enterprises_video_webm_url: '/videos/enterprises-hero.webm',
  enterprises_poster_url: '/images/enterprises-hero-poster.jpg',
  company_cards: siteContent.companies.map((c) => ({
    slug: c.slug,
    name: c.name,
    oneLineDescription: c.oneLineDescription,
  })),
};

const SiteDataContext = createContext(null);

export function SiteDataProvider({ children }) {
  const [settings, setSettings] = useState(siteContent.defaultSettings);
  const [homeContent, setHomeContent] = useState(DEFAULT_HOME_CONTENT);
  const [dbServices, setDbServices] = useState(null);
  const [dbReferences, setDbReferences] = useState(null);
  const [brochures, setBrochures] = useState([]);
  const [loading, setLoading] = useState(isSupabaseConfigured);

  const fetchPublicSiteData = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const [settingsRes, homeRes, servicesRes, refsRes, brochuresRes] = await Promise.all([
        supabase
          .from('site_settings')
          .select('address, email, phone, whatsapp_number, hours')
          .eq('id', 1)
          .maybeSingle(),
        supabase
          .from('site_home_content')
          .select('*')
          .eq('id', 1)
          .maybeSingle(),
        supabase
          .from('company_services')
          .select('id, company_slug, icon, title, description, sort_order, is_published')
          .eq('is_published', true)
          .order('sort_order', { ascending: true })
          .order('created_at', { ascending: true }),
        supabase
          .from('project_references')
          .select('id, company_slug, category, title, location, year, scope, is_sample, sort_order, is_published')
          .eq('is_published', true)
          .order('sort_order', { ascending: true })
          .order('created_at', { ascending: true }),
        supabase
          .from('brochures')
          .select('id, title, company_slug, file_path, public_url, file_size_bytes, download_count, is_published, created_at')
          .eq('is_published', true)
          .order('created_at', { ascending: false }),
      ]);

      if (!settingsRes.error && settingsRes.data) {
        setSettings({
          address: settingsRes.data.address || siteContent.defaultSettings.address,
          email: settingsRes.data.email || siteContent.defaultSettings.email,
          phone: settingsRes.data.phone || siteContent.defaultSettings.phone,
          whatsappNumber:
            settingsRes.data.whatsapp_number ||
            settingsRes.data.phone?.replace(/\D/g, '') ||
            siteContent.defaultSettings.whatsappNumber,
          hours: settingsRes.data.hours || siteContent.defaultSettings.hours,
        });
      }

      if (!homeRes.error && homeRes.data) {
        setHomeContent({
          ...DEFAULT_HOME_CONTENT,
          ...homeRes.data,
          company_cards:
            Array.isArray(homeRes.data.company_cards) && homeRes.data.company_cards.length > 0
              ? homeRes.data.company_cards
              : DEFAULT_HOME_CONTENT.company_cards,
        });
      }

      if (!servicesRes.error && Array.isArray(servicesRes.data)) {
        setDbServices(servicesRes.data);
      }

      if (!refsRes.error && Array.isArray(refsRes.data)) {
        setDbReferences(refsRes.data);
      }

      if (!brochuresRes.error && Array.isArray(brochuresRes.data)) {
        setBrochures(brochuresRes.data);
      }
    } catch (error) {
      console.warn('Unable to load live Supabase data; using default content.', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPublicSiteData();
  }, [fetchPublicSiteData]);

  const companies = useMemo(() => {
    return siteContent.companies.map((company) => {
      const override = homeContent.company_cards?.find((card) => card.slug === company.slug);
      const services =
        dbServices !== null
          ? dbServices.filter((item) => item.company_slug === company.slug)
          : company.services;
      const sampleReferences =
        dbReferences !== null
          ? dbReferences.filter((item) => item.company_slug === company.slug)
          : company.sampleReferences;

      return {
        ...company,
        name: override?.name || company.name,
        oneLineDescription: override?.oneLineDescription || company.oneLineDescription,
        services,
        sampleReferences,
      };
    });
  }, [dbServices, dbReferences, homeContent.company_cards]);

  const homeProjects = useMemo(() => {
    return companies
      .map((company) => {
        const ref = company.sampleReferences[0];
        if (!ref) return null;
        return {
          id: ref.id,
          companySlug: company.slug,
          route: company.route,
          division: company.name,
          category: ref.category,
          title: ref.title,
          location: ref.location,
          year: ref.year,
          scope: ref.scope,
          isSample: Boolean(ref.is_sample),
          visualType: company.visualType,
        };
      })
      .filter(Boolean);
  }, [companies]);

  const value = useMemo(
    () => ({
      settings,
      homeContent,
      defaultHomeContent: DEFAULT_HOME_CONTENT,
      companies,
      brochures,
      homeProjects,
      loading,
      isSupabaseConfigured,
      refreshSiteData: fetchPublicSiteData,
    }),
    [settings, homeContent, companies, brochures, homeProjects, loading, fetchPublicSiteData]
  );

  return <SiteDataContext.Provider value={value}>{children}</SiteDataContext.Provider>;
}

export function useSiteData() {
  const ctx = useContext(SiteDataContext);
  if (!ctx) {
    throw new Error('useSiteData must be used inside SiteDataProvider');
  }
  return ctx;
}
