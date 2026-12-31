'use strict';

const express = require('express');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const AppError = require('../utils/appError');
const { StatusCodes } = require('http-status-codes');
const { uploadLimiter } = require('../middleware/rateLimiter');
const authenticate = require('../middleware/auth');
const { optionalAuthenticate } = require('../middleware/auth');
const { blockReadOnlyRoles } = require('../middleware/permission');

const router = express.Router();

const uploadsDir = path.join(__dirname, '../../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const cleanOriginal = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${unique}-${cleanOriginal}`);
  },
});

const ALLOWED_DOCUMENT_MIMES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
]);

const ALLOWED_DOCUMENT_EXTS = new Set([
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
  '.gif',
  '.pdf',
  '.doc',
  '.docx',
  '.txt',
]);

const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname || '').toLowerCase();
  if (ALLOWED_DOCUMENT_MIMES.has(file.mimetype) && ALLOWED_DOCUMENT_EXTS.has(ext)) {
    cb(null, true);
  } else {
    cb(new AppError('Unsupported file type. Please upload a JPG, PNG, WEBP, GIF image, PDF, TXT, or Word document.', StatusCodes.BAD_REQUEST));
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 15 * 1024 * 1024, // 15MB limit
  },
});

/**
 * POST /api/upload
 * Upload a single file.
 * Open to public (needed for job applicant CV submission) but rate-limited per IP.
 * NOTE: For production, migrate to cloud storage (Cloudinary/S3) to avoid
 * ephemeral disk loss on Render redeployments.
 */
router.post('/', uploadLimiter, optionalAuthenticate, blockReadOnlyRoles, upload.single('file'), (req, res, next) => {
  try {
    if (!req.file) {
      throw new AppError('No file provided', StatusCodes.BAD_REQUEST);
    }

    const fileUrl = `/uploads/${req.file.filename}`;
    return res.status(StatusCodes.CREATED).json({
      success: true,
      message: 'File uploaded successfully',
      data: {
        fileUrl,
        filename: req.file.filename,
        originalName: req.file.originalname,
        size: req.file.size,
        mimetype: req.file.mimetype,
      },
    });
  } catch (err) {
    return next(err);
  }
});

// Upload multiple files
router.post('/multiple', uploadLimiter, optionalAuthenticate, blockReadOnlyRoles, upload.array('files', 5), (req, res, next) => {
  try {
    if (!req.files || req.files.length === 0) {
      throw new AppError('No files provided', StatusCodes.BAD_REQUEST);
    }

    const files = req.files.map((f) => ({
      fileUrl: `/uploads/${f.filename}`,
      filename: f.filename,
      originalName: f.originalname,
      size: f.size,
      mimetype: f.mimetype,
    }));

    return res.status(StatusCodes.CREATED).json({
      success: true,
      message: `${files.length} files uploaded successfully`,
      data: { files },
    });
  } catch (err) {
    return next(err);
  }
});

// Dedicated video upload endpoint (authenticated staff only, strict MIME/ext allowlist, 250MB limit)
const ALLOWED_VIDEO_MIMES = new Set([
  'video/mp4',
  'video/webm',
  'video/quicktime',
  'video/x-msvideo',
  'video/x-matroska',
]);

const ALLOWED_VIDEO_EXTS = new Set(['.mp4', '.webm', '.mov', '.avi', '.mkv']);

const videoFileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname || '').toLowerCase();
  if (ALLOWED_VIDEO_MIMES.has(file.mimetype) && ALLOWED_VIDEO_EXTS.has(ext)) {
    cb(null, true);
  } else {
    cb(new AppError('Unsupported video type. Please upload an MP4, WEBM, MOV, AVI, or MKV video.', StatusCodes.BAD_REQUEST));
  }
};

const videoUpload = multer({
  storage,
  fileFilter: videoFileFilter,
  limits: {
    fileSize: 250 * 1024 * 1024, // 250MB limit for videos
  },
});

router.post('/video', uploadLimiter, authenticate, blockReadOnlyRoles, videoUpload.single('file'), (req, res, next) => {
  try {
    if (!req.file) {
      throw new AppError('No video file provided', StatusCodes.BAD_REQUEST);
    }

    const fileUrl = `/uploads/${req.file.filename}`;
    return res.status(StatusCodes.CREATED).json({
      success: true,
      message: 'Video uploaded successfully',
      data: {
        fileUrl,
        filename: req.file.filename,
        originalName: req.file.originalname,
        size: req.file.size,
        mimetype: req.file.mimetype,
      },
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
