import React, { useState, useEffect } from 'react';
import { Language, ThemeColor, SaccoContactInfo, NavItemConfig, SystemImagesConfig, HeaderAdvertsConfig, HeaderAdvertItem } from '../types';
import { SACCO_INFO, THEME_OPTIONS, INITIAL_NAV_ITEMS, INITIAL_HEADER_ADVERTS } from '../data/saccoData';
import {
  Phone, Smartphone, Menu, X, Mail, Shield, LogOut, Settings, Palette,
  Check, ImageIcon, Compass, Users, Layers, Briefcase, Bell, Quote, UserCheck,
  Megaphone, EyeOff, Edit2, ChevronDown, User as UserIcon, Moon, Sun,
} from 'lucide-react';
import { ImigongoRibbon } from './ImigongoPattern';
import { TailwindClasses } from '../constants/tailwindClasses';
import defaultLogo from '../assets/images/usglogo.png';
import { getUploadUrl } from '../services/api';
import { normalizeRole, isReadOnlyRole, isTabAuthorizedForRole } from '../utils/rbac';

interface HeaderProps {
  currentLang: Language;
  onLanguageChange: (lang: Language) => void;
  onOpenMembershipModal: () => void;
  onNavigateToSection: (sectionId: string) => void;
  isManagerLoggedIn: boolean;
  managerName?: string;
  userRole?: string;
  loggedInUser?: {
    name?: string;
    email?: string;
    role?: string;
    profilePhoto?: string;
  } | null;
  onOpenAdminConsole: (tab?: string) => void;
  onManagerLogout: () => void;
  currentTheme: ThemeColor;
  onThemeChange: (theme: ThemeColor) => void;
  saccoInfo?: SaccoContactInfo;
  navItems?: NavItemConfig[];
  systemImages?: SystemImagesConfig;
  headerAdverts?: HeaderAdvertsConfig;
  onToggleHeaderAdverts?: () => void;
  activeSection?: string;
  onOpenManagerLogin?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentLang,
  onLanguageChange,
  onNavigateToSection,
  isManagerLoggedIn,
  managerName,
  userRole,
  loggedInUser,
  onOpenAdminConsole,
  onManagerLogout,
  currentTheme,
  onThemeChange,
  saccoInfo = SACCO_INFO,
  navItems = INITIAL_NAV_ITEMS,
  systemImages,
  headerAdverts = INITIAL_HEADER_ADVERTS,
  onToggleHeaderAdverts,
  activeSection = 'all',
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [themeDropdownOpen, setThemeDropdownOpen] = useState(false);
  const [langDropdownOpen, setLangDropdownOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    let ticking = false;
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          setIsScrolled(window.scrollY > 40);
          ticking = false;
        });
        ticking = true;
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleNavClick = (sectionId: string) => {
    onNavigateToSection(sectionId);
    setMobileMenuOpen(false);
  };

  const getNavLabel = (item: NavItemConfig) => {
    if (currentLang === 'fr') return item.labelFr || item.labelEn;
    if (currentLang === 'rw') return item.labelRw;
    return item.labelEn;
  };

  const contactButtonLabel =
    currentLang === 'fr'
      ? 'Contactez-nous'
      : currentLang === 'rw'
        ? 'Twandikire'
        : 'Contact Us';

  const visibleNavs = navItems.filter((i) => i.visible);
  // Loan calculator is embedded inside Our Services; Contact Us is a standalone CTA button — both excluded from the nav link list
  const headerNavs = visibleNavs.filter(
    (item) => item.targetSection !== 'calculator' && item.targetSection !== 'contact'
  );
  // Mobile nav shows everything (including contact) except the calculator
  const mobileNavs = visibleNavs.filter((item) => item.targetSection !== 'calculator' && item.targetSection !== 'contact');

  return (
    <header className={`sticky top-0 z-40 bg-white border-b border-transparent ${isScrolled ? 'shadow-md' : 'shadow-xs'} transition-shadow duration-300`}>
      {/* Crisp & Small Imigongo Cultural Ribbon */}
      <ImigongoRibbon height={7} variant="light" bordered={true} />

      {/* Admin Status Ribbon (Strictly tailored to user's role and privileges) */}
      {isManagerLoggedIn && (() => {
        const role = normalizeRole(userRole || loggedInUser?.role || sessionStorage.getItem('ubumwe_user_role') || 'ADMIN_IT');
        const isHR = role === 'ADMIN_HR';
        const isMediaAdmin = role === 'ADMIN';
        const isDAF = role === 'DAF';
        const isMD = role === 'MD';
        const isLoanOfficer = role === 'LOAN_OFFICER';
        const isSuperAdmin = role === 'ADMIN_IT' || role === 'admin';
        const isReadOnly = isReadOnlyRole(role);
        const displayName = loggedInUser?.name || managerName || saccoInfo.email;
        const initials = displayName
          .split(' ')
          .filter(Boolean)
          .slice(0, 2)
          .map((p) => p[0]?.toUpperCase() || '')
          .join('') || 'US';

        return (
          <div className="bg-emerald-950 text-white text-xs py-1.5 px-4 sm:px-8 border-b border-emerald-800 flex flex-wrap items-center justify-between gap-2 shadow-inner">
            <div className="flex items-center gap-2">
              <Shield className="w-3.5 h-3.5 text-emerald-400" />
              <span>
                <strong className="text-emerald-300 font-mono">[{role}]</strong> {displayName} ·{' '}
                <span className="text-emerald-400 text-[11px] font-medium">
                  {
                    isLoanOfficer ? 'Credit & Member Loans Operations' :
                      isHR ? 'HR & Recruitment Operations' :
                        isDAF ? 'DAF Recruitment Operations' :
                          isMD ? 'Executive Oversight (Read-Only)' :
                            isMediaAdmin ? 'Media, Communications & Inquiry Desk' :
                              'Full System & Infrastructure Privileges'
                  }
                </span>
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              {/* Loan Officer & IT/MD Shortcuts (DAF has NO financial module access) */}
              {(isLoanOfficer || isSuperAdmin || isMD) && (
                <button
                  type="button"
                  onClick={() => onOpenAdminConsole('applications')}
                  className="text-[11px] bg-emerald-800 hover:bg-emerald-700 px-2.5 py-0.5 rounded font-bold flex items-center gap-1 transition-colors cursor-pointer text-white shadow-xs"
                  title="KYC & Member Loan Requests"
                >
                  <UserCheck className="w-3 h-3 text-emerald-300" />
                  <span>KYC &amp; Loans</span>
                </button>
              )}

              {(isLoanOfficer || isSuperAdmin || isMD) && (
                <button
                  type="button"
                  onClick={() => onOpenAdminConsole('products')}
                  className="text-[11px] bg-emerald-800 hover:bg-emerald-700 px-2.5 py-0.5 rounded font-medium flex items-center gap-1 transition-colors cursor-pointer"
                  title="Financial Products"
                >
                  <Layers className="w-3 h-3 text-emerald-300" />
                  <span>Loan Products</span>
                </button>
              )}

              {/* HR & DAF Authorized Shortcuts */}
              {(isHR || isDAF || isSuperAdmin || isMD) && (
                <button
                  type="button"
                  onClick={() => onOpenAdminConsole('job-applicants')}
                  className="text-[11px] bg-emerald-800 hover:bg-emerald-700 px-2.5 py-0.5 rounded font-bold flex items-center gap-1 transition-colors cursor-pointer text-white shadow-xs"
                  title="Job Candidates"
                >
                  <Users className="w-3 h-3 text-emerald-300" />
                  <span>Candidates</span>
                </button>
              )}

              {(isHR || isDAF || isSuperAdmin || isMD) && (
                <button
                  type="button"
                  onClick={() => onOpenAdminConsole('careers')}
                  className="text-[11px] bg-emerald-800 hover:bg-emerald-700 px-2.5 py-0.5 rounded font-medium flex items-center gap-1 transition-colors cursor-pointer"
                  title="Job Vacancies"
                >
                  <Briefcase className="w-3 h-3 text-emerald-300" />
                  <span>Vacancies</span>
                </button>
              )}

              {/* Media Admin Shortcuts */}
              {(isMediaAdmin || isSuperAdmin || isMD) && (
                <button
                  type="button"
                  onClick={() => onOpenAdminConsole('moments')}
                  className="text-[11px] bg-emerald-800 hover:bg-emerald-700 px-2.5 py-0.5 rounded font-medium flex items-center gap-1 transition-colors cursor-pointer"
                  title="Photo Moments"
                >
                  <ImageIcon className="w-3 h-3 text-emerald-300" />
                  <span>Moments</span>
                </button>
              )}

              {(isMediaAdmin || isSuperAdmin || isMD) && (
                <button
                  type="button"
                  onClick={() => onOpenAdminConsole('announcements')}
                  className="text-[11px] bg-emerald-800 hover:bg-emerald-700 px-2.5 py-0.5 rounded font-medium flex items-center gap-1 transition-colors cursor-pointer"
                  title="Bulletins & News"
                >
                  <Bell className="w-3 h-3 text-emerald-300" />
                  <span>Bulletins</span>
                </button>
              )}

              {(isMediaAdmin || isSuperAdmin) && !isReadOnly && (
                <button
                  type="button"
                  onClick={() => onOpenAdminConsole('header-adverts')}
                  className="text-[11px] bg-emerald-800 hover:bg-emerald-700 px-2.5 py-0.5 rounded font-medium flex items-center gap-1 transition-colors cursor-pointer"
                  title="Header Marquee Adverts"
                >
                  <Megaphone className="w-3 h-3 text-emerald-300" />
                  <span>Adverts</span>
                </button>
              )}

              {isSuperAdmin && (
                <button
                  type="button"
                  onClick={() => onOpenAdminConsole('navigation')}
                  className="text-[11px] bg-emerald-800 hover:bg-emerald-700 px-2.5 py-0.5 rounded font-medium flex items-center gap-1 transition-colors cursor-pointer"
                  title="Manage Navigation Links"
                >
                  <Compass className="w-3 h-3 text-emerald-300" />
                  <span>Navs</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => onOpenAdminConsole('overview')}
                className="text-[11px] bg-emerald-600 hover:bg-emerald-500 text-white px-2.5 py-0.5 rounded font-bold transition-colors flex items-center gap-1 cursor-pointer shadow-2xs"
              >
                <Settings className="w-3 h-3" />
                <span>Dashboard</span>
              </button>

              {/* Single Authenticated Profile Dropdown with Logout */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setProfileDropdownOpen((prev) => !prev)}
                  className="flex items-center gap-1.5 pl-1.5 pr-2 py-0.5 bg-emerald-900 hover:bg-emerald-800 border border-emerald-700 rounded-full transition-colors cursor-pointer"
                  title="Account Profile & Logout"
                >
                  {loggedInUser?.profilePhoto ? (
                    <img
                      src={getUploadUrl(loggedInUser.profilePhoto)}
                      alt={displayName}
                      className="w-5 h-5 rounded-full object-cover border border-emerald-400"
                    />
                  ) : (
                    <span className="w-5 h-5 rounded-full bg-emerald-600 text-white text-[10px] font-bold flex items-center justify-center">
                      {initials}
                    </span>
                  )}
                  <ChevronDown className="w-3 h-3 text-emerald-300" />
                </button>

                {profileDropdownOpen && (
                  <div className="absolute right-0 mt-2 w-56 bg-white text-slate-900 rounded-xl shadow-xl border border-slate-200 py-1.5 z-50">
                    <div className="px-3 py-2 border-b border-slate-100">
                      <p className="text-xs font-bold text-slate-900 truncate">{displayName}</p>
                      <p className="text-[11px] text-slate-500 truncate">{loggedInUser?.email || saccoInfo.email}</p>
                      <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold font-mono">
                        {role}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileDropdownOpen(false);
                        onOpenAdminConsole('profile');
                      }}
                      className="w-full px-3 py-2 text-left text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                    >
                      <UserIcon className="w-3.5 h-3.5 text-emerald-600" />
                      <span>My Profile &amp; Photo</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileDropdownOpen(false);
                        onManagerLogout();
                      }}
                      className="w-full px-3 py-2 text-left text-xs font-bold text-rose-600 hover:bg-rose-50 flex items-center gap-2 border-t border-slate-100 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Log Out</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* Top Utility Ribbon */}
      <div className="bg-slate-900 text-slate-300 text-xs py-1.5 px-3 sm:px-6 lg:px-8 border-b border-slate-800">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4 text-[11px] sm:text-xs">
            <a
              href={`tel:${saccoInfo.phone}`}
              className="flex items-center gap-1.5 text-slate-200 hover:text-emerald-400 transition-colors"
            >
              <Phone className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span className="font-mono-numbers font-semibold">{saccoInfo.phone}</span>
            </a>
            <span className="text-slate-600">|</span>
            <a
              href={`mailto:${saccoInfo.email}`}
              className="hidden md:flex items-center gap-1.5 text-slate-300 hover:text-emerald-400 transition-colors"
            >
              <Mail className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>{saccoInfo.email}</span>
            </a>
            <span className="hidden sm:inline-block text-slate-600">|</span>
            <span className="flex items-center gap-1.5 text-amber-300 font-bold font-mono-numbers">
              <Smartphone className="w-3.5 h-3.5 shrink-0" />
              <span>USSD: {saccoInfo.ussdCode}</span>
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-slate-400 text-[11px] hidden lg:inline">
              UBUMWE SACCO · {saccoInfo.district}
            </span>

            {/* Single Moon / Sun Theme & Dark Mode Control */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setThemeDropdownOpen(!themeDropdownOpen)}
                className="flex items-center justify-center p-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-amber-300 transition-colors border border-slate-700 cursor-pointer"
                title={currentTheme === 'black' ? 'Theme & Light/Dark Mode (Currently Dark)' : 'Theme & Light/Dark Mode (Currently Light)'}
                aria-label="Toggle Dark Mode or Switch Theme"
              >
                {currentTheme === 'black' ? (
                  <Sun className="w-3.5 h-3.5 text-amber-300" />
                ) : (
                  <Moon className="w-3.5 h-3.5" />
                )}
              </button>

              {themeDropdownOpen && (
                <div className="absolute right-0 mt-1 w-56 bg-slate-900 border border-slate-700 rounded-xl shadow-xl p-2 z-50 animate-in fade-in">
                  <button
                    type="button"
                    onClick={() => {
                      onThemeChange(currentTheme === 'black' ? 'emerald' : 'black');
                      setThemeDropdownOpen(false);
                    }}
                    className="w-full flex items-center justify-between px-2.5 py-2 mb-1.5 rounded-lg text-xs font-bold bg-slate-800 hover:bg-slate-700 text-white transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      {currentTheme === 'black' ? (
                        <Sun className="w-3.5 h-3.5 text-amber-300" />
                      ) : (
                        <Moon className="w-3.5 h-3.5 text-emerald-300" />
                      )}
                      <span>{currentTheme === 'black' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}</span>
                    </span>
                  </button>

                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-2 py-1 mb-1 border-t border-b border-slate-800">
                    Whole System Theme Color
                  </div>
                  <div className="space-y-1">
                    {THEME_OPTIONS.map((theme) => {
                      const isSelected = currentTheme === theme.id;
                      return (
                        <button
                          key={theme.id}
                          type="button"
                          onClick={() => {
                            onThemeChange(theme.id);
                            setThemeDropdownOpen(false);
                          }}
                          className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer ${isSelected
                            ? 'bg-slate-800 text-white font-bold'
                            : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
                            }`}
                        >
                          <div className="flex items-center gap-2">
                            <span
                              className="w-3 h-3 rounded-full border border-white/30"
                              style={{ backgroundColor: theme.primaryHex }}
                            />
                            <span>
                              {currentLang === 'fr'
                                ? theme.nameFr || theme.nameEn
                                : currentLang === 'rw'
                                  ? theme.nameRw
                                  : theme.nameEn}
                            </span>
                          </div>
                          {isSelected && <Check className="w-3.5 h-3.5 text-emerald-400" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Language Switcher Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setLangDropdownOpen((prev) => !prev);
                  setThemeDropdownOpen(false);
                }}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white text-[11px] font-semibold border border-slate-700 transition-colors cursor-pointer"
                aria-label="Select language"
                title="Select language"
              >
                <span>
                  {currentLang === 'rw'
                    ? 'Kinyarwanda'
                    : currentLang === 'fr'
                      ? 'Français'
                      : 'English'}
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-slate-400 transition-transform ${langDropdownOpen ? 'rotate-180' : ''}`}
                />
              </button>

              {langDropdownOpen && (
                <div className="absolute right-0 mt-1 w-40 bg-slate-900 border border-slate-700 rounded-xl shadow-xl p-1.5 z-50 animate-in fade-in">
                  {(
                    [
                      { code: 'en', label: 'English', badge: 'EN' },
                      { code: 'rw', label: 'Kinyarwanda', badge: 'RW' },
                      { code: 'fr', label: 'Français', badge: 'FR' },
                    ] as const
                  ).map((lang) => {
                    const isSelected = currentLang === lang.code;
                    return (
                      <button
                        key={lang.code}
                        type="button"
                        onClick={() => {
                          onLanguageChange(lang.code);
                          setLangDropdownOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer ${isSelected
                          ? 'bg-emerald-700 text-white font-bold'
                          : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                          }`}
                      >
                        <span>{lang.label}</span>
                        {isSelected ? (
                          <Check className="w-3.5 h-3.5 text-emerald-200" />
                        ) : (
                          <span className="text-[10px] font-mono text-slate-500">{lang.badge}</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Modern Header Advert Marquee Strip (CRUD & Hideable by Admin) */}
      {(() => {
        const activeAdverts: HeaderAdvertItem[] = (headerAdverts?.items || []).filter((a) => !a.hidden);
        if (headerAdverts?.enabled === false || activeAdverts.length === 0) return null;

        const marqueeSpeed = Math.max(12, Math.min(60, Number(headerAdverts?.speedSeconds) || 28));
        const repeatedAdverts = [...activeAdverts, ...activeAdverts];

        const getAdvertTitle = (ad: HeaderAdvertItem) => {
          if (currentLang === 'fr') return ad.titleFr || ad.titleEn;
          if (currentLang === 'rw') return ad.titleRw || ad.titleEn;
          return ad.titleEn;
        };

        const getAdvertBadge = (ad: HeaderAdvertItem) => {
          if (currentLang === 'fr') return ad.badgeFr || ad.badgeEn || 'AVIS';
          if (currentLang === 'rw') return ad.badgeRw || ad.badgeEn || 'ITANGAZO';
          return ad.badgeEn || 'NOTICE';
        };

        const handleAdvertClick = (ad: HeaderAdvertItem) => {
          if (ad.externalUrl) {
            window.open(ad.externalUrl, '_blank', 'noopener,noreferrer');
          } else if (ad.linkSection) {
            handleNavClick(ad.linkSection);
          }
        };

        return (
          <div className="bg-emerald-800 text-white border-b border-emerald-700/80 py-1.5 px-3 sm:px-6 lg:px-8 pause-marquee">
            <div className="max-w-7xl mx-auto flex items-center gap-2.5">
              {/* Fixed Label Pill */}
              <div className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-950/80 border border-emerald-600/60 text-[10px] font-extrabold uppercase tracking-widest text-amber-300 shadow-2xs">
                <Megaphone className="w-3 h-3 text-emerald-300 animate-pulse" />
                <span>
                  {currentLang === 'fr' ? 'Annonces' : currentLang === 'rw' ? 'Amakuru' : 'Updates'}
                </span>
              </div>

              {/* Continuous Marquee Viewport */}
              <div className="flex-1 overflow-hidden relative">
                <div
                  className="animate-marquee items-center gap-8"
                  style={{ '--marquee-duration': `${marqueeSpeed}s` } as React.CSSProperties}
                >
                  {repeatedAdverts.map((ad, idx) => {
                    const isClickable = Boolean(ad.externalUrl || ad.linkSection);
                    return (
                      <button
                        key={`${ad.id}-${idx}`}
                        type="button"
                        onClick={() => handleAdvertClick(ad)}
                        className={`inline-flex items-center gap-2 text-xs whitespace-nowrap transition-colors ${isClickable ? 'cursor-pointer hover:text-amber-200' : 'cursor-default'
                          }`}
                      >
                        <span className="px-2 py-0.5 rounded-md bg-emerald-950/60 border border-emerald-600/50 text-[10px] font-black tracking-wider text-emerald-200">
                          {getAdvertBadge(ad)}
                        </span>
                        <span className="font-medium text-emerald-50">{getAdvertTitle(ad)}</span>
                        <span className="text-emerald-400/70 pl-4 select-none">•</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Quick Admin Controls (Strictly ADMIN Media & ADMIN_IT) */}
              {isManagerLoggedIn && (() => {
                const r = normalizeRole(userRole || loggedInUser?.role || sessionStorage.getItem('ubumwe_user_role') || '');
                if (r !== 'ADMIN' && r !== 'ADMIN_IT' && r !== 'admin') return null;
                return (
                  <div className="shrink-0 flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onOpenAdminConsole('header-adverts')}
                      className="px-2 py-0.5 bg-emerald-950/70 hover:bg-emerald-950 text-emerald-100 rounded text-[10px] font-bold flex items-center gap-1 border border-emerald-600/50 cursor-pointer"
                      title="Manage Header Adverts (CRUD)"
                    >
                      <Edit2 className="w-2.5 h-2.5" />
                      <span className="hidden sm:inline">Edit</span>
                    </button>
                    {onToggleHeaderAdverts && (
                      <button
                        type="button"
                        onClick={onToggleHeaderAdverts}
                        className="px-2 py-0.5 bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 rounded text-[10px] font-bold flex items-center gap-1 border border-amber-400/40 cursor-pointer"
                        title="Hide Header Marquee Advert"
                      >
                        <EyeOff className="w-2.5 h-2.5" />
                        <span className="hidden sm:inline">Hide</span>
                      </button>
                    )}
                  </div>
                );
              })()}
            </div>
          </div>
        );
      })()}

      {/* Main Navigation Bar */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-2 lg:gap-3 xl:gap-5 py-2 sm:py-2.5">
        {/* Zone 1: SACCO Identity & Big, Prominent Circular Logo */}
        <button
          onClick={() => handleNavClick('hero')}
          className="flex items-center gap-2.5 sm:gap-3.5 group cursor-pointer shrink-0 text-left py-0.5"
          title="UBUMWE SACCO GAKENKE - Home"
        >
          {/* Circle logo — clean borderless display preserving true crest colors */}
          <div className="relative shrink-0 rounded-full overflow-hidden shadow-sm bg-white z-20 group-hover:scale-105 group-hover:shadow-md p-0 w-12 h-12 sm:w-14 sm:h-14 lg:w-16 lg:h-16 transition-transform duration-200 flex items-center justify-center">
            <img
              src={systemImages?.saccoLogo || defaultLogo}
              alt="UBUMWE SACCO GAKENKE Logo"
              className="w-full h-full object-contain object-center select-none transition-transform duration-300 group-hover:scale-105"
              onError={(e) => {
                const target = e.currentTarget;
                if (target.src !== defaultLogo) {
                  target.src = defaultLogo;
                }
              }}
            />
          </div>
          <div className="flex flex-col justify-center select-none">
            <span className="font-black tracking-tight text-slate-900 leading-tight group-hover:text-emerald-700 transition-colors duration-300 text-base sm:text-lg lg:text-xl">
              UBUMWE SACCO
            </span>
            <div className="flex items-center gap-1.5">
              <span className="font-extrabold tracking-widest text-emerald-700 uppercase text-[10px] sm:text-xs">
                GAKENKE
              </span>
            </div>
          </div>
        </button>

        {/* Zone 2: Navigation Links in Header (Excluding Contact Us so only one button exists) */}
        <nav className={TailwindClasses.HEADER_NAV}>
          {headerNavs.map((item) => {
            const isActive =
              activeSection === item.targetSection ||
              (activeSection === 'hero' && item.targetSection === 'hero') ||
              (activeSection === 'all' && item.targetSection === 'hero');

            return (
              <button
                key={item.id}
                onClick={() => handleNavClick(item.targetSection)}
                className={
                  "transition-all whitespace-nowrap shrink-0 px-2 lg:px-2.5 xl:px-3 py-1.5 xl:py-2 rounded-xl cursor-pointer font-bold tracking-tight text-xs lg:text-[13px] xl:text-sm " +
                  (isActive
                    ? "active-nav bg-emerald-700 text-white font-black shadow-sm hover:bg-emerald-800"
                    : "text-black hover:text-emerald-800 hover:bg-slate-100")
                }
                style={!isActive ? { color: '#000000' } : undefined}
              >
                {getNavLabel(item)}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Working Contact Us (styled identically to Branches & Outposts) */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleNavClick('contact')}
            className={
              "transition-all whitespace-nowrap shrink-0 px-3 xl:px-4 py-1.5 xl:py-2 rounded-xl cursor-pointer font-bold tracking-tight text-xs lg:text-[13px] xl:text-sm " +
              (activeSection === "contact"
                ? "active-nav bg-emerald-700 text-white font-black shadow-sm hover:bg-emerald-800"
                : "text-black hover:text-emerald-800 hover:bg-slate-100")
            }
            style={activeSection !== 'contact' ? { color: '#000000' } : undefined}
          >
            <span>{contactButtonLabel}</span>
          </button>

          {/* Mobile menu toggle button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2 text-slate-700 hover:text-slate-900 hover:bg-slate-100 rounded-md cursor-pointer"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Dropdown */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-3 shadow-lg max-h-[80vh] overflow-y-auto">
          <div className="flex flex-col gap-2 font-bold text-base text-slate-800">
            {mobileNavs.map((item) => {
              const isActive =
                activeSection === item.targetSection ||
                (activeSection === 'hero' && item.targetSection === 'hero');

              return (
                <button
                  key={item.id}
                  onClick={() => handleNavClick(item.targetSection)}
                  className={
                    "text-left py-2.5 px-4 rounded-xl font-bold text-base transition-colors cursor-pointer " +
                    (isActive
                      ? "active-nav bg-emerald-700 text-white font-extrabold shadow-sm"
                      : "text-black hover:bg-slate-100")
                  }
                  style={!isActive ? { color: '#000000' } : undefined}
                >
                  {getNavLabel(item)}
                </button>
              );
            })}
          </div>

          <div className="pt-2 border-t border-slate-100 space-y-2">
            {/* Mobile Theme Selector */}
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <div className="flex items-center justify-between text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                <span className="flex items-center gap-1.5">
                  <Palette className="w-3.5 h-3.5 text-amber-500" />
                  <span>Portal Theme Color</span>
                </span>
                <span className="text-[11px] font-normal text-slate-500">
                  {THEME_OPTIONS.find((t) => t.id === currentTheme)?.nameEn}
                </span>
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {THEME_OPTIONS.map((theme) => {
                  const isSelected = currentTheme === theme.id;
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      onClick={() => onThemeChange(theme.id)}
                      className={
                        "h-8 rounded-lg flex items-center justify-center transition-all " +
                        (isSelected
                          ? "ring-2 ring-slate-900 ring-offset-1 scale-105"
                          : "opacity-80 hover:opacity-100")
                      }
                      style={{ backgroundColor: theme.primaryHex }}
                      title={theme.nameEn}
                    >
                      {isSelected && <Check className="w-3.5 h-3.5 text-white" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Authenticated Manager Actions (Strictly Role-Authorized) */}
            {isManagerLoggedIn && (() => {
              const r = normalizeRole(userRole || loggedInUser?.role || sessionStorage.getItem('ubumwe_user_role') || '');
              const canContact = isTabAuthorizedForRole('contact', r) && !isReadOnlyRole(r);
              const canPictures = isTabAuthorizedForRole('pictures', r) && !isReadOnlyRole(r);
              return (
                <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-emerald-900">
                    <Shield className="w-4 h-4 text-emerald-700" />
                    <span>Session Active ({r || 'STAFF'})</span>
                  </div>
                  {(canContact || canPictures) && (
                    <div className="grid grid-cols-2 gap-2">
                      {canContact && (
                        <button
                          type="button"
                          onClick={() => {
                            onOpenAdminConsole('contact');
                            setMobileMenuOpen(false);
                          }}
                          className="w-full py-2 bg-emerald-800 text-white rounded-lg text-xs font-bold flex items-center justify-center gap-1"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          <span>Edit Contacts</span>
                        </button>
                      )}
                      {canPictures && (
                        <button
                          type="button"
                          onClick={() => {
                            onOpenAdminConsole('pictures');
                            setMobileMenuOpen(false);
                          }}
                          className="w-full py-2 bg-emerald-800 text-white rounded-lg text-xs font-bold flex items-center justify-center gap-1"
                        >
                          <ImageIcon className="w-3.5 h-3.5" />
                          <span>Change Pictures</span>
                        </button>
                      )}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      onOpenAdminConsole('overview');
                      setMobileMenuOpen(false);
                    }}
                    className="w-full py-2 bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs"
                  >
                    <Settings className="w-3.5 h-3.5" />
                    <span>Open Department Dashboard</span>
                  </button>
                </div>
              );
            })()}
          </div>
        </div>
      )}
    </header>
  );
};
