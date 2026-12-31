const crypto = require('crypto');
const { StatusCodes } = require('http-status-codes');
const User = require('../models/User');
const AppError = require('../utils/appError');
const { normalizeEmail } = require('../utils/email');
const { toPublicUser } = require('../utils/userSerializer');
const authService = require('../services/auth.service');
const env = require('../config/env');
const { getPermissionsForRole, getDashboardForRole, ROLE_LIST, ROLE_PERMISSIONS, ROLES } = require('../config/roles');
const { logAudit } = require('../services/audit.service');
const { signAccessToken } = require('../utils/jwt');

async function signin(req, res, next) {
  try {
    if (env.isProduction) {
      throw new AppError(
        'Two-step email OTP verification is required to sign in.',
        StatusCodes.FORBIDDEN,
        { code: 'OTP_REQUIRED' }
      );
    }

    const data = await authService.signin({
      email: req.body.email,
      password: req.body.password,
    });

    const userWithRbac = {
      ...data.user,
      permissions: getPermissionsForRole(data.user.role),
      dashboardUrl: getDashboardForRole(data.user.role),
    };

    await logAudit({
      actor: data.user,
      action: 'AUTH_LOGIN_SUCCESS',
      resourceType: 'User',
      resourceId: data.user.id,
      req,
    });

    return res.status(StatusCodes.OK).json({
      success: true,
      message: 'Sign-in successful',
      data: {
        ...data,
        user: userWithRbac,
      },
    });
  } catch (err) {
    await logAudit({
      action: 'AUTH_LOGIN_FAILURE',
      resourceType: 'User',
      details: { email: req.body ? req.body.email : undefined, reason: err.message },
      outcome: 'FAILURE',
      req,
    });
    return next(err);
  }
}

async function register(req, res, next) {
  try {
    const { name, email, password, role } = req.body;
    const normalizedEmail = normalizeEmail(email);

    // ---- Validate supplied role (if any) ----
    let safeRole;
    if (role) {
      if (!ROLES.includes(role)) {
        throw new AppError(
          'Invalid role supplied',
          StatusCodes.BAD_REQUEST,
          { code: 'INVALID_ROLE' }
        );
      }
      safeRole = role;
    } else {
      // Default to a safe non-admin role
      safeRole = 'technician';
    }

    // ---- Create the user ----
    const user = await User.create({
      name,
      email: normalizedEmail,
      password,
      role: safeRole,
      isActive: true,
      passwordChangeRequired: false,
    });

    await logAudit({
      actor: req.user,
      action: 'USER_REGISTERED',
      resourceType: 'User',
      resourceId: user.id,
      details: { email: user.email, role: user.role },
      req,
    });

    return res.status(StatusCodes.CREATED).json({
      success: true,
      message: 'User created',
      data: { user: toPublicUser(user) },
    });
  } catch (err) {
    return next(err);
  }
}

async function me(req, res, next) {
  try {
    const user = req.authUser || (await User.findById(req.user.id));
    if (!user) {
      throw new AppError('Authentication required', StatusCodes.UNAUTHORIZED, {
        code: 'USER_NOT_FOUND',
      });
    }

    const publicUser = toPublicUser(user);
    const userWithRbac = {
      ...publicUser,
      permissions: getPermissionsForRole(publicUser.role),
      dashboardUrl: getDashboardForRole(publicUser.role),
    };

    return res.status(StatusCodes.OK).json({
      success: true,
      data: { user: userWithRbac },
    });
  } catch (err) {
    return next(err);
  }
}

async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user.id).select('+password');
    if (!user) {
      throw new AppError('User not found', StatusCodes.NOT_FOUND, {
        code: 'USER_NOT_FOUND',
      });
    }

    const matches = await user.comparePassword(currentPassword);
    if (!matches) {
      throw new AppError('Current password is incorrect', StatusCodes.BAD_REQUEST, {
        code: 'INVALID_PASSWORD',
      });
    }

    user.password = newPassword;
    user.passwordChangeRequired = false;
    await user.save();

    // Issue a fresh token so the client session remains valid after passwordChangedAt changes
    const newAccessToken = signAccessToken(user);

    await logAudit({
      actor: user,
      action: 'PASSWORD_CHANGED',
      resourceType: 'User',
      resourceId: user.id,
      req,
    });

    const publicUser = toPublicUser(user);
    const userWithRbac = {
      ...publicUser,
      permissions: getPermissionsForRole(publicUser.role),
      dashboardUrl: getDashboardForRole(publicUser.role),
    };

    return res.status(StatusCodes.OK).json({
      success: true,
      message: 'Password changed successfully',
      accessToken: newAccessToken,
      tokenType: 'Bearer',
      data: { user: userWithRbac },
    });
  } catch (err) {
    return next(err);
  }
}

