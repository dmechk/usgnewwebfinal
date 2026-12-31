




/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useRef, lazy, Suspense } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Language,
  SaccoProduct,
  LeaderMember,
  Announcement,
  ApplicationRecord,
  InstitutionMoment,
  ThemeColor,
  SaccoContactInfo,
  NavItemConfig,
  SystemImagesConfig,
  BranchOutpost,
  ManagerMessage,
  JobPosting,
  JobApplication,
  CommunityImpactStory,
  HomeVideoItem,
  HeroContentConfig,
  HomeMetricItem,
  AboutContentConfig,
  AboutValueItem,
  PartnerItem,
  SocialMediaItem,
  ContactInquiry,
  EmploymentTypeItem,
  QualificationItem,
  EmployeeOfTheYear,
  DropdownGroupKey,
  DropdownOptionItem,
  DropdownOptionsConfig,
  HeaderAdvertsConfig,
} from './types';
import {
  SACCO_INFO,
  INITIAL_NAV_ITEMS,
  INITIAL_HEADER_ADVERTS,
  INITIAL_SYSTEM_IMAGES,
  SACCO_PRODUCTS,
  INITIAL_LEADERS,
  ANNOUNCEMENTS,
  INITIAL_APPLICATIONS,
  INITIAL_MOMENTS,
  THEME_OPTIONS,
  INITIAL_MANAGER_MESSAGES,
  INITIAL_JOB_POSTINGS,
  INITIAL_JOB_APPLICATIONS,
  TESTIMONIALS,
  INITIAL_HERO_CONTENT,
  INITIAL_HOME_METRICS,
  INITIAL_ABOUT_CONTENT,
  INITIAL_PARTNERS,
  INITIAL_SOCIAL_LINKS,
  INITIAL_CONTACT_INQUIRIES,
  INITIAL_EMPLOYMENT_TYPES,
  INITIAL_QUALIFICATIONS,
  INITIAL_EMPLOYEE_OF_THE_YEAR,
  INITIAL_DROPDOWN_OPTIONS,
} from './data/saccoData';
import {
  getDropdownOptionsConfig,
  mergeDropdownOptions,
  saveDropdownOptionsLocal,
} from './utils/dropdownOptions';
import {
  isCareerClosed,
  isCareerDeadlineReached,
  normalizeCareerDeadline,
  normalizeCareerDateStorage,
  getCareerStatusInfo,
} from './utils/careerStatus';
import { BRANCHES_DATA } from './data/saccoData';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { Metrics } from './components/Metrics';
import { AboutUs } from './components/AboutUs';
import { ProductCatalog } from './components/ProductCatalog';
import { ManagerMessageCard } from './components/ManagerMessageCard';
import { HomeVideoSection } from './components/HomeVideoSection';
import { ImpactStories } from './components/ImpactStories';
import { BestEmployeeCard } from './components/BestEmployeeCard';

import { BoardAndManagers } from './components/BoardAndManagers';
import { Gallery } from './components/Gallery';
const PhotoDetailPage = lazy(() =>
  import('./components/PhotoDetailPage').then((m) => ({ default: m.PhotoDetailPage }))
);
import { CareersSection } from './components/CareersSection';
const JobApplyPage = lazy(() =>
  import('./components/JobApplyPage').then((m) => ({ default: m.JobApplyPage }))
);
const JobDetailsPage = lazy(() =>
  import('./components/JobDetailsPage').then((m) => ({ default: m.JobDetailsPage }))
);
import { BranchLocator } from './components/BranchLocator';
import { GovernanceAndNews } from './components/GovernanceAndNews';
const AccountApplicationModal = lazy(() =>
  import('./components/AccountApplicationModal').then((m) => ({ default: m.AccountApplicationModal }))
);
const ManagerLoginModal = lazy(() =>
  import('./components/ManagerLoginModal').then((m) => ({ default: m.ManagerLoginModal }))
);
const AdminConsoleModal = lazy(() =>
  import('./components/AdminConsoleModal').then((m) => ({ default: m.AdminConsoleModal }))
);
import { ContactSection } from './components/ContactSection';
const ChatWidget = lazy(() =>
  import('./components/ChatWidget').then((m) => ({ default: m.ChatWidget }))
);
import { Footer } from './components/Footer';
import { Shield, Phone, ImageIcon, Compass, Settings, Quote, Briefcase, Eye, ArrowRight, LayoutGrid, Users, Video, Archive, Layers, UserCheck, Bell, LayoutDashboard } from 'lucide-react';
import { API_BASE_URL, authApi, galleryApi, newsApi, careersApi, applicantsApi, inquiryService, applicationsApi, getUploadUrl, clearAuthToken, getAuthToken, settingsApi } from './services/api';
import {
  ADMIN_ROUTE_TAB_MAP,
  getDefaultTabForRole,
  isReadOnlyRole,
  isTabAuthorizedForRole,
  normalizeRole,
} from './utils/rbac';
import {
  fetchBestEmployees,
  createBestEmployee,
  updateBestEmployee,
  deleteBestEmployee,
  restoreDefaultBestEmployee,
  isMongoObjectId,
} from './services/bestEmployee.service';

