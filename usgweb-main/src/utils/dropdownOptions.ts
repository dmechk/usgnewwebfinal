import { useState, useEffect } from 'react';
import {
  DropdownGroupKey,
  DropdownOptionItem,
  DropdownOptionsConfig,
  Language,
} from '../types';
import { INITIAL_DROPDOWN_OPTIONS } from '../data/saccoData';

const STORAGE_KEY = 'ubumwe_dropdown_options';
const UPDATE_EVENT = 'ubumwe-dropdowns-updated';

export const DROPDOWN_GROUP_META: Record<
  DropdownGroupKey,
  {
    title: string;
    subtitle: string;
    usedIn: string;
    keyHint: string;
  }
> = {
  productCategories: {
    title: 'Product Categories',
    subtitle: 'Categories shown in Financial Products forms and catalog filter tabs.',
    usedIn: 'Products Manager & Services Catalog',
    keyHint: 'e.g. loans, savings, digital, insurance',
  },
  announcementCategories: {
    title: 'News & Bulletin Categories',
    subtitle: 'Categories used when publishing announcements and bulletins.',
    usedIn: 'News / Bulletins Manager & News Cards',
    keyHint: 'e.g. notice, agm, dividend, loan_window',
  },
  momentCategories: {
    title: 'Gallery & Milestone Categories',
    subtitle: 'Categories used in Photo Moments & Gallery filter pills.',
    usedIn: 'Gallery Page & Photo Moments Manager',
    keyHint: 'e.g. award, agm_dividend, branch_opening, community, training',
  },
  leaderCategories: {
    title: 'Leadership Categories',
    subtitle: 'Governance & management categories for Board & Leadership profiles.',
    usedIn: 'Board & Managers Page & Leadership Manager',
    keyHint: 'e.g. board, manager, supervisory, credit, audit',
  },
  inquiryTopics: {
    title: 'Contact Inquiry Topics',
    subtitle: 'Topics/reasons visitors select in Contact Us & Citizen Inquiry forms.',
    usedIn: 'Contact Us Form & Inquiries Center',
    keyHint: 'e.g. general, loan, savings, ussd, leadership',
  },
  sectors: {
    title: 'District Sectors / Locations',
    subtitle: 'Administrative sectors shown in account opening, inquiries & chat forms.',
    usedIn: 'Account Opening Modal & AI Support Form',
    keyHint: 'e.g. Gakenke, Busengo, Ruli',
  },
  departments: {
    title: 'Staff & Job Departments',
    subtitle: 'Institutional departments used in Staff Accounts & Careers filters.',
    usedIn: 'User Accounts Dashboard & Careers Filter',
    keyHint: 'e.g. Credit & Loans, Information Technology',
  },
  educationLevels: {
    title: 'Education Levels',
    subtitle: 'Academic & professional education levels in Job Application forms.',
    usedIn: 'Job Application Modal & Public Apply Page',
    keyHint: "e.g. Bachelor's Degree (A0), Master's Degree (MSc/MBA)",
  },
  aiCategories: {
    title: 'AI Knowledge & FAQ Categories',
    subtitle: 'Categories used when authoring Knowledge Articles & Chatbot FAQs.',
    usedIn: 'AI Digital Assistant Management',
    keyHint: 'e.g. general, loans, savings, membership, branches',
  },
};

export function mergeDropdownOptions(
  raw?: Partial<DropdownOptionsConfig> | null
): DropdownOptionsConfig {
  const merged: DropdownOptionsConfig = { ...INITIAL_DROPDOWN_OPTIONS };
  if (!raw || typeof raw !== 'object') return merged;

  (Object.keys(INITIAL_DROPDOWN_OPTIONS) as DropdownGroupKey[]).forEach((group) => {
    const incoming = (raw as Record<string, unknown>)[group];
    if (Array.isArray(incoming) && incoming.length > 0) {
      merged[group] = incoming;
    } else {
      merged[group] = INITIAL_DROPDOWN_OPTIONS[group];
    }
  });

  return merged;
}

export function getDropdownOptionsConfig(): DropdownOptionsConfig {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return INITIAL_DROPDOWN_OPTIONS;
    return mergeDropdownOptions(JSON.parse(saved));
  } catch {
    return INITIAL_DROPDOWN_OPTIONS;
  }
}

export function saveDropdownOptionsLocal(config: DropdownOptionsConfig): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota issues
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(UPDATE_EVENT, { detail: config }));
  }
}

export function getLocalizedOptionLabel(
  item: DropdownOptionItem | undefined,
  lang: Language,
  fallback = ''
): string {
  if (!item) return fallback;
  if (lang === 'fr') return item.labelFr || item.labelEn || fallback;
  if (lang === 'rw') return item.labelRw || item.labelEn || fallback;
  return item.labelEn || fallback;
}

export function useAllDropdownOptions(): DropdownOptionsConfig {
  const [config, setConfig] = useState<DropdownOptionsConfig>(() =>
    getDropdownOptionsConfig()
  );

  useEffect(() => {
    const onCustomUpdate = (e: Event) => {
      const detail = (e as CustomEvent<DropdownOptionsConfig>).detail;
      if (detail) {
        setConfig(mergeDropdownOptions(detail));
      } else {
        setConfig(getDropdownOptionsConfig());
      }
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) {
        setConfig(getDropdownOptionsConfig());
      }
    };
    window.addEventListener(UPDATE_EVENT, onCustomUpdate);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(UPDATE_EVENT, onCustomUpdate);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  return config;
}

export function useDropdownGroup(
  group: DropdownGroupKey,
  includeInactive = false
): DropdownOptionItem[] {
  const all = useAllDropdownOptions();
  const items = all[group] || INITIAL_DROPDOWN_OPTIONS[group] || [];
  if (includeInactive) return items;
  const active = items.filter((item) => item.active !== false);
  return active.length > 0 ? active : items;
}
