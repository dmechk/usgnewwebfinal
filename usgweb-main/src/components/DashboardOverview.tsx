import React, { useState } from 'react';
import {
  Users,
  Briefcase,
  UserCheck,
  MessageSquare,
  TrendingUp,
  Layers,
  MapPin,
  Camera,
  Bell,
  ArrowRight,
  Clock,
  Sparkles,
  Bot,
  Award,
  Video,
  Megaphone,
  BarChart3,
  ShieldAlert,
  X,
  Circle,
  RefreshCw,
} from 'lucide-react';
import { getRoleMeta, isReadOnlyRole, normalizeRole } from '../utils/rbac';

interface DashboardOverviewProps {
  userRole?: string;
  userName?: string;
  stats: {
    totalStaff: number;
    totalApplications: number;
    totalJobApplicants: number;
    totalJobPostings: number;
    totalInquiries: number;
    totalAnnouncements: number;
    totalMoments: number;
    totalBranches: number;
    totalProducts: number;
    totalVideos?: number;
    totalStories?: number;
    totalEmploymentTypes?: number;
    totalQualifications?: number;
    activeAdvertsCount?: number;
    totalAuditLogs?: number;
    usersByRole?: Record<string, number>;
    jobApplicationsList?: any[];
    applicationsList?: any[];
    inquiriesList?: any[];
    jobPostingsList?: any[];
    announcementsList?: any[];
  };
  saccoInfo?: any;
  onNavigateTab: (tabId: string) => void;
}

interface KpiCardItem {
  label: string;
  value: number | string;
  subtitle: string;
  icon: React.ReactNode;
  tabId: string;
  cta: string;
}

interface BarRowItem {
  label: string;
  count: number;
  color: string;
}

