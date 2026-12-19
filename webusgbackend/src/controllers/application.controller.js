'use strict';

const { StatusCodes } = require('http-status-codes');
const LoanApplication = require('../models/LoanApplication');
const SiteSettings = require('../models/SiteSettings');
const AppError = require('../utils/appError');
const { logAudit } = require('../services/audit.service');

async function generateAppNumber() {
  for (let i = 0; i < 6; i += 1) {
    const candidate = `UB-APPL-${Math.floor(100000 + Math.random() * 900000)}`;
    const exists = await LoanApplication.exists({ appNumber: candidate });
    if (!exists) return candidate;
  }
  return `UB-APPL-${Date.now()}`;
}

/**
 * POST /api/v1/applications (Public member KYC / Loan request submission)
 */
async function createApplication(req, res, next) {
  try {
    const {
      fullName,
      idNumber,
      phone,
      sector,
      type,
      productName,
      occupation,
      amount,
      tenureMonths,
      monthlyPayment,
    } = req.body || {};

    if (!fullName || !String(fullName).trim()) {
      throw new AppError('Full name is required', StatusCodes.BAD_REQUEST, { code: 'MISSING_NAME' });
    }
    const cleanId = String(idNumber || '').replace(/\s+/g, '');
    if (!/^\d{16}$/.test(cleanId)) {
      throw new AppError('National ID must be exactly 16 numeric digits', StatusCodes.BAD_REQUEST, {
        code: 'INVALID_NATIONAL_ID',
      });
    }
    if (!phone || !String(phone).trim()) {
      throw new AppError('Phone number is required', StatusCodes.BAD_REQUEST, { code: 'MISSING_PHONE' });
    }

    const appNumber = await generateAppNumber();
    const record = await LoanApplication.create({
      appNumber,
      fullName: String(fullName).trim(),
      idNumber: cleanId,
      phone: String(phone).trim(),
      sector: String(sector || 'Gakenke').trim(),
      type: String(type || 'compulsory_savings').trim(),
      productName: String(productName || '').trim(),
      occupation: String(occupation || '').trim(),
      amount: Math.max(0, Number(amount) || 0),
      tenureMonths: tenureMonths ? Number(tenureMonths) : null,
      monthlyPayment: monthlyPayment ? Number(monthlyPayment) : null,
      status: 'pending',
    });

    await logAudit({
      actor: req.user || null,
      action: 'LOAN_APPLICATION_SUBMITTED',
      resourceType: 'LoanApplication',
      resourceId: record.id,
      details: { appNumber: record.appNumber, sector: record.sector, type: record.type },
      req,
    });

    return res.status(StatusCodes.CREATED).json({
      success: true,
      message: 'Application submitted and recorded securely',
      data: {
        application: {
          id: record.id,
          appNumber: record.appNumber,
          fullName: record.fullName,
          sector: record.sector,
          type: record.type,
          amount: record.amount,
          status: record.status,
          date: record.toJSON().date,
          createdAt: record.createdAt,
        },
      },
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/v1/applications (Protected: LOAN_OFFICER, ADMIN_IT, MD read-only)
 */
async function listApplications(req, res, next) {
  try {
    const dbApps = await LoanApplication.find().sort({ createdAt: -1 });
    let applications = dbApps.map((doc) => doc.toJSON());

    // Include any legacy applications saved in SiteSettings before collection migration
    if (applications.length === 0) {
      const settings = await SiteSettings.findOne({ key: 'global' }).lean();
      if (Array.isArray(settings?.applications) && settings.applications.length > 0) {
        applications = settings.applications;
      }
    }

    return res.status(StatusCodes.OK).json({
      success: true,
      data: { applications },
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PATCH / PUT /api/v1/applications/:id/status (Protected: LOAN_OFFICER, ADMIN_IT)
 */
async function updateApplicationStatus(req, res, next) {
  try {
    const { id } = req.params;
    const { status, reviewNotes } = req.body || {};

    if (!['pending', 'approved', 'rejected'].includes(status)) {
      throw new AppError('Status must be pending, approved, or rejected', StatusCodes.BAD_REQUEST, {
        code: 'INVALID_STATUS',
      });
    }

    const updated = await LoanApplication.findByIdAndUpdate(
      id,
      {
        $set: {
          status,
          ...(reviewNotes !== undefined ? { reviewNotes: String(reviewNotes).trim() } : {}),
          reviewedBy: req.user?.id || null,
          reviewedAt: new Date(),
        },
      },
      { returnDocument: 'after' }
    );

    if (!updated) {
      throw new AppError('Application not found', StatusCodes.NOT_FOUND, { code: 'NOT_FOUND' });
    }

    await logAudit({
      actor: req.user,
      action: status === 'approved' ? 'LOAN_APPLICATION_APPROVED' : status === 'rejected' ? 'LOAN_APPLICATION_REJECTED' : 'LOAN_APPLICATION_UPDATED',
      resourceType: 'LoanApplication',
      resourceId: updated.id,
      details: { appNumber: updated.appNumber, status },
      req,
    });

    return res.status(StatusCodes.OK).json({
      success: true,
      message: `Application status updated to ${status}`,
      data: { application: updated.toJSON() },
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * DELETE /api/v1/applications/:id (Protected: LOAN_OFFICER, ADMIN_IT)
 */
async function deleteApplication(req, res, next) {
  try {
    const { id } = req.params;
    const deleted = await LoanApplication.findByIdAndDelete(id);
    if (!deleted) {
      throw new AppError('Application not found', StatusCodes.NOT_FOUND, { code: 'NOT_FOUND' });
    }

    await logAudit({
      actor: req.user,
      action: 'LOAN_APPLICATION_DELETED',
      resourceType: 'LoanApplication',
      resourceId: id,
      details: { appNumber: deleted.appNumber },
      req,
    });

    return res.status(StatusCodes.OK).json({
      success: true,
      message: 'Application record deleted',
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  createApplication,
  listApplications,
  updateApplicationStatus,
  deleteApplication,
};
