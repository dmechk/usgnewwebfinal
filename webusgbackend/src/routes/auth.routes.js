const express = require('express');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const { StatusCodes } = require('http-status-codes');
const authenticate = require('../middleware/auth');
const { requireRole } = require('../middleware/auth');
const validate = require('../middleware/validate');
const AppError = require('../utils/appError');
const { authSigninLimiter } = require('../middleware/rateLimiter');
const {
  signin,
  requestLoginOtp,
  verifyLoginOtp,
  register,
  me,
  changePassword,
  getRolesAndPermissions,
  activateAccount,
  updateProfile,
  uploadProfilePhoto,
} = require('../controllers/auth.controller');
const {
  signinValidation,
  verifyOtpValidation,
  registerValidation,
  changePasswordValidation,
} = require('../validation/auth.validation');

const avatarsDir = path.join(__dirname, '../../uploads/avatars');
if (!fs.existsSync(avatarsDir)) {
  fs.mkdirSync(avatarsDir, { recursive: true });
}

const avatarStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, avatarsDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase() || '.png';
    const safeExt = ['.jpg', '.jpeg', '.png', '.webp', '.gif'].includes(ext) ? ext : '.png';
    const userId = req.user && req.user.id ? req.user.id : 'user';
    cb(null, `avatar-${userId}-${Date.now()}-${Math.round(Math.random() * 1e6)}${safeExt}`);
  },
});

const avatarFileFilter = (req, file, cb) => {
  const allowedMimes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
  if (allowedMimes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new AppError('Profile photo must be a JPG, PNG, WEBP, or GIF image.', StatusCodes.BAD_REQUEST));
  }
};

const avatarUpload = multer({
  storage: avatarStorage,
  fileFilter: avatarFileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
});

const router = express.Router();

router.get('/roles', getRolesAndPermissions);
router.post('/signin', authSigninLimiter, signinValidation, validate, signin);
router.post('/login', authSigninLimiter, signinValidation, validate, signin);
router.post('/otp/request', authSigninLimiter, signinValidation, validate, requestLoginOtp);
router.post('/otp/verify', authSigninLimiter, verifyOtpValidation, validate, verifyLoginOtp);

router.get('/me', authenticate, me);
router.put('/profile', authenticate, updateProfile);
router.post('/profile-photo', authenticate, avatarUpload.single('file'), uploadProfilePhoto);
router.post('/change-password', authenticate, changePasswordValidation, validate, changePassword);
router.post('/activate', activateAccount);

router.get('/admin', authenticate, requireRole('admin', 'ADMIN_IT', 'ADMIN', 'ADMIN_HR', 'DAF', 'MD', 'LOAN_OFFICER'), (req, res) => {
  res.json({
    success: true,
    message: 'Admin access granted',
    data: { id: req.user.id, role: req.user.role },
  });
});

router.post(
  '/register',
  authenticate,
  requireRole('admin', 'ADMIN_IT'),
  registerValidation,
  validate,
  register
);

module.exports = router;

