import type { JobPosting } from '../types';

export type CareerStatusType = JobPosting['status'];

/**
 * Parse a date-only ("YYYY-MM-DD") or full datetime ("YYYY-MM-DDTHH:mm" / ISO) into a local ms timestamp.
 * - Date-only or midnight UTC ISO defaults to 00:00:00.000 (postedDate) or 23:59:59.999 (deadline).
 */
export function parseCareerDateTimeMs(
  value?: string | null,
  mode: 'start' | 'end' = 'end'
): number | null {
  if (!value) return null;
  const raw = String(value).trim();

  const dateOnlyMatch = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const midnightIsoMatch = raw.match(
    /^(\d{4})-(\d{2})-(\d{2})T00:00(?::00(?:\.000)?)?(?:Z|\+00:00)?$/i
  );

  if (dateOnlyMatch || midnightIsoMatch) {
    const match = dateOnlyMatch || midnightIsoMatch!;
    const y = Number(match[1]);
    const m = Number(match[2]) - 1;
    const d = Number(match[3]);
    if (mode === 'start') {
      return new Date(y, m, d, 0, 0, 0, 0).getTime();
    }
    return new Date(y, m, d, 23, 59, 59, 999).getTime();
  }

  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.getTime();
}

/**
 * Format stored date/datetime into a value accepted by <input type="datetime-local"> (YYYY-MM-DDTHH:mm).
 */
export function toDateTimeLocalInput(
  value?: string | null,
  defaultTime = '23:59'
): string {
  if (!value) return '';
  const raw = String(value).trim();
  const dateOnlyMatch = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const midnightIsoMatch = raw.match(
    /^(\d{4})-(\d{2})-(\d{2})T00:00(?::00(?:\.000)?)?(?:Z|\+00:00)?$/i
  );

  if (dateOnlyMatch) {
    return `${dateOnlyMatch[1]}-${dateOnlyMatch[2]}-${dateOnlyMatch[3]}T${defaultTime}`;
  }
  if (midnightIsoMatch) {
    return `${midnightIsoMatch[1]}-${midnightIsoMatch[2]}-${midnightIsoMatch[3]}T${defaultTime}`;
  }

  const localMatch = raw.match(/^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})/);
  if (localMatch && !raw.endsWith('Z')) {
    return localMatch[1];
  }

  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${parsed.getFullYear()}-${pad(parsed.getMonth() + 1)}-${pad(parsed.getDate())}T${pad(parsed.getHours())}:${pad(parsed.getMinutes())}`;
}

/**
 * Normalize stored ISO strings while keeping custom times intact if present.
 */
export function normalizeCareerDateStorage(value?: string | null): string {
  if (!value) return '';
  const raw = String(value).trim();
  const midnightIsoMatch = raw.match(
    /^(\d{4}-\d{2}-\d{2})T00:00(?::00(?:\.000)?)?(?:Z|\+00:00)?$/i
  );
  if (midnightIsoMatch) return midnightIsoMatch[1];

  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return raw;
  return raw;
}

export function normalizeCareerDeadline(deadline?: string | null): string {
  if (!deadline) return '';
  const raw = String(deadline).trim();
  const dateOnlyMatch = raw.match(/^(\d{4}-\d{2}-\d{2})$/);
  if (dateOnlyMatch) return dateOnlyMatch[1];
  const midnightIsoMatch = raw.match(
    /^(\d{4}-\d{2}-\d{2})T00:00(?::00(?:\.000)?)?(?:Z|\+00:00)?$/i
  );
  if (midnightIsoMatch) return midnightIsoMatch[1];

  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return raw;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${parsed.getFullYear()}-${pad(parsed.getMonth() + 1)}-${pad(parsed.getDate())} ${pad(parsed.getHours())}:${pad(parsed.getMinutes())}`;
}

export function isCareerDeadlineReached(deadline?: string | null, nowMs = Date.now()): boolean {
  const endMs = parseCareerDateTimeMs(deadline, 'end');
  if (endMs === null) return false;
  return nowMs > endMs;
}

export function isCareerClosed(
  job?: Pick<JobPosting, 'status' | 'deadline'> | null,
  nowMs = Date.now()
): boolean {
  if (!job) return false;
  return (
    job.status === 'closed' ||
    job.status === 'hidden' ||
    job.status === 'archived' ||
    isCareerDeadlineReached(job.deadline, nowMs)
  );
}

export function getCareerStatusInfo(
  job?: Pick<JobPosting, 'status' | 'deadline'> | null,
  nowMs = Date.now()
): {
  isClosed: boolean;
  isHidden: boolean;
  isArchived: boolean;
  isExpired: boolean;
  isPubliclyVisible: boolean;
  effectiveStatus: CareerStatusType;
  reason: 'open' | 'deadline_reached' | 'manually_closed' | 'hidden' | 'archived';
} {
  if (!job) {
    return {
      isClosed: false,
      isHidden: false,
      isArchived: false,
      isExpired: false,
      isPubliclyVisible: true,
      effectiveStatus: 'open',
      reason: 'open',
    };
  }

  const isExpired = isCareerDeadlineReached(job.deadline, nowMs);
  const isHidden = job.status === 'hidden';
  const isArchived = !isHidden && (job.status === 'archived' || isExpired);
  const isClosed = isHidden || isArchived || job.status === 'closed';

  let effectiveStatus: CareerStatusType = 'open';
  let reason: 'open' | 'deadline_reached' | 'manually_closed' | 'hidden' | 'archived' = 'open';

  if (isHidden) {
    effectiveStatus = 'hidden';
    reason = 'hidden';
  } else if (isArchived) {
    effectiveStatus = 'archived';
    reason = isExpired ? 'deadline_reached' : 'archived';
  } else if (job.status === 'closed') {
    effectiveStatus = 'closed';
    reason = 'manually_closed';
  }

  return {
    isClosed,
    isHidden,
    isArchived,
    isExpired,
    isPubliclyVisible: effectiveStatus === 'open' || effectiveStatus === 'closed',
    effectiveStatus,
    reason,
  };
}

export interface CareerCountdownSnapshot {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  totalRemainingMs: number;
  progressPercent: number;
  isExpired: boolean;
  isScheduledFuture: boolean;
}

export function getCareerCountdownSnapshot(
  postedDate?: string | null,
  deadline?: string | null,
  nowMs = Date.now()
): CareerCountdownSnapshot {
  const startMs = parseCareerDateTimeMs(postedDate, 'start') ?? nowMs;
  const endMs = parseCareerDateTimeMs(deadline, 'end');

  if (endMs === null) {
    return {
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      totalRemainingMs: 0,
      progressPercent: 0,
      isExpired: false,
      isScheduledFuture: false,
    };
  }

  const totalWindowMs = Math.max(1000, endMs - startMs);
  const remainingMs = Math.max(0, endMs - nowMs);
  const isExpired = nowMs > endMs;
  const isScheduledFuture = startMs > nowMs;

  const elapsedMs = Math.max(0, Math.min(totalWindowMs, nowMs - startMs));
  const progressPercent = isExpired
    ? 100
    : isScheduledFuture
      ? 0
      : Math.min(100, Math.max(0, Math.round((elapsedMs / totalWindowMs) * 100)));

  const totalSeconds = Math.floor(remainingMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return {
    days,
    hours,
    minutes,
    seconds,
    totalRemainingMs: remainingMs,
    progressPercent,
    isExpired,
    isScheduledFuture,
  };
}
