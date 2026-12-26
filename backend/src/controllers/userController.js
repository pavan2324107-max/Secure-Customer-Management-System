const asyncHandler = require('../utils/asyncHandler');
const userService = require('../services/userService');

const listUsers = asyncHandler(async (req, res) => {
  const { items, pendingCount, pagination } = await userService.listUsers(req.user, req.query);
  res.status(200).json({
    success: true,
    message: 'Users fetched successfully',
    data: items,
    pendingCount,
    pagination,
  });
});

const updateRole = asyncHandler(async (req, res) => {
  const user = await userService.updateUserRole(req.user, req.params.id, req.body, req.ip);
  res.status(200).json({
    success: true,
    message: 'User role updated successfully',
    data: user,
  });
});

const updateStatus = asyncHandler(async (req, res) => {
  const user = await userService.updateUserStatus(req.user, req.params.id, req.body, req.ip);
  res.status(200).json({
    success: true,
    message: 'User status updated successfully',
    data: user,
  });
});

const resetPassword = asyncHandler(async (req, res) => {
  const user = await userService.adminResetPassword(req.user, req.params.id, req.body, req.ip);
  res.status(200).json({
    success: true,
    message: 'Temporary password set successfully',
    data: user,
  });
});

module.exports = { listUsers, updateRole, updateStatus, resetPassword };
