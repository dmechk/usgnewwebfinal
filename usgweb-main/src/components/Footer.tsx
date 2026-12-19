import React, { useState } from 'react';
import { Language, ThemeColor, SaccoContactInfo, NavItemConfig, PartnerItem, SocialMediaItem, SocialPlatform } from '../types';
import { TRANSLATIONS } from '../i18n/translations';
import { SACCO_INFO, THEME_OPTIONS, INITIAL_NAV_ITEMS, INITIAL_PARTNERS, INITIAL_SOCIAL_LINKS } from '../data/saccoData';
import {
  Landmark,
  Phone,
  Mail,
  MapPin,
  ShieldCheck,
  Smartphone,
  Lock,
  Settings,
  LogOut,
  Palette,
  Check,
  ShieldAlert,
  MessageSquare,
  KeyRound,
  ImageIcon,
  Compass,
  Linkedin,
  Facebook,
  X,
  Instagram,
  Youtube,
  Globe,
  MessageCircle,
  Edit2,
  Plus,
  Trash2,
  RotateCcw,
} from 'lucide-react';
import { ImigongoRibbon } from './ImigongoPattern';
import minecofinLogo from '../assets/images/Minecofin.png';
import bnrLogo from '../assets/images/bnr logo.png';
import rcaLogo from '../assets/images/rica logo.png';
import brdLogo from '../assets/images/brd logo.png';
interface FooterProps {
  currentLang: Language;
  onNavigateToSection: (sectionId: string) => void;
  onOpenMembershipModal: () => void;
  isManagerLoggedIn: boolean;
  managerName?: string;
  onOpenManagerLogin?: () => void;
  onOpenAdminConsole: (tab?: string) => void;
  onManagerLogout: () => void;
  onManagerLoginSuccess?: (user?: { name: string; email: string; role: string }) => void; // optional callback with optional user
  currentTheme: ThemeColor;
  onThemeChange: (theme: ThemeColor) => void;
  saccoInfo?: SaccoContactInfo;
  navItems?: NavItemConfig[];
  partners?: PartnerItem[];
  socialLinks?: SocialMediaItem[];
  canEditFooter?: boolean;
  onUpdateSaccoInfo?: (updated: Partial<SaccoContactInfo>) => void;
}

