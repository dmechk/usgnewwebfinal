const crypto = require('crypto');
const { StatusCodes } = require('http-status-codes');
const User = require('../models/User');
const AppError = require('../utils/appError');
const { normalizeEmail } = require('../utils/email');
const { signAccessToken } = require('../utils/jwt');
const { toPublicUser } = require('../utils/userSerializer');
const env = require('../config/env');
const emailService = require('./email.service');

const GENERIC_AUTH_FAILURE = 'Invalid email or password';
const OTP_EXPIRY_MINUTES = 10;
const OTP_MAX_ATTEMPTS = 5;

function assertCredentialShape(email, password) {
  if (typeof email !== 'string' || typeof password !== 'string') {
    throw new AppError(GENERIC_AUTH_FAILURE, StatusCodes.UNAUTHORIZED, {
      code: 'INVALID_CREDENTIALS',
    });
  }
}

function hashOtp(otp) {
  return crypto.createHash('sha256').update(String(otp).trim()).digest('hex');
}

function maskEmailAddress(email) {
  const [local, domain] = String(email || '').split('@');
  if (!local || !domain) return email;
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}${'*'.repeat(Math.max(2, local.length - visible.length))}@${domain}`;
}

async function verifyUserCredentials({ email, password }) {
  assertCredentialShape(email, password);

  const normalizedEmail = normalizeEmail(email);
  const user = await User.findOne({ email: normalizedEmail }).select(
    '+password name email role phone department profilePhoto isActive passwordChangeRequired lastLoginAt passwordChangedAt createdAt updatedAt'
  );

  if (!user) {
    throw new AppError(GENERIC_AUTH_FAILURE, StatusCodes.UNAUTHORIZED, {
      code: 'INVALID_CREDENTIALS',
    });
  }

  const passwordMatches = await user.comparePassword(password);
  if (!passwordMatches) {
    throw new AppError(GENERIC_AUTH_FAILURE, StatusCodes.UNAUTHORIZED, {
      code: 'INVALID_CREDENTIALS',
    });
  }

  if (!user.isActive) {
    throw new AppError('Account is disabled', StatusCodes.FORBIDDEN, {
      code: 'ACCOUNT_DISABLED',
    });
  }

  return user;
}

async function signin({ email, password }) {
  const user = await verifyUserCredentials({ email, password });

  const lastLoginAt = new Date();
  await User.updateOne({ _id: user._id }, { $set: { lastLoginAt } });
  user.lastLoginAt = lastLoginAt;

  const accessToken = signAccessToken(user);

  return {
    user: toPublicUser(user),
    accessToken,
    tokenType: 'Bearer',
    expiresIn: env.JWT_EXPIRES_IN_SECONDS,
  };
}

async function requestLoginOtp({ email, password }) {
  const user = await verifyUserCredentials({ email, password });

  const otp = crypto.randomInt(100000, 1000000).toString();
  const loginOtpHash = hashOtp(otp);
  const loginOtpExpiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);

  await User.updateOne(
    { _id: user._id },
    {
      $set: {
        loginOtpHash,
        loginOtpExpiresAt,
        loginOtpAttempts: 0,
      },
    }
  );

  const mailResult = await emailService.sendLoginOtpEmail({
    to: user.email,
    name: user.name,
    otp,
    expiresInMinutes: OTP_EXPIRY_MINUTES,
  });

  if (!mailResult.success) {
    await User.updateOne(
      { _id: user._id },
      { $set: { loginOtpHash: null, loginOtpExpiresAt: null, loginOtpAttempts: 0 } }
    );
    throw new AppError(
      'Unable to send verification code email. Please verify SMTP email authentication settings.',
      StatusCodes.SERVICE_UNAVAILABLE,
      { code: 'OTP_EMAIL_FAILED', details: mailResult.error }
    );
  }

  return {
    otpRequired: true,
    email: user.email,
    maskedEmail: maskEmailAddress(user.email),
    expiresInSeconds: OTP_EXPIRY_MINUTES * 60,
  };
}

async function verifyLoginOtp({ email, otp }) {
  if (typeof email !== 'string' || typeof otp !== 'string') {
    throw new AppError('Email and 6-digit verification code are required.', StatusCodes.BAD_REQUEST, {
      code: 'INVALID_OTP_PAYLOAD',
    });
  }

  const normalizedEmail = normalizeEmail(email);
  const cleanOtp = otp.replace(/\s+/g, '').trim();
  if (!/^\d{6}$/.test(cleanOtp)) {
    throw new AppError('Verification code must be 6 digits.', StatusCodes.BAD_REQUEST, {
      code: 'INVALID_OTP_FORMAT',
    });
  }

  const user = await User.findOne({ email: normalizedEmail }).select(
    '+loginOtpHash +loginOtpExpiresAt +loginOtpAttempts name email role phone department profilePhoto isActive passwordChangeRequired lastLoginAt passwordChangedAt createdAt updatedAt'
  );

  if (!user) {
    throw new AppError('Invalid or expired verification code.', StatusCodes.UNAUTHORIZED, {
      code: 'INVALID_OTP',
    });
  }

  if (!user.isActive) {
    throw new AppError('Account is disabled', StatusCodes.FORBIDDEN, {
      code: 'ACCOUNT_DISABLED',
    });
  }

  if (!user.loginOtpHash || !user.loginOtpExpiresAt || user.loginOtpExpiresAt.getTime() < Date.now()) {
    await User.updateOne(
      { _id: user._id },
      { $set: { loginOtpHash: null, loginOtpExpiresAt: null, loginOtpAttempts: 0 } }
    );
    throw new AppError('Verification code has expired. Please sign in again to request a new code.', StatusCodes.UNAUTHORIZED, {
      code: 'OTP_EXPIRED',
    });
  }

  const candidateHash = Buffer.from(hashOtp(cleanOtp), 'hex');
  const storedHash = Buffer.from(user.loginOtpHash, 'hex');
  const otpMatches =
    candidateHash.length === storedHash.length && crypto.timingSafeEqual(candidateHash, storedHash);

  if (!otpMatches) {
    const nextAttempts = (user.loginOtpAttempts || 0) + 1;
    if (nextAttempts >= OTP_MAX_ATTEMPTS) {
      await User.updateOne(
        { _id: user._id },
        { $set: { loginOtpHash: null, loginOtpExpiresAt: null, loginOtpAttempts: 0 } }
      );
      throw new AppError('Too many incorrect verification attempts. Please sign in again to request a new code.', StatusCodes.UNAUTHORIZED, {
        code: 'OTP_LOCKED',
      });
    }

    await User.updateOne({ _id: user._id }, { $set: { loginOtpAttempts: nextAttempts } });
    throw new AppError('Invalid verification code. Please check your email and try again.', StatusCodes.UNAUTHORIZED, {
      code: 'INVALID_OTP',
    });
  }

  const lastLoginAt = new Date();
  await User.updateOne(
    { _id: user._id },
    {
      $set: {
        lastLoginAt,
        loginOtpHash: null,
        loginOtpExpiresAt: null,
        loginOtpAttempts: 0,
      },
    }
  );
  user.lastLoginAt = lastLoginAt;

  const accessToken = signAccessToken(user);

  return {
    user: toPublicUser(user),
    accessToken,
    tokenType: 'Bearer',
    expiresIn: env.JWT_EXPIRES_IN_SECONDS,
  };
}

async function getAuthenticatedUser(userId) {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError('Authentication required', StatusCodes.UNAUTHORIZED, {
      code: 'USER_NOT_FOUND',
    });
  }
  return user;
}

module.exports = {
  signin,
  requestLoginOtp,
  verifyLoginOtp,
  getAuthenticatedUser,
  GENERIC_AUTH_FAILURE,
};
