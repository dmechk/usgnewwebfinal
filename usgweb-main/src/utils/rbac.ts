export type CanonicalRole =
  | 'ADMIN_IT'
  | 'ADMIN'
  | 'ADMIN_HR'
  | 'DAF'
  | 'MD'
  | 'LOAN_OFFICER'
  | 'admin';

export interface RoleMeta {
  code: string;
  label: string;
  department: string;
  summary: string;
  readOnly: boolean;
}

export const ROLE_METADATA: Record<string, RoleMeta> = {
  ADMIN_IT: {
    code: 'ADMIN_IT',
    label: 'Admin IT (Full System)',
    department: 'Information Technology & Security',
    summary: 'Full administrative access across users, security audits, recruitment, loans, media, and system settings.',
    readOnly: false,
  },
  admin: {
    code: 'admin',
    label: 'System Administrator',
    department: 'Information Technology & Security',
    summary: 'Full administrative system access.',
    readOnly: false,
  },
  ADMIN: {
    code: 'ADMIN',
    label: 'Admin Media',
    department: 'Media, Communications & Public Desk',
    summary: 'Manages branding assets, news bulletins, attraction media, partners, branches, leadership, and citizen inquiries.',
    readOnly: false,
  },
  ADMIN_HR: {
    code: 'ADMIN_HR',
    label: 'HR Admin',
    department: 'Human Resources & Talent',
    summary: 'Manages job vacancies, candidate applications, employment types, and qualification standards.',
    readOnly: false,
  },
  DAF: {
    code: 'DAF',
    label: 'DAF and Finance',
    department: 'Administration & Recruitment Oversight',
    summary: 'Authorized management of recruitment vacancies, candidates, employment types, and qualifications.',
    readOnly: false,
  },
  MD: {
    code: 'MD',
    label: 'MD & Governance',
    department: 'Executive Oversight (Read-Only)',
    summary: 'Institution-wide read-only oversight of reports, audit logs, recruitment, loans, branches, and communications.',
    readOnly: true,
  },
  LOAN_OFFICER: {
    code: 'LOAN_OFFICER',
    label: 'Loan Officer',
    department: 'Credit & KYC Operations',
    summary: 'Manages financial loan & savings products alongside member KYC and loan request processing.',
    readOnly: false,
  },
};

export const ADMIN_MEDIA_TABS: readonly string[] = [
  'overview',
  'pictures',
  'header-adverts',
  'videos',
  'partners',
  'impact',
  'announcements',
  'moments',
  'ai-assistant',
  'contact',
  'leaders',
  'inquiries',
  'messages',
  'profile',
];

export const RECRUITMENT_FOUR_TABS: readonly string[] = [
  'overview',
  'job-applicants',
  'careers',
  'employment-types',
  'qualifications',
  'profile',
];

export const LOAN_OFFICER_TABS: readonly string[] = [
  'overview',
  'products',
  'applications',
  'profile',
];

export const MD_OVERSIGHT_TABS: readonly string[] = [
  'overview',
  'reports',
  'audit-logs',
  'users',
  'leaders',
  'branches',
  'products',
  'applications',
  'job-applicants',
  'careers',
  'employment-types',
  'qualifications',
  'inquiries',
  'ai-assistant',
  'messages',
  'contact',
  'announcements',
  'moments',
  'impact',
  'videos',
  'partners',
  'header-adverts',
  'pictures',
  'home-hero',
  'home-metrics',
  'about',
  'profile',
];

export const ALL_IT_TABS: readonly string[] = [
  'overview',
  'reports',
  'audit-logs',
  'users',
  'pictures',
  'header-adverts',
  'videos',
  'partners',
  'impact',
  'announcements',
  'moments',
  'ai-assistant',
  'contact',
  'leaders',
  'branches',
  'inquiries',
  'messages',
  'job-applicants',
  'careers',
  'employment-types',
  'qualifications',
  'products',
  'applications',
  'home-hero',
  'home-metrics',
  'about',
  'navigation',
  'dropdown-options',
  'theme',
  'archive',
  'guide',
  'settings',
  'profile',
];

export function normalizeRole(role?: string | null): string {
  const raw = String(role || '').trim();
  if (!raw) return '';
  if (raw === 'admin') return 'admin';
  return raw.toUpperCase();
}

export function isReadOnlyRole(role?: string | null): boolean {
  const norm = normalizeRole(role);
  return norm === 'MD';
}

export function getAllowedTabsForRole(role?: string | null): string[] {
  const norm = normalizeRole(role);
  switch (norm) {
    case 'ADMIN_IT':
    case 'admin':
      return [...ALL_IT_TABS];
    case 'ADMIN':
      return [...ADMIN_MEDIA_TABS];
    case 'ADMIN_HR':
    case 'DAF':
      return [...RECRUITMENT_FOUR_TABS];
    case 'LOAN_OFFICER':
      return [...LOAN_OFFICER_TABS];
    case 'MD':
      return [...MD_OVERSIGHT_TABS];
    default:
      return ['overview', 'profile'];
  }
}

export function isTabAuthorizedForRole(tab: string, role?: string | null): boolean {
  if (!tab) return false;
  return getAllowedTabsForRole(role).includes(tab);
}

export function getDefaultTabForRole(role?: string | null): string {
  const norm = normalizeRole(role);
  if (norm === 'LOAN_OFFICER' || norm === 'ADMIN_HR' || norm === 'DAF' || norm === 'ADMIN' || norm === 'MD' || norm === 'ADMIN_IT' || norm === 'admin') {
    return 'overview';
  }
  return 'overview';
}

export function getRoleMeta(role?: string | null): RoleMeta {
  const norm = normalizeRole(role);
  return (
    ROLE_METADATA[norm] || {
      code: norm || 'STAFF',
      label: norm || 'Staff Member',
      department: 'Ubumwe SACCO Gakenke',
      summary: 'Authenticated institutional portal access.',
      readOnly: false,
    }
  );
}

// Route slug -> AdminConsoleModal tab id
export const ADMIN_ROUTE_TAB_MAP: Record<string, string> = {
  dashboard: 'overview',
  overview: 'overview',
  reports: 'reports',
  'audit-logs': 'audit-logs',
  users: 'users',
  'gallery-news': 'announcements',
  announcements: 'announcements',
  moments: 'moments',
  pictures: 'pictures',
  'header-adverts': 'header-adverts',
  videos: 'videos',
  partners: 'partners',
  impact: 'impact',
  'ai-assistant': 'ai-assistant',
  contact: 'contact',
  leaders: 'leaders',
  branches: 'branches',
  inquiries: 'inquiries',
  messages: 'messages',
  recruitment: 'job-applicants',
  applicants: 'job-applicants',
  'job-applicants': 'job-applicants',
  careers: 'careers',
  'employment-types': 'employment-types',
  qualifications: 'qualifications',
  loans: 'applications',
  applications: 'applications',
  products: 'products',
  'home-hero': 'home-hero',
  'home-metrics': 'home-metrics',
  about: 'about',
  navigation: 'navigation',
  'dropdown-options': 'dropdown-options',
  theme: 'theme',
  archive: 'archive',
  guide: 'guide',
  settings: 'settings',
  profile: 'profile',
};
