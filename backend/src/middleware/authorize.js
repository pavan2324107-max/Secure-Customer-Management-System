const User = require('../models/User');
const AppError = require('../utils/AppError');

function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError(401, 'UNAUTHORIZED', 'Authentication required'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new AppError(403, 'FORBIDDEN', 'You do not have permission to perform this action'));
    }
    return next();
  };
}

// Returns array of user IDs visible to a manager (self + assigned staff)
async function getManagedUserIds(managerId) {
  const staff = await User.find({ managerId }).select('_id').lean();
  return [managerId, ...staff.map((s) => s._id)];
}

// Builds MongoDB customer query filter respecting backend RBAC scope
async function buildCustomerScopeFilter(user) {
  if (user.role === 'admin') return {};
  if (user.role === 'manager') {
    const teamIds = await getManagedUserIds(user._id);
    return {
      $or: [{ assignedTo: { $in: teamIds } }, { createdBy: { $in: teamIds } }],
    };
  }
  // staff: only assigned or created by self
  return {
    $or: [{ assignedTo: user._id }, { createdBy: user._id }],
  };
}

async function canAccessCustomer(user, customer) {
  if (user.role === 'admin') return true;
  const uid = String(user._id);
  const assignedId = customer.assignedTo ? String(customer.assignedTo._id || customer.assignedTo) : null;
  const createdId = customer.createdBy ? String(customer.createdBy._id || customer.createdBy) : null;

  if (user.role === 'staff') {
    return assignedId === uid || createdId === uid;
  }
  if (user.role === 'manager') {
    const teamIds = (await getManagedUserIds(user._id)).map(String);
    return (assignedId && teamIds.includes(assignedId)) || (createdId && teamIds.includes(createdId));
  }
  return false;
}

module.exports = {
  requireRole,
  getManagedUserIds,
  buildCustomerScopeFilter,
  canAccessCustomer,
};