async function activateAccount(req, res, next) {
  try {
    const { token, email, newPassword } = req.body;

    if (!token || !email || !newPassword) {
      throw new AppError('token, email and newPassword are required', StatusCodes.BAD_REQUEST, {
        code: 'MISSING_FIELDS',
      });
    }
    if (typeof newPassword !== 'string' || newPassword.trim().length < 8) {
      throw new AppError('New password must be at least 8 characters', StatusCodes.BAD_REQUEST, {
        code: 'WEAK_PASSWORD',
      });
    }

    const normalizedEmail = normalizeEmail(email);
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

    const user = await User.findOne({
      email: normalizedEmail,
      activationTokenHash: tokenHash,
      activationExpiresAt: { $gt: new Date() },
    }).select('+activationTokenHash');

    if (!user) {
      throw new AppError('Invalid or expired activation link. Please ask your administrator to resend the invitation.', StatusCodes.BAD_REQUEST, {
        code: 'INVALID_ACTIVATION_TOKEN',
      });
    }

    user.password = newPassword.trim();
    user.passwordChangeRequired = false;
    user.isActivated = true;
    user.activationTokenHash = null;
    user.activationExpiresAt = null;
    await user.save();

    const accessToken = signAccessToken(user);

    await logAudit({
      actor: user,
      action: 'ACCOUNT_ACTIVATED',
      resourceType: 'User',
      resourceId: user.id,
      req,
    });

    const publicUser = toPublicUser(user);
    const userWithRbac = {
      ...publicUser,
      permissions: getPermissionsForRole(publicUser.role),
      dashboardUrl: getDashboardForRole(publicUser.role),
    };

    return res.status(StatusCodes.OK).json({
      success: true,
      message: 'Account activated successfully. Welcome to Ubumwe SACCO.',
      accessToken,
      tokenType: 'Bearer',
      data: { user: userWithRbac },
    });
  } catch (err) {
    return next(err);
  }
}

async function updateProfile(req, res, next) {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      throw new AppError('User not found', StatusCodes.NOT_FOUND, {
        code: 'USER_NOT_FOUND',
      });
    }

    const { name, phone, profilePhoto } = req.body;
    const updatedFields = [];

    if (typeof name === 'string') {
      const trimmed = name.trim();
      if (!trimmed || trimmed.length > 120) {
        throw new AppError('Name must be between 1 and 120 characters', StatusCodes.BAD_REQUEST, {
          code: 'INVALID_NAME',
        });
      }
      user.name = trimmed;
      updatedFields.push('name');
    }

    if (typeof phone === 'string') {
      const trimmedPhone = phone.trim();
      if (trimmedPhone.length > 30) {
        throw new AppError('Phone must be at most 30 characters', StatusCodes.BAD_REQUEST, {
          code: 'INVALID_PHONE',
        });
      }
      user.phone = trimmedPhone;
      updatedFields.push('phone');
    }

    if (typeof profilePhoto === 'string') {
      const trimmedPhoto = profilePhoto.trim();
      const isValidPhoto =
        trimmedPhoto === '' ||
        trimmedPhoto.startsWith('/uploads/') ||
        trimmedPhoto.startsWith('https://') ||
        trimmedPhoto.startsWith('http://') ||
        trimmedPhoto.startsWith('data:image/');
      if (!isValidPhoto || trimmedPhoto.length > 500000) {
        throw new AppError('Invalid profile photo format or size exceeds limit', StatusCodes.BAD_REQUEST, {
          code: 'INVALID_PROFILE_PHOTO',
        });
      }
      user.profilePhoto = trimmedPhoto;
      updatedFields.push('profilePhoto');
    }

    await user.save();

    await logAudit({
      actor: user,
      action: 'PROFILE_UPDATED',
      resourceType: 'User',
      resourceId: user.id,
      metadata: { updatedFields },
      req,
    });

    const publicUser = toPublicUser(user);
    const userWithRbac = {
      ...publicUser,
      permissions: getPermissionsForRole(publicUser.role),
      dashboardUrl: getDashboardForRole(publicUser.role),
    };

    return res.status(StatusCodes.OK).json({
      success: true,
      message: 'Profile updated successfully',
      data: { user: userWithRbac },
    });
  } catch (err) {
    return next(err);
  }
}

