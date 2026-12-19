'use strict';

const express = require('express');
const authenticate = require('../middleware/auth');
const { optionalAuthenticate } = require('../middleware/auth');
const { requirePermission, blockReadOnlyRoles } = require('../middleware/permission');
const { PERMISSIONS } = require('../config/roles');
const { inquirySubmitLimiter } = require('../middleware/rateLimiter');
const {
  createApplication,
  listApplications,
  updateApplicationStatus,
  deleteApplication,
} = require('../controllers/application.controller');

const router = express.Router();

// Public member KYC & Loan submission (rate-limited, blocked for read-only MD session)
router.post('/', inquirySubmitLimiter, optionalAuthenticate, blockReadOnlyRoles, createApplication);

// Protected review, approval, and deletion (LOAN_OFFICER, ADMIN_IT, MD read-only)
router.get('/', authenticate, requirePermission(PERMISSIONS.LOANS_READ), listApplications);

router.put(
  '/:id/status',
  authenticate,
  blockReadOnlyRoles,
  requirePermission(PERMISSIONS.LOANS_APPROVE),
  updateApplicationStatus
);

router.patch(
  '/:id/status',
  authenticate,
  blockReadOnlyRoles,
  requirePermission(PERMISSIONS.LOANS_APPROVE),
  updateApplicationStatus
);

router.delete(
  '/:id',
  authenticate,
  blockReadOnlyRoles,
  requirePermission(PERMISSIONS.LOANS_MANAGE),
  deleteApplication
);

module.exports = router;
