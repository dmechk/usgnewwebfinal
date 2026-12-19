'use strict';

const mongoose = require('mongoose');
const { StatusCodes } = require('http-status-codes');
const BestEmployee = require('../models/BestEmployee');
const SiteSettings = require('../models/SiteSettings');
const AppError = require('../utils/appError');

const INITIAL_EMPLOYEE = {
  name: 'Mukandayisenga Chantal',
  roleEn: 'Senior Credit & Customer Relations Officer',
  roleRw: 'Umukozi Mukuru Ushinzwe Inguzanyo no Kwakira Abakiriya',
  roleFr: 'Agente Principale de Crédit et Relations Membres',
  departmentEn: 'Credit & Microfinance Operations — Gakenke Branch',
  departmentRw: "Ishami ry'Inguzanyo — Ishami rya Gakenke",
  year: '2026',
  citationEn: 'Awarded for extraordinary dedication to smallholder coffee farmers and rural women cooperatives across Gakenke, achieving a 99.8% portfolio recovery rate and exemplary member satisfaction.',
  citationRw: "Yahawe iki gihembo kubera ubwitange bidasanzwe mu gufasha abahinzi b'ikawa n'amatsinda y'abagore mu Karere ka Gakenke, akaba yarageze ku gipimo cya 99.8% mu kugarura inguzanyo no kwakira neza abanyamuryango.",
  citationFr: 'Récompensée pour son dévouement exceptionnel auprès des petits producteurs de café et des coopératives de femmes de Gakenke, atteignant un taux de recouvrement de 99,8 % et une satisfaction membre exemplaire.',
  achievementMetric: '99.8% Recovery · 420+ Farmers Supported',
  imageUrl: '/src/assets/images/farmers_cooperative_1791989969904.jpg',
  active: true,
};

function sanitizePayload(body = {}) {
  const rest = { ...body };
  delete rest.id;
  delete rest._id;
  delete rest.createdAt;
  delete rest.updatedAt;
  delete rest.__v;
  if (typeof rest.name === 'string') rest.name = rest.name.trim();
  if (typeof rest.roleEn === 'string') rest.roleEn = rest.roleEn.trim();
  if (typeof rest.departmentEn === 'string') rest.departmentEn = rest.departmentEn.trim();

  if (rest.roleEn && !rest.roleRw) rest.roleRw = rest.roleEn;
  if (rest.departmentEn && !rest.departmentRw) rest.departmentRw = rest.departmentEn;
  if (rest.citationEn && !rest.citationRw) rest.citationRw = rest.citationEn;
  return rest;
}

async function listBestEmployees(req, res, next) {
  try {
    const employees = await BestEmployee.find().sort({ createdAt: -1 });
    return res.status(StatusCodes.OK).json(employees);
  } catch (err) {
    return next(err);
  }
}

async function createBestEmployee(req, res, next) {
  try {
    const payload = sanitizePayload(req.body);
    if (!payload.name || !payload.roleEn || !payload.departmentEn) {
      throw new AppError(
        'Name, English role, and English department are required',
        StatusCodes.BAD_REQUEST
      );
    }

    const created = await BestEmployee.create(payload);
    await SiteSettings.updateOne(
      { key: 'global' },
      { $set: { bestEmployeeInitialized: true } },
      { upsert: true }
    );
    return res.status(StatusCodes.CREATED).json(created);
  } catch (err) {
    return next(err);
  }
}

async function updateBestEmployee(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new AppError('Invalid employee record ID', StatusCodes.BAD_REQUEST);
    }

    const payload = sanitizePayload(req.body);
    const updated = await BestEmployee.findByIdAndUpdate(id, payload, {
      new: true,
      runValidators: true,
    });
    if (!updated) {
      throw new AppError('Employee record not found', StatusCodes.NOT_FOUND);
    }
    return res.status(StatusCodes.OK).json(updated);
  } catch (err) {
    return next(err);
  }
}

async function deleteBestEmployee(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new AppError('Invalid employee record ID', StatusCodes.BAD_REQUEST);
    }

    const deleted = await BestEmployee.findByIdAndDelete(id);
    if (!deleted) {
      throw new AppError('Employee record not found', StatusCodes.NOT_FOUND);
    }

    await SiteSettings.updateOne(
      { key: 'global' },
      { $set: { bestEmployeeInitialized: true } },
      { upsert: true }
    );

    return res.status(StatusCodes.OK).json({
      success: true,
      id,
      message: 'Deleted successfully',
    });
  } catch (err) {
    return next(err);
  }
}

async function restoreDefaultBestEmployee(req, res, next) {
  try {
    const created = await BestEmployee.create(INITIAL_EMPLOYEE);
    await SiteSettings.updateOne(
      { key: 'global' },
      { $set: { bestEmployeeInitialized: true } },
      { upsert: true }
    );
    return res.status(StatusCodes.CREATED).json(created);
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listBestEmployees,
  createBestEmployee,
  updateBestEmployee,
  deleteBestEmployee,
  restoreDefaultBestEmployee,
  INITIAL_EMPLOYEE,
};