export const Footer: React.FC<FooterProps> = ({
  currentLang,
  onNavigateToSection,
  onOpenMembershipModal,
  isManagerLoggedIn,
  managerName,
  onOpenManagerLogin,
  onOpenAdminConsole,
  onManagerLogout,
  onManagerLoginSuccess,
  currentTheme,
  onThemeChange,
  saccoInfo = SACCO_INFO,
  navItems = INITIAL_NAV_ITEMS,
  partners = INITIAL_PARTNERS,
  socialLinks = INITIAL_SOCIAL_LINKS,
  canEditFooter = false,
  onUpdateSaccoInfo,
}) => {
  const t = TRANSLATIONS[currentLang];

  const defaultCopyrightText = `© ${new Date().getFullYear()} ${saccoInfo.name}. All Rights Reserved.`;
  const defaultCreditText = 'Developed by DmechackTech Ltd.';
  const footerCopyrightText = saccoInfo.footerCopyright ?? defaultCopyrightText;
  const footerCreditText = saccoInfo.footerCredit ?? defaultCreditText;
  const showDistrict = saccoInfo.footerDistrictVisible !== false;
  const showUssd = saccoInfo.footerUssdVisible !== false;
  const showPhone = saccoInfo.footerPhoneVisible !== false;
  const footerCustomItems = saccoInfo.footerCustomItems || [];

  const [isFooterModalOpen, setIsFooterModalOpen] = useState(false);
  const [footerForm, setFooterForm] = useState({
    copyright: footerCopyrightText,
    credit: footerCreditText,
    district: saccoInfo.district,
    ussdCode: saccoInfo.ussdCode,
    phone: saccoInfo.phone,
    districtVisible: showDistrict,
    ussdVisible: showUssd,
    phoneVisible: showPhone,
    customItems: footerCustomItems,
  });
  const [newItemLabel, setNewItemLabel] = useState('');
  const [newItemUrl, setNewItemUrl] = useState('');
  const [editingItemId, setEditingItemId] = useState<string | null>(null);

  const openFooterEditor = () => {
    setFooterForm({
      copyright: saccoInfo.footerCopyright ?? defaultCopyrightText,
      credit: saccoInfo.footerCredit ?? defaultCreditText,
      district: saccoInfo.district,
      ussdCode: saccoInfo.ussdCode,
      phone: saccoInfo.phone,
      districtVisible: saccoInfo.footerDistrictVisible !== false,
      ussdVisible: saccoInfo.footerUssdVisible !== false,
      phoneVisible: saccoInfo.footerPhoneVisible !== false,
      customItems: saccoInfo.footerCustomItems ? [...saccoInfo.footerCustomItems] : [],
    });
    setNewItemLabel('');
    setNewItemUrl('');
    setEditingItemId(null);
    setIsFooterModalOpen(true);
  };

  const handleSaveFooterItem = () => {
    const label = newItemLabel.trim();
    if (!label) return;
    const url = newItemUrl.trim();
    if (editingItemId) {
      setFooterForm((prev) => ({
        ...prev,
        customItems: prev.customItems.map((it) =>
          it.id === editingItemId ? { ...it, label, ...(url ? { url } : { url: undefined }) } : it
        ),
      }));
      setEditingItemId(null);
    } else {
      setFooterForm((prev) => ({
        ...prev,
        customItems: [
          ...prev.customItems,
          { id: `footer-item-${Date.now()}`, label, ...(url ? { url } : {}) },
        ],
      }));
    }
    setNewItemLabel('');
    setNewItemUrl('');
  };

  const handleEditFooterItem = (item: { id: string; label: string; url?: string }) => {
    setEditingItemId(item.id);
    setNewItemLabel(item.label);
    setNewItemUrl(item.url || '');
  };

  const handleDeleteFooterItem = (id: string) => {
    setFooterForm((prev) => ({
      ...prev,
      customItems: prev.customItems.filter((it) => it.id !== id),
    }));
    if (editingItemId === id) {
      setEditingItemId(null);
      setNewItemLabel('');
      setNewItemUrl('');
    }
  };

  const handleSaveFooter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onUpdateSaccoInfo) return;
    onUpdateSaccoInfo({
      footerCopyright: footerForm.copyright,
      footerCredit: footerForm.credit,
      district: footerForm.district.trim() || saccoInfo.district,
      ussdCode: footerForm.ussdCode.trim() || saccoInfo.ussdCode,
      phone: footerForm.phone.trim() || saccoInfo.phone,
      footerDistrictVisible: footerForm.districtVisible,
      footerUssdVisible: footerForm.ussdVisible,
      footerPhoneVisible: footerForm.phoneVisible,
      footerCustomItems: footerForm.customItems,
    });
    setIsFooterModalOpen(false);
  };

  const handleResetFooterDefaults = () => {
    setFooterForm({
      copyright: defaultCopyrightText,
      credit: defaultCreditText,
      district: saccoInfo.district,
      ussdCode: saccoInfo.ussdCode,
      phone: saccoInfo.phone,
      districtVisible: true,
      ussdVisible: true,
      phoneVisible: true,
      customItems: [],
    });
    setEditingItemId(null);
    setNewItemLabel('');
    setNewItemUrl('');
  };

  const cleanWhatsapp = saccoInfo.whatsapp.replace(/[^0-9]/g, '') || '250786422080';
  const whatsappUrl = `https://wa.me/${cleanWhatsapp}?text=${encodeURIComponent(
    saccoInfo.whatsappMessage ||
    (currentLang === 'fr'
      ? 'Bonjour UBUMWE SACCO GAKENKE, je souhaite me renseigner sur vos services coopératifs.'
      : currentLang === 'rw'
        ? 'Muraho UBUMWE SACCO GAKENKE, nifuzaga kubaza amakuru kuri serivisi zanyu.'
        : 'Hello UBUMWE SACCO GAKENKE, I would like to inquire about cooperative services.')
  )}`;

  const visibleNavs = navItems.filter((i) => i.visible);

  return (
    <footer className="bg-slate-900 text-slate-300 text-xs border-t-2 border-emerald-600 relative">
      {/* Crisp & Small Imigongo Cultural Ribbon */}
      <ImigongoRibbon height={10} variant="dark" bordered={true} />

      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-12 lg:py-16 space-y-12">
        {/* Main 3-Column Info Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-12">
          {/* Brand & Regulatory Statement (4 cols) */}
          <div className="lg:col-span-4 space-y-4">
            <button
              type="button"
              onClick={() => onNavigateToSection('hero')}
              className="flex items-center gap-2.5 text-left cursor-pointer group transition-all"
              title="Return to Home / Top"
            >
              <div className="w-8 h-8 rounded-lg bg-emerald-700 group-hover:bg-emerald-600 text-white flex items-center justify-center font-bold shrink-0 transition-colors shadow-sm">
                <Landmark className="w-4 h-4 text-emerald-100" />
              </div>
              <span className="text-base font-extrabold text-white tracking-tight group-hover:text-emerald-400 transition-colors">
                {saccoInfo.name}
              </span>
            </button>

            <p className="text-slate-400 text-xs leading-relaxed">
              {currentLang === 'fr'
                ? `Coopérative financière dédiée à la prospérité socio-économique des agriculteurs, commerçants et familles des ${saccoInfo.sectorsCovered || 19} secteurs du district de Gakenke.`
                : currentLang === 'rw'
                  ? `Koperative y'imari igamije iterambere ry'ubukungu n'imibereho myiza y'abahinzi, aborozi n'abaturage bo mu mirenge ${saccoInfo.sectorsCovered || 19} ya Gakenke.`
                  : `Financial cooperative dedicated to the socio-economic prosperity of farmers, merchants, and families across the ${saccoInfo.sectorsCovered || 19} sectors of Gakenke District.`}
            </p>
          </div>

          {/* Direct Contact Details: WhatsApp, Phone, Email (4 cols) */}
          <div className="lg:col-span-4 space-y-3">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">
              {currentLang === 'fr'
                ? 'Contact Direct & Assistance'
                : currentLang === 'rw'
                  ? 'Itumanaho & Ubufasha'
                  : 'Direct Contact & Helpline'}
            </h4>
            <div className="space-y-2.5 text-slate-300">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 text-emerald-400 hover:text-emerald-300 transition-colors font-semibold"
              >
                <MessageSquare className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>WhatsApp: <strong>{saccoInfo.whatsapp || saccoInfo.phone}</strong> (+250)</span>
              </a>

              <a
                href={`tel:${saccoInfo.phone}`}
                className="flex items-center gap-2 hover:text-emerald-400 transition-colors font-mono-numbers"
              >
                <Phone className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Helpline: <strong>{saccoInfo.phone}</strong></span>
              </a>

              <a
                href={`mailto:${saccoInfo.email}`}
                className="flex items-center gap-2 hover:text-emerald-400 transition-colors"
              >
                <Mail className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Email: <strong className="text-white">{saccoInfo.email}</strong></span>
              </a>

              <div className="flex items-center gap-2 text-amber-300 font-mono-numbers">
                <Smartphone className="w-4 h-4 shrink-0" />
                <span>Official USSD: <strong>{saccoInfo.ussdCode}</strong></span>
              </div>

              <div className="flex items-start gap-2 text-slate-400 text-[11px] pt-1">
                <MapPin className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                <span>{saccoInfo.headquarters}</span>
              </div>
            </div>
          </div>

          {/* Quick Navigational Links (4 cols) */}
          <div className="lg:col-span-4 space-y-3">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">
              {t.footer.quickLinks}
            </h4>
            <div className="grid grid-cols-2 gap-x-4 gap-y-2">
              {visibleNavs.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigateToSection(item.targetSection)}
                  className="text-left text-xs transition-all flex items-center gap-1.5 py-1 px-1.5 rounded-lg cursor-pointer group text-slate-300 font-medium hover:text-white hover:translate-x-1"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 group-hover:bg-emerald-400 transition-colors shrink-0" />
                  <span className="truncate group-hover:text-emerald-300 transition-colors">
                    {currentLang === 'fr'
                      ? item.labelFr || item.labelEn
                      : currentLang === 'rw'
                        ? item.labelRw
                        : item.labelEn}
                  </span>
                </button>
              ))}
            </div>
            <p className="text-[11px] text-slate-400 pt-2">
              {currentLang === 'fr'
                ? (saccoInfo.operatingHoursFr || saccoInfo.operatingHoursEn || 'Lun - Ven : 8h00 - 17h00 | Sam : 8h00 - 13h00')
                : currentLang === 'rw'
                  ? (saccoInfo.operatingHoursRw || 'Kuwa Mbere - Kuwa Gatanu: Saa 8:00 - 17:00 | Kuwa Gatandatu: Saa 8:00 - 13:00')
                  : (saccoInfo.operatingHoursEn || 'Mon - Fri: 8:00 AM - 5:00 PM | Sat: 8:00 AM - 1:00 PM')}
            </p>
          </div>
        </div>
        {/* Partners & Social Media */}
        {((partners && partners.filter((p) => p.visible !== false).length > 0) ||
          (socialLinks && socialLinks.filter((s) => s.visible !== false).length > 0)) && (
            <div className="mt-8 pt-6 border-t border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* OUR PARTNERS */}
              {partners && partners.filter((p) => p.visible !== false).length > 0 && (
                <div>
                  <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-4">
                    {currentLang === 'rw' ? 'Abafatanyabikorwa' : currentLang === 'fr' ? 'Nos Partenaires' : 'Our Partners'}
                  </h4>
                  <div className="flex flex-wrap items-center gap-3">
                    {partners
                      .filter((p) => p.visible !== false)
                      .map((partner) => (
                        <a
                          key={partner.id}
                          href={partner.websiteUrl || '#'}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={partner.name}
                          title={partner.fullName ? `${partner.name} - ${partner.fullName}` : partner.name}
                          className="group/card"
                        >
                          <div className="bg-slate-800/90 border border-slate-700/80 rounded-xl p-2.5 transition-all duration-200 hover:border-emerald-500/80 hover:bg-slate-800 flex flex-col items-center justify-center gap-1.5 w-[110px] h-[82px] cursor-pointer shadow-xs hover:shadow-md">
                            {partner.logoUrl ? (
                              <div className="w-full h-9 bg-white rounded-md p-1 flex items-center justify-center overflow-hidden">
                                <img
                                  src={partner.logoUrl}
                                  alt={`${partner.name} logo`}
                                  className="h-7 w-auto object-contain max-w-[85px] transition-transform duration-200 group-hover/card:scale-105"
                                  onError={(e) => {
                                    // Replace broken img with letter fallback
                                    const parent = e.currentTarget.parentElement;
                                    if (parent) {
                                      parent.classList.remove('bg-white', 'p-1');
                                      parent.classList.add('bg-emerald-950/60', 'border', 'border-emerald-800/40');
                                      e.currentTarget.style.display = 'none';
                                      const fallback = document.createElement('span');
                                      fallback.className = 'text-base font-extrabold text-emerald-400';
                                      fallback.textContent = partner.name.charAt(0);
                                      parent.appendChild(fallback);
                                    }
                                  }}
                                />
                              </div>
                            ) : (
                              <div className="w-9 h-9 rounded-md bg-emerald-950/60 border border-emerald-800/40 flex items-center justify-center">
                                <span className="text-base font-extrabold text-emerald-400">
                                  {partner.name.charAt(0)}
                                </span>
                              </div>
                            )}
                            <div className="text-center w-full px-1">
                              <div className="text-[10px] font-bold text-slate-200 group-hover/card:text-emerald-400 tracking-wide truncate">
                                {partner.name}
                              </div>
                            </div>
                          </div>
                        </a>
                      ))}
                  </div>
                </div>
              )}
              {/* OUR SOCIAL MEDIA */}
              {socialLinks && socialLinks.filter((s) => s.visible !== false).length > 0 && (
                <div>
                  <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-4">
                    {currentLang === 'rw' ? 'Dukurikire' : currentLang === 'fr' ? 'Suivez-nous' : 'Follow Us'}
                  </h4>
                  <div className="flex flex-wrap items-center gap-3">
                    {socialLinks
                      .filter((s) => s.visible !== false)
                      .map((social) => {
                        const getPlatformIcon = (): React.ReactNode => {
                          switch (social.platform) {
                            case 'linkedin':
                              return <Linkedin size={20} className="text-white" />;
                            case 'facebook':
                              return <Facebook size={20} className="text-white" />;
                            case 'twitter':
                              return <X size={20} className="text-white" />;
                            case 'instagram':
                              return <Instagram size={20} className="text-white" />;
                            case 'youtube':
                              return <Youtube size={20} className="text-white" />;
                            case 'whatsapp':
                              return <MessageCircle size={20} className="text-white" />;
                            default:
                              return <Globe size={20} className="text-white" />;
                          }
                        };
                        return (
                          <a
                            key={social.id}
                            href={social.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={social.label}
                            title={social.label}
                            className="p-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 border border-emerald-500/40 text-white transition-all duration-200 focus-visible:ring-2 focus-visible:ring-emerald-400 inline-flex items-center justify-center shadow-sm hover:scale-110 hover:shadow-md"
                          >
                            {getPlatformIcon()}
                          </a>
                        );
                      })}
                  </div>
                </div>
              )}
            </div>
          )}

        {/* Staff Login Button (Single Logout lives in Top Nav Profile Dropdown) */}
        <div className="mt-6 flex items-center justify-end">
          {isManagerLoggedIn ? (
            <button
              type="button"
              onClick={() => onOpenAdminConsole()}
              className="px-4 py-2 bg-emerald-700 hover:bg-emerald-600 text-white rounded-xl font-bold text-xs flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
            >
              <Settings className="w-3.5 h-3.5" />
              <span>Open Admin Hub</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenManagerLogin}
              className="px-5 py-2.5 bg-emerald-700 hover:bg-emerald-600 text-white rounded-xl font-bold text-xs flex items-center gap-2 shadow-md transition-all active:scale-95 cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5 text-emerald-200" />
              <span>
                {currentLang === 'fr'
                  ? 'Connexion Staff'
                  : currentLang === 'rw'
                    ? "Kwinjira kw'Abakozi"
                    : 'Staff Login'}
              </span>
            </button>
          )}
        </div>

        {/* Copyright & Disclaimer */}
        <div className="pt-2 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-slate-400">
          <p className="text-center sm:text-left">
            {[footerCopyrightText, footerCreditText].filter((v) => v && v.trim().length > 0).join(' ')}
          </p>
          <div className="flex flex-wrap items-center justify-center sm:justify-end gap-x-4 gap-y-1 text-slate-400">
            {(() => {
              const items: React.ReactNode[] = [];
              if (showDistrict && saccoInfo.district) {
                items.push(<span key="district">District: {saccoInfo.district}</span>);
              }
              if (showUssd && saccoInfo.ussdCode) {
                items.push(<span key="ussd">USSD: {saccoInfo.ussdCode}</span>);
              }
              if (showPhone && saccoInfo.phone) {
                items.push(
                  <a key="phone" href={`tel:${saccoInfo.phone}`} className="hover:text-emerald-400 font-mono-numbers">
                    {saccoInfo.phone}
                  </a>
                );
              }
              footerCustomItems.forEach((item) => {
                items.push(
                  item.url ? (
                    <a
                      key={item.id}
                      href={item.url}
                      target={item.url.startsWith('http') ? '_blank' : undefined}
                      rel={item.url.startsWith('http') ? 'noopener noreferrer' : undefined}
                      className="hover:text-emerald-400 underline-offset-2 hover:underline"
                    >
                      {item.label}
                    </a>
                  ) : (
                    <span key={item.id}>{item.label}</span>
                  )
                );
              });
              return items.map((node, idx) => (
                <React.Fragment key={idx}>
                  {idx > 0 && <span>·</span>}
                  {node}
                </React.Fragment>
              ));
            })()}
            {canEditFooter && onUpdateSaccoInfo && (
              <button
                type="button"
                onClick={openFooterEditor}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-700/80 hover:bg-emerald-600 text-white text-[10px] font-bold transition-colors cursor-pointer"
                title="Manage Footer Content"
              >
                <Edit2 className="w-2.5 h-2.5" />
                <span>Edit Footer</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Footer CRUD Modal (Authorized Admins Only) */}
      {canEditFooter && isFooterModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-4">
          <div className="bg-white text-slate-900 rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full overflow-hidden">
            <div className="bg-slate-900 text-white px-5 py-4 flex items-center justify-between border-b border-emerald-500/30">
              <div className="flex items-center gap-2">
                <Edit2 className="w-4 h-4 text-emerald-400" />
                <h3 className="text-sm font-extrabold tracking-wide">Manage Footer Bar</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsFooterModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveFooter} className="p-5 space-y-4 text-xs max-h-[80vh] overflow-y-auto">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-bold text-slate-700">Copyright Text</label>
                  <button
                    type="button"
                    onClick={() => setFooterForm((p) => ({ ...p, copyright: '' }))}
                    className="text-[10px] text-rose-600 hover:underline font-semibold cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
                <input
                  type="text"
                  value={footerForm.copyright}
                  onChange={(e) => setFooterForm((p) => ({ ...p, copyright: e.target.value }))}
                  placeholder={defaultCopyrightText}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:border-emerald-600 focus:outline-none text-slate-900"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-bold text-slate-700">Developer / Credit Text</label>
                  <button
                    type="button"
                    onClick={() => setFooterForm((p) => ({ ...p, credit: '' }))}
                    className="text-[10px] text-rose-600 hover:underline font-semibold cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
                <input
                  type="text"
                  value={footerForm.credit}
                  onChange={(e) => setFooterForm((p) => ({ ...p, credit: e.target.value }))}
                  placeholder={defaultCreditText}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:border-emerald-600 focus:outline-none text-slate-900"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="flex items-center justify-between font-bold text-slate-700 mb-1">
                    <span>District</span>
                    <input
                      type="checkbox"
                      checked={footerForm.districtVisible}
                      onChange={(e) => setFooterForm((p) => ({ ...p, districtVisible: e.target.checked }))}
                      className="accent-emerald-700 cursor-pointer"
                      title="Show/Hide District"
                    />
                  </label>
                  <input
                    type="text"
                    value={footerForm.district}
                    onChange={(e) => setFooterForm((p) => ({ ...p, district: e.target.value }))}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-300 focus:border-emerald-600 focus:outline-none text-slate-900"
                  />
                </div>
                <div>
                  <label className="flex items-center justify-between font-bold text-slate-700 mb-1">
                    <span>USSD</span>
                    <input
                      type="checkbox"
                      checked={footerForm.ussdVisible}
                      onChange={(e) => setFooterForm((p) => ({ ...p, ussdVisible: e.target.checked }))}
                      className="accent-emerald-700 cursor-pointer"
                      title="Show/Hide USSD"
                    />
                  </label>
                  <input
                    type="text"
                    value={footerForm.ussdCode}
                    onChange={(e) => setFooterForm((p) => ({ ...p, ussdCode: e.target.value }))}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-300 focus:border-emerald-600 focus:outline-none text-slate-900 font-mono-numbers"
                  />
                </div>
                <div>
                  <label className="flex items-center justify-between font-bold text-slate-700 mb-1">
                    <span>Phone</span>
                    <input
                      type="checkbox"
                      checked={footerForm.phoneVisible}
                      onChange={(e) => setFooterForm((p) => ({ ...p, phoneVisible: e.target.checked }))}
                      className="accent-emerald-700 cursor-pointer"
                      title="Show/Hide Phone"
                    />
                  </label>
                  <input
                    type="text"
                    value={footerForm.phone}
                    onChange={(e) => setFooterForm((p) => ({ ...p, phone: e.target.value }))}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-300 focus:border-emerald-600 focus:outline-none text-slate-900 font-mono-numbers"
                  />
                </div>
              </div>

              {/* Custom Footer Items CRUD */}
              <div className="pt-3 border-t border-slate-200 space-y-2.5">
                <h4 className="font-bold text-slate-800">Custom Footer Items / Links</h4>
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                  <input
                    type="text"
                    value={newItemLabel}
                    onChange={(e) => setNewItemLabel(e.target.value)}
                    placeholder="Label (e.g. Privacy Policy)"
                    className="sm:col-span-5 px-2.5 py-1.5 rounded-lg border border-slate-300 focus:border-emerald-600 focus:outline-none"
                  />
                  <input
                    type="text"
                    value={newItemUrl}
                    onChange={(e) => setNewItemUrl(e.target.value)}
                    placeholder="Optional URL (https://...)"
                    className="sm:col-span-5 px-2.5 py-1.5 rounded-lg border border-slate-300 focus:border-emerald-600 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleSaveFooterItem}
                    className="sm:col-span-2 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{editingItemId ? 'Update' : 'Add'}</span>
                  </button>
                </div>

                {footerForm.customItems.length > 0 ? (
                  <ul className="space-y-1.5 max-h-32 overflow-y-auto">
                    {footerForm.customItems.map((item) => (
                      <li
                        key={item.id}
                        className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200"
                      >
                        <div className="min-w-0 truncate">
                          <span className="font-semibold text-slate-800">{item.label}</span>
                          {item.url && <span className="ml-2 text-slate-400 text-[10px]">{item.url}</span>}
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleEditFooterItem(item)}
                            className="p-1 rounded hover:bg-emerald-100 text-emerald-700 cursor-pointer"
                            title="Edit item"
                          >
                            <Edit2 className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteFooterItem(item.id)}
                            className="p-1 rounded hover:bg-rose-100 text-rose-600 cursor-pointer"
                            title="Delete item"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-[11px] text-slate-400">No custom footer items added yet.</p>
                )}
              </div>

              <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={handleResetFooterDefaults}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-lg text-slate-600 hover:bg-slate-100 font-semibold cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Defaults</span>
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsFooterModalOpen(false)}
                    className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 font-bold hover:bg-slate-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold shadow-xs cursor-pointer"
                  >
                    Save Footer
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </footer>
  );
};
