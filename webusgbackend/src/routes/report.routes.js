'use strict';

const express = require('express');
const {
  getOverviewReport,
  getGalleryNewsReport,
  getRecruitmentReport,
  getCareersReport,
  getLoansReport,
} = require('../controllers/report.controller');
const authenticate = require('../middleware/auth');
const { requirePermission } = require('../middleware/permission');
const { PERMISSIONS } = require('../config/roles');

const router = express.Router();

router.use(authenticate);

// Executive Overview: MD, ADMIN_IT
router.get(
  '/overview',
  requirePermission(PERMISSIONS.REPORTS_OVERVIEW),
  getOverviewReport
);

// Gallery & News Analytics: ADMIN, MD, ADMIN_IT
router.get(
  '/gallery-news',
  requirePermission(PERMISSIONS.REPORTS_GALLERY_NEWS),
  getGalleryNewsReport
);

// Recruitment Analytics: ADMIN_HR, DAF, MD, ADMIN_IT
router.get(
  '/recruitment',
  requirePermission(PERMISSIONS.REPORTS_RECRUITMENT),
  getRecruitmentReport
);

// Careers Analytics: ADMIN_HR, DAF, MD, ADMIN_IT
router.get(
  '/careers',
  requirePermission(PERMISSIONS.REPORTS_CAREERS),
  getCareersReport
);

// Loans & KYC Analytics: LOAN_OFFICER, MD, ADMIN_IT
router.get(
  '/loans',
  requirePermission(PERMISSIONS.REPORTS_LOANS),
  getLoansReport
);

module.exports = router;
