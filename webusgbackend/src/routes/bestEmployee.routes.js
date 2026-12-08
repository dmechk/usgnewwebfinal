'use strict';

const express = require('express');
const {
  listBestEmployees,
  createBestEmployee,
  updateBestEmployee,
  deleteBestEmployee,
  restoreDefaultBestEmployee,
} = require('../controllers/bestEmployee.controller');

const router = express.Router();

router.get('/', listBestEmployees);
router.post('/', createBestEmployee);
router.post('/restore-default', restoreDefaultBestEmployee);
router.put('/:id', updateBestEmployee);
router.delete('/:id', deleteBestEmployee);

module.exports = router;
