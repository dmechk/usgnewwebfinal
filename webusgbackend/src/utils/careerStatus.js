'use strict';

/**
 * Resolve a deadline date or datetime into its exact expiration timestamp in ms.
 * - Date-only strings ("YYYY-MM-DD") and midnight ISO UTC dates ("YYYY-MM-DDT00:00:00.000Z")
 *   expire at 23:59:59.999 local time on that calendar date.
 * - Explicit datetime values ("YYYY-MM-DDTHH:mm" or non-midnight ISO) expire at their exact timestamp.
 */
function getDeadlineTimestampMs(deadline) {
  if (!deadline) return null;

  const raw = deadline instanceof Date ? deadline.toISOString() : String(deadline).trim();
  const dateOnlyMatch = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const midnightIsoMatch = raw.match(/^(\d{4})-(\d{2})-(\d{2})T00:00(?::00(?:\.000)?)?(?:Z|\+00:00)?$/i);

  if (dateOnlyMatch || midnightIsoMatch) {
    const match = dateOnlyMatch || midnightIsoMatch;
    const year = Number(match[1]);
    const month = Number(match[2]) - 1;
    const day = Number(match[3]);
    return new Date(year, month, day, 23, 59, 59, 999).getTime();
  }

  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.getTime();
}

function isCareerDeadlineReached(deadline) {
  const endMs = getDeadlineTimestampMs(deadline);
  if (endMs === null) return false;
  return Date.now() > endMs;
}

function getEffectiveCareerStatus(career) {
  if (!career) return 'archived';
  if (career.status === 'hidden') return 'hidden';
  if (career.status === 'archived') {
    return isCareerDeadlineReached(career.deadline) ? 'archived' : 'archived';
  }
  if (isCareerDeadlineReached(career.deadline)) return 'archived';
  if (career.status === 'closed' || career.isPublished === false) return 'closed';
  return 'open';
}

function isCareerPubliclyVisible(career) {
  const effective = getEffectiveCareerStatus(career);
  return effective === 'open' || effective === 'closed';
}

module.exports = {
  getDeadlineTimestampMs,
  isCareerDeadlineReached,
  getEffectiveCareerStatus,
  isCareerPubliclyVisible,
};
