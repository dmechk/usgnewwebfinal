'use strict';

const AuditLog = require('../models/AuditLog');
require('../models/User');
const { extractClientIp } = require('../utils/ip');

/**
 * Records an audit log entry.
 * Designed to be resilient so that logging failures do not break the main operation.
 *
 * @param {Object} options
 * @param {Object} [options.actor] - req.user or user document
 * @param {string} options.action - e.g. 'USER_CREATED', 'ROLE_ASSIGNED', 'LOGIN_SUCCESS'
 * @param {string} options.resourceType - e.g. 'User', 'Exam', 'Gallery', 'News'
 * @param {string|null} [options.resourceId] - ID of modified entity
 * @param {Object} [options.details] - Arbitrary additional metadata
 * @param {string} [options.outcome='SUCCESS'] - 'SUCCESS' or 'FAILURE'
 * @param {import('express').Request} [options.req] - Express request for ip and user agent
 */
async function logAudit({
  actor = null,
  action,
  resourceType,
  resourceId = null,
  details = {},
  outcome = 'SUCCESS',
  req = null,
}) {
  try {
    let actorId = null;
    let actorEmail = null;
    let actorRole = null;

    if (actor) {
      actorId = actor.id || actor._id || null;
      actorEmail = actor.email || null;
      actorRole = actor.role || null;
    }

    let ipAddress = null;
    let userAgent = null;

    if (req) {
      ipAddress = extractClientIp(req);
      userAgent = (req.headers && req.headers['user-agent']) || null;
      if (!actor && req.user) {
        actorId = req.user.id || req.user._id || null;
        actorEmail = req.user.email || null;
        actorRole = req.user.role || null;
      }
    }

    const entry = await AuditLog.create({
      actorId,
      actorEmail,
      actorRole,
      action,
      resourceType,
      resourceId: resourceId ? String(resourceId) : null,
      details,
      outcome,
      ipAddress: ipAddress ? String(ipAddress) : null,
      userAgent: userAgent ? String(userAgent) : null,
    });

    return entry;
  } catch (err) {
    // Audit failures should not crash user operations in production, but log error to console
    if (process.env.NODE_ENV !== 'test') {
      console.error('Audit logging failed:', err.message);
    }
    return null;
  }
}

/**
 * Query audit logs with pagination and filters
 */
async function listAuditLogs({
  page = 1,
  limit = 20,
  action,
  actorRole,
  resourceType,
  resourceId,
  outcome,
  search,
} = {}) {
  const filter = {};

  if (action && action !== 'ALL') filter.action = action;
  if (actorRole && actorRole !== 'ALL') filter.actorRole = actorRole;
  if (resourceType && resourceType !== 'ALL') filter.resourceType = resourceType;
  if (resourceId) filter.resourceId = String(resourceId);
  if (outcome && outcome !== 'ALL') filter.outcome = outcome;

  if (search && String(search).trim()) {
    const safeRegex = new RegExp(
      String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
      'i'
    );
    filter.$or = [
      { actorEmail: safeRegex },
      { actorRole: safeRegex },
      { action: safeRegex },
      { resourceType: safeRegex },
      { resourceId: safeRegex },
      { ipAddress: safeRegex },
      { 'details.email': safeRegex },
      { 'details.name': safeRegex },
      { 'details.title': safeRegex },
      { 'details.reason': safeRegex },
      { 'details.section': safeRegex },
    ];
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [rawLogs, total, distinctActions, distinctResources, distinctRoles] = await Promise.all([
    AuditLog.find(filter)
      .populate('actorId', 'name email role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum),
    AuditLog.countDocuments(filter),
    AuditLog.distinct('action'),
    AuditLog.distinct('resourceType'),
    AuditLog.distinct('actorRole'),
  ]);

  const logs = rawLogs.map((doc) => {
    const obj = doc.toJSON();
    const populatedActor =
      doc.actorId && typeof doc.actorId === 'object' && doc.actorId.name
        ? {
            id: String(doc.actorId._id || doc.actorId.id),
            name: doc.actorId.name,
            email: doc.actorId.email || obj.actorEmail || '',
            role: doc.actorId.role || obj.actorRole || '',
          }
        : null;

    return {
      ...obj,
      actorId: populatedActor ? populatedActor.id : obj.actorId,
      actor: populatedActor || (obj.actorEmail || obj.actorRole
        ? {
            id: obj.actorId ? String(obj.actorId) : '',
            name: obj.actorEmail || 'System',
            email: obj.actorEmail || '',
            role: obj.actorRole || '',
          }
        : null),
    };
  });

  return {
    logs,
    filters: {
      actions: (distinctActions || []).filter(Boolean).sort(),
      resourceTypes: (distinctResources || []).filter(Boolean).sort(),
      roles: (distinctRoles || []).filter(Boolean).sort(),
    },
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      pages: Math.ceil(total / limitNum) || 1,
    },
  };
}

module.exports = {
  logAudit,
  listAuditLogs,
};
