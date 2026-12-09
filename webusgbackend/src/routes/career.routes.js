'use strict';

const express = require('express');
const {
  listCareers,
  getCareer,
  createCareer,
  updateCareer,
  publishCareer,
  deleteCareer,
} = require('../controllers/career.controller');
const authenticate = require('../middleware/auth');
const { optionalAuthenticate } = require('../middleware/auth');
const { requirePermission } = require('../middleware/permission');
const { PERMISSIONS } = require('../config/roles');

const router = express.Router();

// Public / candidate viewing (optionalAuthenticate allows admin callers to view hidden/archived postings)
router.get('/', optionalAuthenticate, listCareers);
router.get('/:id', optionalAuthenticate, getCareer);

// Protected routes (DAF, ADMIN_IT)
router.post(
  '/',
  authenticate,
  requirePermission(PERMISSIONS.CAREERS_CREATE),
  createCareer
);

router.put(
  '/:id',
  authenticate,
  requirePermission(PERMISSIONS.CAREERS_UPDATE),
  updateCareer
);

router.post(
  '/:id/publish',
  authenticate,
  requirePermission(PERMISSIONS.CAREERS_PUBLISH),
  publishCareer
);

router.delete(
  '/:id',
  authenticate,
  requirePermission(PERMISSIONS.CAREERS_DELETE),
  deleteCareer
);

module.exports = router;
