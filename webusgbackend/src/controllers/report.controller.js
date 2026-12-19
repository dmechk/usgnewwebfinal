'use strict';

const { StatusCodes } = require('http-status-codes');
const Gallery = require('../models/Gallery');
const News = require('../models/News');
const Career = require('../models/Career');
const Applicant = require('../models/Applicant');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');
const Inquiry = require('../models/Inquiry');
const SiteSettings = require('../models/SiteSettings');
const LoanApplication = require('../models/LoanApplication');

async function getOverviewReport(req, res, next) {
  try {
    const [
      totalUsers,
      activeUsers,
      totalGalleryItems,
      totalNews,
      totalCareers,
      totalApplicants,
      totalAuditLogs,
      totalInquiries,
      openInquiries,
      usersByRoleAgg,
      settingsDoc,
      dbApplications,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ isActive: true }),
      Gallery.countDocuments(),
      News.countDocuments(),
      Career.countDocuments(),
      Applicant.countDocuments(),
      AuditLog.countDocuments(),
      Inquiry.countDocuments(),
      Inquiry.countDocuments({ status: { $in: ['NEW', 'IN_PROGRESS', 'open', 'pending'] } }),
      User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
      SiteSettings.findOne({ key: 'global' }).lean(),
      LoanApplication.find().select('status').lean(),
    ]);

    const usersByRole = {};
    usersByRoleAgg.forEach((entry) => {
      if (entry._id) usersByRole[entry._id] = entry.count;
    });

    const products = Array.isArray(settingsDoc?.products) ? settingsDoc.products : [];
    const legacyApps = Array.isArray(settingsDoc?.applications) ? settingsDoc.applications : [];
    const applications = dbApplications.length > 0 ? dbApplications : legacyApps;
    const branches = Array.isArray(settingsDoc?.branches) ? settingsDoc.branches : [];
    const pendingLoans = applications.filter((a) => !a.status || a.status === 'Pending Review' || a.status === 'pending').length;

    return res.status(StatusCodes.OK).json({
      success: true,
      data: {
        metrics: {
          totalUsers,
          activeUsers,
          totalGalleryItems,
          totalNews,
          totalCareers,
          totalApplicants,
          totalAuditLogs,
          totalInquiries,
          openInquiries,
          totalProducts: products.length,
          totalLoanApplications: applications.length,
          pendingLoanApplications: pendingLoans,
          totalBranches: branches.length,
        },
        usersByRole,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function getGalleryNewsReport(req, res, next) {
  try {
    const [
      totalGallery,
      publishedGallery,
      totalNews,
      publishedNews,
      totalInquiries,
      resolvedInquiries,
      settingsDoc,
    ] = await Promise.all([
      Gallery.countDocuments(),
      Gallery.countDocuments({ isPublished: true }),
      News.countDocuments(),
      News.countDocuments({ isPublished: true }),
      Inquiry.countDocuments(),
      Inquiry.countDocuments({ status: { $in: ['RESOLVED', 'CLOSED', 'resolved'] } }),
      SiteSettings.findOne({ key: 'global' }).lean(),
    ]);

    const stories = Array.isArray(settingsDoc?.communityStories) ? settingsDoc.communityStories.length : 0;
    const videos = Array.isArray(settingsDoc?.homeVideos) ? settingsDoc.homeVideos.length : 0;
    const moments = Array.isArray(settingsDoc?.moments) ? settingsDoc.moments.length : 0;
    const advertsCount = Array.isArray(settingsDoc?.headerAdverts?.items)
      ? settingsDoc.headerAdverts.items.filter((i) => i && i.isVisible !== false).length
      : 0;

    return res.status(StatusCodes.OK).json({
      success: true,
      data: {
        gallery: {
          total: totalGallery,
          published: publishedGallery,
          draft: totalGallery - publishedGallery,
        },
        news: {
          total: totalNews,
          published: publishedNews,
          draft: totalNews - publishedNews,
        },
        media: {
          moments,
          stories,
          videos,
          activeAdverts: advertsCount,
          totalInquiries,
          resolvedInquiries,
        },
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function getRecruitmentReport(req, res, next) {
  try {
    const statuses = ['APPLIED', 'SCREENING', 'INTERVIEW', 'OFFER', 'REJECTED', 'HIRED'];
    const counts = await Promise.all(
      statuses.map((status) => Applicant.countDocuments({ status }))
    );

    const breakdown = {};
    statuses.forEach((status, i) => {
      breakdown[status] = counts[i];
    });

    const total = counts.reduce((sum, count) => sum + count, 0);

    return res.status(StatusCodes.OK).json({
      success: true,
      data: {
        totalApplicants: total,
        pipelineBreakdown: breakdown,
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function getCareersReport(req, res, next) {
  try {
    const [totalCareers, activeCareers] = await Promise.all([
      Career.countDocuments(),
      Career.countDocuments({ isPublished: true }),
    ]);

    const departmentStats = await Career.aggregate([
      { $group: { _id: '$department', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);

    return res.status(StatusCodes.OK).json({
      success: true,
      data: {
        totalCareers,
        activeCareers,
        draftCareers: totalCareers - activeCareers,
        departments: departmentStats.map((d) => ({
          department: d._id,
          count: d.count,
        })),
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function getLoansReport(req, res, next) {
  try {
    const [settingsDoc, dbApplications] = await Promise.all([
      SiteSettings.findOne({ key: 'global' }).lean(),
      LoanApplication.find().select('status type').lean(),
    ]);
    const products = Array.isArray(settingsDoc?.products) ? settingsDoc.products : [];
    const applications =
      dbApplications.length > 0
        ? dbApplications
        : Array.isArray(settingsDoc?.applications)
          ? settingsDoc.applications
          : [];

    const byStatus = {};
    applications.forEach((appItem) => {
      const s = String(appItem?.status || 'Pending Review');
      byStatus[s] = (byStatus[s] || 0) + 1;
    });

    const loanApplications = applications.filter((a) => String(a?.type || '').toLowerCase().includes('loan')).length;
    const accountApplications = applications.length - loanApplications;

    return res.status(StatusCodes.OK).json({
      success: true,
      data: {
        totalProducts: products.length,
        totalRequests: applications.length,
        loanRequests: loanApplications,
        kycAccountRequests: accountApplications,
        byStatus,
      },
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getOverviewReport,
  getGalleryNewsReport,
  getRecruitmentReport,
  getCareersReport,
  getLoansReport,
};
