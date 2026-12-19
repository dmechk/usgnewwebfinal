'use strict';

const express = require('express');
const authenticate = require('../middleware/auth');
const { requirePermission, blockReadOnlyRoles } = require('../middleware/permission');
const { PERMISSIONS, hasPermission, isReadOnlyRole } = require('../config/roles');
const { getSettings, updateSettings, updateSettingsSection } = require('../controllers/settings.controller');
const AppError = require('../utils/appError');
const { StatusCodes } = require('http-status-codes');

const router = express.Router();

// Role-to-Section permissions mapping aligned with UBUMWE SACCO RBAC
const SECTION_PERMISSIONS = {
  // System Administration & Branding (ADMIN_IT only unless explicitly delegated below)
  navItems: [PERMISSIONS.SETTINGS_MANAGE],
  dropdownOptions: [PERMISSIONS.SETTINGS_MANAGE],
  heroContent: [PERMISSIONS.SETTINGS_MANAGE],
  aboutContent: [PERMISSIONS.SETTINGS_MANAGE],
  homeMetrics: [PERMISSIONS.SETTINGS_MANAGE],
  themeColor: [PERMISSIONS.SETTINGS_MANAGE],

  // Admin Media – 13 Authorized Content, Communication, Branch, Leadership & AI Sections
  systemImages: [PERMISSIONS.SETTINGS_MANAGE, PERMISSIONS.GALLERY_UPDATE],
  headerAdverts: [PERMISSIONS.SETTINGS_MANAGE, PERMISSIONS.NEWS_UPDATE, PERMISSIONS.GALLERY_UPDATE],
  homeVideos: [PERMISSIONS.SETTINGS_MANAGE, PERMISSIONS.GALLERY_UPDATE],
  partners: [PERMISSIONS.SETTINGS_MANAGE, PERMISSIONS.NEWS_UPDATE, PERMISSIONS.GALLERY_UPDATE],
  communityStories: [PERMISSIONS.SETTINGS_MANAGE, PERMISSIONS.NEWS_UPDATE, PERMISSIONS.GALLERY_UPDATE],
  announcements: [PERMISSIONS.SETTINGS_MANAGE, PERMISSIONS.NEWS_UPDATE],
  moments: [PERMISSIONS.SETTINGS_MANAGE, PERMISSIONS.GALLERY_UPDATE],
  aiConfig: [PERMISSIONS.SETTINGS_MANAGE, PERMISSIONS.AI_MANAGE],
  saccoInfo: [PERMISSIONS.SETTINGS_MANAGE, PERMISSIONS.GALLERY_UPDATE, PERMISSIONS.NEWS_UPDATE, PERMISSIONS.INQUIRIES_UPDATE],
  socialLinks: [PERMISSIONS.SETTINGS_MANAGE, PERMISSIONS.NEWS_UPDATE, PERMISSIONS.GALLERY_UPDATE],
  leaders: [PERMISSIONS.SETTINGS_MANAGE, PERMISSIONS.GALLERY_UPDATE, PERMISSIONS.NEWS_UPDATE],
  branches: [PERMISSIONS.SETTINGS_MANAGE],
  contactInquiries: [PERMISSIONS.SETTINGS_MANAGE, PERMISSIONS.INQUIRIES_UPDATE],
  managerMessages: [PERMISSIONS.SETTINGS_MANAGE, PERMISSIONS.NEWS_UPDATE, PERMISSIONS.GALLERY_UPDATE],

  // HR Admins & DAF – Strictly 4 Recruitment & HR Modules
  jobPostings: [PERMISSIONS.SETTINGS_MANAGE, PERMISSIONS.CAREERS_UPDATE, PERMISSIONS.APPLICANTS_REVIEW],
  jobApplications: [PERMISSIONS.SETTINGS_MANAGE, PERMISSIONS.APPLICANTS_REVIEW],
  employmentTypes: [PERMISSIONS.SETTINGS_MANAGE, PERMISSIONS.CAREERS_UPDATE, PERMISSIONS.APPLICANTS_REVIEW],
  qualifications: [PERMISSIONS.SETTINGS_MANAGE, PERMISSIONS.CAREERS_UPDATE, PERMISSIONS.APPLICANTS_REVIEW],

  // Loan Officers – Strictly Financial Products and KYC & Loan Requests
  products: [PERMISSIONS.SETTINGS_MANAGE, PERMISSIONS.PRODUCTS_MANAGE],
  applications: [PERMISSIONS.SETTINGS_MANAGE, PERMISSIONS.LOANS_MANAGE],
};

function requireSectionPermission(req, res, next) {
  if (!req.user) {
    return next(new AppError('Authentication required', StatusCodes.UNAUTHORIZED, { code: 'AUTH_REQUIRED' }));
  }

  const role = req.user.role;
  if (isReadOnlyRole(role)) {
    return next(
      new AppError('Forbidden: MD and Governance access is strictly read-only.', StatusCodes.FORBIDDEN, {
        code: 'READ_ONLY_ROLE',
        userRole: role,
        section: req.params.section,
      })
    );
  }

  const section = req.params.section;
  const allowedPerms = SECTION_PERMISSIONS[section] || [PERMISSIONS.SETTINGS_MANAGE];

  const isAuthorized = allowedPerms.some((perm) => hasPermission(role, perm));
  if (!isAuthorized) {
    return next(
      new AppError(`Forbidden: Your role (${role}) is not authorized to modify the "${section}" section.`, StatusCodes.FORBIDDEN, {
        code: 'FORBIDDEN',
        userRole: role,
        section,
      })
    );
  }

  return next();
}

// GET /api/settings — public (no auth required so the public site can load its config)
router.get('/', getSettings);

// PATCH /api/settings — global full update (ADMIN_IT only)
router.patch(
  '/',
  authenticate,
  blockReadOnlyRoles,
  requirePermission(PERMISSIONS.SETTINGS_MANAGE),
  updateSettings
);

// PATCH /api/settings/:section — single-section update (Department-authorized RBAC)
router.patch(
  '/:section',
  authenticate,
  requireSectionPermission,
  updateSettingsSection
);

module.exports = router;
