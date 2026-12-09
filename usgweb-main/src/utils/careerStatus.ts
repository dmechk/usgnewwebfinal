import type { JobPosting } from '../types';

/**
 * Normalize ISO/datetime strings into a clean YYYY-MM-DD calendar date when possible.
 */
export function normalizeCareerDeadline(deadline?: string | null): string {
  if (!deadline) return '';
  const raw = String(deadline).trim();
  const isoMatch = raw.match(/^(\d{4}-\d{2}-\d{2})/);
  return isoMatch ? isoMatch[1] : raw;
}

/**
 * Returns true if the vacancy's deadline calendar day has ended (after 23:59:59.999 local time).
 */
export function isCareerDeadlineReached(deadline?: string | null): boolean {
  if (!deadline) return false;
  const raw = String(deadline).trim();
  const isoMatch = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);

  let endOfDayMs = NaN;
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]) - 1;
    const day = Number(isoMatch[3]);
    endOfDayMs = new Date(year, month, day, 23, 59, 59, 999).getTime();
  } else {
    const parsed = new Date(raw);
    if (!Number.isNaN(parsed.getTime())) {
      endOfDayMs = new Date(
        parsed.getFullYear(),
        parsed.getMonth(),
        parsed.getDate(),
        23,
        59,
        59,
        999
      ).getTime();
    }
  }

  if (Number.isNaN(endOfDayMs)) return false;
  return Date.now() > endOfDayMs;
}

export function isCareerClosed(
  job?: Pick<JobPosting, 'status' | 'deadline'> | null
): boolean {
  if (!job) return false;
  return job.status === 'closed' || isCareerDeadlineReached(job.deadline);
}

export function getCareerStatusInfo(
  job?: Pick<JobPosting, 'status' | 'deadline'> | null
): {
  isClosed: boolean;
  isExpired: boolean;
  effectiveStatus: 'open' | 'closed';
  reason: 'open' | 'deadline_reached' | 'manually_closed';
} {
  if (!job) {
    return {
      isClosed: false,
      isExpired: false,
      effectiveStatus: 'open',
      reason: 'open',
    };
  }
  const isExpired = isCareerDeadlineReached(job.deadline);
  const isClosed = job.status === 'closed' || isExpired;
  const reason: 'open' | 'deadline_reached' | 'manually_closed' = !isClosed
    ? 'open'
    : isExpired
      ? 'deadline_reached'
      : 'manually_closed';

  return {
    isClosed,
    isExpired,
    effectiveStatus: isClosed ? 'closed' : 'open',
    reason,
  };
}
