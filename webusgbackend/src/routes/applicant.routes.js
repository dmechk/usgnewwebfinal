'use strict';

const express = require('express');
const {
  listApplicants,
  getApplicant,
  createApplicant,
  trackApplicant,
  updateApplicant,
  deleteApplicant,
  updateStatus,
  addFeedback,
  listMessages,
  addMessage,
  retryConfirmationEmail,
} = require('../controllers/applicant.controller');
const authenticate = require('../middleware/auth');
const { optionalAuthenticate } = require('../middleware/auth');
const { requirePermission, blockReadOnlyRoles } = require('../middleware/permission');
const { PERMISSIONS } = require('../config/roles');

const router = express.Router();

// Public: Candidate submits job application (block authenticated MD read-only accounts)
router.post('/', optionalAuthenticate, blockReadOnlyRoles, createApplicant);

// Public: Candidate tracks application status via reference number
router.post('/track', trackApplicant);
router.get('/track/:reference', (req, res, next) => {
  req.body = { reference: req.params.reference, email: req.query.email };
  return trackApplicant(req, res, next);
});

// Protected routes (ADMIN_HR, MD, ADMIN_IT)
router.get(
  '/',
  authenticate,
  requirePermission(PERMISSIONS.APPLICANTS_READ),
  listApplicants
);

router.get(
  '/:id',
  authenticate,
  requirePermission(PERMISSIONS.APPLICANTS_READ),
  getApplicant
);

router.put(
  '/:id',
  authenticate,
  requirePermission(PERMISSIONS.APPLICANTS_STATUS_UPDATE),
  updateApplicant
);

router.put(
  '/:id/status',
  authenticate,
  requirePermission(PERMISSIONS.APPLICANTS_STATUS_UPDATE),
  updateStatus
);

router.delete(
  '/:id',
  authenticate,
  requirePermission(PERMISSIONS.APPLICANTS_STATUS_UPDATE),
  deleteApplicant
);

router.post(
  '/:id/feedback',
  authenticate,
  requirePermission(PERMISSIONS.APPLICANTS_FEEDBACK_CREATE),
  addFeedback
);

router.get(
  '/:id/messages',
  authenticate,
  requirePermission(PERMISSIONS.APPLICANTS_MESSAGES_READ),
  listMessages
);

router.post(
  '/:id/messages',
  authenticate,
  requirePermission(PERMISSIONS.APPLICANTS_MESSAGES_CREATE),
  addMessage
);

router.post(
  '/:id/retry-email',
  authenticate,
  requirePermission(PERMISSIONS.APPLICANTS_STATUS_UPDATE),
  retryConfirmationEmail
);

module.exports = router;