export default function App() {
  const [currentLang, setCurrentLang] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem('ubumwe_lang') as Language;
      if (['en', 'rw', 'fr'].includes(saved)) {
        return saved;
      }
      return 'en';
    } catch {
      return 'en';
    }
  });

  const handleLanguageChange = (lang: Language) => {
    setCurrentLang(lang);
    try {
      localStorage.setItem('ubumwe_lang', lang);
    } catch { }
  };

  // Router hooks for navigation syncing and Role-Based Admin Route Protection
  const navigate = useNavigate();
  const location = useLocation();

  // Theme Color State — default: Obsidian Dark Black
  const [currentTheme, setCurrentTheme] = useState<ThemeColor>(() => {
    try {
      const saved = localStorage.getItem('ubumwe_theme_color') as ThemeColor;
      if (['emerald', 'ochre', 'blue', 'teal', 'terracotta', 'charcoal', 'black'].includes(saved)) {
        // Apply immediately to avoid flash of wrong theme
        document.documentElement.setAttribute('data-theme', saved);
        document.body.setAttribute('data-theme', saved);
        return saved;
      }
      // First-time visit: default to dark black
      document.documentElement.setAttribute('data-theme', 'black');
      document.body.setAttribute('data-theme', 'black');
      return 'black';
    } catch {
      return 'black';
    }
  });

  // Dedicated View Navigation State: 'all' or specific section id ('hero', 'about', 'products', 'leadership', 'announcements', 'gallery', 'careers', 'branches', 'contact')
  const [activeView, setActiveView] = useState<string>('all');

  // Navigation handler using react-router with automatic scroll to top
  const handleNavigateToSection = (sectionId: string) => {
    const isAboutSubSection = ['mission', 'vision', 'history', 'objectives'].includes(sectionId);
    if (isAboutSubSection) {
      setActiveView('about');
      navigate('/about');
      setTimeout(() => {
        const el = document.getElementById(sectionId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else {
          window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
        }
      }, 100);
      return;
    }

    const targetPath = sectionId === 'all' ? '/' : `/${sectionId}`;
    const currentPath = location.pathname.replace(/^\//, '') || 'all';

    if (currentPath === sectionId || (currentPath === 'all' && (sectionId === 'hero' || sectionId === 'all'))) {
      window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
    } else {
      navigate(targetPath);
      window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
      setTimeout(() => {
        window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
      }, 50);
    }
  };


  // ── Keep-alive ping: prevents Render free-tier cold starts ───────────────
  useEffect(() => {
    const healthUrl = `${API_BASE_URL.replace(/\/api(\/v\d+)?$/i, '')}/api/health`;
    const ping = () => fetch(healthUrl, { method: 'GET', cache: 'no-store' }).catch(() => { });
    ping(); // immediate ping on load
    const id = setInterval(ping, 8 * 60 * 1000); // every 8 minutes
    return () => clearInterval(id);
  }, []);
  // ─────────────────────────────────────────────────────────────────────────

  // Modal Visibility States
  const [isMembershipModalOpen, setIsMembershipModalOpen] = useState(false);
  const [isManagerLoginModalOpen, setIsManagerLoginModalOpen] = useState(false);
  const [isAdminConsoleOpen, setIsAdminConsoleOpen] = useState(false);
  const [adminConsoleInitialTab, setAdminConsoleInitialTab] = useState<
    'overview' | 'users' | 'contact' | 'pictures' | 'navigation' | 'leaders' | 'moments' | 'products' | 'announcements' | 'applications' | 'careers' | 'job-applicants' | 'theme' | 'guide' | 'branches' | 'inquiries' | 'messages' | 'impact' | 'videos' | 'home-hero' | 'home-metrics' | 'about' | 'partners' | 'employment-types' | 'qualifications' | 'archive' | 'ai-assistant' | 'settings'
  >('overview');
  const [isPreviewingWebsite, setIsPreviewingWebsite] = useState(false);

  // Authentication State (Manager: Mbitsemunda Phocas / Board: Wellarse, Bartazal)
  const [isManagerLoggedIn, setIsManagerLoggedIn] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem('ubumwe_manager_session') === 'true';
    } catch {
      return false;
    }
  });
  const [sessionExpiredNotice, setSessionExpiredNotice] = useState(false);
  const lastActivityRef = useRef<number>(Date.now());
  const logoutRef = useRef<() => void>(() => {});
  const [managerName, setManagerName] = useState<string>(() => {
    try {
      const stored = sessionStorage.getItem('ubumwe_manager_name');
      if (stored && !stored.includes('Beata')) {
        return stored;
      }
      return 'Mbitsemunda Phocas (Manager)';
    } catch {
      return 'Mbitsemunda Phocas (Manager)';
    }
  });

  // ---------- Best Employee of the Year (Awardee) state ----------
  const [bestEmployees, setBestEmployees] = useState<EmployeeOfTheYear[]>(() => {
    try {
      const saved = localStorage.getItem('ubumwe_best_employees');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch { }
    return [];
  });
  const [selectedBestEmployeeId, setSelectedBestEmployeeId] = useState<string | null>(null);

  const persistBestEmployeesCache = useCallback((list: EmployeeOfTheYear[]) => {
    try {
      localStorage.setItem('ubumwe_best_employees', JSON.stringify(list));
    } catch { }
  }, []);

  const bestEmployee: EmployeeOfTheYear | null =
    (selectedBestEmployeeId
      ? bestEmployees.find((e) => e.id === selectedBestEmployeeId)
      : undefined) ||
    bestEmployees.find((e) => e.active) ||
    bestEmployees[0] ||
    null;

  // Load best employees on mount (fallback to cached/initial static data only if backend unreachable)
  useEffect(() => {
    fetchBestEmployees()
      .then((employees) => {
        setBestEmployees(employees);
        persistBestEmployeesCache(employees);
      })
      .catch(() => {
        setBestEmployees((prev) => {
          if (prev.length > 0) return prev;
          const fallback = INITIAL_EMPLOYEE_OF_THE_YEAR ? [INITIAL_EMPLOYEE_OF_THE_YEAR] : [];
          persistBestEmployeesCache(fallback);
          return fallback;
        });
      });
  }, [persistBestEmployeesCache]);

  // CRUD handlers for About Us & Admin Console
  const handleCreateEmployeeOfTheYear = async (employee: Omit<EmployeeOfTheYear, 'id'> & { id?: string }) => {
    let created: EmployeeOfTheYear;
    try {
      created = await createBestEmployee(employee);
    } catch (err) {
      console.warn('[BestEmployee] Backend create failed, saving locally:', err);
      created = {
        ...employee,
        id: employee.id || `eoty-${Date.now()}`,
      } as EmployeeOfTheYear;
    }
    setBestEmployees((prev) => {
      const next = [created, ...prev.filter((e) => e.id !== created.id)];
      persistBestEmployeesCache(next);
      return next;
    });
    setSelectedBestEmployeeId(created.id);
  };

  const handleUpdateEmployeeOfTheYear = async (updates: Partial<EmployeeOfTheYear>, targetId?: string) => {
    const id = targetId || bestEmployee?.id;
    if (!id) return;
    const existing = bestEmployees.find((e) => e.id === id) || bestEmployee;
    let updated: EmployeeOfTheYear;

    try {
      if (isMongoObjectId(id)) {
        updated = await updateBestEmployee(id, updates);
      } else if (existing) {
        // Promote offline fallback item into MongoDB on first edit
        const { id: _oldId, ...rest } = { ...existing, ...updates };
        updated = await createBestEmployee(rest);
      } else {
        return;
      }
    } catch (err) {
      console.warn('[BestEmployee] Backend update failed, applying locally:', err);
      if (!existing) return;
      updated = { ...existing, ...updates };
    }

    setBestEmployees((prev) => {
      const next = prev.map((e) => (e.id === id ? updated : e));
      persistBestEmployeesCache(next);
      return next;
    });
    setSelectedBestEmployeeId(updated.id);
  };

  const handleDeleteBestEmployee = async (targetId?: string) => {
    const id = targetId || bestEmployee?.id;
    if (!id) return;
    if (isMongoObjectId(id)) {
      try {
        await deleteBestEmployee(id);
      } catch (err) {
        console.warn('[BestEmployee] Backend delete failed, removing locally:', err);
      }
    }
    setBestEmployees((prev) => {
      const next = prev.filter((e) => e.id !== id);
      persistBestEmployeesCache(next);
      if (selectedBestEmployeeId === id) {
        setSelectedBestEmployeeId(next[0]?.id ?? null);
      }
      return next;
    });
  };

  const handleDeleteEmployeeOfTheYear = handleDeleteBestEmployee;

  const handleRestoreDefaultEmployeeOfTheYear = async () => {
    let restored: EmployeeOfTheYear;
    try {
      restored = await restoreDefaultBestEmployee();
    } catch (err) {
      console.warn('[BestEmployee] Backend restore failed, using initial data:', err);
      restored = INITIAL_EMPLOYEE_OF_THE_YEAR;
    }
    setBestEmployees((prev) => {
      const next = [restored, ...prev.filter((e) => e.id !== restored.id)];
      persistBestEmployeesCache(next);
      return next;
    });
    setSelectedBestEmployeeId(restored.id);
  };



  // Logged-in user details (role, permissions) from backend JWT
  // Logged-in user details (role, permissions, profilePhoto) from backend JWT
  const [loggedInUser, setLoggedInUser] = useState<{
    id?: string;
    name: string;
    email: string;
    role: string;
    phone?: string;
    department?: string;
    profilePhoto?: string;
    permissions?: string[];
    dashboardUrl?: string;
  } | null>(() => {
    try {
      const stored = sessionStorage.getItem('ubumwe_auth_user');
      if (stored) return JSON.parse(stored);
      return null;
    } catch {
      return null;
    }
  });

  // ── Role-protected routing: placed AFTER all state declarations to avoid TDZ ──
  useEffect(() => {
    const rawPath = location.pathname.replace(/^\//, '');

    if (rawPath.startsWith('admin')) {
      if (!isManagerLoggedIn) {
        // Not logged in -> show login modal and stay on home
        setIsManagerLoginModalOpen(true);
        setActiveView('all');
      } else {
        const role = normalizeRole(
          loggedInUser?.role ||
          sessionStorage.getItem('ubumwe_user_role') ||
          'ADMIN_IT'
        );

        const slug = rawPath.replace(/^admin\/?/, '').split('/')[0] || 'dashboard';
        const mappedTab = ADMIN_ROUTE_TAB_MAP[slug] || getDefaultTabForRole(role);
        const safeTab = isTabAuthorizedForRole(mappedTab, role)
          ? mappedTab
          : getDefaultTabForRole(role);

        if (safeTab !== mappedTab) {
          navigate('/admin/dashboard', { replace: true });
        }

        setAdminConsoleInitialTab(safeTab as any);
        setIsAdminConsoleOpen(true);
        setActiveView('all');
      }
    } else {
      const isAboutSub = ['mission', 'vision', 'history', 'objectives'].includes(rawPath);
      if (isAboutSub) {
        setActiveView('about');
        setTimeout(() => {
          const el = document.getElementById(rawPath);
          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 120);
      } else {
        setActiveView(rawPath || 'all');
      }
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname, isManagerLoggedIn, loggedInUser?.role]);

  // Dynamic Contact & Organization Information
  const [saccoInfo, setSaccoInfo] = useState<SaccoContactInfo>(() => {
    try {
      const saved = localStorage.getItem('ubumwe_sacco_info');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (!parsed.email || parsed.email === 'info@ubumwesacco.rw') {
          parsed.email = 'ubumwesaccogakenke@gmail.com';
        }
        if (!parsed.supportEmail || parsed.supportEmail === 'info@ubumwesacco.rw') {
          parsed.supportEmail = 'ubumwesaccogakenke@gmail.com';
        }
        if (parsed.rcaRegistration === 'RCA / COOP / 042 / 2011') {
          parsed.rcaRegistration = '';
        }
        if (parsed.yearFounded === 2026) {
          parsed.yearFounded = 2011;
        }
        return { ...SACCO_INFO, ...parsed };
      }
      return SACCO_INFO;
    } catch {
      return SACCO_INFO;
    }
  });

  // Dynamic Navigation Items (Ensuring Careers is present)
  const [navItems, setNavItems] = useState<NavItemConfig[]>(() => {
    try {
      const saved = localStorage.getItem('ubumwe_nav_items');
      if (saved) {
        const parsed: NavItemConfig[] = JSON.parse(saved);
        if (!parsed.some((n) => n.id === 'nav-careers' || n.targetSection === 'careers')) {
          // Insert Careers right before Branches
          const branchIdx = parsed.findIndex((n) => n.targetSection === 'branches');
          const insertIdx = branchIdx !== -1 ? branchIdx : parsed.length - 1;
          parsed.splice(insertIdx, 0, {
            id: 'nav-careers',
            labelEn: 'Careers',
            labelRw: 'Imirimo',
            targetSection: 'careers',
            visible: true,
          });
        }
        return parsed;
      }
      return INITIAL_NAV_ITEMS;
    } catch {
      return INITIAL_NAV_ITEMS;
    }
  });

  // Dynamic System Images (Hero, Leaders, Moments, Co-op Photos)
  const [systemImages, setSystemImages] = useState<SystemImagesConfig>(() => {
    try {
      const saved = localStorage.getItem('ubumwe_system_images');
      if (saved) {
        const parsed = JSON.parse(saved);
        // Self-heal stale logo if pointing to non-existent .jpg
        if (parsed.saccoLogo && parsed.saccoLogo.endsWith('.jpg') && parsed.saccoLogo.includes('ubumwe_sacco_logo')) {
          parsed.saccoLogo = INITIAL_SYSTEM_IMAGES.saccoLogo;
        }
        return { ...INITIAL_SYSTEM_IMAGES, ...parsed };
      }
      return INITIAL_SYSTEM_IMAGES;
    } catch {
      return INITIAL_SYSTEM_IMAGES;
    }
  });

  // Dynamic Leaders (Wellarse, Mbitsemunda Phocas, Bartazal)
  const [leaders, setLeaders] = useState<LeaderMember[]>(() => {
    try {
      const version = localStorage.getItem('ubumwe_leaders_version');
      const saved = localStorage.getItem('ubumwe_leaders');
      if (version === 'v5' && saved) {
        return JSON.parse(saved);
      }
      localStorage.setItem('ubumwe_leaders_version', 'v5');
      localStorage.setItem('ubumwe_leaders', JSON.stringify(INITIAL_LEADERS));
      return INITIAL_LEADERS;
    } catch {
      return INITIAL_LEADERS;
    }
  });

  const [products, setProducts] = useState<SaccoProduct[]>(() => {
    try {
      const saved = localStorage.getItem('ubumwe_products');
      return saved ? JSON.parse(saved) : SACCO_PRODUCTS;
    } catch {
      return SACCO_PRODUCTS;
    }
  });

  const [announcements, setAnnouncements] = useState<Announcement[]>(() => {
    try {
      const saved = localStorage.getItem('ubumwe_announcements');
      return saved ? JSON.parse(saved) : ANNOUNCEMENTS;
    } catch {
      return ANNOUNCEMENTS;
    }
  });

  const [moments, setMoments] = useState<InstitutionMoment[]>(() => {
    try {
      const saved = localStorage.getItem('ubumwe_moments');
      return saved ? JSON.parse(saved) : INITIAL_MOMENTS;
    } catch {
      return INITIAL_MOMENTS;
    }
  });

  // Dedicated photo page route detection: /photos/:id or /photo/:id
  const isPhotoRoute = activeView.startsWith('photos/') || activeView.startsWith('photo/');
  const currentPhotoMomentId = isPhotoRoute ? activeView.replace(/^photos?\//, '') : null;
  const currentPhotoMoment = currentPhotoMomentId
    ? moments.find((m) => m.id === currentPhotoMomentId) || null
    : null;

  // Dedicated careers & apply route detection: /careers, /careers/:jobId, /careers/apply/:jobId
  const isCareersApplyRoute = activeView.startsWith('careers/apply/');
  const isCareersJobRoute = activeView.startsWith('careers/') && !isCareersApplyRoute;
  const routeJobId = isCareersApplyRoute
    ? activeView.replace('careers/apply/', '')
    : isCareersJobRoute
      ? activeView.replace('careers/', '')
      : null;


  const [applications, setApplications] = useState<ApplicationRecord[]>([]);

  const [branches, setBranches] = useState<BranchOutpost[]>(() => {
    try {
      const version = localStorage.getItem('ubumwe_branches_version');
      const saved = localStorage.getItem('ubumwe_branches');
      if (version === 'v19_3' && saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length >= 19) {
          return parsed;
        }
      }
      localStorage.setItem('ubumwe_branches_version', 'v19_3');
      localStorage.setItem('ubumwe_branches', JSON.stringify(BRANCHES_DATA));
      return BRANCHES_DATA;
    } catch {
      return BRANCHES_DATA;
    }
  });

  // Customer inquiries are loaded from MongoDB via backend API (never stored in localStorage)
  const [contactInquiries, setContactInquiries] = useState<ContactInquiry[]>(INITIAL_CONTACT_INQUIRIES);

  // Dynamic Manager & Leadership Messages
  const [managerMessages, setManagerMessages] = useState<ManagerMessage[]>(() => {
    try {
      const saved = localStorage.getItem('ubumwe_manager_messages');
      if (saved) {
        const parsed: ManagerMessage[] = JSON.parse(saved);
        return parsed.map((m) => {
          if (m.id === 'msg-about-001') {
            return { ...m, showOnHome: true, showOnAbout: false };
          }
          return m;
        });
      }
      return INITIAL_MANAGER_MESSAGES;
    } catch {
      return INITIAL_MANAGER_MESSAGES;
    }
  });

  // Dynamic Employment Types (CRUD by Admin)
  const [employmentTypes, setEmploymentTypes] = useState<EmploymentTypeItem[]>(() => {
    try {
      const saved = localStorage.getItem('ubumwe_employment_types');
      return saved ? JSON.parse(saved) : INITIAL_EMPLOYMENT_TYPES;
    } catch {
      return INITIAL_EMPLOYMENT_TYPES;
    }
  });

  // Dynamic Qualifications (CRUD by Admin)
  const [qualifications, setQualifications] = useState<QualificationItem[]>(() => {
    try {
      const saved = localStorage.getItem('ubumwe_qualifications');
      return saved ? JSON.parse(saved) : INITIAL_QUALIFICATIONS;
    } catch {
      return INITIAL_QUALIFICATIONS;
    }
  });

  // System-wide Dropdown Menu Options (CRUD by Admin)
  const [dropdownOptions, setDropdownOptions] = useState<DropdownOptionsConfig>(() =>
    getDropdownOptionsConfig()
  );



  // Dynamic Job Postings (Careers) — automatically archives expired vacancies while preserving hidden state
  const [jobPostings, setJobPostings] = useState<JobPosting[]>(() => {
    try {
      const saved = localStorage.getItem('ubumwe_job_postings');
      const list: JobPosting[] = saved ? JSON.parse(saved) : INITIAL_JOB_POSTINGS;
      return list.map((j) => {
        const cleanDeadline = normalizeCareerDateStorage(j.deadline) || j.deadline;
        const cleanPosted = normalizeCareerDateStorage(j.postedDate) || j.postedDate;
        const expired = isCareerDeadlineReached(cleanDeadline);
        const resolvedStatus: JobPosting['status'] =
          j.status === 'hidden'
            ? 'hidden'
            : expired
              ? 'archived'
              : j.status;
        return {
          ...j,
          deadline: cleanDeadline,
          postedDate: cleanPosted,
          status: resolvedStatus,
        };
      });
    } catch {
      return INITIAL_JOB_POSTINGS;
    }
  });

  // Dynamic Job Applications Received (loaded directly from MongoDB via backend API, never stored in localStorage)
  const [jobApplications, setJobApplications] = useState<JobApplication[]>(INITIAL_JOB_APPLICATIONS);

  // Dynamic Community Impact Stories (CRUD)
  const [communityStories, setCommunityStories] = useState<CommunityImpactStory[]>(() => {
    try {
      const saved = localStorage.getItem('ubumwe_community_stories');
      return saved ? JSON.parse(saved) : TESTIMONIALS;
    } catch {
      return TESTIMONIALS;
    }
  });

  // Dynamic Client Attraction Videos (Optional on Home Page)
  const [homeVideos, setHomeVideos] = useState<HomeVideoItem[]>(() => {
    try {
      const saved = localStorage.getItem('ubumwe_home_videos');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Dynamic Hero Content (Headlines, CTA Text)
  const [heroContent, setHeroContent] = useState<HeroContentConfig>(() => {
    try {
      const saved = localStorage.getItem('ubumwe_hero_content');
      return saved ? JSON.parse(saved) : INITIAL_HERO_CONTENT;
    } catch {
      return INITIAL_HERO_CONTENT;
    }
  });

  // Dynamic Home Metrics (CRUD)
  const [homeMetrics, setHomeMetrics] = useState<HomeMetricItem[]>(() => {
    try {
      const saved = localStorage.getItem('ubumwe_home_metrics');
      return saved ? JSON.parse(saved) : INITIAL_HOME_METRICS;
    } catch {
      return INITIAL_HOME_METRICS;
    }
  });

  // Dynamic About Us Content (Story, Values)
  const [aboutContent, setAboutContent] = useState<AboutContentConfig>(() => {
    try {
      const saved = localStorage.getItem('ubumwe_about_content');
      return saved ? JSON.parse(saved) : INITIAL_ABOUT_CONTENT;
    } catch {
      return INITIAL_ABOUT_CONTENT;
    }
  });

  // Dynamic Partners & Collaborators (CRUD)
  const [partners, setPartners] = useState<PartnerItem[]>(() => {
    try {
      const saved = localStorage.getItem('ubumwe_partners');
      if (saved) {
        const parsed: PartnerItem[] = JSON.parse(saved);
        // Always restore bundled asset logoUrl for known partners —
        // localStorage stores plain path strings but Vite hashes asset URLs at build time.
        const restored = parsed.map((item) => {
          const def = INITIAL_PARTNERS.find((p) => p.id === item.id);
          if (def) {
            // Always use the fresh bundled logoUrl for known partners
            return { ...item, logoUrl: def.logoUrl };
          }
          return item;
        });
        // Merge any default partners not yet in localStorage
        INITIAL_PARTNERS.forEach((def) => {
          if (!restored.find((p) => p.id === def.id)) {
            restored.push(def);
          }
        });
        return restored;
      }
      return INITIAL_PARTNERS;
    } catch {
      return INITIAL_PARTNERS;
    }
  });

  // Dynamic Header Marquee Adverts (CRUD + Visibility Toggle)
  const [headerAdverts, setHeaderAdverts] = useState<HeaderAdvertsConfig>(() => {
    try {
      const saved = localStorage.getItem('ubumwe_header_adverts');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && Array.isArray(parsed.items)) {
          return parsed;
        }
      }
      return INITIAL_HEADER_ADVERTS;
    } catch {
      return INITIAL_HEADER_ADVERTS;
    }
  });

  // Dynamic Social Media Profiles (CRUD)
  const [socialLinks, setSocialLinks] = useState<SocialMediaItem[]>(() => {
    try {
      const saved = localStorage.getItem('ubumwe_social_links');
      return saved ? JSON.parse(saved) : INITIAL_SOCIAL_LINKS;
    } catch {
      return INITIAL_SOCIAL_LINKS;
    }
  });

  // Pre-fill loan calculator detail state
  const [prefillLoan, setPrefillLoan] = useState<{
    amount: number;
    tenureMonths: number;
    loanType: string;
    monthlyPayment: number;
  } | null>(null);
  const [prefillProductType, setPrefillProductType] = useState<string>('');

  // ── Backend-first persistence: save each settings section to MongoDB ──────
  // localStorage is kept as a fast local cache for offline resilience.
  // Backend saves only fire after mount (skip the initial render) to avoid
  // hammering the API with the default values on first load.
  const isMounted = React.useRef(false);
  React.useEffect(() => { isMounted.current = true; }, []);

  // Helper: save a section to backend (authenticated users only) + local cache
  const saveSectionToBackend = useCallback((section: string, value: any, localKey?: string) => {
    // Cache locally first (fast, always works)
    if (localKey) {
      try { localStorage.setItem(localKey, JSON.stringify(value)); } catch { /* quota */ }
    }
    // Save to backend only after initial mount and if user is authenticated
    if (!isMounted.current) return;
    const token = sessionStorage.getItem('ubumwe_access_token');
    if (!token) return; // Skip network call if visitor is not logged in

    settingsApi.updateSection(section, value).catch((err) => {
      console.warn(`[Settings] Failed to save "${section}" to backend:`, (err as Error).message);
    });
  }, []);

  useEffect(() => {
    if (!isMounted.current) return;
    saveSectionToBackend('saccoInfo', saccoInfo, 'ubumwe_sacco_info');
  }, [saccoInfo, saveSectionToBackend]);

  useEffect(() => {
    if (!isMounted.current) return;
    saveSectionToBackend('navItems', navItems, 'ubumwe_nav_items');
  }, [navItems, saveSectionToBackend]);

  useEffect(() => {
    if (!isMounted.current) return;
    saveSectionToBackend('systemImages', systemImages, 'ubumwe_system_images');
  }, [systemImages, saveSectionToBackend]);

  useEffect(() => {
    if (!isMounted.current) return;
    saveSectionToBackend('leaders', leaders, 'ubumwe_leaders');
  }, [leaders, saveSectionToBackend]);

  useEffect(() => {
    if (!isMounted.current) return;
    saveSectionToBackend('products', products, 'ubumwe_products');
  }, [products, saveSectionToBackend]);

  // announcements are managed by the news API separately; just cache locally
  useEffect(() => {
    try { localStorage.setItem('ubumwe_announcements', JSON.stringify(announcements)); } catch { /* quota */ }
  }, [announcements]);

  // moments are managed by the gallery API separately; just cache locally
  useEffect(() => {
    try {
      localStorage.setItem('ubumwe_moments', JSON.stringify(moments));
    } catch {
      // Quota exceeded — strip large base64 images before local cache
      try {
        const stripped = moments.map((m) => ({
          ...m,
          imageUrl: m.imageUrl.startsWith('data:') && m.imageUrl.length > 200000
            ? '/src/assets/images/moment_cooperative_award_1791994900000.jpg'
            : m.imageUrl,
          additionalImages: (m.additionalImages || []).map((img: string) =>
            img.startsWith('data:') && img.length > 200000
              ? '/src/assets/images/moment_cooperative_award_1791994900000.jpg'
              : img
          ),
        }));
        localStorage.setItem('ubumwe_moments', JSON.stringify(stripped));
      } catch { /* ignore */ }
    }
  }, [moments]);

  // Sensitive KYC/loan applications, job applicant dossiers, contact inquiries, and chat transcripts
  // are NEVER persisted to browser localStorage; they are stored in MongoDB only.
  useEffect(() => {
    try {
      localStorage.removeItem('ubumwe_applications');
      localStorage.removeItem('ubumwe_contact_inquiries');
      localStorage.removeItem('ubumwe_job_applications');
      localStorage.removeItem('ubumwe_recent_application');
      localStorage.removeItem('ubumwe_ai_chat_history');
      localStorage.removeItem('ubumwe_access_token');
      localStorage.removeItem('ubumwe_auth_user');
      localStorage.removeItem('ubumwe_manager_session');
      localStorage.removeItem('ubumwe_manager_name');
      localStorage.removeItem('ubumwe_user_role');
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    // Keep local cache
    try { localStorage.setItem('ubumwe_branches', JSON.stringify(branches)); } catch { /* quota */ }
    // Save to backend
    if (isMounted.current) {
      saveSectionToBackend('branches', branches);
    }
    // Cross-sync metrics & saccoInfo with live branch & sub-branch counts
    const subCount = branches.reduce((acc, b) => acc + (b.subBranches ? b.subBranches.length : 0), 0);
    const coveredSectorsCount = new Set(branches.map((b) => b.sector).filter(Boolean)).size || 19;
    setSaccoInfo((prev) => ({ ...prev, branchesCount: branches.length, subBranchesCount: subCount, sectorsCovered: coveredSectorsCount }));
    setHomeMetrics((prevMetrics) =>
      prevMetrics.map((m) => {
        if (m.id === 'metric-4' || m.labelEn.toLowerCase().includes('branch') || m.labelEn.toLowerCase().includes('outpost')) {
          return {
            ...m,
            value: `${branches.length} Branches & ${subCount} Sub-Branches`,
            labelEn: `${branches.length} Branches & ${subCount} Sub-Branches`,
            labelRw: `Amashami ${branches.length} n'Utubande ${subCount}`,
            labelFr: `${branches.length} Agences & ${subCount} Sous-Agences`,
            detailEn: `Covering all ${coveredSectorsCount} Gakenke Sectors with ${subCount} Sub-Branches`,
            detailRw: `Mu Mirenge ${coveredSectorsCount} Yose n'Utubande ${subCount}`,
            detailFr: `Couvrant les ${coveredSectorsCount} secteurs et ${subCount} sous-agences`,
          };
        }
        return m;
      })
    );
  }, [branches, saveSectionToBackend]);

  useEffect(() => {
    if (!isMounted.current) return;
    saveSectionToBackend('employmentTypes', employmentTypes, 'ubumwe_employment_types');
  }, [employmentTypes, saveSectionToBackend]);

  useEffect(() => {
    if (!isMounted.current) return;
    saveSectionToBackend('qualifications', qualifications, 'ubumwe_qualifications');
  }, [qualifications, saveSectionToBackend]);

  useEffect(() => {
    saveDropdownOptionsLocal(dropdownOptions);
    if (!isMounted.current) return;
    saveSectionToBackend('dropdownOptions', dropdownOptions, 'ubumwe_dropdown_options');
  }, [dropdownOptions, saveSectionToBackend]);

  // jobPostings are managed by the careers API; just cache locally
  useEffect(() => {
    try { localStorage.setItem('ubumwe_job_postings', JSON.stringify(jobPostings)); } catch { /* quota */ }
  }, [jobPostings]);

  useEffect(() => {
    if (!isMounted.current) return;
    saveSectionToBackend('communityStories', communityStories, 'ubumwe_community_stories');
  }, [communityStories, saveSectionToBackend]);

  useEffect(() => {
    if (!isMounted.current) return;
    saveSectionToBackend('homeVideos', homeVideos, 'ubumwe_home_videos');
  }, [homeVideos, saveSectionToBackend]);

  useEffect(() => {
    if (!isMounted.current) return;
    saveSectionToBackend('heroContent', heroContent, 'ubumwe_hero_content');
  }, [heroContent, saveSectionToBackend]);

  useEffect(() => {
    if (!isMounted.current) return;
    saveSectionToBackend('homeMetrics', homeMetrics, 'ubumwe_home_metrics');
  }, [homeMetrics, saveSectionToBackend]);

  useEffect(() => {
    if (!isMounted.current) return;
    saveSectionToBackend('aboutContent', aboutContent, 'ubumwe_about_content');
  }, [aboutContent, saveSectionToBackend]);

  useEffect(() => {
    if (!isMounted.current) return;
    saveSectionToBackend('managerMessages', managerMessages, 'ubumwe_manager_messages');
  }, [managerMessages, saveSectionToBackend]);

  useEffect(() => {
    if (!isMounted.current) return;
    saveSectionToBackend('partners', partners, 'ubumwe_partners');
  }, [partners, saveSectionToBackend]);

  useEffect(() => {
    if (!isMounted.current) return;
    saveSectionToBackend('socialLinks', socialLinks, 'ubumwe_social_links');
  }, [socialLinks, saveSectionToBackend]);

  useEffect(() => {
    if (!isMounted.current) return;
    saveSectionToBackend('headerAdverts', headerAdverts, 'ubumwe_header_adverts');
  }, [headerAdverts, saveSectionToBackend]);

  useEffect(() => {
    try {
      localStorage.setItem('ubumwe_theme_color', currentTheme);
      document.documentElement.setAttribute('data-theme', currentTheme);
      document.body.setAttribute('data-theme', currentTheme);
    } catch { /* quota */ }
    if (isMounted.current) {
      saveSectionToBackend('themeColor', currentTheme);
    }
  }, [currentTheme, saveSectionToBackend]);


  // ─── Backend Data Sync ────────────────────────────────────────────────────
  // Fetch live gallery items, news/announcements, and careers from the backend
  // API on mount. Falls back to localStorage data gracefully if backend is down.



  // ─── Backend Data Sync ────────────────────────────────────────────────────
  // Fetch live gallery items, news/announcements, and careers from the backend
  // API on mount. Falls back to localStorage data gracefully if backend is down.

  const fetchGalleryFromBackend = useCallback(async () => {
    try {
      const res = await galleryApi.list({ isPublished: true, limit: 50 });
      if (res?.data?.items?.length > 0) {
        const mapped: InstitutionMoment[] = res.data.items.map((item) => ({
          id: item.id,
          titleEn: item.title,
          titleRw: item.title,
          captionEn: item.description || item.title,
          captionRw: item.description || item.title,
          imageUrl: item.imageUrl.startsWith('/')
            ? `${window.location.protocol}//${window.location.hostname}:5000${item.imageUrl}`
            : item.imageUrl,
          additionalImages: [],
          category: item.category || 'community',
          date: item.publishedAt ? new Date(item.publishedAt).toISOString().split('T')[0] : '2026 Season',
        }));
        setMoments(mapped);
      }
    } catch (err) {
      console.warn('[Backend] Gallery fetch failed, using cached data:', (err as Error).message);
    }
  }, []);

  const fetchNewsFromBackend = useCallback(async () => {
    try {
      const res = await newsApi.list({ isPublished: true, limit: 50 });
      if (res?.data?.articles?.length > 0) {
        const mapped: Announcement[] = res.data.articles.map((article) => ({
          id: article.id,
          titleEn: article.title,
          titleRw: article.title,
          summaryEn: article.summary || '',
          summaryRw: article.summary || '',
          contentEn: article.content || '',
          contentRw: article.content || '',
          category: (article.category as any) || 'notice',
          featuredImage: article.featuredImage || '',
          date: article.publishedAt || article.createdAt,
          isPublished: article.isPublished,
        }));
        setAnnouncements(mapped);
      }
    } catch (err) {
      console.warn('[Backend] News fetch failed, using cached data:', (err as Error).message);
    }
  }, []);

  const fetchCareersFromBackend = useCallback(async () => {
    try {
      const res = await careersApi.list({ limit: 50 });
      if (res?.data?.careers?.length > 0) {
        const mapped: JobPosting[] = res.data.careers.map((career) => {
          const reqs = Array.isArray(career.requirements)
            ? career.requirements
            : typeof career.requirements === 'string'
              ? (career.requirements as string).split('\n').filter(Boolean)
              : [];
          const cleanDeadline = normalizeCareerDateStorage(career.deadline) || '2026-12-31';
          const cleanPosted =
            normalizeCareerDateStorage(career.publishedAt || career.createdAt) ||
            `${new Date().getFullYear()}-01-01`;
          const expired = isCareerDeadlineReached(cleanDeadline);
          let resolvedStatus: JobPosting['status'] = 'open';
          if (career.status === 'hidden') {
            resolvedStatus = 'hidden';
          } else if (career.status === 'archived' || expired) {
            resolvedStatus = 'archived';
          } else if (career.status === 'closed' || career.isPublished === false) {
            resolvedStatus = 'closed';
          }
          return {
            id: career.id,
            titleEn: career.title,
            titleRw: career.title,
            departmentEn: career.department || 'General Operations',
            departmentRw: career.department || 'Imirimo Rusange',
            location: career.location || 'Gakenke District',
            employmentType: career.employmentType || 'full_time',
            status: resolvedStatus,
            descriptionEn: career.description || '',
            descriptionRw: career.description || '',
            requirementsEn: reqs,
            requirementsRw: reqs,
            responsibilitiesEn: [],
            responsibilitiesRw: [],
            deadline: cleanDeadline,
            postedDate: cleanPosted,
          };
        });
        setJobPostings(mapped);
      }
    } catch (err) {
      console.warn('[Backend] Careers fetch failed, using cached data:', (err as Error).message);
    }
  }, []);

  const fetchApplicantsFromBackend = useCallback(async () => {
    // Only query protected applicants API if user has an active authenticated session
    if (!getAuthToken()) return;
    try {
      const res = await applicantsApi.list({ limit: 100 });
      if (res?.data?.applicants && res.data.applicants.length > 0) {
        // Map backend status values to frontend status values
        const normalizeStatus = (s: string): JobApplication['status'] => {
          switch (s) {
            case 'APPLIED': return 'pending';
            case 'SCREENING': return 'shortlisted';
            case 'INTERVIEW': return 'interview';
            case 'OFFER': return 'accepted';
            case 'HIRED': return 'accepted';
            case 'REJECTED': return 'rejected';
            default: return (s as JobApplication['status']) || 'pending';
          }
        };
        const mapped: JobApplication[] = res.data.applicants.map((a: any) => ({
          id: String(a.id || a._id || ''),
          referenceNumber: a.referenceNumber || undefined,
          jobId: String(a.careerId?._id || a.careerId || a.jobId || 'job-general'),
          jobTitle: a.jobTitle || 'SACCO Professional Position',
          fullName: a.fullName,
          email: a.email,
          phone: a.phone || '',
          nationalId: a.nationalId || '',
          residenceSector: a.residenceSector || 'Gakenke',
          educationLevel: a.educationLevel || "Bachelor's Degree (A0)",
          yearsExperience: a.yearsExperience || 0,
          coverLetter: a.coverLetter || '',
          cvFileName: a.cvFileName,
          cvFileData: a.cvFileData || a.resumeUrl || undefined,
          motivationLetterFileName: a.motivationLetterFileName,
          motivationLetterFileData: a.motivationLetterFileData || a.motivationLetterUrl || undefined,
          supportingDocuments: Array.isArray(a.supportingDocuments) ? a.supportingDocuments : [],
          appliedDate: a.appliedDate
            ? new Date(a.appliedDate).toISOString().split('T')[0]
            : new Date(a.createdAt || Date.now()).toISOString().split('T')[0],
          status: normalizeStatus(a.status),
          notes: a.notes,
          comment: a.comment || a.notes,
          rating: a.rating || 0,
          verified: a.verified || false,
        }));
        setJobApplications(mapped);
      }
    } catch {
      // Ignored if unauthenticated or offline
    }
  }, []);

  const fetchInquiriesFromBackend = useCallback(async () => {
    // Only query protected inquiries API if user has an active authenticated session
    if (!getAuthToken()) return;
    try {
      const res = await inquiryService.getAll({ limit: 150 });
      if (res?.data?.inquiries && res.data.inquiries.length > 0) {
        const mapped: ContactInquiry[] = res.data.inquiries.map((inq: any) => ({
          id: inq.id || inq._id,
          _id: inq._id,
          name: inq.name,
          email: inq.email || '',
          phone: inq.phone || '',
          subject: inq.subject,
          message: inq.message,
          sector: inq.sector || 'Gakenke',
          status: inq.status || 'pending',
          priority: inq.priority || 'medium',
          source: inq.source || 'website',
          notes: inq.notes || '',
          adminReply: inq.adminReply || '',
          feedbacks: inq.feedbacks || [],
          resolvedAt: inq.resolvedAt,
          createdAt: inq.createdAt ? new Date(inq.createdAt).toLocaleString() : inq.date,
          date: inq.date || (inq.createdAt ? new Date(inq.createdAt).toLocaleDateString() : ''),
          recipientEmail: inq.recipientEmail || 'ubumwesaccogakenke@gmail.com',
        }));
        setContactInquiries(mapped);
      }
    } catch {
      // Ignored if offline
    }
  }, []);

  // Load KYC & Loan Applications from MongoDB (only when authenticated with LOANS_READ permission)
  const fetchApplicationsFromBackend = useCallback(async (roleOverride?: string) => {
    const token = getAuthToken();
    const role = normalizeRole(roleOverride || loggedInUser?.role || sessionStorage.getItem('ubumwe_user_role') || '');
    if (!token || !['LOAN_OFFICER', 'ADMIN_IT', 'admin', 'MD'].includes(role)) {
      setApplications([]);
      return;
    }
    try {
      const res = await applicationsApi.list();
      if (res?.data?.applications) {
        setApplications(res.data.applications);
      }
    } catch (err) {
      console.warn('[Backend] Applications fetch failed:', (err as Error).message);
    }
  }, [loggedInUser?.role]);

  // ── Settings: load ALL site config from MongoDB ───────────────────────────
  const fetchSettingsFromBackend = useCallback(async () => {
    try {
      const res = await settingsApi.get();
      const s = res?.data?.settings;
      if (!s) return;

      // Only override state if backend has non-empty data for that field
      if (s.saccoInfo && Object.keys(s.saccoInfo).length > 0) {
        const nextSaccoInfo = { ...s.saccoInfo };
        if (nextSaccoInfo.yearFounded === 2026) {
          nextSaccoInfo.yearFounded = 2011;
        }
        setSaccoInfo((prev) => ({ ...prev, ...nextSaccoInfo }));
      }
      if (Array.isArray(s.navItems) && s.navItems.length > 0) {
        setNavItems(s.navItems);
      }
      if (s.systemImages && Object.keys(s.systemImages).length > 0) {
        setSystemImages((prev) => ({ ...prev, ...s.systemImages }));
      }
      if (Array.isArray(s.leaders) && s.leaders.length > 0) {
        setLeaders(s.leaders);
      }
      if (Array.isArray(s.products) && s.products.length > 0) {
        setProducts(s.products);
      }
      if (Array.isArray(s.applications) && s.applications.length > 0) {
        setApplications(s.applications);
      }
      if (Array.isArray(s.branches) && s.branches.length > 0) {
        setBranches(s.branches);
      }
      if (Array.isArray(s.managerMessages) && s.managerMessages.length > 0) {
        setManagerMessages(s.managerMessages);
      }
      if (s.heroContent && Object.keys(s.heroContent).length > 0) {
        setHeroContent((prev) => ({ ...prev, ...s.heroContent }));
      }
      if (Array.isArray(s.homeMetrics) && s.homeMetrics.length > 0) {
        setHomeMetrics(s.homeMetrics);
      }
      if (s.aboutContent && Object.keys(s.aboutContent).length > 0) {
        setAboutContent((prev) => ({ ...prev, ...s.aboutContent }));
      }
      if (Array.isArray(s.partners) && s.partners.length > 0) {
        setPartners(s.partners);
      }
      if (Array.isArray(s.socialLinks) && s.socialLinks.length > 0) {
        setSocialLinks(s.socialLinks);
      }
      if (Array.isArray(s.communityStories) && s.communityStories.length > 0) {
        setCommunityStories(s.communityStories);
      }
      if (Array.isArray(s.homeVideos) && s.homeVideos.length > 0) {
        setHomeVideos(s.homeVideos);
      }
      if (Array.isArray(s.employmentTypes) && s.employmentTypes.length > 0) {
        setEmploymentTypes(s.employmentTypes);
      }
      if (Array.isArray(s.qualifications) && s.qualifications.length > 0) {
        setQualifications(s.qualifications);
      }
      if (s.dropdownOptions && typeof s.dropdownOptions === 'object' && Object.keys(s.dropdownOptions).length > 0) {
        const mergedDropdowns = mergeDropdownOptions(s.dropdownOptions);
        setDropdownOptions(mergedDropdowns);
        saveDropdownOptionsLocal(mergedDropdowns);
      }
      if (s.headerAdverts && Array.isArray(s.headerAdverts.items)) {
        setHeaderAdverts(s.headerAdverts);
        try {
          localStorage.setItem('ubumwe_header_adverts', JSON.stringify(s.headerAdverts));
        } catch { /* quota */ }
      }
      if (s.themeColor) {
        setCurrentTheme(s.themeColor as any);
      }
    } catch (err) {
      console.warn('[Backend] Settings fetch failed, using cached data:', (err as Error).message);
    }
  }, []);

  // On mount: load live data from backend in parallel for maximum speed
  useEffect(() => {
    Promise.allSettled([
      fetchSettingsFromBackend(),
      fetchGalleryFromBackend(),
      fetchNewsFromBackend(),
      fetchCareersFromBackend(),
      fetchApplicantsFromBackend(),
      fetchInquiriesFromBackend(),
      fetchApplicationsFromBackend(),
    ]);
  }, [fetchSettingsFromBackend, fetchGalleryFromBackend, fetchNewsFromBackend, fetchCareersFromBackend, fetchApplicantsFromBackend, fetchInquiriesFromBackend, fetchApplicationsFromBackend]);

  // ─────────────────────────────────────────────────────────────────────────

  // Refresh authenticated user profile (photo, phone, latest permissions) on mount
  useEffect(() => {
    const token = getAuthToken();
    if (!token || !isManagerLoggedIn) return;
    authApi
      .getMe()
      .then((res) => {
        const freshUser = res?.data?.user;
        if (freshUser) {
          setLoggedInUser(freshUser);
          setManagerName(freshUser.name);
          try {
            sessionStorage.setItem('ubumwe_auth_user', JSON.stringify(freshUser));
            sessionStorage.setItem('ubumwe_manager_name', freshUser.name);
            sessionStorage.setItem('ubumwe_user_role', freshUser.role);
          } catch { }
        }
      })
      .catch(() => { /* fallback gracefully to cached session */ });
  }, [isManagerLoggedIn]);

  // Auth Handlers
  const handleUpdateCurrentUserProfile = (updatedUser: any) => {
    if (!updatedUser) return;
    setLoggedInUser((prev) => {
      const merged = { ...(prev || {}), ...updatedUser };
      try {
        sessionStorage.setItem('ubumwe_auth_user', JSON.stringify(merged));
        if (merged.name) {
          sessionStorage.setItem('ubumwe_manager_name', merged.name);
        }
      } catch { }
      return merged;
    });
    if (updatedUser.name) {
      setManagerName(updatedUser.name);
    }
  };

  const handleManagerLoginSuccess = (user: {
    id?: string;
    name: string;
    email: string;
    role: string;
    phone?: string;
    department?: string;
    profilePhoto?: string;
    permissions?: string[];
    dashboardUrl?: string;
  }) => {
    setIsManagerLoggedIn(true);
    setSessionExpiredNotice(false);
    lastActivityRef.current = Date.now();
    setManagerName(user.name);
    setLoggedInUser(user);
    try {
      localStorage.removeItem('ubumwe_manager_session');
      localStorage.removeItem('ubumwe_manager_name');
      localStorage.removeItem('ubumwe_auth_user');
      localStorage.removeItem('ubumwe_user_role');
      sessionStorage.setItem('ubumwe_manager_session', 'true');
      sessionStorage.setItem('ubumwe_manager_name', user.name);
      sessionStorage.setItem('ubumwe_auth_user', JSON.stringify(user));
      sessionStorage.setItem('ubumwe_user_role', user.role);
    } catch { }
    // Refresh backend data after login so admin sees latest and unpublished items
    fetchGalleryFromBackend();
    fetchNewsFromBackend();
    fetchCareersFromBackend();
    fetchApplicantsFromBackend();
    fetchInquiriesFromBackend();
    fetchApplicationsFromBackend(user.role);

    const role = normalizeRole(user.role);
    const targetTab = getDefaultTabForRole(role);
    setAdminConsoleInitialTab(targetTab as any);
    setIsAdminConsoleOpen(true);
    setIsPreviewingWebsite(false);
    navigate('/admin/dashboard');
  };

  const handleManagerLogout = () => {
    setIsManagerLoggedIn(false);
    setIsPreviewingWebsite(false);
    setLoggedInUser(null);
    setApplications([]);
    clearAuthToken();
    try {
      sessionStorage.removeItem('ubumwe_manager_session');
      sessionStorage.removeItem('ubumwe_manager_name');
      sessionStorage.removeItem('ubumwe_auth_user');
      sessionStorage.removeItem('ubumwe_user_role');
      localStorage.removeItem('ubumwe_manager_session');
      localStorage.removeItem('ubumwe_manager_name');
      localStorage.removeItem('ubumwe_auth_user');
      localStorage.removeItem('ubumwe_user_role');
    } catch { }
    setIsAdminConsoleOpen(false);
    navigate('/');
  };

  logoutRef.current = handleManagerLogout;

  // Automatic logout after 10 minutes of user inactivity
  useEffect(() => {
    if (!isManagerLoggedIn) return;

    const SESSION_IDLE_TIMEOUT_MS = 10 * 60 * 1000; // 10 minutes
    const CHECK_INTERVAL_MS = 15 * 1000; // Check every 15 seconds (also covers suspended tabs)
    lastActivityRef.current = Date.now();

    let timeoutId: ReturnType<typeof setTimeout>;

    const triggerTimeoutLogout = () => {
      setSessionExpiredNotice(true);
      logoutRef.current();
    };

    const scheduleTimeout = () => {
      clearTimeout(timeoutId);
      const elapsed = Date.now() - lastActivityRef.current;
      const remaining = Math.max(0, SESSION_IDLE_TIMEOUT_MS - elapsed);
      timeoutId = setTimeout(triggerTimeoutLogout, remaining);
    };

    const recordActivity = () => {
      const now = Date.now();
      if (now - lastActivityRef.current < 1000) return;
      lastActivityRef.current = now;
      scheduleTimeout();
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        if (Date.now() - lastActivityRef.current >= SESSION_IDLE_TIMEOUT_MS) {
          triggerTimeoutLogout();
        } else {
          scheduleTimeout();
        }
      }
    };

    const activityEvents: (keyof WindowEventMap)[] = [
      'mousemove',
      'mousedown',
      'keydown',
      'scroll',
      'touchstart',
      'click',
      'pointerdown',
    ];

    activityEvents.forEach((evt) => {
      window.addEventListener(evt, recordActivity, { passive: true });
    });
    document.addEventListener('visibilitychange', handleVisibilityChange);

    scheduleTimeout();
    const intervalId = setInterval(() => {
      if (Date.now() - lastActivityRef.current >= SESSION_IDLE_TIMEOUT_MS) {
        triggerTimeoutLogout();
      }
    }, CHECK_INTERVAL_MS);

    return () => {
      clearTimeout(timeoutId);
      clearInterval(intervalId);
      activityEvents.forEach((evt) => {
        window.removeEventListener(evt, recordActivity);
      });
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [isManagerLoggedIn]);

  const handleOpenAdminConsole = (tab?: string) => {
    const activeRole = normalizeRole(
      loggedInUser?.role ||
      (isManagerLoggedIn ? sessionStorage.getItem('ubumwe_user_role') || 'ADMIN_IT' : '')
    );
    if (tab) {
      setAdminConsoleInitialTab(tab as any);
      const safeTab = isTabAuthorizedForRole(tab, activeRole) ? tab : getDefaultTabForRole(activeRole);
      setAdminConsoleInitialTab(safeTab as any);
    }
    setIsAdminConsoleOpen(true);
  };

  // Contact Info Handlers
  const handleUpdateSaccoInfo = (updated: Partial<SaccoContactInfo>) => {
    setSaccoInfo((prev) => {
      const next = { ...prev, ...updated };
      try {
        localStorage.setItem('ubumwe_sacco_info', JSON.stringify(next));
      } catch { }

      // Cross-sync metrics if related stats changed (e.g. branchesCount, activeMembers)
      if (updated.branchesCount !== undefined || updated.activeMembers !== undefined) {
        setHomeMetrics((prevMetrics) =>
          prevMetrics.map((m) => {
            if (m.id === 'metric-4' && updated.branchesCount !== undefined) {
              return { ...m, value: `${updated.branchesCount} Branches` };
            }
            if (m.id === 'metric-1' && updated.activeMembers !== undefined) {
              return { ...m, value: `${updated.activeMembers.toLocaleString()}+` };
            }
            return m;
          })
        );
      }

      return next;
    });
  };

  // Navigation Items Handlers
  const handleAddNavItem = (newItem: Omit<NavItemConfig, 'id'>) => {
    const itemWithId: NavItemConfig = {
      ...newItem,
      id: `nav-${Date.now()}`,
    };
    setNavItems((prev) => [...prev, itemWithId]);
  };

  const handleUpdateNavItem = (id: string, updated: Partial<NavItemConfig>) => {
    setNavItems((prev) => prev.map((n) => (n.id === id ? { ...n, ...updated } : n)));
  };

  const handleDeleteNavItem = (id: string) => {
    setNavItems((prev) => prev.filter((n) => n.id !== id));
  };

  const handleReorderNavItems = (items: NavItemConfig[]) => {
    setNavItems(items);
  };

  const handleResetNavItems = () => {
    setNavItems(INITIAL_NAV_ITEMS);
  };

  // System Images Handlers
  const handleUpdateSystemImage = (key: string, url: string) => {
    setSystemImages((prev) => {
      const next = { ...prev, [key]: url };
      try {
        localStorage.setItem('ubumwe_system_images', JSON.stringify(next));
      } catch { }
      return next;
    });

    // Cross-sync portraits with leaders list and manager messages
    if (key === 'managerPortrait') {
      setLeaders((prev) =>
        prev.map((l) =>
          l.name.toLowerCase().includes('mbitsemunda') || l.roleEn.toLowerCase().includes('manager')
            ? { ...l, imageUrl: url }
            : l
        )
      );
      setManagerMessages((prev) =>
        prev.map((m) =>
          m.authorName.toLowerCase().includes('mbitsemunda') || m.authorRole.toLowerCase().includes('manager')
            ? { ...m, imageUrl: url }
            : m
        )
      );
    } else if (key === 'boardChairPortrait') {
      setLeaders((prev) =>
        prev.map((l) => (l.name.toLowerCase().includes('wellarse') ? { ...l, imageUrl: url } : l))
      );
      setManagerMessages((prev) =>
        prev.map((m) =>
          m.authorName.toLowerCase().includes('wellarse') || m.authorRole.toLowerCase().includes('chair')
            ? { ...m, imageUrl: url }
            : m
        )
      );
    } else if (key === 'bartazalPortrait') {
      setLeaders((prev) =>
        prev.map((l) => (l.name.toLowerCase().includes('bartazal') ? { ...l, imageUrl: url } : l))
      );
    }
  };

  // CRUD Handlers for Leaders
  const handleAddLeader = (newLeader: Omit<LeaderMember, 'id'>) => {
    const leaderWithId: LeaderMember = {
      ...newLeader,
      id: `lead-${Date.now()}`,
    };
    setLeaders((prev) => [leaderWithId, ...prev]);
  };

  const handleUpdateLeader = (id: string, updated: Partial<LeaderMember>) => {
    let targetLeader: LeaderMember | undefined;
    setLeaders((prev) =>
      prev.map((l) => {
        if (l.id === id) {
          targetLeader = { ...l, ...updated };
          return targetLeader;
        }
        return l;
      })
    );

    // Auto-update to whole similar profile items across the application
    const leader = targetLeader || leaders.find((l) => l.id === id);
    const isMD =
      leader?.category === 'manager' ||
      leader?.roleEn.toLowerCase().includes('manager') ||
      leader?.name.toLowerCase().includes('mbitsemunda');

    const isChair =
      leader?.name.toLowerCase().includes('wellarse') ||
      leader?.roleEn.toLowerCase().includes('chair');

    const isBartazal = leader?.name.toLowerCase().includes('bartazal');

    if (isMD) {
      if (updated.imageUrl) {
        // Auto-update manager system image
        setSystemImages((prev) => ({
          ...prev,
          managerPortrait: updated.imageUrl!,
        }));
        // Auto-update all messages authored by the manager on Home and About pages
        setManagerMessages((prev) =>
          prev.map((m) =>
            m.authorName.toLowerCase().includes('mbitsemunda') ||
              m.authorRole.toLowerCase().includes('manager')
              ? {
                ...m,
                imageUrl: updated.imageUrl!,
                ...(updated.name ? { authorName: updated.name } : {}),
              }
              : m
          )
        );
      }
      if (updated.phone) {
        setSaccoInfo((prev) => ({ ...prev, managerPhone: updated.phone! }));
      }
    } else if (isChair) {
      if (updated.imageUrl) {
        setSystemImages((prev) => ({
          ...prev,
          boardChairPortrait: updated.imageUrl!,
        }));
        setManagerMessages((prev) =>
          prev.map((m) =>
            m.authorName.toLowerCase().includes('wellarse') ||
              m.authorRole.toLowerCase().includes('chair')
              ? {
                ...m,
                imageUrl: updated.imageUrl!,
                ...(updated.name ? { authorName: updated.name } : {}),
              }
              : m
          )
        );
      }
    } else if (isBartazal) {
      if (updated.imageUrl) {
        setSystemImages((prev) => ({
          ...prev,
          bartazalPortrait: updated.imageUrl!,
        }));
      }
    }
  };

  const handleDeleteLeader = (id: string) => {
    setLeaders((prev) => prev.filter((l) => l.id !== id));
  };

  // CRUD Handlers for Products
  const handleAddProduct = (newProduct: Omit<SaccoProduct, 'id'>) => {
    const productWithId: SaccoProduct = {
      ...newProduct,
      id: `prod-${Date.now()}`,
    };
    setProducts((prev) => [productWithId, ...prev]);
  };

  const handleUpdateProduct = (id: string, updated: Partial<SaccoProduct>) => {
    setProducts((prev) => prev.map((p) => (p.id === id ? { ...p, ...updated } : p)));
  };

  const handleDeleteProduct = (id: string) => {
    setProducts((prev) => prev.filter((p) => p.id !== id));
  };

  // CRUD Handlers for Announcements (Persisted to MongoDB)
  const handleAddAnnouncement = (newAnn: Omit<Announcement, 'id'>) => {
    const tempId = `ann-${Date.now()}`;
    const annWithId: Announcement = {
      ...newAnn,
      id: tempId,
    };
    setAnnouncements((prev) => [annWithId, ...prev]);

    newsApi
      .create({
        title: newAnn.titleEn || newAnn.titleRw,
        summary: newAnn.summaryEn || newAnn.summaryRw,
        content: newAnn.contentEn || newAnn.contentRw,
        category: newAnn.category || 'notice',
        featuredImage: newAnn.featuredImage || newAnn.imageUrl,
        isPublished: newAnn.isPublished !== false,
      })
      .then((res) => {
        if (res?.data?.article?.id) {
          setAnnouncements((prev) =>
            prev.map((a) => (a.id === tempId ? { ...a, id: res.data.article.id } : a))
          );
        }
      })
      .catch((err) => {
        console.warn('[Backend] Async news save note:', err?.message || err);
      });
  };

  const handleUpdateAnnouncement = (id: string, updated: Partial<Announcement>) => {
    setAnnouncements((prev) => prev.map((a) => (a.id === id ? { ...a, ...updated } : a)));
    if (id && id.length === 24) {
      newsApi
        .update(id, {
          title: updated.titleEn || updated.titleRw,
          summary: updated.summaryEn || updated.summaryRw,
          content: updated.contentEn || updated.contentRw,
          category: updated.category,
          featuredImage: updated.featuredImage || updated.imageUrl,
          isPublished: updated.isPublished,
        })
        .catch((err) => {
          console.warn('[Backend] Async news update note:', err?.message || err);
        });
    }
  };

  const handleDeleteAnnouncement = (id: string) => {
    setAnnouncements((prev) => prev.filter((a) => a.id !== id));
    if (id && id.length === 24) {
      newsApi.delete(id).catch((err) => {
        console.warn('[Backend] Async news delete note:', err?.message || err);
      });
    }
  };

  // CRUD Handlers for Moments & Gallery (Persisted to MongoDB)
  const handleAddMoment = (newMoment: Omit<InstitutionMoment, 'id'>) => {
    const tempId = `moment-${Date.now()}`;
    const momentWithId: InstitutionMoment = {
      ...newMoment,
      id: tempId,
    };
    setMoments((prev) => [momentWithId, ...prev]);

    galleryApi
      .create({
        title: newMoment.titleEn || newMoment.titleRw,
        description: newMoment.captionEn || newMoment.captionRw,
        imageUrl: newMoment.imageUrl,
        category: (newMoment.category as any) || 'community',
        isPublished: true,
      })
      .then((res) => {
        if (res?.data?.item?.id) {
          setMoments((prev) =>
            prev.map((m) => (m.id === tempId ? { ...m, id: res.data.item.id } : m))
          );
        }
      })
      .catch((err) => {
        console.warn('[Backend] Async gallery save note:', err?.message || err);
      });
  };

  const handleUpdateMoment = (id: string, updated: Partial<InstitutionMoment>) => {
    setMoments((prev) => prev.map((m) => (m.id === id ? { ...m, ...updated } : m)));
    if (id && id.length === 24) {
      galleryApi
        .update(id, {
          title: updated.titleEn || updated.titleRw,
          description: updated.captionEn || updated.captionRw,
          imageUrl: updated.imageUrl,
          category: updated.category,
        })
        .catch((err) => {
          console.warn('[Backend] Async gallery update note:', err?.message || err);
        });
    }
  };

  const handleDeleteMoment = (id: string) => {
    setMoments((prev) => prev.filter((m) => m.id !== id));
    if (id && id.length === 24) {
      galleryApi.delete(id).catch((err) => {
        console.warn('[Backend] Async gallery delete note:', err?.message || err);
      });
    }
  };

  // KYC Application Handlers (Stored strictly in MongoDB LoanApplication collection)
  const handleUpdateApplicationStatus = (id: string, status: 'approved' | 'rejected') => {
    setApplications((prev) => prev.map((app) => (app.id === id ? { ...app, status } : app)));
    applicationsApi.updateStatus(id, status).catch((err) => {
      console.warn('[Backend] Async application status update note:', err?.message || err);
    });
  };

  const handleDeleteApplication = (id: string) => {
    setApplications((prev) => prev.filter((app) => app.id !== id));
    applicationsApi.delete(id).catch((err) => {
      console.warn('[Backend] Async application delete note:', err?.message || err);
    });
  };

  const handleAddBranch = (branch: Omit<BranchOutpost, 'id'>) => {
    const newB = { ...branch, id: `branch-${Date.now()}` };
    setBranches((prev) => {
      const next = [newB, ...prev];
      // Keep saccoInfo.branchesCount and Home Metrics in exact sync
      setSaccoInfo((s) => ({ ...s, branchesCount: next.length }));
      setHomeMetrics((mList) =>
        mList.map((m) => (m.id === 'metric-4' ? { ...m, value: `${next.length} Branches` } : m))
      );
      return next;
    });
  };

  const handleUpdateBranch = (id: string, updated: Partial<BranchOutpost>) => {
    setBranches((prev) => prev.map((b) => (b.id === id ? { ...b, ...updated } : b)));
  };

  const handleDeleteBranch = (id: string) => {
    setBranches((prev) => {
      const next = prev.filter((b) => b.id !== id);
      // Keep saccoInfo.branchesCount and Home Metrics in exact sync
      setSaccoInfo((s) => ({ ...s, branchesCount: next.length }));
      setHomeMetrics((mList) =>
        mList.map((m) => (m.id === 'metric-4' ? { ...m, value: `${next.length} Branches` } : m))
      );
      return next;
    });
  };

  const handleAddSubBranch = (
    branchId: string,
    sub: { name: string; sector: string; managerName: string; headTellerName?: string; phone: string }
  ) => {
    setBranches((prev) =>
      prev.map((b) => {
        if (b.id === branchId) {
          const subList = b.subBranches || [];
          return { ...b, subBranches: [...subList, { ...sub, id: `sub-${Date.now()}` }] };
        }
        return b;
      })
    );
  };

  const handleDeleteSubBranch = (branchId: string, subId: string) => {
    setBranches((prev) =>
      prev.map((b) => {
        if (b.id === branchId) {
          return { ...b, subBranches: (b.subBranches || []).filter((s) => s.id !== subId) };
        }
        return b;
      })
    );
  };

  const handleUpdateSubBranch = (
    branchId: string,
    subId: string,
    updated: Partial<{ name: string; sector: string; managerName: string; headTellerName?: string; phone: string }>
  ) => {
    setBranches((prev) =>
      prev.map((b) => {
        if (b.id === branchId) {
          const updatedSubs = (b.subBranches || []).map((s) =>
            s.id === subId ? { ...s, ...updated } : s
          );
          return { ...b, subBranches: updatedSubs };
        }
        return b;
      })
    );
  };

  // Employment Types CRUD Handlers
  const handleAddEmploymentType = (emp: Omit<EmploymentTypeItem, 'id'>) => {
    const newEmp: EmploymentTypeItem = {
      ...emp,
      id: `emp-${Date.now()}`
    };
    setEmploymentTypes((prev) => [newEmp, ...prev]);
  };

  const handleUpdateEmploymentType = (id: string, updated: Partial<EmploymentTypeItem>) => {
    setEmploymentTypes((prev) => prev.map((e) => (e.id === id ? { ...e, ...updated } : e)));
  };

  const handleDeleteEmploymentType = (id: string) => {
    setEmploymentTypes((prev) => prev.filter((e) => e.id !== id));
  };

  // Qualifications CRUD Handlers
  const handleAddQualification = (qual: Omit<QualificationItem, 'id'>) => {
    const newQual: QualificationItem = {
      ...qual,
      id: `qual-${Date.now()}`
    };
    setQualifications((prev) => [newQual, ...prev]);
  };

  const handleUpdateQualification = (id: string, updated: Partial<QualificationItem>) => {
    setQualifications((prev) => prev.map((q) => (q.id === id ? { ...q, ...updated } : q)));
  };

  const handleDeleteQualification = (id: string) => {
    setQualifications((prev) => prev.filter((q) => q.id !== id));
  };

  // System-wide Dropdown Menu Options CRUD Handlers
  const handleAddDropdownOption = (
    group: DropdownGroupKey,
    option: Omit<DropdownOptionItem, 'id'>
  ) => {
    const newOpt: DropdownOptionItem = {
      ...option,
      active: option.active !== false,
      id: `dd-${group}-${Date.now()}`,
    };
    setDropdownOptions((prev) => ({
      ...prev,
      [group]: [...(prev[group] || []), newOpt],
    }));
  };

  const handleUpdateDropdownOption = (
    group: DropdownGroupKey,
    id: string,
    updated: Partial<DropdownOptionItem>
  ) => {
    setDropdownOptions((prev) => ({
      ...prev,
      [group]: (prev[group] || []).map((item) =>
        item.id === id ? { ...item, ...updated } : item
      ),
    }));
  };

  const handleDeleteDropdownOption = (group: DropdownGroupKey, id: string) => {
    setDropdownOptions((prev) => ({
      ...prev,
      [group]: (prev[group] || []).filter((item) => item.id !== id),
    }));
  };

  const handleResetDropdownGroup = (group: DropdownGroupKey) => {
    setDropdownOptions((prev) => ({
      ...prev,
      [group]: INITIAL_DROPDOWN_OPTIONS[group],
    }));
  };

  // Contact Inquiries CRUD Handlers (Synchronized with MongoDB Backend API)
  const handleAddContactInquiry = async (inq: Omit<ContactInquiry, 'id'>) => {
    try {
      const res = await inquiryService.create(inq);
      if (res?.data?.inquiry) {
        const created = res.data.inquiry;
        const mapped: ContactInquiry = {
          ...inq,
          id: created.id || created._id,
          _id: created._id,
          createdAt: created.createdAt ? new Date(created.createdAt).toLocaleString() : new Date().toLocaleString(),
          date: created.date || new Date().toLocaleString(),
          status: created.status || inq.status || 'pending',
          feedbacks: created.feedbacks || [],
        };
        setContactInquiries((prev) => [mapped, ...prev]);
        return;
      }
    } catch (err) {
      console.warn('Backend inquiry create failed, fallback to local:', err);
    }
    const newInquiry: ContactInquiry = {
      ...inq,
      id: `inq-${Date.now()}`,
      createdAt: inq.createdAt || new Date().toLocaleString(),
      date: inq.date || new Date().toLocaleString(),
      status: inq.status || 'pending',
    };
    setContactInquiries((prev) => [newInquiry, ...prev]);
  };

  const handleUpdateContactInquiry = async (id: string, updated: Partial<ContactInquiry>) => {
    try {
      await inquiryService.update(id, updated);
    } catch (err) {
      console.warn('Backend inquiry update failed, fallback to local:', err);
    }
    setContactInquiries((prev) => prev.map((i) => (i.id === id || i._id === id ? { ...i, ...updated } : i)));
  };

  const handleDeleteContactInquiry = async (id: string) => {
    try {
      await inquiryService.delete(id);
    } catch (err) {
      console.warn('Backend inquiry delete failed, fallback to local:', err);
    }
    setContactInquiries((prev) => prev.filter((i) => i.id !== id && i._id !== id));
  };

  const handleSendContactInquiryFeedback = async (
    id: string,
    payload: { message: string; newStatus?: string; internalNotes?: string }
  ) => {
    const res = await inquiryService.sendFeedback(id, payload);
    if (res?.data?.inquiry) {
      const updated = res.data.inquiry;
      setContactInquiries((prev) =>
        prev.map((i) =>
          i.id === id || i._id === id
            ? {
              ...i,
              status: updated.status,
              resolvedAt: updated.resolvedAt,
              feedbacks: updated.feedbacks,
              adminReply: updated.adminReply,
              notes: updated.notes || i.notes,
            }
            : i
        )
      );
    }
  };

  const handleResetContactInquiries = () => {
    setContactInquiries(INITIAL_CONTACT_INQUIRIES);
  };

  // Community Impact Stories Handlers (CRUD)
  const handleAddCommunityStory = (story: Omit<CommunityImpactStory, 'id'>) => {
    const newStory: CommunityImpactStory = {
      ...story,
      id: `story-${Date.now()}`,
    };
    setCommunityStories((prev) => [newStory, ...prev]);
  };

  const handleUpdateCommunityStory = (id: string, updated: Partial<CommunityImpactStory>) => {
    setCommunityStories((prev) =>
      prev.map((s) => (s.id === id ? { ...s, ...updated } : s))
    );
  };

  const handleDeleteCommunityStory = (id: string) => {
    setCommunityStories((prev) => prev.filter((s) => s.id !== id));
  };

  // Manager Messages Handlers (CRUD)
  const handleAddManagerMessage = (message: Omit<ManagerMessage, 'id'>) => {
    const newMsg = { ...message, id: `msg-${Date.now()}` };
    setManagerMessages((prev) => [newMsg, ...prev]);
  };

  const handleUpdateManagerMessage = (id: string, updated: Partial<ManagerMessage>) => {
    setManagerMessages((prev) =>
      prev.map((m) => (m.id === id ? { ...m, ...updated } : m))
    );

    // Auto-update to all similar places throughout the application
    if (updated.imageUrl) {
      const msg = managerMessages.find((m) => m.id === id);
      const isMD =
        msg?.authorName.toLowerCase().includes('mbitsemunda') ||
        msg?.authorRole.toLowerCase().includes('manager') ||
        updated.authorName?.toLowerCase().includes('mbitsemunda');

      const isChair =
        msg?.authorName.toLowerCase().includes('wellarse') ||
        msg?.authorRole.toLowerCase().includes('chair') ||
        updated.authorName?.toLowerCase().includes('wellarse');

      if (isMD) {
        setSystemImages((prev) => ({
          ...prev,
          managerPortrait: updated.imageUrl!,
        }));
        setLeaders((prev) =>
          prev.map((l) =>
            l.category === 'manager' ||
              l.name.toLowerCase().includes('mbitsemunda') ||
              l.roleEn.toLowerCase().includes('manager')
              ? {
                ...l,
                imageUrl: updated.imageUrl!,
                ...(updated.authorName ? { name: updated.authorName } : {}),
              }
              : l
          )
        );
      } else if (isChair) {
        setSystemImages((prev) => ({
          ...prev,
          boardChairPortrait: updated.imageUrl!,
        }));
        setLeaders((prev) =>
          prev.map((l) =>
            l.name.toLowerCase().includes('wellarse')
              ? {
                ...l,
                imageUrl: updated.imageUrl!,
                ...(updated.authorName ? { name: updated.authorName } : {}),
              }
              : l
          )
        );
      }
    }
  };

  const handleDeleteManagerMessage = (id: string) => {
    setManagerMessages((prev) => prev.filter((m) => m.id !== id));
  };

  // Dynamic Client Attraction Videos Handlers (CRUD - Optional on Home Page)
  const handleAddHomeVideo = (video: Omit<HomeVideoItem, 'id'>) => {
    const newVid: HomeVideoItem = {
      ...video,
      id: `video-${Date.now()}`,
    };
    setHomeVideos((prev) => [newVid, ...prev]);
  };

  const handleUpdateHomeVideo = (id: string, updated: Partial<HomeVideoItem>) => {
    setHomeVideos((prev) =>
      prev.map((v) => (v.id === id ? { ...v, ...updated } : v))
    );
  };

  const handleDeleteHomeVideo = (id: string) => {
    setHomeVideos((prev) => prev.filter((v) => v.id !== id));
  };

  // Hero Content Handlers
  const handleUpdateHeroContent = (updated: Partial<HeroContentConfig>) => {
    setHeroContent((prev) => ({ ...prev, ...updated }));
  };

  // Home Metrics CRUD Handlers
  const handleAddHomeMetric = (metric: Omit<HomeMetricItem, 'id'>) => {
    const newMetric: HomeMetricItem = { ...metric, id: `metric-${Date.now()}` };
    setHomeMetrics((prev) => [...prev, newMetric]);
  };

  const handleUpdateHomeMetric = (id: string, updated: Partial<HomeMetricItem>) => {
    setHomeMetrics((prev) => prev.map((m) => (m.id === id ? { ...m, ...updated } : m)));
  };

  const handleDeleteHomeMetric = (id: string) => {
    setHomeMetrics((prev) => prev.filter((m) => m.id !== id));
  };

  const handleResetHomeMetrics = () => {
    setHomeMetrics(INITIAL_HOME_METRICS);
  };

  // About Content Handlers
  const handleUpdateAboutContent = (updated: Partial<AboutContentConfig>) => {
    setAboutContent((prev) => ({ ...prev, ...updated }));
  };

  const handleAddAboutValue = (val: Omit<AboutValueItem, 'id'>) => {
    const newVal: AboutValueItem = { ...val, id: `val-${Date.now()}` };
    setAboutContent((prev) => ({ ...prev, values: [...(prev.values || []), newVal] }));
  };

  const handleUpdateAboutValue = (id: string, updated: Partial<AboutValueItem>) => {
    setAboutContent((prev) => ({
      ...prev,
      values: (prev.values || []).map((v) => (v.id === id ? { ...v, ...updated } : v)),
    }));
  };

  const handleDeleteAboutValue = (id: string) => {
    setAboutContent((prev) => ({
      ...prev,
      values: (prev.values || []).filter((v) => v.id !== id),
    }));
  };

  // Partners & Collaborators Handlers (CRUD)
  const handleAddPartner = (partner: Omit<PartnerItem, 'id'>) => {
    const newPartner: PartnerItem = {
      ...partner,
      id: `partner-${Date.now()}`,
    };
    setPartners((prev) => [...prev, newPartner]);
  };

  const handleUpdatePartner = (id: string, updated: Partial<PartnerItem>) => {
    setPartners((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...updated } : p))
    );
  };

  const handleDeletePartner = (id: string) => {
    setPartners((prev) => prev.filter((p) => p.id !== id));
  };

  const handleResetPartners = () => {
    setPartners(INITIAL_PARTNERS);
  };

  // Social Media Profiles Handlers (CRUD)
  const handleAddSocialLink = (social: Omit<SocialMediaItem, 'id'>) => {
    const newSocial: SocialMediaItem = {
      ...social,
      id: `social-${Date.now()}`,
    };
    setSocialLinks((prev) => [...prev, newSocial]);
  };

  const handleUpdateSocialLink = (id: string, updated: Partial<SocialMediaItem>) => {
    setSocialLinks((prev) =>
      prev.map((s) => (s.id === id ? { ...s, ...updated } : s))
    );
  };

  const handleDeleteSocialLink = (id: string) => {
    setSocialLinks((prev) => prev.filter((s) => s.id !== id));
  };

  const handleResetSocialLinks = () => {
    setSocialLinks(INITIAL_SOCIAL_LINKS);
  };

  const homeManagerMessages = managerMessages.filter((m) => m.active && (m.showOnHome || m.id === 'msg-about-001'));
  const homeManagerMessage = homeManagerMessages[0];
  const aboutManagerMessage = managerMessages.find((m) => m.active && m.showOnAbout);

  // Careers & Job Vacancies Handlers (Persisted to MongoDB)
  const handleAddJobPosting = (newJob: Omit<JobPosting, 'id' | 'postedDate'> & { postedDate?: string }) => {
    const tempId = `job-${Date.now()}`;
    const expired = isCareerDeadlineReached(newJob.deadline);
    const resolvedStatus: JobPosting['status'] =
      newJob.status === 'hidden'
        ? 'hidden'
        : expired
          ? 'archived'
          : newJob.status;
    const resolvedPosted =
      normalizeCareerDateStorage(newJob.postedDate) || new Date().toISOString();
    const jobWithId: JobPosting = {
      ...newJob,
      status: resolvedStatus,
      id: tempId,
      postedDate: resolvedPosted,
    };
    setJobPostings((prev) => [jobWithId, ...prev]);

    careersApi
      .create({
        title: newJob.titleEn || newJob.titleRw,
        department: newJob.departmentEn || newJob.departmentRw || 'General Operations',
        location: newJob.location || 'Gakenke District',
        employmentType: newJob.employmentType || 'full_time',
        description: newJob.descriptionEn || newJob.descriptionRw || '',
        requirements: newJob.requirementsEn || [],
        deadline: newJob.deadline,
        status: resolvedStatus,
        publishedAt: resolvedPosted,
        isPublished: true,
      })
      .then((res) => {
        if (res?.data?.career?.id) {
          setJobPostings((prev) =>
            prev.map((j) => (j.id === tempId ? { ...j, id: res.data.career.id } : j))
          );
        }
      })
      .catch((err) => {
        console.warn('[Backend] Async career save note:', err?.message || err);
      });
  };

  const handleUpdateJobPosting = (id: string, updated: Partial<JobPosting>) => {
    let computedNextStatus: JobPosting['status'] | undefined = updated.status;

    setJobPostings((prev) =>
      prev.map((j) => {
        if (j.id !== id) return j;
        const merged = { ...j, ...updated };
        const expired = isCareerDeadlineReached(merged.deadline);
        let resolvedStatus: JobPosting['status'] = merged.status;

        if (updated.status === 'hidden') {
          resolvedStatus = 'hidden';
        } else if (updated.status === 'archived' || (expired && merged.status !== 'hidden')) {
          resolvedStatus = 'archived';
        } else if (
          updated.deadline !== undefined &&
          !expired &&
          j.status === 'archived' &&
          updated.status === undefined
        ) {
          resolvedStatus = 'open';
        }
        computedNextStatus = resolvedStatus;
        return { ...merged, status: resolvedStatus };
      })
    );

    if (id && id.length === 24) {
      careersApi
        .update(id, {
          title: updated.titleEn || updated.titleRw,
          department: updated.departmentEn || updated.departmentRw,
          location: updated.location,
          employmentType: updated.employmentType,
          description: updated.descriptionEn || updated.descriptionRw,
          requirements: updated.requirementsEn,
          deadline: updated.deadline,
          publishedAt: updated.postedDate,
          status: computedNextStatus ?? updated.status,
          isPublished: true,
        })
        .catch((err) => {
          console.warn('[Backend] Async career update note:', err?.message || err);
        });
    }
  };

  // Auto-archive any open/closed vacancies the moment their deadline expires
  useEffect(() => {
    const syncExpiredJobs = () => {
      const toArchiveIds: string[] = [];
      setJobPostings((prev) => {
        let changed = false;
        const next = prev.map((j) => {
          if (j.status !== 'hidden' && j.status !== 'archived' && isCareerDeadlineReached(j.deadline)) {
            changed = true;
            toArchiveIds.push(j.id);
            return { ...j, status: 'archived' as const };
          }
          return j;
        });
        return changed ? next : prev;
      });
      toArchiveIds.forEach((id) => {
        if (id && id.length === 24) {
          careersApi.update(id, { status: 'archived' }).catch(() => { /* ignore */ });
        }
      });
    };
    syncExpiredJobs();
    const interval = window.setInterval(syncExpiredJobs, 15000);
    return () => window.clearInterval(interval);
  }, []);

  const handleDeleteJobPosting = (id: string) => {
    setJobPostings((prev) => prev.filter((j) => j.id !== id));
    if (id && id.length === 24) {
      careersApi.delete(id).catch((err) => {
        console.warn('[Backend] Async career delete note:', err?.message || err);
      });
    }
  };

  const handleSubmitJobApplication = async (
    app: Omit<JobApplication, 'id' | 'appliedDate' | 'status'>
  ): Promise<string | undefined> => {
    const targetJob = jobPostings.find((j) => j.id === app.jobId);
    if (targetJob && isCareerClosed(targetJob)) {
      console.warn('[Careers] Blocked submission for closed/expired vacancy:', targetJob.titleEn);
      return undefined;
    }
    const tempId = `job-app-${Date.now()}`;
    const newApp: JobApplication = {
      ...app,
      id: tempId,
      appliedDate: new Date().toISOString().split('T')[0],
      status: 'pending',
    };
    setJobApplications((prev) => [newApp, ...prev]);

    try {
      const res = await applicantsApi.submit({
        jobId: app.jobId,
        jobTitle: app.jobTitle,
        fullName: app.fullName,
        email: app.email,
        phone: app.phone,
        nationalId: app.nationalId,
        residenceSector: app.residenceSector,
        educationLevel: app.educationLevel,
        yearsExperience: app.yearsExperience,
        coverLetter: app.coverLetter,
        cvFileName: app.cvFileName,
        cvFileData: app.cvFileData,
        motivationLetterFileName: app.motivationLetterFileName,
        motivationLetterFileData: app.motivationLetterFileData,
        supportingDocuments: app.supportingDocuments,
      });

      const createdId = res?.data?.applicant?.id;
      const officialRef = res?.referenceNumber || res?.data?.applicant?.referenceNumber;

      if (createdId || officialRef) {
        setJobApplications((prev) =>
          prev.map((a) =>
            a.id === tempId
              ? {
                  ...a,
                  ...(createdId ? { id: createdId } : {}),
                  ...(officialRef ? { referenceNumber: officialRef } : {}),
                }
              : a
          )
        );
      }

      return officialRef;
    } catch (err: any) {
      console.warn('[Backend] Async job application submission note:', err?.message || err);
      return undefined;
    }
  };

  const handleUpdateJobApplicationStatus = (id: string, status: JobApplication['status']) => {
    setJobApplications((prev) => prev.map((a) => (a.id === id ? { ...a, status } : a)));
    // Asynchronously update status on backend MongoDB
    applicantsApi.updateStatus(id, status).catch((err) => {
      console.warn('[Backend] Async applicant status update note:', err?.message || err);
    });
  };

  const handleUpdateJobApplication = (id: string, updated: Partial<JobApplication>) => {
    setJobApplications((prev) => prev.map((a) => (a.id === id ? { ...a, ...updated } : a)));
    // Persist status change to backend
    if (updated.status !== undefined) {
      applicantsApi.updateStatus(id, updated.status).catch((err) => {
        console.warn('[Backend] Applicant status persist failed:', err?.message || err);
      });
    }
    // Persist notes/comment/documents to backend
    if (
      updated.notes !== undefined ||
      updated.comment !== undefined ||
      updated.rating !== undefined ||
      updated.supportingDocuments !== undefined
    ) {
      applicantsApi
        .update(id, {
          notes: updated.notes,
          rating: updated.rating,
          supportingDocuments: updated.supportingDocuments,
        })
        .catch((err) => {
          console.warn('[Backend] Applicant update persist failed:', err?.message || err);
        });
    }
  };


  const handleAddJobApplication = (app: Omit<JobApplication, 'id'>) => {
    const tempId = `job-app-${Date.now()}`;
    const newApp: JobApplication = {
      ...app,
      id: tempId,
    };
    setJobApplications((prev) => [newApp, ...prev]);
    // Persist to backend
    applicantsApi
      .submit({
        jobId: app.jobId,
        jobTitle: app.jobTitle,
        fullName: app.fullName,
        email: app.email,
        phone: app.phone,
        nationalId: app.nationalId,
        residenceSector: app.residenceSector,
        educationLevel: app.educationLevel,
        yearsExperience: app.yearsExperience,
        coverLetter: app.coverLetter,
        cvFileName: app.cvFileName,
        cvFileData: app.cvFileData,
        motivationLetterFileName: app.motivationLetterFileName,
        motivationLetterFileData: app.motivationLetterFileData,
        supportingDocuments: app.supportingDocuments,
      })
      .then((res) => {
        if (res?.data?.applicant?.id) {
          setJobApplications((prev) =>
            prev.map((a) => (a.id === tempId ? { ...a, id: res.data.applicant.id } : a))
          );
        }
      })
      .catch((err) => {
        console.warn('[Backend] Manual applicant submission fallback to local:', err?.message || err);
      });
  };


  const handleDeleteJobApplication = (id: string) => {
    setJobApplications((prev) => prev.filter((a) => a.id !== id));
    // Persist deletion to backend
    applicantsApi.delete(id).catch((err) => {
      console.warn('[Backend] Applicant delete persist failed:', err?.message || err);
    });
  };

  const handleResetJobApplications = () => {
    setJobApplications(INITIAL_JOB_APPLICATIONS);
  };



























  const getSectionTitle = (viewKey: string) => {
    switch (viewKey) {
      case 'hero':
      case 'home':
        return currentLang === 'fr' ? 'Accueil & Bienvenue' : currentLang === 'rw' ? 'Ahabanza' : 'Home & Welcome';
      case 'about':
        return currentLang === 'fr'
          ? 'À Propos · Gouvernance Coopérative'
          : currentLang === 'rw'
            ? "Abo Turibo · Amateka n'Imiyoborere"
            : 'About Us · Cooperative Governance';
      case 'products':
      case 'calculator':
        return currentLang === 'fr'
          ? 'Nos Services & Simulateur de Prêt'
          : currentLang === 'rw'
            ? "Serivisi Zacu n'Imibare y'Inguzanyo"
            : 'Our Services & Loan Calculator';
      case 'leadership':
        return currentLang === 'fr'
          ? "Conseil d'Administration & Direction"
          : currentLang === 'rw'
            ? "Abayobozi n'Abakozi"
            : 'Board of Directors & Management';
      case 'announcements':
      case 'news':
        return currentLang === 'fr'
          ? 'Bulletins Officiels & Presse'
          : currentLang === 'rw'
            ? "Amakuru n'Amatangazo"
            : 'Official News & Press Bulletins';
      case 'gallery':
        return currentLang === 'fr'
          ? 'Galerie & Moments Mémorables'
          : currentLang === 'rw'
            ? "Amafoto y'Ikigo n'Ibihe Byiza"
            : 'Gallery & Memorable Milestones';
      case 'careers':
        return currentLang === 'fr'
          ? 'Carrières & Postes Disponibles'
          : currentLang === 'rw'
            ? "Imirimo n'Amahirwe y'Akazi"
            : 'Careers & Employment Vacancies';
      case 'branches':
        return currentLang === 'fr'
          ? 'Nos Agences & Points de Service'
          : currentLang === 'rw'
            ? "Amashami n'Ibiro by'Imari"
            : 'Branch Locator & Service Outposts';
      case 'contact':
        return currentLang === 'fr'
          ? 'Contactez-nous & Carte des Agences'
          : currentLang === 'rw'
            ? "Twandikire & Ikarita y'Ibiro"
            : 'Contact Us & Headquarter Map';
      default:
        return currentLang === 'fr' ? 'Toutes les Sections' : currentLang === 'rw' ? 'Ibice Byose' : 'All Sections';
    }
  };

  // Calculator / Product Apply Interactions
  const handleApplyWithCalculation = (calc: {
    amount: number;
    tenureMonths: number;
    loanType: string;
    monthlyPayment: number;
  }) => {
    setPrefillLoan(calc);
    setIsMembershipModalOpen(true);
  };

  const handleSelectProductForLoan = (product: SaccoProduct) => {
    handleNavigateToSection('products');
  };

  const handleSelectProductForAccount = (product: SaccoProduct) => {
    setPrefillProductType(product.category);
    setIsMembershipModalOpen(true);
  };

  const handleOpenMembershipModal = () => {
    setPrefillLoan(null);
    setPrefillProductType('');
    setIsMembershipModalOpen(true);
  };


  const currentUserRole = normalizeRole(
    loggedInUser?.role ||
    (isManagerLoggedIn ? sessionStorage.getItem('ubumwe_user_role') || 'ADMIN_IT' : '')
  );

  const isHRUser = currentUserRole === 'ADMIN_HR';
  const isMediaAdminUser = currentUserRole === 'ADMIN';
  const isDAFUser = currentUserRole === 'DAF';
  const isMDUser = currentUserRole === 'MD';
  const isLoanOfficerUser = currentUserRole === 'LOAN_OFFICER';
  const isSuperAdminUser = currentUserRole === 'ADMIN_IT' || currentUserRole === 'admin';
  const isReadOnlyUser = isReadOnlyRole(currentUserRole);

  // Strict Role-Based Departmental Permissions (MD is strictly read-only across all modules)
  const canAccessIT = isManagerLoggedIn && !isReadOnlyUser && isSuperAdminUser;
  const canAccessMedia = isManagerLoggedIn && !isReadOnlyUser && (isSuperAdminUser || isMediaAdminUser);
  const canAccessRecruitment = isManagerLoggedIn && !isReadOnlyUser && (isSuperAdminUser || isHRUser || isDAFUser);
  const canAccessFinance = isManagerLoggedIn && !isReadOnlyUser && (isSuperAdminUser || isLoanOfficerUser);
  const canAccessLeadership = isManagerLoggedIn && !isReadOnlyUser && (isSuperAdminUser || isMediaAdminUser);
  const canAccessCareers = isManagerLoggedIn && !isReadOnlyUser && (isSuperAdminUser || isHRUser || isDAFUser);
  const canAccessBranches = isManagerLoggedIn && !isReadOnlyUser && isSuperAdminUser;

  // ── Full-page Job Apply Route ───────────────────────────────────────────────
  if (isCareersApplyRoute) {
    const applyJob = routeJobId ? jobPostings.find((j) => j.id === routeJobId) || null : null;
    return (
      <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-slate-50 text-sm font-semibold text-slate-600">Loading application...</div>}>
        <JobApplyPage
          job={applyJob}
          jobPostings={jobPostings}
          currentLang={currentLang}
          onBack={() => setActiveView('careers')}
          onSubmit={handleSubmitJobApplication}
        />
      </Suspense>
    );
  }

  // ── Full-page Job Details Route ─────────────────────────────────────────────
  if (isCareersJobRoute) {
    const detailJob = routeJobId ? jobPostings.find((j) => j.id === routeJobId) || null : null;
    return (
      <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-slate-50 text-sm font-semibold text-slate-600">Loading vacancy...</div>}>
        <JobDetailsPage
          job={detailJob}
          currentLang={currentLang}
          onBack={() => setActiveView('careers')}
          onApply={(job) => setActiveView(`careers/apply/${job.id}`)}
        />
      </Suspense>
    );
  }

  // ── Central Admin Console Renderer ─────────────────────────────────────────
      const renderAdminConsole= (isStandalone: boolean) => {
    if (!isStandalone && !isAdminConsoleOpen) return null;
    return (
      <Suspense
        fallback={
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 text-emerald-400 text-sm font-bold">
            Loading Dashboard...
          </div>
        }
      >
        <AdminConsoleModal
          isOpen={isStandalone ? true : isAdminConsoleOpen}
          isStandaloneView={isStandalone}
          onClose={() => {
            if (isStandalone) {
              setIsPreviewingWebsite(true);
            } else {
              setIsAdminConsoleOpen(false);
              if (location.pathname.startsWith('/admin')) {
                navigate('/');
              }
            }
          }}
          onLogout={handleManagerLogout}
          onPreviewWebsite={() => setIsPreviewingWebsite(true)}
          currentLang={currentLang}
          initialTab={adminConsoleInitialTab}
          loggedInUser={loggedInUser}
          onUpdateCurrentUser={handleUpdateCurrentUserProfile}
          saccoInfo={saccoInfo}
          onUpdateSaccoInfo={handleUpdateSaccoInfo}
          navItems={navItems}
          onAddNavItem={handleAddNavItem}
          onUpdateNavItem={handleUpdateNavItem}
          onDeleteNavItem={handleDeleteNavItem}
          onReorderNavItems={handleReorderNavItems}
          onResetNavItems={handleResetNavItems}
          systemImages={systemImages}
          onUpdateSystemImage={handleUpdateSystemImage}
          products={products}
          announcements={announcements}
          applications={applications}
          moments={moments}
          leaders={leaders}
          currentTheme={currentTheme}
          onAddProduct={handleAddProduct}
          onUpdateProduct={handleUpdateProduct}
          onDeleteProduct={handleDeleteProduct}
          onAddAnnouncement={handleAddAnnouncement}
          onUpdateAnnouncement={handleUpdateAnnouncement}
          onDeleteAnnouncement={handleDeleteAnnouncement}
          onAddMoment={handleAddMoment}
          onUpdateMoment={handleUpdateMoment}
          onDeleteMoment={handleDeleteMoment}
          onAddLeader={handleAddLeader}
          onUpdateLeader={handleUpdateLeader}
          onDeleteLeader={handleDeleteLeader}
          onUpdateApplicationStatus={handleUpdateApplicationStatus}
          onDeleteApplication={handleDeleteApplication}
          onThemeChange={setCurrentTheme}
          branches={branches}
          onAddBranch={handleAddBranch}
          onUpdateBranch={handleUpdateBranch}
          onDeleteBranch={handleDeleteBranch}
          onAddSubBranch={handleAddSubBranch}
          onUpdateSubBranch={handleUpdateSubBranch}
          onDeleteSubBranch={handleDeleteSubBranch}
          employmentTypes={employmentTypes}
          onAddEmploymentType={handleAddEmploymentType}
          onUpdateEmploymentType={handleUpdateEmploymentType}
          onDeleteEmploymentType={handleDeleteEmploymentType}
          qualifications={qualifications}
          onAddQualification={handleAddQualification}
          onUpdateQualification={handleUpdateQualification}
          onDeleteQualification={handleDeleteQualification}
          dropdownOptions={dropdownOptions}
          onAddDropdownOption={handleAddDropdownOption}
          onUpdateDropdownOption={handleUpdateDropdownOption}
          onDeleteDropdownOption={handleDeleteDropdownOption}
          onResetDropdownGroup={handleResetDropdownGroup}
          communityStories={communityStories}
          onAddCommunityStory={handleAddCommunityStory}
          onUpdateCommunityStory={handleUpdateCommunityStory}
          onDeleteCommunityStory={handleDeleteCommunityStory}
          homeVideos={homeVideos}
          onAddHomeVideo={handleAddHomeVideo}
          onUpdateHomeVideo={handleUpdateHomeVideo}
          onDeleteHomeVideo={handleDeleteHomeVideo}
          heroContent={heroContent}
          onUpdateHeroContent={handleUpdateHeroContent}
          homeMetrics={homeMetrics}
          onAddHomeMetric={handleAddHomeMetric}
          onUpdateHomeMetric={handleUpdateHomeMetric}
          onDeleteHomeMetric={handleDeleteHomeMetric}
          onResetHomeMetrics={handleResetHomeMetrics}
          aboutContent={aboutContent}
          onUpdateAboutContent={handleUpdateAboutContent}
          onAddAboutValue={handleAddAboutValue}
          onUpdateAboutValue={handleUpdateAboutValue}
          onDeleteAboutValue={handleDeleteAboutValue}
          contactInquiries={contactInquiries}
          onAddContactInquiry={handleAddContactInquiry}
          onUpdateContactInquiry={handleUpdateContactInquiry}
          onDeleteContactInquiry={handleDeleteContactInquiry}
          onResetContactInquiries={handleResetContactInquiries}
          onSendContactInquiryFeedback={handleSendContactInquiryFeedback}
          managerMessages={managerMessages}
          onAddManagerMessage={handleAddManagerMessage}
          onUpdateManagerMessage={handleUpdateManagerMessage}
          onDeleteManagerMessage={handleDeleteManagerMessage}
          jobPostings={jobPostings}
          jobApplications={jobApplications}
          onAddJobPosting={handleAddJobPosting}
          onUpdateJobPosting={handleUpdateJobPosting}
          onDeleteJobPosting={handleDeleteJobPosting}
          onAddJobApplication={handleAddJobApplication}
          onUpdateJobApplicationStatus={handleUpdateJobApplicationStatus}
          onUpdateJobApplication={handleUpdateJobApplication}
          onDeleteJobApplication={handleDeleteJobApplication}
          onResetJobApplications={handleResetJobApplications}
          partners={partners}
          onAddPartner={handleAddPartner}
          onUpdatePartner={handleUpdatePartner}
          onDeletePartner={handleDeletePartner}
          onResetPartners={handleResetPartners}
          socialLinks={socialLinks}
          onAddSocialLink={handleAddSocialLink}
          onUpdateSocialLink={handleUpdateSocialLink}
          onDeleteSocialLink={handleDeleteSocialLink}
          onResetSocialLinks={handleResetSocialLinks}
          headerAdverts={headerAdverts}
          onUpdateHeaderAdverts={setHeaderAdverts}
          onResetHeaderAdverts={() => setHeaderAdverts(INITIAL_HEADER_ADVERTS)}
          employeeOfTheYear={bestEmployee}
          bestEmployees={bestEmployees}
          onSelectEmployeeOfTheYear={setSelectedBestEmployeeId}
          onCreateEmployeeOfTheYear={handleCreateEmployeeOfTheYear}
          onUpdateEmployeeOfTheYear={handleUpdateEmployeeOfTheYear}
          onDeleteEmployeeOfTheYear={handleDeleteEmployeeOfTheYear}
          onRestoreDefaultEmployeeOfTheYear={handleRestoreDefaultEmployeeOfTheYear}
        />
      </Suspense>
    );
  };

  // ── Full Dashboard Standalone View When Logged In ───────────────────────────
  // If manager is authenticated and not currently previewing the website,
  // display the Dashboard exclusively without showing the public website.
  if (isManagerLoggedIn && !isPreviewingWebsite) {
    return renderAdminConsole(true);
  }

  return (
    <div className={`min-h-screen flex flex-col font-sans overflow-x-clip w-full max-w-full selection:bg-emerald-100 selection:text-emerald-900 ${currentTheme === 'black' ? 'bg-[#09090b] text-zinc-100' : 'bg-slate-50 text-slate-900'}`}>
      {/* Automatic Session Timeout Notice */}
      {sessionExpiredNotice && !isManagerLoggedIn && (
        <div
          role="alert"
          className="sticky top-0 z-50 bg-amber-50 border-b border-amber-300 px-4 py-2.5 text-amber-900 flex items-center justify-between gap-3 text-xs font-medium shadow-sm"
        >
          <span>
            You were automatically logged out after <strong>10 minutes of inactivity</strong> to protect your account. Please sign in again to continue.
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setSessionExpiredNotice(false);
                setIsManagerLoginModalOpen(true);
              }}
              className="px-3 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded-lg font-bold cursor-pointer"
            >
              Sign In Again
            </button>
            <button
              type="button"
              onClick={() => setSessionExpiredNotice(false)}
              className="px-2 py-1 text-amber-800 hover:text-amber-950 font-bold cursor-pointer"
              aria-label="Dismiss session timeout notice"
            >
              ×
            </button>
          </div>
        </div>
      )}
      {/* Admin Live Preview Mode Sticky Top Banner */}
      {isManagerLoggedIn && isPreviewingWebsite && (
        <aside
          aria-label="Admin Preview Mode Bar"
          className="sticky top-0 z-50 bg-slate-900 border-b border-emerald-500/30 px-4 py-2.5 text-white flex items-center justify-between shadow-lg"
        >
          <div className="flex items-center gap-2 text-xs">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="font-extrabold text-emerald-400 tracking-wider">ADMIN PREVIEW MODE</span>
            <span className="hidden sm:inline text-slate-300">• Viewing public website as a member</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsPreviewingWebsite(false)}
              className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              <span>Back to Dashboard</span>
            </button>
          </div>
        </aside>
      )}

      {/* Universal Top Header with Active Section Highlighting */}
      <Header
        currentLang={currentLang}
        onLanguageChange={handleLanguageChange}
        onOpenMembershipModal={handleOpenMembershipModal}
        onNavigateToSection={handleNavigateToSection}
        isManagerLoggedIn={isManagerLoggedIn}
        managerName={managerName}
        userRole={currentUserRole}
        loggedInUser={loggedInUser}
        onOpenAdminConsole={handleOpenAdminConsole}
        onManagerLogout={handleManagerLogout}
        currentTheme={currentTheme}
        onThemeChange={setCurrentTheme}
        saccoInfo={saccoInfo}
        navItems={navItems}
        systemImages={systemImages}
        headerAdverts={headerAdverts}
        onToggleHeaderAdverts={() =>
          setHeaderAdverts((prev) => ({ ...prev, enabled: !prev.enabled }))
        }
        onOpenManagerLogin={() => setIsManagerLoginModalOpen(true)}
        activeSection={activeView}
      />


      {/* Main Content Area: Selective Rendering according to clicked navigation item */}
      <main className="flex-1">
        {isPhotoRoute ? (
          <Suspense fallback={<div className="py-24 text-center text-sm font-semibold text-slate-500">Loading photo...</div>}>
            <PhotoDetailPage
              moment={currentPhotoMoment}
              allMoments={moments}
              currentLang={currentLang}
              isAdmin={canAccessMedia || canAccessIT}
              onBack={() => {
                navigate('/gallery');
                window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
              }}
              onNavigateMoment={(momentId) => {
                navigate(`/photos/${momentId}`);
                window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
              }}
              onUpdateMoment={handleUpdateMoment}
              onDeleteMoment={handleDeleteMoment}
              onOpenAdminConsole={handleOpenAdminConsole}
            />
          </Suspense>
        ) : (
          <>
            {/* 1. Home / Hero Section */}
            {(activeView === 'all' || activeView === 'hero') && (
              <>
                <Hero
                  currentLang={currentLang}
                  onOpenMembershipModal={handleOpenMembershipModal}
                  onScrollToCalculator={() => handleNavigateToSection('products')}
                  onOpenMomoModal={() => handleNavigateToSection('branches')}
                  onScrollToContact={() => handleNavigateToSection('contact')}
                  saccoInfo={saccoInfo}
                  heroImage={systemImages.heroBanking}
                  heroSlides={systemImages.heroSlides}
                  heroContent={heroContent}
                  isAdmin={canAccessMedia || canAccessIT}
                  onOpenAdminConsole={handleOpenAdminConsole}
                  onUpdateSlides={(newSlides) => handleUpdateSystemImage('heroSlides', newSlides as any)}
                />

                {/* 4-Column Full-Width Metric Strip */}
                <Metrics
                  currentLang={currentLang}
                  saccoInfo={saccoInfo}
                  metrics={homeMetrics}
                  isAdmin={canAccessFinance || canAccessIT}
                  onOpenAdminConsole={handleOpenAdminConsole}
                  onDeleteMetric={handleDeleteHomeMetric}
                  onUpdateSaccoInfo={handleUpdateSaccoInfo}
                />

                {/* Featured Leader & Manager Messages on Home Page */}
                {homeManagerMessages.length > 0 && (
                  <ManagerMessageCard
                    messages={homeManagerMessages}
                    currentLang={currentLang}
                    isAdmin={canAccessLeadership}
                    onEdit={() => handleOpenAdminConsole('messages')}
                    onUpdateImage={(id, newUrl) => handleUpdateManagerMessage(id, { imageUrl: newUrl })}
                    variant="home"
                  />
                )}

                {/* Dynamic Client Attraction Video Showcase (Optional on Home Page) */}
                <HomeVideoSection
                  currentLang={currentLang}
                  videos={homeVideos}
                  isAdmin={canAccessMedia || canAccessIT}
                  onOpenAdminConsole={handleOpenAdminConsole}
                  onAddVideo={handleAddHomeVideo}
                  onDeleteVideo={handleDeleteHomeVideo}
                />

                {/* Community Impact Stories Section on Home Page */}
                <ImpactStories
                  currentLang={currentLang}
                  communityStories={communityStories}
                  isAdmin={canAccessMedia || canAccessIT}
                  onOpenAdminConsole={handleOpenAdminConsole}
                  onAddCommunityStory={handleAddCommunityStory}
                  onUpdateCommunityStory={handleUpdateCommunityStory}
                  onDeleteCommunityStory={handleDeleteCommunityStory}
                />
              </>
            )}

            {/* Standalone View for Impact Stories if navigated directly */}
            {activeView === 'impact' && (
              <ImpactStories
                currentLang={currentLang}
                communityStories={communityStories}
                isAdmin={canAccessMedia || canAccessIT}
                onOpenAdminConsole={handleOpenAdminConsole}
                onAddCommunityStory={handleAddCommunityStory}
                onUpdateCommunityStory={handleUpdateCommunityStory}
                onDeleteCommunityStory={handleDeleteCommunityStory}
              />
            )}

            {/* 2. About Us Section (Cooperative History, Licensing, Mission & Leadership Message) */}
            {(activeView === 'all' || activeView === 'about' || activeView === 'mission' || activeView === 'vision' || activeView === 'history' || activeView === 'objectives') && (
              <AboutUs
                currentLang={currentLang}
                saccoInfo={saccoInfo}
                aboutContent={aboutContent}
                managerMessage={aboutManagerMessage}
                isAdmin={canAccessLeadership}
                isHRUser={false}
                isDAFUser={false}
                onOpenAdminConsole={handleOpenAdminConsole}
                onUpdateManagerMessage={handleUpdateManagerMessage}
                onDeleteValue={handleDeleteAboutValue}
                employeeOfTheYear={bestEmployee}
                bestEmployees={bestEmployees}
                onSelectEmployeeOfTheYear={setSelectedBestEmployeeId}
                onUpdateEmployeeOfTheYear={handleUpdateEmployeeOfTheYear}
                onCreateEmployeeOfTheYear={handleCreateEmployeeOfTheYear}
                onDeleteEmployeeOfTheYear={handleDeleteEmployeeOfTheYear}
                onRestoreDefaultEmployeeOfTheYear={handleRestoreDefaultEmployeeOfTheYear}
              />

            )}

            {/* 3. Our Services Section (Savings, Agri Loans, SME Microfinance, USSD *541# & Loan Calculator) */}
            {(activeView === 'all' || activeView === 'products' || activeView === 'calculator') && (
              <ProductCatalog
                currentLang={currentLang}
                products={products}
                isAdmin={canAccessFinance || canAccessIT}
                onOpenAdminConsole={() => handleOpenAdminConsole('products')}
                onSelectProductForLoan={handleSelectProductForLoan}
                onSelectProductForAccount={handleSelectProductForAccount}
                onApplyWithCalculation={handleApplyWithCalculation}
              />
            )}

            {/* 4. Board of Directors & Managers Section (Board Director: WELLARSE, Manager: MBITSEMUNDA PHOCAS, & Admin CRUD) */}
            {(activeView === 'all' || activeView === 'leadership') && (
              <BoardAndManagers
                currentLang={currentLang}
                leaders={leaders}
                isAdmin={canAccessLeadership}
                onAddLeader={handleAddLeader}
                onUpdateLeader={handleUpdateLeader}
                onDeleteLeader={handleDeleteLeader}
                employeeOfTheYear={bestEmployee}
                onUpdateEmployeeOfTheYear={handleUpdateEmployeeOfTheYear}
              />
            )}

            {/* 5. Official Announcements, News, & Community Impact Stories for UBUMWE SACCO GAKENKE */}
            {(activeView === 'all' || activeView === 'announcements' || activeView === 'news') && (
              <GovernanceAndNews
                currentLang={currentLang}
                announcements={announcements}
                communityStories={communityStories}
                isAdmin={canAccessMedia || canAccessIT}
                onOpenAdminConsole={handleOpenAdminConsole}
                onAddAnnouncement={handleAddAnnouncement}
                onUpdateAnnouncement={handleUpdateAnnouncement}
                onDeleteAnnouncement={handleDeleteAnnouncement}
                onAddCommunityStory={handleAddCommunityStory}
                onUpdateCommunityStory={handleUpdateCommunityStory}
                onDeleteCommunityStory={handleDeleteCommunityStory}
              />
            )}

            {/* 6. Place where we post Best Moments in our Institution & Gallery */}
            {(activeView === 'all' || activeView === 'gallery') && (
              <Gallery
                currentLang={currentLang}
                moments={moments}
                isAdmin={canAccessMedia || canAccessIT}
                onAddMoment={handleAddMoment}
                onUpdateMoment={handleUpdateMoment}
                onDeleteMoment={handleDeleteMoment}
                onOpenAdminConsole={handleOpenAdminConsole}
              />
            )}

            {/* 7. Careers & Job Postings for UBUMWE SACCO GAKENKE */}
            {(activeView === 'all' || activeView === 'careers' || activeView === 'jobs' || activeView === 'job-applicants' || isCareersJobRoute || isCareersApplyRoute) && (
              <CareersSection
                currentLang={currentLang}
                jobPostings={jobPostings}
                jobApplications={jobApplications}
                employmentTypes={employmentTypes}
                isAdmin={canAccessCareers}
                userRole={currentUserRole}
                initialJobId={routeJobId}
                openApplyInitially={isCareersApplyRoute}
                onOpenAdminConsole={handleOpenAdminConsole}
                onAddJobPosting={handleAddJobPosting}
                onUpdateJobPosting={handleUpdateJobPosting}
                onDeleteJobPosting={handleDeleteJobPosting}
                onSubmitJobApplication={handleSubmitJobApplication}
                onAddJobApplication={handleAddJobApplication}
                onUpdateJobApplicationStatus={handleUpdateJobApplicationStatus}
                onUpdateJobApplication={handleUpdateJobApplication}
                onDeleteJobApplication={handleDeleteJobApplication}
                onResetJobApplications={handleResetJobApplications}
                onNavigate={(view) => setActiveView(view)}
                employeeOfTheYear={bestEmployee}
                onUpdateEmployeeOfTheYear={handleUpdateEmployeeOfTheYear}
              />
            )}

            {/* Standalone Best Employee of the Year Recognition */}
            {(activeView === 'employee-of-the-year' || activeView === 'best-employee') && (
              <BestEmployeeCard
                employee={bestEmployee}
                employees={bestEmployees}
                onSelectEmployee={setSelectedBestEmployeeId}
                currentLang={currentLang}
                isAdmin={canAccessLeadership}
                onUpdateEmployee={handleUpdateEmployeeOfTheYear}
                onDeleteEmployee={handleDeleteEmployeeOfTheYear}
                onCreateEmployee={handleCreateEmployeeOfTheYear}
                onRestoreDefaultEmployee={handleRestoreDefaultEmployeeOfTheYear}
                variant="section"
              />
            )}

            {/* 8. Gakenke District Branch & Outpost Directory */}
            {(activeView === 'all' || activeView === 'branches') && (
              <BranchLocator
                currentLang={currentLang}
                branches={branches}
                saccoInfo={saccoInfo}
                isAdmin={canAccessBranches || canAccessIT}
                onOpenAdminConsole={handleOpenAdminConsole}
                onAddBranch={handleAddBranch}
                onUpdateBranch={handleUpdateBranch}
                onDeleteBranch={handleDeleteBranch}
              />
            )}

            {/* 9. Contact Us Section */}
            {(activeView === 'all' || activeView === 'contact') && (
              <ContactSection
                currentLang={currentLang}
                saccoInfo={saccoInfo}
                isAdmin={canAccessMedia || canAccessIT}
                onOpenAdminConsole={handleOpenAdminConsole}
                onNewInquiry={(inq) => setContactInquiries((prev) => [inq, ...prev])}
              />
            )}
          </>
        )}
      </main>

      {/* Footer with Imigongo Framing, Credentials, Manager Sign In, & Theme Customizer */}
      <Footer
        currentLang={currentLang}
        onNavigateToSection={handleNavigateToSection}
        onOpenMembershipModal={handleOpenMembershipModal}
        isManagerLoggedIn={isManagerLoggedIn}
        managerName={managerName}
        onOpenManagerLogin={() => setIsManagerLoginModalOpen(true)}
        onOpenAdminConsole={handleOpenAdminConsole}
        onManagerLogout={handleManagerLogout}
        currentTheme={currentTheme}
        onThemeChange={setCurrentTheme}
        saccoInfo={saccoInfo}
        navItems={navItems}
        partners={partners}
        socialLinks={socialLinks}
        canEditFooter={canAccessIT}
        onUpdateSaccoInfo={handleUpdateSaccoInfo}
      />

      {/* Online Membership & Credit Application Modal */}
      {isMembershipModalOpen && (
        <Suspense fallback={null}>
          <AccountApplicationModal
            isOpen={isMembershipModalOpen}
            onClose={() => {
              setIsMembershipModalOpen(false);
              setPrefillLoan(null);
            }}
            currentLang={currentLang}
            prefillLoan={prefillLoan}
            prefillProductType={prefillProductType}
            onSubmitted={(created) => {
              if (created && (isLoanOfficerUser || isSuperAdminUser || isMDUser)) {
                setApplications((prev) => [created, ...prev]);
              }
            }}
          />
        </Suspense>
      )}

      {/* Manager Sign In Modal (Accessed Exclusively From Footer) */}
      {isManagerLoginModalOpen && (
        <Suspense fallback={null}>
          <ManagerLoginModal
            isOpen={isManagerLoginModalOpen}
            onClose={() => setIsManagerLoginModalOpen(false)}
            onLoginSuccess={handleManagerLoginSuccess}
          />
        </Suspense>
      )}

      {/* Manager / Admin Console (Comprehensive CRUD Hub for Preview Mode) */}
      {renderAdminConsole(false)}

      {/* Official UBUMWE SACCO AI Digital Assistant Widget */}
      <Suspense fallback={null}>
        <ChatWidget currentLang={currentLang} onLanguageChange={handleLanguageChange} />
      </Suspense>

      {/* Active Manager Floating Quick Bar (Strictly Tailored by Staff User Role) */}
      {/* Active Manager Floating Quick Bar (Strictly Tailored by Staff User Role — No Duplicate Logout) */}
      {isManagerLoggedIn && (() => {
        const currentRole = normalizeRole(loggedInUser?.role || sessionStorage.getItem('ubumwe_user_role') || 'ADMIN_IT');
        const isHR = currentRole === 'ADMIN_HR';
        const isMediaAdmin = currentRole === 'ADMIN';
        const isDAF = currentRole === 'DAF';
        const isMD = currentRole === 'MD';
        const isLoanOfficer = currentRole === 'LOAN_OFFICER';
        const isSuperAdmin = currentRole === 'ADMIN_IT' || currentRole === 'admin';

        return (
          <aside
            aria-label="Admin quick action bar"
            className="fixed bottom-6 left-6 z-40 bg-slate-900/95 text-white backdrop-blur-md rounded-2xl p-2 shadow-2xl border border-slate-700 flex items-center gap-1.5 animate-in fade-in slide-in-from-bottom-3"
          >
            <div className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold text-emerald-400 border-r border-slate-700">
              <Shield className="w-3.5 h-3.5" />
              <span className="hidden sm:inline font-mono">
                {isHR ? 'HR Mode' : isDAF ? 'DAF Mode' : isMD ? 'MD Read-Only' : isLoanOfficer ? 'Loan Officer' : isMediaAdmin ? 'Media Admin' : 'IT Admin'}
              </span>
            </div>

            {/* HR & DAF Authorized Quick Actions */}
            {(isHR || isDAF || isSuperAdmin || isMD) && (
              <button
                type="button"
                onClick={() => handleOpenAdminConsole('job-applicants')}
                className="px-2.5 py-1.5 bg-slate-800 hover:bg-emerald-700 text-slate-200 hover:text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                title="View Job Candidates"
              >
                <Users className="w-3 h-3 text-emerald-400" />
                <span>Candidates ({jobApplications.length})</span>
              </button>
            )}

            {(isHR || isDAF || isSuperAdmin || isMD) && (
              <button
                type="button"
                onClick={() => handleOpenAdminConsole('careers')}
                className="px-2.5 py-1.5 bg-slate-800 hover:bg-emerald-700 text-slate-200 hover:text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                title="Job Vacancies"
              >
                <Briefcase className="w-3 h-3 text-emerald-400" />
                <span className="hidden md:inline">Vacancies ({jobPostings.length})</span>
              </button>
            )}

            {/* Loan Officer & IT/MD Quick Actions (DAF has NO financial module access) */}
            {(isLoanOfficer || isSuperAdmin || isMD) && (
              <button
                type="button"
                onClick={() => handleOpenAdminConsole('products')}
                className="px-2.5 py-1.5 bg-slate-800 hover:bg-emerald-700 text-slate-200 hover:text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                title="Financial Products"
              >
                <Layers className="w-3 h-3 text-emerald-400" />
                <span className="hidden md:inline">Products ({products.length})</span>
              </button>
            )}

            {(isLoanOfficer || isSuperAdmin || isMD) && (
              <button
                type="button"
                onClick={() => handleOpenAdminConsole('applications')}
                className="px-2.5 py-1.5 bg-slate-800 hover:bg-emerald-700 text-slate-200 hover:text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                title="KYC & Loan Requests"
              >
                <UserCheck className="w-3 h-3 text-emerald-400" />
                <span className="hidden md:inline">KYC &amp; Loans ({applications.length})</span>
              </button>
            )}

            {/* Media Admin Actions */}
            {(isMediaAdmin || isSuperAdmin) && (
              <button
                type="button"
                onClick={() => handleOpenAdminConsole('moments')}
                className="px-2.5 py-1.5 bg-slate-800 hover:bg-emerald-700 text-slate-200 hover:text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                title="Photo Moments"
              >
                <ImageIcon className="w-3 h-3 text-emerald-400" />
                <span className="hidden md:inline">Moments ({moments.length})</span>
              </button>
            )}

            {(isMediaAdmin || isSuperAdmin) && (
              <button
                type="button"
                onClick={() => handleOpenAdminConsole('announcements')}
                className="px-2.5 py-1.5 bg-slate-800 hover:bg-emerald-700 text-slate-200 hover:text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                title="Bulletins & News"
              >
                <Bell className="w-3 h-3 text-emerald-400" />
                <span className="hidden md:inline">News ({announcements.length})</span>
              </button>
            )}

            {/* MD Oversight Reports Action */}
            {isMD && (
              <button
                type="button"
                onClick={() => handleOpenAdminConsole('reports')}
                className="px-2.5 py-1.5 bg-slate-800 hover:bg-emerald-700 text-slate-200 hover:text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                title="Executive Reports"
              >
                <LayoutDashboard className="w-3 h-3 text-emerald-400" />
                <span className="hidden md:inline">Reports</span>
              </button>
            )}

            {/* Super Admin Exclusive User Management */}
            {isSuperAdmin && (
              <button
                type="button"
                onClick={() => handleOpenAdminConsole('users')}
                className="px-2.5 py-1.5 bg-slate-800 hover:bg-emerald-700 text-slate-200 hover:text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                title="Staff Accounts & RBAC"
              >
                <Users className="w-3 h-3 text-emerald-400" />
                <span>Users</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => handleOpenAdminConsole('overview')}
              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shadow-xs cursor-pointer"
              title="Open Department Dashboard"
            >
              <Settings className="w-3.5 h-3.5" />
              <span>Dashboard</span>
            </button>
          </aside>
        );
      })()}
    </div>
  );
}

