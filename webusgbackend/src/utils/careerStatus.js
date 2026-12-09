'use strict';

/**
 * Determine whether a career posting's deadline has already passed.
 * Treats the deadline calendar date as open through 23:59:59.999 local time on that date.
 */
function isCareerDeadlineReached(deadline) {
  if (!deadline) return false;

  const raw = deadline instanceof Date ? deadline.toISOString() : String(deadline).trim();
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

function getEffectiveCareerStatus(career) {
  if (!career) return 'closed';
  if (career.status === 'closed' || career.isPublished === false) return 'closed';
  if (isCareerDeadlineReached(career.deadline)) return 'closed';
  return 'open';
}

module.exports = {
  isCareerDeadlineReached,
  getEffectiveCareerStatus,
};
