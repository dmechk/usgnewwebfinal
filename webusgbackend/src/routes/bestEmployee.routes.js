'use strict';

const express = require('express');
const authenticate = require('../middleware/auth');
const { requireAnyPermission, blockReadOnlyRoles } = require('../middleware/permission');
const { PERMISSIONS } = require('../config/roles');
const {
  listBestEmployees,
  createBestEmployee,
  updateBestEmployee,
  deleteBestEmployee,
  restoreDefaultBestEmployee,
} = require('../controllers/bestEmployee.controller');

const router = express.Router();

const requireEmployeeManage = [
  authenticate,
  blockReadOnlyRoles,
  requireAnyPermission([PERMISSIONS.SETTINGS_MANAGE, PERMISSIONS.GALLERY_UPDATE, PERMISSIONS.NEWS_UPDATE]),
];

router.get('/', listBestEmployees);
router.post('/', ...requireEmployeeManage, createBestEmployee);
router.post('/restore-default', ...requireEmployeeManage, restoreDefaultBestEmployee);
router.put('/:id', ...requireEmployeeManage, updateBestEmployee);
router.delete('/:id', ...requireEmployeeManage, deleteBestEmployee);

module.exports = router;
