import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertCircle,
  BarChart3,
  Bell,
  Box,
  Briefcase,
  Building2,
  CheckCircle2,
  ContactRound,
  ExternalLink,
  FileDown,
  FileText,
  Globe,
  Handshake,
  Home,
  Images,
  Inbox,
  Info,
  LayoutDashboard,
  LayoutTemplate,
  LogOut,
  Menu,
  MessageSquareHeart,
  PanelLeftClose,
  PanelLeftOpen,
  Phone,
  Presentation,
  RectangleHorizontal,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { EagleLogo } from '../components/EagleLogo';
import { PageMeta } from '../components/PageMeta';
import { AdminLogin } from '../components/admin/AdminLogin';
const AdminDashboardTab = lazy(() =>
  import('../components/admin/AdminDashboardTab').then((m) => ({ default: m.AdminDashboardTab }))
);
const AdminCompaniesTab = lazy(() =>
  import('../components/admin/AdminCompaniesTab').then((m) => ({ default: m.AdminCompaniesTab }))
);
const AdminOurClientsTab = lazy(() =>
  import('../components/admin/AdminOurClientsTab').then((m) => ({ default: m.AdminOurClientsTab }))
);
const AdminHomePageTab = lazy(() =>
  import('../components/admin/AdminHomePageTab').then((m) => ({ default: m.AdminHomePageTab }))
);
const AdminAboutTab = lazy(() =>
  import('../components/admin/AdminAboutTab').then((m) => ({ default: m.AdminAboutTab }))
);
const AdminEscalationTab = lazy(() =>
  import('../components/admin/AdminEscalationTab').then((m) => ({ default: m.AdminEscalationTab }))
);
const Admin3DProfileTab = lazy(() =>
  import('../components/admin/Admin3DProfileTab').then((m) => ({ default: m.Admin3DProfileTab }))
);
const AdminItemsTab = lazy(() =>
  import('../components/admin/AdminItemsTab').then((m) => ({ default: m.AdminItemsTab }))
);
const AdminEnquiriesTab = lazy(() =>
  import('../components/admin/AdminEnquiriesTab').then((m) => ({ default: m.AdminEnquiriesTab }))
);
const AdminCustomersTab = lazy(() =>
  import('../components/admin/AdminCustomersTab').then((m) => ({ default: m.AdminCustomersTab }))
);
const AdminReportsTab = lazy(() =>
  import('../components/admin/AdminReportsTab').then((m) => ({ default: m.AdminReportsTab }))
);
const AdminFeedbackTab = lazy(() =>
  import('../components/admin/AdminFeedbackTab').then((m) => ({ default: m.AdminFeedbackTab }))
);
const AdminBrochuresTab = lazy(() =>
  import('../components/admin/AdminBrochuresTab').then((m) => ({ default: m.AdminBrochuresTab }))
);
const AdminPresentationsTab = lazy(() =>
  import('../components/admin/AdminPresentationsTab').then((m) => ({
    default: m.AdminPresentationsTab,
  }))
);
const AdminVisitingCardsTab = lazy(() =>
  import('../components/admin/AdminVisitingCardsTab').then((m) => ({
    default: m.AdminVisitingCardsTab,
  }))
);
const AdminMediaTab = lazy(() =>
  import('../components/admin/AdminMediaTab').then((m) => ({ default: m.AdminMediaTab }))
);
const AdminBannersTab = lazy(() =>
  import('../components/admin/AdminBannersTab').then((m) => ({ default: m.AdminBannersTab }))
);
const AdminSeoTab = lazy(() =>
  import('../components/admin/AdminSeoTab').then((m) => ({ default: m.AdminSeoTab }))
);
const AdminUsersTab = lazy(() =>
  import('../components/admin/AdminUsersTab').then((m) => ({ default: m.AdminUsersTab }))
);
const AdminSettingsTab = lazy(() =>
  import('../components/admin/AdminSettingsTab').then((m) => ({ default: m.AdminSettingsTab }))
);
const AdminActivityLogsTab = lazy(() =>
  import('../components/admin/AdminActivityLogsTab').then((m) => ({
    default: m.AdminActivityLogsTab,
  }))
);
import { useSiteData } from '../context/SiteDataContext';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

const ROLE_LABELS = {
  super_admin: 'Super Admin',
  admin: 'Admin',
  content_manager: 'Content Manager',
  enquiry_manager: 'Enquiry Manager',
};

const NAV_ITEMS = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    description: 'Overview of website activity, enquiries, feedback, and quick actions.',
    icon: LayoutDashboard,
    roles: ['super_admin', 'admin', 'content_manager', 'enquiry_manager'],
  },
  {
    id: 'company-profile',
    label: 'Company Profile',
    description: 'Manage Eagle Group companies, profiles, mission, vision, and company details.',
    icon: Building2,
    roles: ['super_admin', 'admin', 'content_manager'],
  },
  {
    id: 'our-clients',
    label: 'Our Clients',
    description: 'Manage client logos, industries, business partners, and client testimonials.',
    icon: Handshake,
    roles: ['super_admin', 'admin', 'content_manager'],
  },
  {
    id: 'services',
    label: 'Services',
    description: 'Add, edit, publish, hide, reorder, and remove company services.',
    icon: Briefcase,
    roles: ['super_admin', 'admin', 'content_manager'],
  },
  {
    id: 'image-gallery',
    label: 'Image Gallery',
    description: 'Upload and organise website images, videos, PDFs, and hero media.',
    icon: Images,
    roles: ['super_admin', 'admin', 'content_manager'],
  },
  {
    id: 'enquiries',
    label: 'Enquiries',
    description: 'Review customer enquiries, update follow-up status, add notes, and export leads.',
    icon: Inbox,
    roles: ['super_admin', 'admin', 'enquiry_manager'],
  },
  {
    id: 'customers',
    label: 'Customers',
    description: 'View customer contacts, repeat interactions, feedback, and follow-up actions.',
    icon: ContactRound,
    roles: ['super_admin', 'admin', 'enquiry_manager'],
  },
  {
    id: 'users',
    label: 'User Management',
    description: 'Authorize administrators and control role-based access to this panel.',
    icon: Users,
    roles: ['super_admin'],
  },
  {
    id: 'website-content',
    label: 'Website Content',
    description: 'Manage the home page, banners, brochures, 3D visiting cards, and SEO content.',
    icon: FileText,
    roles: ['super_admin', 'admin', 'content_manager'],
  },
  {
    id: 'escalation-matrix',
    label: 'Escalation Matrix',
    description: 'Upload, preview, replace, and publish the Escalation Matrix document.',
    icon: ShieldCheck,
    roles: ['super_admin', 'admin'],
  },
  {
    id: '3d-company-profile',
    label: '3D Company Profile',
    description: 'Upload, preview, replace, and publish the interactive HTML 3D presentation.',
    icon: Box,
    roles: ['super_admin', 'admin'],
  },
  {
    id: 'reports',
    label: 'Reports',
    description: 'Analyse visitors, enquiries, customers, feedback, content, and activity.',
    icon: BarChart3,
    roles: ['super_admin', 'admin', 'enquiry_manager'],
  },
  {
    id: 'contact',
    label: 'Contact',
    description: 'Update contact details, phone, email, address, social links, and logo.',
    icon: Phone,
    roles: ['super_admin', 'admin'],
  },
];

