const bcrypt = require('bcryptjs');
const env = require('../config/env');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const escapeRegex = require('../utils/escapeRegex');
const { assertValidObjectId } = require('../utils/objectId');
const { recordActivity } = require('./activityService');

async function listUsers(requester, query) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
  const filter = {};

  if (requester.role === 'manager') {
    filter.managerId = requester._id;
    filter.role = 'staff';
  } else {
    if (query.role && ['admin', 'manager', 'staff'].includes(query.role)) {
      filter.role = query.role;
    }
  }

  if (query.isActive === 'true') filter.isActive = true;
  if (query.isActive === 'false') filter.isActive = false;
  if (query.approvalStatus && ['pending', 'approved', 'rejected'].includes(query.approvalStatus)) {
    filter.approvalStatus = query.approvalStatus;
  }

  if (query.search) {
    const rx = new RegExp(escapeRegex(query.search), 'i');
    filter.$or = [{ name: rx }, { email: rx }];
  }

  const [items, totalItems, pendingCount] = await Promise.all([
    User.find(filter)
      .select('name email role phone managerId isActive approvalStatus lastLoginAt createdAt updatedAt')
      .populate('managerId', 'name email')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    User.countDocuments(filter),
    User.countDocuments({ approvalStatus: 'pending' }),
  ]);

  return {
    items,
    pendingCount,
    pagination: {
      page,
      limit,
      totalItems,
      totalPages: Math.max(1, Math.ceil(totalItems / limit)),
      hasNextPage: page * limit < totalItems,
      hasPrevPage: page > 1,
    },
  };
}

async function updateUserRole(admin, targetId, { role, managerId }, ipAddress) {
  assertValidObjectId(targetId, 'user ID');
  const target = await User.findById(targetId);
  if (!target) {
    throw new AppError(404, 'NOT_FOUND', 'User not found');
  }

  // Prevent demoting the last active admin
  if (target.role === 'admin' && role !== 'admin') {
    const activeAdmins = await User.countDocuments({ role: 'admin', isActive: true });
    if (activeAdmins <= 1) {
      throw new AppError(400, 'LAST_ADMIN', 'Cannot demote the last active administrator');
    }
  }

  const prevRole = target.role;
  target.role = role;
  if (managerId !== undefined) {
    target.managerId = managerId || null;
  }
  await target.save();

  await recordActivity({
    actor: admin,
    action: 'USER_ROLE_UPDATED',
    entityType: 'user',
    entityId: target._id,
    description: `Changed ${target.email} role from ${prevRole} to ${role}`,
    metadata: { prevRole, newRole: role },
    ipAddress,
  });

  return target.toJSON();
}

async function updateUserStatus(admin, targetId, { isActive, approvalStatus }, ipAddress) {
  assertValidObjectId(targetId, 'user ID');
  if (String(admin._id) === String(targetId) && !isActive) {
    throw new AppError(400, 'SELF_DEACTIVATE', 'You cannot deactivate your own account');
  }

  const target = await User.findById(targetId);
  if (!target) {
    throw new AppError(404, 'NOT_FOUND', 'User not found');
  }

  const wasPending = target.approvalStatus === 'pending';
  target.isActive = isActive;
  if (approvalStatus) {
    target.approvalStatus = approvalStatus;
  } else if (isActive) {
    target.approvalStatus = 'approved';
  }
  await target.save();

  const action =
    wasPending && isActive
      ? 'USER_APPROVED'
      : approvalStatus === 'rejected'
        ? 'USER_REJECTED'
        : 'USER_STATUS_UPDATED';

  await recordActivity({
    actor: admin,
    action,
    entityType: 'user',
    entityId: target._id,
    description: `${action === 'USER_APPROVED' ? 'Approved' : action === 'USER_REJECTED' ? 'Rejected' : isActive ? 'Activated' : 'Deactivated'} user ${target.email}`,
    metadata: { isActive, approvalStatus: target.approvalStatus },
    ipAddress,
  });

  return target.toJSON();
}

async function adminResetPassword(admin, targetId, { newPassword }, ipAddress) {
  assertValidObjectId(targetId, 'user ID');
  const target = await User.findById(targetId);
  if (!target) {
    throw new AppError(404, 'NOT_FOUND', 'User not found');
  }

  target.passwordHash = await bcrypt.hash(newPassword, env.bcryptSaltRounds);
  target.resetPasswordTokenHash = null;
  target.resetPasswordExpiresAt = null;
  // Flag user to change this temporary password after next sign-in
  target.mustChangePassword = String(admin._id) !== String(targetId);
  await target.save();

  await recordActivity({
    actor: admin,
    action: 'USER_PASSWORD_RESET_BY_ADMIN',
    entityType: 'user',
    entityId: target._id,
    description: `Admin reset password for ${target.email}`,
    ipAddress,
  });

  return target.toJSON();
}

module.exports = { listUsers, updateUserRole, updateUserStatus, adminResetPassword };