export const DashboardOverview: React.FC<DashboardOverviewProps> = ({
  userRole = 'ADMIN_IT',
  userName = 'Administrator',
  stats,
  saccoInfo,
  onNavigateTab,
}) => {
  const role = normalizeRole(userRole);
  const roleMeta = getRoleMeta(role);
  const isReadOnly = isReadOnlyRole(role);
  const [showWelcomeCard, setShowWelcomeCard] = useState(true);

  const rawApplicants = stats.jobApplicationsList || [];
  const rawLoans = stats.applicationsList || [];
  const rawInquiries = stats.inquiriesList || [];
  const rawJobs = stats.jobPostingsList || [];
  const rawNews = stats.announcementsList || [];

  const pipeline = {
    applied: rawApplicants.filter((a) => !a.status || String(a.status).toUpperCase() === 'APPLIED').length,
    screening: rawApplicants.filter((a) => ['SCREENING', 'SHORTLISTED'].includes(String(a.status).toUpperCase())).length,
    interview: rawApplicants.filter((a) => String(a.status).toUpperCase() === 'INTERVIEW').length,
    offer: rawApplicants.filter((a) => String(a.status).toUpperCase() === 'OFFER').length,
    hired: rawApplicants.filter((a) => ['HIRED', 'APPROVED'].includes(String(a.status).toUpperCase())).length,
    rejected: rawApplicants.filter((a) => String(a.status).toUpperCase() === 'REJECTED').length,
  };

  const activeVacancies = rawJobs.filter(
    (j) => !j.status || String(j.status).toLowerCase() === 'open'
  ).length;

  const pendingLoans = rawLoans.filter(
    (a) => !a.status || String(a.status).toLowerCase().includes('pending')
  ).length;
  const approvedLoans = rawLoans.filter(
    (a) => String(a.status).toLowerCase() === 'approved'
  ).length;
  const rejectedLoans = rawLoans.filter(
    (a) => String(a.status).toLowerCase() === 'rejected'
  ).length;

  const pendingInquiries = rawInquiries.filter(
    (i) => !i.status || ['pending', 'new', 'in_review'].includes(String(i.status).toLowerCase())
  ).length;
  const resolvedInquiries = rawInquiries.filter(
    (i) => ['resolved', 'closed'].includes(String(i.status).toLowerCase())
  ).length;

  const todayFormatted = new Date().toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const buildDepartmentConfig = (): {
    kpis: KpiCardItem[];
    chartTitle: string;
    chartSubtitle: string;
    bars: BarRowItem[];
    recentItems: Array<{ title: string; subtitle: string; badge: string; tabId: string }>;
    quickActions: Array<{ label: string; tabId: string; icon: React.ReactNode }>;
  } => {
    if (role === 'ADMIN') {
      return {
        kpis: [
          {
            label: 'Bulletins & News',
            value: stats.totalAnnouncements,
            subtitle: `${rawNews.filter((n) => n.isPublished !== false).length} published updates`,
            icon: <Bell className="w-5 h-5" />,
            tabId: 'announcements',
            cta: 'Manage Bulletins',
          },
          {
            label: 'Photo Moments & Stories',
            value: stats.totalMoments + (stats.totalStories || 0),
            subtitle: `${stats.totalMoments} moments · ${stats.totalStories || 0} impact stories`,
            icon: <Camera className="w-5 h-5" />,
            tabId: 'moments',
            cta: 'Open Gallery',
          },
          {
            label: 'Adverts & Videos',
            value: (stats.activeAdvertsCount || 0) + (stats.totalVideos || 0),
            subtitle: `${stats.activeAdvertsCount || 0} active marquee adverts · ${stats.totalVideos || 0} videos`,
            icon: <Megaphone className="w-5 h-5" />,
            tabId: 'header-adverts',
            cta: 'Manage Adverts',
          },
          {
            label: 'Citizen Inquiries',
            value: stats.totalInquiries,
            subtitle: `${pendingInquiries} awaiting response · ${resolvedInquiries} resolved`,
            icon: <MessageSquare className="w-5 h-5" />,
            tabId: 'inquiries',
            cta: 'Open Inquiry Desk',
          },
        ],
        chartTitle: 'Communications & Public Content Inventory',
        chartSubtitle: 'Live volume across authorized Admin Media channels',
        bars: [
          { label: 'Bulletins & News', count: stats.totalAnnouncements, color: 'bg-[#047857]' },
          { label: 'Photo Moments', count: stats.totalMoments, color: 'bg-emerald-600' },
          { label: 'Impact Stories', count: stats.totalStories || 0, color: 'bg-teal-600' },
          { label: 'Attraction Videos', count: stats.totalVideos || 0, color: 'bg-emerald-500' },
          { label: 'Citizen Inquiries', count: stats.totalInquiries, color: 'bg-amber-600' },
        ],
        recentItems: rawInquiries.slice(0, 4).map((inq) => ({
          title: inq.name || inq.subject || 'Citizen Inquiry',
          subtitle: inq.subject || inq.message || 'Customer support inquiry',
          badge: String(inq.status || 'pending').toUpperCase(),
          tabId: 'inquiries',
        })),
        quickActions: [
          { label: 'Header Adverts', tabId: 'header-adverts', icon: <Megaphone className="w-4 h-4" /> },
          { label: 'Bulletins & News', tabId: 'announcements', icon: <Bell className="w-4 h-4" /> },
          { label: 'Photo Moments', tabId: 'moments', icon: <Camera className="w-4 h-4" /> },
          { label: 'Attraction Videos', tabId: 'videos', icon: <Video className="w-4 h-4" /> },
          { label: 'AI Assistant', tabId: 'ai-assistant', icon: <Bot className="w-4 h-4" /> },
          { label: 'Citizen Inquiries', tabId: 'inquiries', icon: <MessageSquare className="w-4 h-4" /> },
        ],
      };
    }

    if (role === 'ADMIN_HR' || role === 'DAF') {
      return {
        kpis: [
          {
            label: 'Total Job Candidates',
            value: stats.totalJobApplicants,
            subtitle: `${pipeline.applied} new applications pending review`,
            icon: <Users className="w-5 h-5" />,
            tabId: 'job-applicants',
            cta: 'Review Candidates',
          },
          {
            label: 'Job Vacancies',
            value: stats.totalJobPostings,
            subtitle: `${activeVacancies} open vacancies accepting applications`,
            icon: <Briefcase className="w-5 h-5" />,
            tabId: 'careers',
            cta: 'Manage Vacancies',
          },
          {
            label: 'Shortlisted & Interviews',
            value: pipeline.screening + pipeline.interview,
            subtitle: `${pipeline.screening} shortlisted · ${pipeline.interview} interviews`,
            icon: <Clock className="w-5 h-5" />,
            tabId: 'job-applicants',
            cta: 'View Pipeline',
          },
          {
            label: 'HR Standards',
            value: (stats.totalEmploymentTypes || 0) + (stats.totalQualifications || 0),
            subtitle: `${stats.totalEmploymentTypes || 0} employment types · ${stats.totalQualifications || 0} qualifications`,
            icon: <Award className="w-5 h-5" />,
            tabId: 'qualifications',
            cta: 'Manage Standards',
          },
        ],
        chartTitle: 'Recruitment Pipeline Breakdown',
        chartSubtitle: 'Real-time candidate progression across authorized hiring stages',
        bars: [
          { label: 'Applied', count: pipeline.applied, color: 'bg-slate-600' },
          { label: 'Screening / Shortlisted', count: pipeline.screening, color: 'bg-teal-600' },
          { label: 'Interview', count: pipeline.interview, color: 'bg-[#047857]' },
          { label: 'Offer Extended', count: pipeline.offer, color: 'bg-emerald-500' },
          { label: 'Hired / Approved', count: pipeline.hired, color: 'bg-emerald-700' },
          { label: 'Rejected', count: pipeline.rejected, color: 'bg-rose-500' },
        ],
        recentItems: rawApplicants.slice(0, 4).map((app) => ({
          title: app.fullName || app.name || 'Candidate Application',
          subtitle: app.positionTitle || app.jobTitle || app.email || 'Submitted application',
          badge: String(app.status || 'APPLIED').toUpperCase(),
          tabId: 'job-applicants',
        })),
        quickActions: [
          { label: 'Job Candidates', tabId: 'job-applicants', icon: <Users className="w-4 h-4" /> },
          { label: 'Job Vacancies', tabId: 'careers', icon: <Briefcase className="w-4 h-4" /> },
          { label: 'Employment Types', tabId: 'employment-types', icon: <Clock className="w-4 h-4" /> },
          { label: 'Qualifications', tabId: 'qualifications', icon: <Award className="w-4 h-4" /> },
        ],
      };
    }

    if (role === 'LOAN_OFFICER') {
      return {
        kpis: [
          {
            label: 'Financial Products',
            value: stats.totalProducts,
            subtitle: 'Active savings, agricultural, SME & digital offerings',
            icon: <Layers className="w-5 h-5" />,
            tabId: 'products',
            cta: 'Manage Products',
          },
          {
            label: 'Total Loan & KYC Requests',
            value: stats.totalApplications,
            subtitle: 'Submitted member credit and account requests',
            icon: <UserCheck className="w-5 h-5" />,
            tabId: 'applications',
            cta: 'Open Requests',
          },
          {
            label: 'Pending KYC Reviews',
            value: pendingLoans,
            subtitle: 'Awaiting credit assessment & KYC verification',
            icon: <Clock className="w-5 h-5" />,
            tabId: 'applications',
            cta: 'Review Pending',
          },
          {
            label: 'Approved vs Rejected',
            value: `${approvedLoans} / ${rejectedLoans}`,
            subtitle: `${approvedLoans} approved · ${rejectedLoans} declined`,
            icon: <TrendingUp className="w-5 h-5" />,
            tabId: 'applications',
            cta: 'View Decisions',
          },
        ],
        chartTitle: 'KYC & Credit Application Status',
        chartSubtitle: 'Live decision distribution across loan and account onboarding',
        bars: [
          { label: 'Pending Review', count: pendingLoans, color: 'bg-amber-500' },
          { label: 'Approved', count: approvedLoans, color: 'bg-[#047857]' },
          { label: 'Rejected', count: rejectedLoans, color: 'bg-rose-500' },
          { label: 'Active Products', count: stats.totalProducts, color: 'bg-slate-700' },
        ],
        recentItems: rawLoans.slice(0, 4).map((reqItem) => ({
          title: reqItem.fullName || reqItem.applicantName || 'Member Request',
          subtitle: reqItem.productName || reqItem.type || 'KYC / Loan Application',
          badge: String(reqItem.status || 'Pending Review').toUpperCase(),
          tabId: 'applications',
        })),
        quickActions: [
          { label: 'KYC & Loan Requests', tabId: 'applications', icon: <UserCheck className="w-4 h-4" /> },
          { label: 'Financial Products', tabId: 'products', icon: <Layers className="w-4 h-4" /> },
        ],
      };
    }

    // ADMIN_IT & MD (Institution-Wide Overview)
    return {
      kpis: [
        {
          label: 'Authorized Staff',
          value: stats.totalStaff,
          subtitle: 'Live MongoDB user directory across all SACCO roles',
          icon: <Users className="w-5 h-5" />,
          tabId: 'users',
          cta: role === 'MD' ? 'Inspect Directory' : 'Manage Users',
        },
        {
          label: 'Recruitment & Vacancies',
          value: stats.totalJobApplicants,
          subtitle: `${stats.totalJobPostings} vacancies (${activeVacancies} open)`,
          icon: <Briefcase className="w-5 h-5" />,
          tabId: 'job-applicants',
          cta: 'View Recruitment',
        },
        {
          label: 'KYC & Loan Requests',
          value: stats.totalApplications,
          subtitle: `${pendingLoans} pending · ${stats.totalProducts} products`,
          icon: <UserCheck className="w-5 h-5" />,
          tabId: 'applications',
          cta: 'View Loans & KYC',
        },
        {
          label: 'Security Audit Events',
          value: stats.totalAuditLogs ?? 0,
          subtitle: `${stats.totalBranches} sector branches · ${stats.totalInquiries} inquiries`,
          icon: <ShieldAlert className="w-5 h-5" />,
          tabId: 'audit-logs',
          cta: 'View Audit Trail',
        },
      ],
      chartTitle: 'Institution-Wide Activity Summary',
      chartSubtitle: 'Real-time operational footprint across Ubumwe SACCO Gakenke modules',
      bars: [
        { label: 'Staff Accounts', count: stats.totalStaff, color: 'bg-slate-800' },
        { label: 'Job Candidates', count: stats.totalJobApplicants, color: 'bg-[#047857]' },
        { label: 'KYC & Loan Requests', count: stats.totalApplications, color: 'bg-emerald-600' },
        { label: 'Bulletins & News', count: stats.totalAnnouncements, color: 'bg-teal-600' },
        { label: 'Citizen Inquiries', count: stats.totalInquiries, color: 'bg-amber-600' },
        { label: 'Sector Branches', count: stats.totalBranches, color: 'bg-emerald-800' },
      ],
      recentItems: [
        ...rawApplicants.slice(0, 2).map((a) => ({
          title: a.fullName || 'Candidate Application',
          subtitle: a.positionTitle || 'Recruitment Pipeline',
          badge: String(a.status || 'APPLIED').toUpperCase(),
          tabId: 'job-applicants',
        })),
        ...rawLoans.slice(0, 2).map((l) => ({
          title: l.fullName || l.applicantName || 'Loan / KYC Request',
          subtitle: l.productName || l.type || 'Credit Services',
          badge: String(l.status || 'PENDING').toUpperCase(),
          tabId: 'applications',
        })),
      ],
      quickActions: [
        { label: 'Institutional Reports', tabId: 'reports', icon: <BarChart3 className="w-4 h-4" /> },
        { label: 'Audit Trail', tabId: 'audit-logs', icon: <ShieldAlert className="w-4 h-4" /> },
        { label: 'Staff Directory', tabId: 'users', icon: <Users className="w-4 h-4" /> },
        { label: 'KYC & Loans', tabId: 'applications', icon: <UserCheck className="w-4 h-4" /> },
        { label: 'Job Candidates', tabId: 'job-applicants', icon: <Briefcase className="w-4 h-4" /> },
        { label: '19 Branches', tabId: 'branches', icon: <MapPin className="w-4 h-4" /> },
      ],
    };
  };

  const config = buildDepartmentConfig();
  const maxBar = Math.max(1, ...config.bars.map((b) => b.count));

  const checklistSteps = [
    ...(config.quickActions.slice(0, 2).map((act) => ({
      label: `Open ${act.label}`,
      tabId: act.tabId,
    }))),
    { label: 'Complete your staff profile & photo', tabId: 'profile' },
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Dismissible Emerald Quick-Steps Card */}
      {showWelcomeCard && (
        <div className="relative rounded-2xl bg-gradient-to-r from-[#064e3b] via-[#047857] to-[#065f46] border border-emerald-700/60 p-5 sm:p-6 text-white shadow-lg">
          <button
            type="button"
            onClick={() => setShowWelcomeCard(false)}
            className="absolute top-4 right-4 p-1.5 rounded-lg text-emerald-100 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            title="Dismiss welcome card"
            aria-label="Dismiss welcome card"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="space-y-1 pr-8">
            <h2 className="text-lg font-extrabold text-white">
              Welcome, {userName}
            </h2>
            <p className="text-xs text-emerald-100/90">
              Quick shortcuts for your <span className="font-semibold text-white">{roleMeta.label}</span> workspace ({todayFormatted}).
            </p>
          </div>

          <div className="mt-4 space-y-2">
            {checklistSteps.map((step) => (
              <button
                key={step.label}
                type="button"
                onClick={() => onNavigateTab(step.tabId)}
                className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-left transition-all cursor-pointer group"
              >
                <div className="flex items-center gap-3">
                  <Circle className="w-4 h-4 text-emerald-200 group-hover:text-white shrink-0" />
                  <span className="text-xs font-semibold text-white">{step.label}</span>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-emerald-200 group-hover:text-white transition-transform group-hover:translate-x-0.5" />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Clean Department Dashboard Title Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
              {roleMeta.label} Dashboard
            </h1>
            {isReadOnly && (
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                Read-Only Oversight
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-1">{roleMeta.summary}</p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <div className="hidden md:flex items-center gap-2 px-3 py-2 rounded-xl bg-white border border-slate-200 text-[11px] text-slate-600">
            <span className="font-semibold text-[#047857]">BNR &amp; RCA</span>
            <span className="text-slate-300">|</span>
            <span>USSD {saccoInfo?.ussdCode || '*541#'}</span>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab(config.kpis[0]?.tabId || 'profile')}
            className="px-4 py-2 rounded-xl bg-[#047857] hover:bg-[#065f46] text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Open {config.kpis[0]?.label || 'Workspace'}</span>
          </button>
        </div>
      </div>

      {/* 4 Department KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {config.kpis.map((kpi) => (
          <div
            key={kpi.label}
            className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs hover:shadow-md transition-all group flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  {kpi.label}
                </span>
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-[#047857] flex items-center justify-center group-hover:scale-105 transition-transform border border-emerald-100">
                  {kpi.icon}
                </div>
              </div>
              <div className="text-3xl font-extrabold text-slate-900 tracking-tight">
                {kpi.value}
              </div>
              <p className="text-xs text-slate-500 mt-1">{kpi.subtitle}</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab(kpi.tabId)}
              className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-[#047857] hover:text-[#065f46] cursor-pointer"
            >
              <span>{kpi.cta}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>

      {/* Department Analytics Chart & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">{config.chartTitle}</h3>
              <p className="text-xs text-slate-500">{config.chartSubtitle}</p>
            </div>
            <Sparkles className="w-4 h-4 text-[#047857]" />
          </div>

          <div className="space-y-3 pt-1">
            {config.bars.map((bar) => {
              const widthPct = Math.max(bar.count > 0 ? 6 : 0, Math.round((bar.count / maxBar) * 100));
              return (
                <div key={bar.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700">{bar.label}</span>
                    <span className="font-mono font-bold text-slate-800">{bar.count}</span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${bar.color}`}
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <h3 className="text-sm font-extrabold text-slate-900">Recent Department Activity</h3>
            <div className="space-y-2.5">
              {config.recentItems.length > 0 ? (
                config.recentItems.map((item, idx) => (
                  <button
                    key={`${item.title}-${idx}`}
                    type="button"
                    onClick={() => onNavigateTab(item.tabId)}
                    className="w-full text-left p-3 rounded-xl bg-slate-50 hover:bg-emerald-50/60 border border-slate-200/70 transition-colors cursor-pointer flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">{item.title}</p>
                      <p className="text-[11px] text-slate-500 truncate">{item.subtitle}</p>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold font-mono shrink-0">
                      {item.badge}
                    </span>
                  </button>
                ))
              ) : (
                <div className="p-4 rounded-xl bg-slate-50 border border-dashed border-slate-200 text-xs text-slate-500 text-center">
                  No recent pending items in your department queue.
                </div>
              )}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Authorized Quick Actions
            </p>
            <div className="grid grid-cols-2 gap-2">
              {config.quickActions.map((qa) => (
                <button
                  key={qa.tabId}
                  type="button"
                  onClick={() => onNavigateTab(qa.tabId)}
                  className="px-3 py-2 rounded-xl bg-emerald-50 hover:bg-[#047857] text-[#047857] hover:text-white border border-emerald-200/70 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <span className="shrink-0">{qa.icon}</span>
                  <span className="truncate">{qa.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