const ADMIN_ROUTE_ALIASES = {
  companies: 'company-profile',
  about: 'company-profile',
  media: 'image-gallery',
  feedback: 'customers',
  brochures: 'website-content',
  presentations: 'website-content',
  'visiting-cards': 'website-content',
  banners: 'website-content',
  seo: 'website-content',
  'home-page': 'website-content',
  'activity-logs': 'reports',
  settings: 'contact',
};

function getAdminRouteTab(pathname) {
  const segment = pathname.replace(/^\/admin\/?/, '').split('/')[0];
  if (!segment) return 'dashboard';
  return ADMIN_ROUTE_ALIASES[segment] || segment;
}

export function AdminPage() {
  const { settings, homeContent, refreshSiteData } = useSiteData();
  const location = useLocation();
  const navigate = useNavigate();

  const [authChecking, setAuthChecking] = useState(isSupabaseConfigured);
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [session, setSession] = useState(null);
  const [adminRole, setAdminRole] = useState(null);
  const [authError, setAuthError] = useState('');
  const currentUserIdRef = useRef(null);
  const loggingOutRef = useRef(false);

  const [activeTab, setActiveTab] = useState(() => getAdminRouteTab(location.pathname));
  const [companyProfileTab, setCompanyProfileTab] = useState('companies');
  const [websiteContentTab, setWebsiteContentTab] = useState(() => {
    const segment = location.pathname.replace(/^\/admin\/?/, '').split('/')[0];
    return ['banners', 'brochures', 'presentations', 'visiting-cards', 'seo'].includes(segment)
      ? segment
      : 'home-page';
  });

  // Keep active tab & nested Website Content sub-tab synced with direct URLs & browser history
  useEffect(() => {
    const segment = location.pathname.replace(/^\/admin\/?/, '').split('/')[0];
    if (!segment) return;
    setActiveTab(ADMIN_ROUTE_ALIASES[segment] || segment);
    if (['banners', 'brochures', 'presentations', 'visiting-cards', 'seo', 'home-page'].includes(segment)) {
      setWebsiteContentTab(segment);
    } else if (['companies', 'about'].includes(segment)) {
      setCompanyProfileTab(segment);
    } else if (segment === 'feedback') {
      setCustomersTab('feedback');
    } else if (segment === 'activity-logs') {
      setReportsTab('activity-logs');
    }
  }, [location.pathname]);
  const [customersTab, setCustomersTab] = useState('directory');
  const [reportsTab, setReportsTab] = useState('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [dataLoading, setDataLoading] = useState(false);
  const [toast, setToast] = useState(null);

  const [pageViews, setPageViews] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [aboutContent, setAboutContent] = useState(null);
  const [services, setServices] = useState([]);
  const [enquiries, setEnquiries] = useState([]);
  const [feedback, setFeedback] = useState([]);
  const [brochures, setBrochures] = useState([]);
  const [presentations, setPresentations] = useState([]);
  const [visitingCards, setVisitingCards] = useState([]);
  const [mediaItems, setMediaItems] = useState([]);
  const [banners, setBanners] = useState([]);
  const [seoRows, setSeoRows] = useState([]);
  const [adminUsers, setAdminUsers] = useState([]);
  const [activityLogs, setActivityLogs] = useState([]);

  const showToast = useCallback((type, message) => {
    setToast({ type, message });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 4500);
  }, []);

  const logActivity = useCallback(async (action, entity_type = 'system', entity_id = '', details = '') => {
    if (!supabase) return;
    try {
      await supabase.rpc('log_admin_activity', {
        p_action: action,
        p_entity_type: entity_type,
        p_entity_id: String(entity_id || ''),
        p_details: details,
      });
    } catch {
      // Ignore audit failures so main user actions succeed cleanly
    }
  }, []);

  const loadAdminData = useCallback(async (role) => {
    if (!supabase) return;
    setDataLoading(true);
    try {
      const canContent = ['super_admin', 'admin', 'content_manager'].includes(role);
      const canEnq = ['super_admin', 'admin', 'enquiry_manager'].includes(role);
      const isSuperOrAdmin = ['super_admin', 'admin'].includes(role);

      const tasks = [
        supabase.from('page_views').select('id, page_path, created_at').order('created_at', { ascending: false }).limit(2000),
        supabase.from('companies').select('*').order('sort_order', { ascending: true }),
        supabase.from('about_content').select('*').eq('id', 1).maybeSingle(),
        supabase.from('company_services').select('*').order('sort_order', { ascending: true }),
        canEnq ? supabase.from('enquiries').select('*').order('created_at', { ascending: false }) : Promise.resolve({ data: [] }),
        canEnq ? supabase.from('feedback').select('*').order('created_at', { ascending: false }) : Promise.resolve({ data: [] }),
        canContent ? supabase.from('brochures').select('*').order('created_at', { ascending: false }) : Promise.resolve({ data: [] }),
        canContent ? supabase.from('company_presentations').select('*').order('sort_order', { ascending: true }).order('updated_at', { ascending: false }) : Promise.resolve({ data: [] }),
        canContent ? supabase.from('visiting_cards').select('*').order('sort_order', { ascending: true }).order('created_at', { ascending: true }) : Promise.resolve({ data: [] }),
        canContent ? supabase.from('media_library').select('*').order('created_at', { ascending: false }) : Promise.resolve({ data: [] }),
        canContent ? supabase.from('banners').select('*').order('sort_order', { ascending: true }) : Promise.resolve({ data: [] }),
        canContent ? supabase.from('seo_settings').select('*').order('page_slug', { ascending: true }) : Promise.resolve({ data: [] }),
        role === 'super_admin' ? supabase.from('admin_users').select('*').order('created_at', { ascending: true }) : Promise.resolve({ data: [] }),
        isSuperOrAdmin ? supabase.from('activity_logs').select('*').order('created_at', { ascending: false }).limit(150) : Promise.resolve({ data: [] }),
      ];

      const [pvRes, coRes, abRes, srvRes, enqRes, fbRes, brRes, prRes, vcRes, medRes, bnRes, seoRes, usrRes, logRes] = await Promise.all(tasks);

      if (!pvRes.error) setPageViews(pvRes.data || []);
      if (!coRes.error) setCompanies(coRes.data || []);
      if (!abRes.error && abRes.data) setAboutContent(abRes.data);
      if (!srvRes.error) setServices(srvRes.data || []);
      if (!enqRes.error) setEnquiries(enqRes.data || []);
      if (!fbRes.error) setFeedback(fbRes.data || []);
      if (!brRes.error) setBrochures(brRes.data || []);
      if (!prRes.error) setPresentations(prRes.data || []);
      if (!vcRes.error) setVisitingCards(vcRes.data || []);
      if (!medRes.error) setMediaItems(medRes.data || []);
      if (!bnRes.error) setBanners(bnRes.data || []);
      if (!seoRes.error) setSeoRows(seoRes.data || []);
      if (!usrRes.error) setAdminUsers(usrRes.data || []);
      if (!logRes.error) setActivityLogs(logRes.data || []);
    } finally {
      setDataLoading(false);
    }
  }, []);

  const clearAdminSessionState = useCallback(() => {
    currentUserIdRef.current = null;
    setSession(null);
    setAdminRole(null);
    setPageViews([]);
    setCompanies([]);
    setAboutContent(null);
    setServices([]);
    setEnquiries([]);
    setFeedback([]);
    setBrochures([]);
    setPresentations([]);
    setVisitingCards([]);
    setMediaItems([]);
    setBanners([]);
    setSeoRows([]);
    setAdminUsers([]);
    setActivityLogs([]);
  }, []);

  const clearStoredAuthTokens = useCallback(() => {
    const purgeStorage = (storage) => {
      try {
        const keys = [];
        for (let i = 0; i < storage.length; i += 1) {
          const key = storage.key(i);
          if (
            key &&
            (key === 'eagle_admin_remember_email' ||
              (key.startsWith('sb-') && key.includes('-auth-token')))
          ) {
            keys.push(key);
          }
        }
        keys.forEach((key) => storage.removeItem(key));
      } catch {
        // Ignore storage access errors in restricted browsers
      }
    };
    purgeStorage(window.localStorage);
    purgeStorage(window.sessionStorage);
  }, []);

  const verifyAdminSession = useCallback(
    async (candidateSession, isFreshLogin = false) => {
      if (!candidateSession || !supabase) {
        clearAdminSessionState();
        setAuthChecking(false);
        return false;
      }
      try {
        const { data: role, error } = await supabase.rpc('get_my_admin_role');
        if (error || !role || !ROLE_LABELS[role]) {
          try {
            await supabase.auth.signOut({ scope: 'local' });
          } catch {
            // ignore
          }
          clearStoredAuthTokens();
          clearAdminSessionState();
          setAuthError('Access denied: this account is inactive or lacks an approved admin role.');
          return false;
        }
        setAuthError('');
        currentUserIdRef.current = candidateSession.user?.id || null;
        setSession(candidateSession);
        setAdminRole(role);
        if (isFreshLogin) {
          await logActivity('Admin Login', 'auth', candidateSession.user?.id, `Signed in as ${ROLE_LABELS[role]}`);
        }
        await loadAdminData(role);
        return true;
      } catch {
        try {
          await supabase.auth.signOut({ scope: 'local' });
        } catch {
          // ignore
        }
        clearStoredAuthTokens();
        clearAdminSessionState();
        setAuthError('Unable to verify administrator privileges.');
        return false;
      } finally {
        setAuthChecking(false);
      }
    },
    [clearAdminSessionState, clearStoredAuthTokens, loadAdminData, logActivity]
  );

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setAuthChecking(false);
      return undefined;
    }
    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      if (window.location.hash.includes('type=recovery')) {
        setRecoveryMode(true);
        setAuthChecking(false);
        return;
      }
      verifyAdminSession(data.session, false);
    });
    const { data: subscription } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!mounted) return;
      if (event === 'PASSWORD_RECOVERY') {
        setRecoveryMode(true);
        setAuthChecking(false);
      } else if (event === 'SIGNED_OUT') {
        clearAdminSessionState();
      } else if (event === 'TOKEN_REFRESHED' && nextSession) {
        if (loggingOutRef.current) return;
        const nextUserId = nextSession.user?.id || null;
        if (currentUserIdRef.current && nextUserId !== currentUserIdRef.current) {
          // Another account became active in another tab — re-verify role & reload its data
          verifyAdminSession(nextSession, false);
        } else {
          setSession(nextSession);
        }
      } else if (event === 'SIGNED_IN' && nextSession) {
        if (loggingOutRef.current) return;
        const nextUserId = nextSession.user?.id || null;
        if (currentUserIdRef.current && nextUserId !== currentUserIdRef.current) {
          verifyAdminSession(nextSession, false);
        }
      }
    });
    return () => {
      mounted = false;
      subscription?.subscription?.unsubscribe();
    };
  }, [clearAdminSessionState, verifyAdminSession]);

  useEffect(() => {
    if (!session || !adminRole || recoveryMode) return;

    const routeTab = getAdminRouteTab(location.pathname);
    const routeItem = NAV_ITEMS.find((item) => item.id === routeTab);
    const isAdminRoot = location.pathname === '/admin' || location.pathname === '/admin/';

    if (isAdminRoot || !routeItem || !routeItem.roles.includes(adminRole)) {
      navigate('/admin/dashboard', { replace: true });
      setActiveTab('dashboard');
      return;
    }

    setActiveTab(routeTab);
  }, [adminRole, location.pathname, navigate, recoveryMode, session]);

  const handleLogout = async () => {
    if (loggingOutRef.current) return;
    loggingOutRef.current = true;
    const prevUserId = session?.user?.id;
    try {
      if (supabase) {
        try {
          await Promise.race([
            logActivity('Admin Logout', 'auth', prevUserId, 'Signed out'),
            new Promise((resolve) => window.setTimeout(resolve, 1500)),
          ]);
        } catch {
          // Never block logout if audit logging fails
        }
        try {
          await supabase.auth.signOut({ scope: 'global' });
        } catch {
          try {
            await supabase.auth.signOut({ scope: 'local' });
          } catch {
            // Fall back to explicit token cleanup below
          }
        }
      }
    } finally {
      clearStoredAuthTokens();
      clearAdminSessionState();
      setAuthError('');
      setActiveTab('dashboard');
      setMobileMenuOpen(false);
      navigate('/admin', { replace: true });
      window.setTimeout(() => {
        loggingOutRef.current = false;
      }, 300);
    }
  };

  // Generic helper to run mutation, refresh data, toast & log
  const runMutation = async (fn, successMsg, action, entityType, entityId = '', details = '') => {
    let result;
    try {
      result = await fn();
    } catch (error) {
      showToast('error', error.message || 'Operation failed.');
      return false;
    }
    if (result?.error) {
      showToast('error', result.error.message || 'Operation failed.');
      return false;
    }
    await logActivity(action, entityType, entityId, details);
    try {
      await Promise.all([loadAdminData(adminRole), refreshSiteData()]);
    } catch {
      // The database change succeeded; a refresh failure should not turn it
      // into a failed upload or cause uploaded files to be deleted.
    }
    showToast('success', successMsg);
    return result?.data ?? true;
  };

  if (authChecking) {
    return (
      <>
        <PageMeta title="Admin Portal — Eagle Groups" noIndex />
        <div className="flex min-h-screen items-center justify-center bg-navy-900 text-sm text-gold-400">
          Verifying session…
        </div>
      </>
    );
  }

  if (!session || recoveryMode) {
    return (
      <>
        <PageMeta title="Admin Login — Eagle Groups" noIndex />
        <AdminLogin
          externalError={authError}
          recoveryMode={recoveryMode}
          onLoginSuccess={async (s) => {
            const accepted = await verifyAdminSession(s, true);
            if (accepted) {
              const requestedSegment = location.pathname.replace(/^\/admin\/?/, '').split('/')[0];
              if (requestedSegment && requestedSegment !== 'dashboard') {
                setActiveTab(ADMIN_ROUTE_ALIASES[requestedSegment] || requestedSegment);
                if (['banners', 'brochures', 'presentations', 'visiting-cards', 'seo', 'home-page'].includes(requestedSegment)) {
                  setWebsiteContentTab(requestedSegment);
                }
                navigate(location.pathname, { replace: true });
              } else {
                setActiveTab('dashboard');
                navigate('/admin/dashboard', { replace: true });
              }
            }
            return accepted;
          }}
          onPasswordUpdated={async () => {
            setRecoveryMode(false);
            window.history.replaceState(null, '', '/admin/dashboard');
            const { data } = await supabase.auth.getSession();
            const accepted = await verifyAdminSession(data.session, true);
            if (accepted) {
              setActiveTab('dashboard');
              navigate('/admin/dashboard', { replace: true });
            }
          }}
        />
      </>
    );
  }

  const visibleNav = NAV_ITEMS.filter((item) => item.roles.includes(adminRole));
  const currentMeta = NAV_ITEMS.find((item) => item.id === activeTab) || NAV_ITEMS[0];
  const newEnqCount = enquiries.filter((e) => e.status === 'New').length;
  const pendingFbCount = feedback.filter((f) => f.status === 'Pending').length;
  const totalAlerts = newEnqCount + pendingFbCount;

  const selectTab = (id) => {
    // Keep dashboard shortcuts and older internal links working after
    // grouping the panel into the requested professional menu.
    const aliases = {
      companies: ['company-profile', () => setCompanyProfileTab('companies')],
      about: ['company-profile', () => setCompanyProfileTab('about')],
      media: ['image-gallery', null],
      feedback: ['customers', () => setCustomersTab('feedback')],
      brochures: ['website-content', () => setWebsiteContentTab('brochures')],
      presentations: ['website-content', () => setWebsiteContentTab('presentations')],
      'visiting-cards': ['website-content', () => setWebsiteContentTab('visiting-cards')],
      banners: ['website-content', () => setWebsiteContentTab('banners')],
      seo: ['website-content', () => setWebsiteContentTab('seo')],
      'home-page': ['website-content', () => setWebsiteContentTab('home-page')],
      'activity-logs': ['reports', () => setReportsTab('activity-logs')],
    };
    const [nextTab, prepare] = aliases[id] || [id, null];
    prepare?.();
    setActiveTab(nextTab);
    setMobileMenuOpen(false);
    navigate(`/admin/${nextTab}`);
  };

  const renderSubTabs = (items, value, onChange, label) => (
    <div
      className="mb-6 flex gap-2 overflow-x-auto rounded-2xl border border-line-subtle bg-white p-2 shadow-sm"
      role="tablist"
      aria-label={label}
    >
      {items.map((item) => {
        const Icon = item.icon;
        const active = value === item.id;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.id)}
            className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors ${
              active
                ? 'bg-navy-900 text-gold-400'
                : 'text-ink-secondary hover:bg-surface-muted hover:text-navy-900'
            }`}
          >
            {Icon && <Icon className="h-4 w-4" aria-hidden="true" />}
            {item.label}
            {item.badge > 0 && (
              <span className="rounded-full bg-gold-500 px-1.5 py-0.5 text-[0.65rem] font-bold text-navy-950">
                {item.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );

  const renderSidebar = (collapsed = false) => (
    <div className="flex h-full flex-col">
      <div
        className={`flex h-16 items-center border-b border-white/10 px-4 ${
          collapsed ? 'justify-center' : 'justify-between'
        }`}
      >
        {!collapsed && <EagleLogo name="Eagle Groups" subtitle="" variant="light" />}
        <button
          type="button"
          onClick={() => setSidebarCollapsed((p) => !p)}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="hidden h-8 w-8 items-center justify-center rounded-lg border border-white/15 text-slate-300 hover:border-gold-400 hover:text-gold-400 lg:inline-flex"
        >
          {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close sidebar"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 text-slate-300 lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav aria-label="Admin navigation" className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {!collapsed && (
          <p className="px-3 pb-2 text-[0.65rem] font-bold uppercase tracking-[0.2em] text-slate-500">
            Admin Panel
          </p>
        )}
        {visibleNav.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          const badge =
            item.id === 'enquiries' ? newEnqCount : item.id === 'customers' ? pendingFbCount : 0;
          return (
            <button
              key={item.id}
              type="button"
              title={collapsed ? item.label : undefined}
              onClick={() => selectTab(item.id)}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-[0.8125rem] font-semibold transition-colors ${
                collapsed ? 'justify-center' : 'justify-between'
              } ${
                active
                  ? 'bg-gold-500 text-navy-950'
                  : 'text-slate-300 hover:bg-white/8 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3 truncate">
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </span>
              {!collapsed && badge > 0 && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[0.65rem] font-bold ${
                    active ? 'bg-navy-950 text-gold-400' : 'bg-gold-500 text-navy-950'
                  }`}
                >
                  {badge}
                </span>
              )}
            </button>
          );
        })}

        <button
          type="button"
          title={collapsed ? 'Logout' : undefined}
          onClick={handleLogout}
          className={`mt-4 flex w-full items-center gap-3 rounded-lg border-t border-white/10 px-3 pt-4 pb-2 text-[0.8125rem] font-semibold text-slate-300 hover:text-gold-400 ${
            collapsed ? 'justify-center' : ''
          }`}
        >
          <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
          {!collapsed && <span>Logout</span>}
        </button>
      </nav>

      {!collapsed && (
        <div className="border-t border-white/10 p-4 text-xs">
          <div className="flex items-center gap-2 text-gold-400">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            <span className="font-semibold">{ROLE_LABELS[adminRole] || adminRole}</span>
          </div>
          <p className="mt-1 truncate text-slate-400">{session.user?.email}</p>
        </div>
      )}
    </div>
  );

  return (
    <div className="flex min-h-screen bg-surface-muted text-ink-primary">
      <PageMeta title={`${currentMeta.label} — Eagle Groups Admin`} noIndex />

      <aside
        className={`hidden shrink-0 bg-navy-900 text-white transition-[width] duration-200 lg:block ${
          sidebarCollapsed ? 'w-[74px]' : 'w-64'
        }`}
      >
        <div className="sticky top-0 h-screen">{renderSidebar(sidebarCollapsed)}</div>
      </aside>

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-navy-950/70 backdrop-blur-sm" onClick={() => setMobileMenuOpen(false)} />
          <aside className="relative z-10 h-full w-64 bg-navy-900 text-white shadow-2xl">
            {renderSidebar(false)}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-line-subtle bg-white px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-line-subtle text-navy-900 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate font-display text-lg font-bold text-navy-900 sm:text-xl">
                {currentMeta.label}
              </h1>
              <p className="hidden max-w-xl truncate text-xs text-ink-secondary md:block">
                {currentMeta.description}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => selectTab(newEnqCount > 0 ? 'enquiries' : 'feedback')}
              aria-label="Notifications"
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-navy-900 hover:border-gold-500"
            >
              <Bell className="h-4 w-4" />
              {totalAlerts > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-gold-500 px-1 text-[0.6rem] font-bold text-navy-950">
                  {totalAlerts}
                </span>
              )}
            </button>
            <Link
              to="/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-navy-900 hover:border-gold-500"
            >
              <span className="hidden sm:inline">View website</span>
              <ExternalLink className="h-3.5 w-3.5 text-gold-600" />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-md bg-navy-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-gold-500 hover:text-navy-950"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {toast && (
            <div
              role="status"
              className={`fixed bottom-5 right-5 z-[100] flex max-w-md items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium shadow-2xl ${
                toast.type === 'error'
                  ? 'border-red-200 bg-red-50 text-red-800'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-800'
              }`}
            >
              {toast.type === 'error' ? <AlertCircle className="h-4 w-4 shrink-0" /> : <CheckCircle2 className="h-4 w-4 shrink-0" />}
              <span>{toast.message}</span>
            </div>
          )}

          {dataLoading && (
            <p className="mb-4 text-xs font-medium text-ink-secondary">Syncing live database…</p>
          )}

          <Suspense
            fallback={
              <div className="flex min-h-[240px] items-center justify-center rounded-2xl border border-line-subtle bg-white text-sm font-medium text-ink-secondary">
                Loading section…
              </div>
            }
          >
          {activeTab === 'dashboard' && (
            <AdminDashboardTab
              pageViews={pageViews}
              enquiries={enquiries}
              feedback={feedback}
              brochures={brochures}
              services={services}
              companies={companies}
              activityLogs={activityLogs}
              onNavigate={selectTab}
            />
          )}

          {activeTab === 'company-profile' &&
            renderSubTabs(
              [
                { id: 'companies', label: 'Group Companies', icon: Building2 },
                { id: 'about', label: 'About Eagle Group', icon: Info },
              ],
              companyProfileTab,
              setCompanyProfileTab,
              'Company profile sections'
            )}

          {activeTab === 'company-profile' && companyProfileTab === 'companies' && (
            <AdminCompaniesTab
              companies={companies}
              onSaveCompany={(fields) =>
                runMutation(
                  () => supabase.from('companies').upsert(fields, { onConflict: 'slug' }),
                  `${fields.name} profile updated.`,
                  'Updated company',
                  'companies',
                  fields.slug,
                  fields.name
                )
              }
            />
          )}

          {activeTab === 'our-clients' && (
            <AdminOurClientsTab
              showToast={showToast}
              onLogActivity={logActivity}
            />
          )}

          {activeTab === 'website-content' &&
            renderSubTabs(
              [
                { id: 'home-page', label: 'Home Page', icon: Home },
                { id: 'banners', label: 'Banners', icon: LayoutTemplate },
                { id: 'brochures', label: 'Brochures', icon: FileDown },
                { id: 'presentations', label: 'Presentations', icon: Presentation },
                { id: 'visiting-cards', label: 'Visiting Cards', icon: RectangleHorizontal },
                { id: 'seo', label: 'SEO', icon: Globe },
              ],
              websiteContentTab,
              setWebsiteContentTab,
              'Website content sections'
            )}

          {activeTab === 'website-content' && websiteContentTab === 'home-page' && (
            <AdminHomePageTab
              homeContent={homeContent}
              onSaveHomeContent={(fields) =>
                runMutation(
                  () => supabase.from('site_home_content').upsert({ id: 1, ...fields }, { onConflict: 'id' }),
                  'Home Page content published.',
                  'Updated Home Page',
                  'site_home_content',
                  '1',
                  fields.hero_headline
                )
              }
            />
          )}

          {activeTab === 'company-profile' && companyProfileTab === 'about' && (
            <AdminAboutTab
              aboutContent={aboutContent}
              onSaveAbout={(fields) =>
                runMutation(
                  () => supabase.from('about_content').upsert({ id: 1, ...fields }, { onConflict: 'id' }),
                  'About Us content updated.',
                  'Updated About Us',
                  'about_content',
                  '1',
                  'Updated company profile & mission/vision'
                )
              }
            />
          )}

          {activeTab === 'escalation-matrix' && (
            <AdminEscalationTab
              showToast={showToast}
              logActivity={logActivity}
              refreshSiteData={refreshSiteData}
            />
          )}

          {activeTab === '3d-company-profile' && (
            <Admin3DProfileTab
              showToast={showToast}
              logActivity={logActivity}
              refreshSiteData={refreshSiteData}
            />
          )}

          {activeTab === 'services' && (
            <AdminItemsTab
              kind="service"
              items={services}
              onSaveItem={({ id, ...fields }) =>
                runMutation(
                  () =>
                    id
                      ? supabase.from('company_services').update(fields).eq('id', id)
                      : supabase.from('company_services').insert([fields]),
                  id ? 'Service updated.' : 'Service added.',
                  id ? 'Updated service' : 'Created service',
                  'company_services',
                  id || '',
                  fields.title
                )
              }
              onDeleteItem={(id) =>
                runMutation(
                  () => supabase.from('company_services').delete().eq('id', id),
                  'Service deleted.',
                  'Deleted service',
                  'company_services',
                  id
                )
              }
              onTogglePublish={(item) =>
                runMutation(
                  () =>
                    supabase
                      .from('company_services')
                      .update({ is_published: item.is_published === false })
                      .eq('id', item.id),
                  item.is_published === false ? 'Service published.' : 'Service hidden.',
                  item.is_published === false ? 'Published service' : 'Hidden service',
                  'company_services',
                  item.id,
                  item.title
                )
              }
              onReorder={async (curr, targ, co, to) => {
                await Promise.all([
                  supabase.from('company_services').update({ sort_order: to }).eq('id', curr.id),
                  supabase.from('company_services').update({ sort_order: co }).eq('id', targ.id),
                ]);
                await Promise.all([loadAdminData(adminRole), refreshSiteData()]);
                showToast('success', 'Order updated.');
              }}
            />
          )}

          {activeTab === 'enquiries' && (
            <AdminEnquiriesTab
              enquiries={enquiries}
              onUpdateStatus={(id, status) =>
                runMutation(
                  () => supabase.from('enquiries').update({ status }).eq('id', id),
                  `Enquiry marked as ${status}.`,
                  'Enquiry status changed',
                  'enquiries',
                  id,
                  `Status -> ${status}`
                )
              }
              onUpdateNotes={(id, internal_notes) =>
                runMutation(
                  () => supabase.from('enquiries').update({ internal_notes }).eq('id', id),
                  'Internal note saved.',
                  'Updated enquiry note',
                  'enquiries',
                  id
                )
              }
              onDeleteEnquiry={(id) =>
                runMutation(
                  () => supabase.from('enquiries').delete().eq('id', id),
                  'Enquiry deleted.',
                  'Deleted enquiry',
                  'enquiries',
                  id
                )
              }
            />
          )}

          {activeTab === 'customers' &&
            renderSubTabs(
              [
                { id: 'directory', label: 'Customer Directory', icon: ContactRound },
                {
                  id: 'feedback',
                  label: 'Customer Feedback',
                  icon: MessageSquareHeart,
                  badge: pendingFbCount,
                },
              ],
              customersTab,
              setCustomersTab,
              'Customer sections'
            )}

          {activeTab === 'customers' && customersTab === 'directory' && (
            <AdminCustomersTab
              enquiries={enquiries}
              feedback={feedback}
              onViewEnquiries={() => selectTab('enquiries')}
            />
          )}

          {activeTab === 'customers' && customersTab === 'feedback' && (
            <AdminFeedbackTab
              feedback={feedback}
              onUpdateFeedback={(id, patch) =>
                runMutation(
                  () => supabase.from('feedback').update(patch).eq('id', id),
                  'Feedback updated.',
                  'Updated feedback',
                  'feedback',
                  id,
                  JSON.stringify(patch)
                )
              }
              onDeleteFeedback={(id) =>
                runMutation(
                  () => supabase.from('feedback').delete().eq('id', id),
                  'Feedback deleted.',
                  'Deleted feedback',
                  'feedback',
                  id
                )
              }
            />
          )}

          {activeTab === 'website-content' && websiteContentTab === 'brochures' && (
            <AdminBrochuresTab
              brochures={brochures.filter(
                (item) =>
                  item.company_slug !== 'escalation-matrix' &&
                  item.company_slug !== '3d-company-profile'
              )}
              onSaveBrochure={async (payload, id = null) => {
                const { data, error } = id
                  ? await supabase
                      .from('brochures')
                      .update(payload)
                      .eq('id', id)
                      .select('*')
                      .single()
                  : await supabase
                      .from('brochures')
                      .insert([payload])
                      .select('*')
                      .single();

                if (error) {
                  const isSchemaCacheErr = error.code === 'PGRST204';
                  const fullError = {
                    step: 'brochures_save',
                    operation: id ? 'update' : 'insert',
                    code: error.code || '',
                    message: error.message || 'Database rejected the brochure record.',
                    details: error.details || '',
                    hint:
                      error.hint ||
                      (isSchemaCacheErr
                        ? "Run supabase/migrations/012_company_profile_brochures.sql (including NOTIFY pgrst, 'reload schema';) in Supabase SQL Editor."
                        : ''),
                  };
                  console.error('[Brochure DB Save Error]', fullError);
                  showToast(
                    'error',
                    `${fullError.message}${fullError.code ? ` (code: ${fullError.code})` : ''}${
                      isSchemaCacheErr
                        ? ' — Apply Migration 012 & reload Supabase schema cache.'
                        : ''
                    }`
                  );
                  return { ok: false, error: fullError };
                }

                await logActivity(
                  id ? 'Updated brochure' : 'Uploaded brochure',
                  'brochures',
                  data?.id || id || '',
                  payload.title || ''
                );
                try {
                  await Promise.all([loadAdminData(adminRole), refreshSiteData()]);
                } catch {
                  // Ignore post-save refresh failure
                }
                showToast('success', id ? 'Document updated.' : 'Document uploaded.');
                return { ok: true, data };
              }}
              onBrochureSaved={(saved) =>
                setBrochures((prev) =>
                  prev.some((item) => item.id === saved.id) ? prev : [saved, ...prev]
                )
              }
              onToggleBrochure={(b) =>
                runMutation(
                  () => supabase.from('brochures').update({ is_published: !b.is_published }).eq('id', b.id),
                  b.is_published ? 'Brochure hidden.' : 'Brochure published.',
                  'Toggled brochure',
                  'brochures',
                  b.id,
                  b.title
                )
              }
              onDeleteBrochure={async (b) => {
                const deleted = await runMutation(
                  () => supabase.from('brochures').delete().eq('id', b.id),
                  'Brochure deleted.',
                  'Deleted brochure',
                  'brochures',
                  b.id,
                  b.title
                );
                if (deleted) {
                  const paths = [b.file_path, b.cover_image_path].filter(Boolean);
                  if (paths.length) {
                    const { error: rmErr } = await supabase.storage.from('site-media').remove(paths);
                    if (rmErr) console.warn('[Brochure Delete Storage Error]', rmErr);
                  }
                }
              }}
              onRefresh={async () => {
                await Promise.all([loadAdminData(adminRole), refreshSiteData()]);
              }}
              onNotify={showToast}
            />
          )}

          {activeTab === 'website-content' && websiteContentTab === 'presentations' && (
            <AdminPresentationsTab
              presentations={presentations}
              companies={companies}
              onRefresh={async () => {
                await Promise.all([loadAdminData(adminRole), refreshSiteData()]);
              }}
              onNotify={showToast}
            />
          )}

          {activeTab === 'website-content' && websiteContentTab === 'visiting-cards' && (
            <AdminVisitingCardsTab
              cards={visitingCards}
              onSaveCard={async (id, payload) => {
                const operation = id ? 'update' : 'insert';
                const { data, error } = id
                  ? await supabase
                      .from('visiting_cards')
                      .update(payload)
                      .eq('id', id)
                      .select('*')
                      .single()
                  : await supabase
                      .from('visiting_cards')
                      .insert([payload])
                      .select('*')
                      .single();

                if (error) {
                  const fullError = {
                    step: 'visiting_cards_save',
                    operation,
                    code: error.code || '',
                    message: error.message || 'Unknown database error.',
                    details: error.details || '',
                    hint: error.hint || '',
                  };
                  console.error('[Visiting Card DB Save Error]', fullError);
                  const summary = [
                    fullError.message,
                    fullError.code ? `(code: ${fullError.code})` : '',
                    fullError.details ? `Details: ${fullError.details}` : '',
                    fullError.hint ? `Hint: ${fullError.hint}` : '',
                  ]
                    .filter(Boolean)
                    .join(' ');
                  showToast('error', summary);
                  return { ok: false, error: fullError };
                }

                await logActivity(
                  id ? 'Updated visiting card' : 'Published visiting card',
                  'visiting_cards',
                  data?.id || id || '',
                  `${payload.manager_name} — ${payload.company_slug}`
                );
                try {
                  await Promise.all([loadAdminData(adminRole), refreshSiteData()]);
                } catch {
                  // Database write succeeded; refresh failure should not trigger rollback.
                }
                showToast('success', id ? 'Visiting card updated.' : 'Visiting card published.');
                return { ok: true, data };
              }}
              onToggleCard={(card) =>
                runMutation(
                  () =>
                    supabase
                      .from('visiting_cards')
                      .update({ is_published: !card.is_published })
                      .eq('id', card.id),
                  card.is_published ? 'Visiting card hidden.' : 'Visiting card published.',
                  'Toggled visiting card',
                  'visiting_cards',
                  card.id,
                  card.manager_name
                )
              }
              onDeleteCard={async (card) => {
                const paths = [
                  card.photo_path,
                  card.logo_path,
                  card.front_image_path,
                  card.back_image_path,
                  card.original_file_path,
                ].filter(Boolean);
                if (paths.length) {
                  const { error: storageError } = await supabase.storage
                    .from('site-media')
                    .remove(paths);
                  if (storageError) {
                    showToast('error', `Could not delete card files: ${storageError.message}`);
                    return false;
                  }
                }
                return runMutation(
                  () => supabase.from('visiting_cards').delete().eq('id', card.id),
                  'Visiting card deleted.',
                  'Deleted visiting card',
                  'visiting_cards',
                  card.id,
                  card.manager_name
                );
              }}
              onNotify={showToast}
            />
          )}

          {activeTab === 'image-gallery' && (
            <AdminMediaTab
              mediaItems={mediaItems}
              homeContent={homeContent}
              userId={session.user?.id}
              onRefresh={() => loadAdminData(adminRole)}
              onAssignEnterpriseMedia={(partial) =>
                runMutation(
                  () =>
                    supabase
                      .from('site_home_content')
                      .upsert({ id: 1, ...homeContent, ...partial }, { onConflict: 'id' }),
                  'Hero media updated.',
                  'Updated hero media',
                  'site_home_content',
                  '1',
                  Object.keys(partial).join(', ')
                )
              }
              onUpdateMediaMeta={(id, patch) =>
                runMutation(
                  () => supabase.from('media_library').update(patch).eq('id', id),
                  'Media updated.',
                  'Updated media metadata',
                  'media_library',
                  id,
                  patch.title
                )
              }
              onNotify={showToast}
            />
          )}

          {activeTab === 'website-content' && websiteContentTab === 'banners' && (
            <AdminBannersTab
              banners={banners}
              onSaveBanner={({ id, ...fields }) =>
                runMutation(
                  () =>
                    id
                      ? supabase.from('banners').update(fields).eq('id', id)
                      : supabase.from('banners').insert([fields]),
                  id ? 'Banner updated.' : 'Banner added.',
                  id ? 'Updated banner' : 'Created banner',
                  'banners',
                  id || '',
                  fields.heading
                )
              }
              onDeleteBanner={(id) =>
                runMutation(
                  () => supabase.from('banners').delete().eq('id', id),
                  'Banner deleted.',
                  'Deleted banner',
                  'banners',
                  id
                )
              }
            />
          )}

          {activeTab === 'website-content' && websiteContentTab === 'seo' && (
            <AdminSeoTab
              seoRows={seoRows}
              onSaveSeo={(fields) =>
                runMutation(
                  () => supabase.from('seo_settings').upsert(fields, { onConflict: 'page_slug' }),
                  'SEO settings saved.',
                  'Updated SEO',
                  'seo_settings',
                  fields.page_slug,
                  fields.page_title
                )
              }
            />
          )}

          {activeTab === 'users' && (
            <AdminUsersTab
              currentUserId={session.user?.id}
              role={adminRole}
              users={adminUsers}
              onAddUserByEmail={async (targetEmail, targetRole, targetFullName) => {
                const { error } = await supabase.rpc('admin_add_user_by_email', {
                  target_email: targetEmail,
                  target_role: targetRole,
                  target_full_name: targetFullName,
                });
                if (error) {
                  showToast('error', error.message);
                  return false;
                }
                await logActivity('Authorized user', 'admin_users', targetEmail, `Role: ${targetRole}`);
                await loadAdminData(adminRole);
                showToast('success', `Granted ${ROLE_LABELS[targetRole]} access to ${targetEmail}.`);
                return true;
              }}
              onUpdateUser={(userId, patch) =>
                runMutation(
                  () => supabase.from('admin_users').update(patch).eq('user_id', userId),
                  'User updated.',
                  'Updated user',
                  'admin_users',
                  userId,
                  JSON.stringify(patch)
                )
              }
              onRemoveUser={(userId) =>
                runMutation(
                  () => supabase.from('admin_users').delete().eq('user_id', userId),
                  'Admin access revoked.',
                  'Revoked user access',
                  'admin_users',
                  userId
                )
              }
              onNotify={showToast}
            />
          )}

          {activeTab === 'contact' && (
            <AdminSettingsTab
              settings={settings}
              onSaveSettings={(fields) =>
                runMutation(
                  () => supabase.from('site_settings').upsert({ id: 1, ...fields }, { onConflict: 'id' }),
                  'Website settings saved.',
                  'Updated website settings',
                  'site_settings',
                  '1',
                  fields.email
                )
              }
            />
          )}

          {activeTab === 'reports' &&
            renderSubTabs(
              [
                { id: 'overview', label: 'Reports Overview', icon: BarChart3 },
                ...(['super_admin', 'admin'].includes(adminRole)
                  ? [{ id: 'activity-logs', label: 'Activity Logs', icon: Activity }]
                  : []),
              ],
              reportsTab,
              setReportsTab,
              'Report sections'
            )}

          {activeTab === 'reports' && reportsTab === 'overview' && (
            <AdminReportsTab
              pageViews={pageViews}
              enquiries={enquiries}
              feedback={feedback}
              services={services}
              companies={companies}
              mediaItems={mediaItems}
              brochures={brochures}
            />
          )}

          {activeTab === 'reports' && reportsTab === 'activity-logs' && (
            <AdminActivityLogsTab logs={activityLogs} />
          )}
          </Suspense>
        </main>
      </div>
    </div>
  );
}
