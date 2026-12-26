const crypto = require('node:crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const { recordActivity } = require('./activityService');
const { sendWelcomeEmail, sendPasswordResetEmail } = require('./emailService');

function signToken(user) {
  if (!env.jwtSecret) {
    throw new AppError(500, 'CONFIG_ERROR', 'JWT_SECRET is not configured in backend/.env');
  }
  return jwt.sign({ sub: String(user._id), role: user.role }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
}

async function registerUser({ name, email, password, phone }, ipAddress) {
  const normalizedEmail = email.toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail }).lean();
  if (existing) {
    throw new AppError(409, 'DUPLICATE_RECORD', 'An account with this email already exists');
  }

  const passwordHash = await bcrypt.hash(password, env.bcryptSaltRounds);

  // Public registration ALWAYS assigns role: 'staff' and requires Admin approval
  const user = await User.create({
    name,
    email: normalizedEmail,
    passwordHash,
    role: 'staff',
    phone: phone || null,
    isActive: false,
    approvalStatus: 'pending',
  });

  const emailResult = await sendWelcomeEmail(user);

  await recordActivity({
    actor: user,
    action: 'AUTH_REGISTER_PENDING',
    entityType: 'auth',
    entityId: user._id,
    description: `New staff account requested approval (${user.email})`,
    ipAddress,
  });

  return { user: user.toJSON(), pendingApproval: true, emailSent: emailResult.sent };
}

async function loginUser({ email, password }, ipAddress) {
  const normalizedEmail = email.toLowerCase();
  const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');

  if (!user) {
    await recordActivity({
      actorEmail: normalizedEmail,
      action: 'AUTH_LOGIN_FAILED',
      entityType: 'auth',
      description: `Failed login attempt for unknown email`,
      ipAddress,
    });
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  }

  // Verify password BEFORE revealing account approval/activation status (prevents enumeration)
  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    await recordActivity({
      actor: user,
      action: 'AUTH_LOGIN_FAILED',
      entityType: 'auth',
      entityId: user._id,
      description: `Failed login attempt (invalid password)`,
      ipAddress,
    });
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  }

  if (user.approvalStatus === 'pending') {
    throw new AppError(
      403,
      'ACCOUNT_PENDING',
      'Your account is pending administrator approval. Please wait until an Admin activates it.'
    );
  }
  if (user.approvalStatus === 'rejected') {
    throw new AppError(
      403,
      'ACCOUNT_REJECTED',
      'Your account request was declined. Contact your administrator if this is a mistake.'
    );
  }
  if (!user.isActive) {
    throw new AppError(403, 'ACCOUNT_DISABLED', 'Your account has been deactivated');
  }

  user.lastLoginAt = new Date();
  await user.save();

  const token = signToken(user);

  await recordActivity({
    actor: user,
    action: 'AUTH_LOGIN',
    entityType: 'auth',
    entityId: user._id,
    description: `User logged in`,
    ipAddress,
  });

  return { user: user.toJSON(), token };
}

async function updateOwnProfile(user, { name, phone }) {
  const updates = {};
  if (name !== undefined) updates.name = name;
  if (phone !== undefined) updates.phone = phone || null;

  const updated = await User.findByIdAndUpdate(user._id, updates, {
    returnDocument: 'after',
    runValidators: true,
  });
  return updated.toJSON();
}

async function changeOwnPassword(user, { currentPassword, newPassword }, ipAddress) {
  const fullUser = await User.findById(user._id).select('+passwordHash');
  const isMatch = await bcrypt.compare(currentPassword, fullUser.passwordHash);
  if (!isMatch) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Current password is incorrect');
  }
  fullUser.passwordHash = await bcrypt.hash(newPassword, env.bcryptSaltRounds);
  fullUser.mustChangePassword = false;
  await fullUser.save();

  await recordActivity({
    actor: user,
    action: 'AUTH_PASSWORD_CHANGED',
    entityType: 'auth',
    entityId: user._id,
    description: 'User changed own password',
    ipAddress,
  });
}

function hashResetToken(rawToken) {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

async function requestPasswordReset({ email }, ipAddress) {
  const normalizedEmail = email.toLowerCase();
  const smtpConfigured = Boolean(env.smtp.host && env.smtp.user && env.smtp.pass);
  const user = await User.findOne({
    email: normalizedEmail,
    approvalStatus: 'approved',
    isActive: true,
  });

  // Always return generic result (prevents email enumeration)
  if (!user) {
    return { emailSent: false, smtpConfigured };
  }

  const rawToken = crypto.randomBytes(32).toString('hex');
  user.resetPasswordTokenHash = hashResetToken(rawToken);
  user.resetPasswordExpiresAt = new Date(Date.now() + 15 * 60 * 1000);
  await user.save();

  const baseClientUrl = env.clientUrl.split(',')[0].trim().replace(/\/$/, '');
  const resetLink = `${baseClientUrl}/reset-password?token=${rawToken}`;
  const mailResult = await sendPasswordResetEmail(user, resetLink);

  await recordActivity({
    actor: user,
    action: 'AUTH_PASSWORD_RESET_REQUESTED',
    entityType: 'auth',
    entityId: user._id,
    description: `Password reset link requested (${mailResult.sent ? 'email sent' : 'SMTP unavailable'})`,
    ipAddress,
  });

  return { emailSent: mailResult.sent, smtpConfigured };
}

async function resetPasswordWithToken({ token, newPassword }, ipAddress) {
  const tokenHash = hashResetToken(token);
  const user = await User.findOne({
    resetPasswordTokenHash: tokenHash,
    resetPasswordExpiresAt: { $gt: new Date() },
  }).select('+resetPasswordTokenHash +resetPasswordExpiresAt');

  if (!user) {
    throw new AppError(400, 'INVALID_TOKEN', 'Reset link is invalid or has expired. Please request a new one.');
  }

  user.passwordHash = await bcrypt.hash(newPassword, env.bcryptSaltRounds);
  user.resetPasswordTokenHash = null;
  user.resetPasswordExpiresAt = null;
  user.mustChangePassword = false;
  await user.save();

  await recordActivity({
    actor: user,
    action: 'AUTH_PASSWORD_RESET_COMPLETED',
    entityType: 'auth',
    entityId: user._id,
    description: 'Password reset completed via email link',
    ipAddress,
  });
}

module.exports = {
  registerUser,
  loginUser,
  updateOwnProfile,
  changeOwnPassword,
  requestPasswordReset,
  resetPasswordWithToken,
};
