'use strict';

const { StatusCodes } = require('http-status-codes');
const Career = require('../models/Career');
const AppError = require('../utils/appError');
const { logAudit } = require('../services/audit.service');
const { hasPermission, PERMISSIONS } = require('../config/roles');
const {
  isCareerDeadlineReached,
  getEffectiveCareerStatus,
  isCareerPubliclyVisible,
} = require('../utils/careerStatus');

const VALID_CAREER_STATUSES = ['open', 'closed', 'hidden', 'archived'];

async function listCareers(req, res, next) {
  try {
    const { department, isPublished, search, page = 1, limit = 50 } = req.query;
    const filter = {};

    const canViewUnpublished = Boolean(req.user && hasPermission(req.user.role, PERMISSIONS.CAREERS_READ));

    if (department) filter.department = department;
    if (isPublished !== undefined && !canViewUnpublished) {
      filter.isPublished = isPublished === 'true';
    } else if (!canViewUnpublished) {
      filter.isPublished = true;
    }

    if (search && String(search).trim()) {
      const regex = new RegExp(String(search).trim(), 'i');
      filter.$or = [{ title: regex }, { description: regex }, { department: regex }];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 50));
    const skip = (pageNum - 1) * limitNum;

    const allMatching = await Career.find(filter).sort({ createdAt: -1 });

    // Auto-archive any expired careers (except manually hidden) cleanly in MongoDB
    const expiredIds = [];
    const normalizedCareers = allMatching.map((career) => {
      const expired = isCareerDeadlineReached(career.deadline);
      if (expired && career.status !== 'archived' && career.status !== 'hidden') {
        expiredIds.push(career._id);
        career.status = 'archived';
      }
      const effectiveStatus = getEffectiveCareerStatus(career);
      const obj = career.toJSON();
      obj.status = effectiveStatus;
      obj.deadlineExpired = expired;
      return obj;
    });

    if (expiredIds.length > 0) {
      await Career.updateMany({ _id: { $in: expiredIds } }, { $set: { status: 'archived' } });
    }

    // Public visitors and non-HR roles do NOT see hidden or archived/expired job postings
    const visibleCareers = canViewUnpublished
      ? normalizedCareers
      : normalizedCareers.filter((c) => isCareerPubliclyVisible(c));

    const total = visibleCareers.length;
    const pagedCareers = visibleCareers.slice(skip, skip + limitNum);

    return res.status(StatusCodes.OK).json({
      success: true,
      data: {
        careers: pagedCareers,
        pagination: {
          total,
          page: pageNum,
          limit: limitNum,
          pages: Math.ceil(total / limitNum) || 1,
        },
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function getCareer(req, res, next) {
  try {
    const career = await Career.findById(req.params.id);
    if (!career) {
      throw new AppError('Career posting not found', StatusCodes.NOT_FOUND, {
        code: 'NOT_FOUND',
      });
    }
    const expired = isCareerDeadlineReached(career.deadline);
    if (expired && career.status !== 'archived' && career.status !== 'hidden') {
      career.status = 'archived';
      await career.save();
    }
    const obj = career.toJSON();
    obj.status = getEffectiveCareerStatus(career);
    obj.deadlineExpired = expired;

    const canViewUnpublished = Boolean(req.user && hasPermission(req.user.role, PERMISSIONS.CAREERS_READ));
    if (!canViewUnpublished && !isCareerPubliclyVisible(obj)) {
      throw new AppError('This vacancy is archived or no longer publicly visible.', StatusCodes.NOT_FOUND, {
        code: 'CAREER_UNAVAILABLE',
      });
    }
    return res.status(StatusCodes.OK).json({ success: true, data: { career: obj } });
  } catch (err) {
    return next(err);
  }
}

async function createCareer(req, res, next) {
  try {
    const {
      title,
      department,
      location,
      employmentType,
      description,
      requirements,
      deadline,
      status,
      isPublished,
      publishedAt,
      postedDate,
    } = req.body;

    const parsedDeadline = deadline ? new Date(deadline) : null;
    const deadlinePassed = isCareerDeadlineReached(parsedDeadline);
    const requestedStatus = VALID_CAREER_STATUSES.includes(status) ? status : 'open';
    const resolvedStatus =
      deadlinePassed && requestedStatus !== 'hidden' ? 'archived' : requestedStatus;
    const resolvedPublished = isPublished !== undefined ? Boolean(isPublished) : true;
    const resolvedPublishedAt = publishedAt || postedDate
      ? new Date(publishedAt || postedDate)
      : resolvedPublished
        ? new Date()
        : null;

    const career = await Career.create({
      title,
      department,
      location: location || 'On-site',
      employmentType: employmentType || 'Full-Time',
      description,
      requirements: Array.isArray(requirements) ? requirements : [],
      deadline: parsedDeadline,
      status: resolvedStatus,
      isPublished: resolvedPublished,
      publishedAt: resolvedPublishedAt,
      createdBy: req.user ? req.user.id : null,
    });

    await logAudit({
      actor: req.user,
      action: 'CAREER_CREATED',
      resourceType: 'Career',
      resourceId: career.id,
      details: { title: career.title, department: career.department, status: career.status },
      req,
    });

    return res.status(StatusCodes.CREATED).json({
      success: true,
      message: 'Career posting created successfully',
      data: { career },
    });
  } catch (err) {
    return next(err);
  }
}

async function updateCareer(req, res, next) {
  try {
    const career = await Career.findById(req.params.id);
    if (!career) {
      throw new AppError('Career posting not found', StatusCodes.NOT_FOUND, {
        code: 'NOT_FOUND',
      });
    }

    const {
      title,
      department,
      location,
      employmentType,
      description,
      requirements,
      deadline,
      status,
      isPublished,
      publishedAt,
      postedDate,
    } = req.body;

    if (title) career.title = title;
    if (department) career.department = department;
    if (location) career.location = location;
    if (employmentType) career.employmentType = employmentType;
    if (description) career.description = description;
    if (requirements !== undefined) career.requirements = requirements;
    if (deadline !== undefined) career.deadline = deadline ? new Date(deadline) : null;
    if (publishedAt !== undefined || postedDate !== undefined) {
      const nextPosted = publishedAt || postedDate;
      career.publishedAt = nextPosted ? new Date(nextPosted) : career.publishedAt;
    }
    if (isPublished !== undefined) {
      career.isPublished = Boolean(isPublished);
      if (career.isPublished && !career.publishedAt) career.publishedAt = new Date();
    }

    const deadlinePassed = isCareerDeadlineReached(career.deadline);
    if (status === 'hidden') {
      career.status = 'hidden';
    } else if (status === 'archived' || (deadlinePassed && status !== 'closed')) {
      career.status = 'archived';
    } else if (status === 'closed') {
      career.status = deadlinePassed ? 'archived' : 'closed';
    } else if (status === 'open') {
      career.status = deadlinePassed ? 'archived' : 'open';
    } else if (deadline !== undefined && !deadlinePassed && (career.status === 'closed' || career.status === 'archived')) {
      // Admin extended deadline to a valid future date without forcing closed/hidden
      career.status = 'open';
    }

    await career.save();

    await logAudit({
      actor: req.user,
      action: 'CAREER_UPDATED',
      resourceType: 'Career',
      resourceId: career.id,
      details: { title: career.title, status: career.status },
      req,
    });

    return res.status(StatusCodes.OK).json({
      success: true,
      message: 'Career posting updated successfully',
      data: { career },
    });
  } catch (err) {
    return next(err);
  }
}

async function publishCareer(req, res, next) {
  try {
    const career = await Career.findById(req.params.id);
    if (!career) {
      throw new AppError('Career posting not found', StatusCodes.NOT_FOUND, {
        code: 'NOT_FOUND',
      });
    }

    const isPublished = req.body.isPublished !== undefined ? Boolean(req.body.isPublished) : true;
    career.isPublished = isPublished;
    career.publishedAt = isPublished ? new Date() : null;
    await career.save();

    await logAudit({
      actor: req.user,
      action: isPublished ? 'CAREER_PUBLISHED' : 'CAREER_UNPUBLISHED',
      resourceType: 'Career',
      resourceId: career.id,
      req,
    });

    return res.status(StatusCodes.OK).json({
      success: true,
      message: `Career posting ${isPublished ? 'published' : 'unpublished'} successfully`,
      data: { career },
    });
  } catch (err) {
    return next(err);
  }
}

async function deleteCareer(req, res, next) {
  try {
    const career = await Career.findByIdAndDelete(req.params.id);
    if (!career) {
      throw new AppError('Career posting not found', StatusCodes.NOT_FOUND, {
        code: 'NOT_FOUND',
      });
    }

    await logAudit({
      actor: req.user,
      action: 'CAREER_DELETED',
      resourceType: 'Career',
      resourceId: req.params.id,
      req,
    });

    return res.status(StatusCodes.OK).json({
      success: true,
      message: 'Career posting deleted successfully',
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listCareers,
  getCareer,
  createCareer,
  updateCareer,
  publishCareer,
  deleteCareer,
};