async function uploadProfilePhoto(req, res, next) {
  try {
    if (!req.file) {
      throw new AppError('No profile image file provided', StatusCodes.BAD_REQUEST, {
        code: 'MISSING_FILE',
      });
    }

    const user = await User.findById(req.user.id);
    if (!user) {
      throw new AppError('User not found', StatusCodes.NOT_FOUND, {
        code: 'USER_NOT_FOUND',
      });
    }

    const fileUrl = `/uploads/avatars/${req.file.filename}`;
    user.profilePhoto = fileUrl;
    await user.save();

    await logAudit({
      actor: user,
      action: 'PROFILE_PHOTO_UPDATED',
      resourceType: 'User',
      resourceId: user.id,
      metadata: { fileUrl },
      req,
    });

    const publicUser = toPublicUser(user);
    const userWithRbac = {
      ...publicUser,
      permissions: getPermissionsForRole(publicUser.role),
      dashboardUrl: getDashboardForRole(publicUser.role),
    };

    return res.status(StatusCodes.OK).json({
      success: true,
      message: 'Profile photo updated successfully',
      data: {
        fileUrl,
        user: userWithRbac,
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function getRolesAndPermissions(req, res) {
  return res.status(StatusCodes.OK).json({
    success: true,
    data: {
      roles: ROLE_LIST,
      matrix: ROLE_PERMISSIONS,
    },
  });
}

async function requestLoginOtp(req, res, next) {
  try {
    const data = await authService.requestLoginOtp({
      email: req.body.email,
      password: req.body.password,
    });

    await logAudit({
      action: 'AUTH_OTP_REQUESTED',
      resourceType: 'User',
      details: { email: data.email },
      req,
    });

    return res.status(StatusCodes.OK).json({
      success: true,
      message: `A 6-digit verification code has been sent to ${data.maskedEmail}.`,
      data,
    });
  } catch (err) {
    await logAudit({
      action: 'AUTH_OTP_REQUEST_FAILURE',
      resourceType: 'User',
      details: { email: req.body ? req.body.email : undefined, reason: err.message },
      outcome: 'FAILURE',
      req,
    });
    return next(err);
  }
}

async function verifyLoginOtp(req, res, next) {
  try {
    const data = await authService.verifyLoginOtp({
      email: req.body.email,
      otp: req.body.otp,
    });

    const userWithRbac = {
      ...data.user,
      permissions: getPermissionsForRole(data.user.role),
      dashboardUrl: getDashboardForRole(data.user.role),
    };

    await logAudit({
      actor: data.user,
      action: 'AUTH_LOGIN_SUCCESS',
      resourceType: 'User',
      resourceId: data.user.id,
      details: { method: 'EMAIL_OTP' },
      req,
    });

    return res.status(StatusCodes.OK).json({
      success: true,
      message: 'Sign-in successful',
      data: {
        ...data,
        user: userWithRbac,
      },
    });
  } catch (err) {
    await logAudit({
      action: 'AUTH_OTP_VERIFY_FAILURE',
      resourceType: 'User',
      details: { email: req.body ? req.body.email : undefined, reason: err.message },
      outcome: 'FAILURE',
      req,
    });
    return next(err);
  }
}

module.exports = {
  signin,
  login: signin,
  requestLoginOtp,
  verifyLoginOtp,
  register,
  me,
  changePassword,
  activateAccount,
  updateProfile,
  uploadProfilePhoto,
  getRolesAndPermissions,
};


