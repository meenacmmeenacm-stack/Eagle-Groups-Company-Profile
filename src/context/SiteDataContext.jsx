import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { siteContent } from '../data/siteContent';
import { normalizeWebsiteUrl } from '../lib/contactUtils';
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
  const [dbCompanies, setDbCompanies] = useState(null);
  const [dbServices, setDbServices] = useState(null);
  const [dbReferences, setDbReferences] = useState(null);
  const [brochures, setBrochures] = useState([]);
  const [brochuresError, setBrochuresError] = useState('');
  const [presentations, setPresentations] = useState([]);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const lastRefreshRef = useRef(0);

  const fetchPublicSiteData = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }

    lastRefreshRef.current = Date.now();
    setLoading(true);
    try {
      const [settingsRes, homeRes, companiesRes, servicesRes, refsRes, brochuresRes, presentationsRes] = await Promise.all([
        supabase
          .from('site_settings')
          .select('address, email, phone, whatsapp_number, hours, facebook_url, instagram_url, linkedin_url, youtube_url, footer_summary, copyright_text')
          .eq('id', 1)
          .maybeSingle(),
        supabase
          .from('site_home_content')
          .select('*')
          .eq('id', 1)
          .maybeSingle(),
        supabase
          .from('companies')
          .select('slug, name, logo_url, card_image_url, hero_tagline, one_line_description, description, services_summary, contact_email, contact_phone, external_url, is_published, sort_order')
          .eq('is_published', true)
          .order('sort_order', { ascending: true }),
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
          .select('*')
          .eq('is_published', true)
          .order('is_featured', { ascending: false })
          .order('sort_order', { ascending: true })
          .order('updated_at', { ascending: false }),
        supabase
          .from('company_presentations')
          .select('id, company_id, company_slug, company_name, company_logo_url, title, description, original_file_name, file_path, public_url, preview_pdf_path, preview_pdf_url, cover_image_path, cover_image_url, file_format, file_size_bytes, download_count, is_published, is_public, sort_order, created_at, updated_at')
          .eq('is_published', true)
          .eq('is_public', true)
          .order('sort_order', { ascending: true })
          .order('updated_at', { ascending: false }),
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
          facebook_url: settingsRes.data.facebook_url || '',
          instagram_url: settingsRes.data.instagram_url || '',
          linkedin_url: settingsRes.data.linkedin_url || '',
          youtube_url: settingsRes.data.youtube_url || '',
          footer_summary: settingsRes.data.footer_summary || '',
          copyright_text: settingsRes.data.copyright_text || '',
        });
      } else if (settingsRes.error) {
        const legacy = await supabase
          .from('site_settings')
          .select('address, email, phone, whatsapp_number, hours')
          .eq('id', 1)
          .maybeSingle();
        if (!legacy.error && legacy.data) {
          setSettings({
            address: legacy.data.address || siteContent.defaultSettings.address,
            email: legacy.data.email || siteContent.defaultSettings.email,
            phone: legacy.data.phone || siteContent.defaultSettings.phone,
            whatsappNumber:
              legacy.data.whatsapp_number ||
              legacy.data.phone?.replace(/\D/g, '') ||
              siteContent.defaultSettings.whatsappNumber,
            hours: legacy.data.hours || siteContent.defaultSettings.hours,
          });
        }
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

      if (!companiesRes.error && Array.isArray(companiesRes.data)) {
        setDbCompanies(companiesRes.data);
      }

      if (!servicesRes.error && Array.isArray(servicesRes.data)) {
        setDbServices(servicesRes.data);
      }

      if (!refsRes.error && Array.isArray(refsRes.data)) {
        setDbReferences(refsRes.data);
      }

      if (!brochuresRes.error && Array.isArray(brochuresRes.data)) {
        setBrochures(brochuresRes.data);
        setBrochuresError('');
      } else if (brochuresRes.error) {
        // Fallback for projects where Migration 012 columns aren't added yet
        const fallback = await supabase
          .from('brochures')
          .select('id, title, company_slug, file_path, public_url, file_size_bytes, download_count, is_published, created_at, updated_at')
          .eq('is_published', true)
          .order('created_at', { ascending: false });
        if (!fallback.error && Array.isArray(fallback.data)) {
          setBrochures(fallback.data);
          setBrochuresError('');
        } else {
          setBrochuresError(fallback.error?.message || brochuresRes.error.message || 'Unable to load brochures.');
        }
      }

      if (!presentationsRes.error && Array.isArray(presentationsRes.data)) {
        setPresentations(presentationsRes.data);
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

  // Keep public website URLs and company profile synced when returning from another tab
  // or when an admin updates public.companies in Supabase.
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return undefined;

    const maybeRefresh = () => {
      if (document.visibilityState === 'hidden') return;
      if (Date.now() - lastRefreshRef.current < 4000) return;
      fetchPublicSiteData();
    };

    window.addEventListener('focus', maybeRefresh);
    document.addEventListener('visibilitychange', maybeRefresh);

    let channel = null;
    try {
      channel = supabase
        .channel('public-companies-sync')
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'companies' },
          () => {
            fetchPublicSiteData();
          }
        )
        .subscribe();
    } catch {
      // Realtime optional; focus refresh + manual refresh still update data cleanly.
    }

    return () => {
      window.removeEventListener('focus', maybeRefresh);
      document.removeEventListener('visibilitychange', maybeRefresh);
      if (channel && supabase) {
        supabase.removeChannel(channel);
      }
    };
  }, [fetchPublicSiteData]);

  const companies = useMemo(() => {
    const baseList = siteContent.companies.map((company) => {
      const dbRow = dbCompanies?.find((item) => item.slug === company.slug) || null;
      const override = homeContent.company_cards?.find((card) => card.slug === company.slug);
      const services =
        dbServices !== null
          ? dbServices.filter((item) => item.company_slug === company.slug)
          : company.services;
      const sampleReferences =
        dbReferences !== null
          ? dbReferences.filter((item) => item.company_slug === company.slug)
          : company.sampleReferences;

      // When Supabase has a row for this company, its external_url is the single source of truth
      // (including empty string "", which reverts the link back to the internal company page).
      const resolvedExternalUrl = dbRow
        ? normalizeWebsiteUrl(dbRow.external_url)
        : company.externalUrl || '';

      return {
        ...company,
        name: dbRow?.name || override?.name || company.name,
        heroTagline: dbRow?.hero_tagline || company.heroTagline,
        oneLineDescription:
          dbRow?.one_line_description || override?.oneLineDescription || company.oneLineDescription,
        heroDescription: dbRow?.description || company.heroDescription,
        fullLogoSrc: dbRow?.logo_url || company.fullLogoSrc,
        cardImage: dbRow?.card_image_url || company.cardImage,
        contactEmail: dbRow?.contact_email || '',
        contactPhone: dbRow?.contact_phone || '',
        servicesSummary: dbRow?.services_summary || '',
        externalUrl: resolvedExternalUrl,
        sortOrder: typeof dbRow?.sort_order === 'number' ? dbRow.sort_order : Number(company.index) || 99,
        services,
        sampleReferences,
      };
    });

    if (dbCompanies === null) return baseList;
    const publishedSlugs = new Set(dbCompanies.map((item) => item.slug));
    const filtered = baseList.filter((company) => publishedSlugs.has(company.slug));
    return (filtered.length > 0 ? filtered : baseList).sort((a, b) => a.sortOrder - b.sortOrder);
  }, [dbCompanies, dbServices, dbReferences, homeContent.company_cards]);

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
      brochuresError,
      presentations,
      homeProjects,
      loading,
      isSupabaseConfigured,
      refreshSiteData: fetchPublicSiteData,
    }),
    [settings, homeContent, companies, brochures, brochuresError, presentations, homeProjects, loading, fetchPublicSiteData]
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
