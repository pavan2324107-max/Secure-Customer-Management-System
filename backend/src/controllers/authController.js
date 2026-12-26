const env = require('../config/env');
const asyncHandler = require('../utils/asyncHandler');
const authService = require('../services/authService');
const { recordActivity } = require('../services/activityService');

function getCookieOptions() {
  const isProd = env.nodeEnv === 'production';
  return {
    httpOnly: true,
    // Render frontend & backend live on separate .onrender.com subdomains (cross-site)
    sameSite: isProd ? 'none' : 'lax',
    secure: isProd,
    path: '/',
  };
}

function setAuthCookie(res, token) {
  res.cookie('scms_token', token, {
    ...getCookieOptions(),
    maxAge: 24 * 60 * 60 * 1000,
  });
}

const register = asyncHandler(async (req, res) => {
  const result = await authService.registerUser(req.body, req.ip);
  // Do NOT issue JWT/cookie until an Admin approves the account
  res.status(201).json({
    success: true,
    message: 'Registration submitted. Please wait for Admin approval before signing in.',
    data: result,
  });
});

const login = asyncHandler(async (req, res) => {
  const result = await authService.loginUser(req.body, req.ip);
  setAuthCookie(res, result.token);
  res.status(200).json({
    success: true,
    message: 'Login successful',
    data: result,
  });
});

const logout = asyncHandler(async (req, res) => {
  res.clearCookie('scms_token', getCookieOptions());
  await recordActivity({
    actor: req.user,
    action: 'AUTH_LOGOUT',
    entityType: 'auth',
    entityId: req.user._id,
    description: 'User logged out',
    ipAddress: req.ip,
  });
  res.status(200).json({
    success: true,
    message: 'Logged out successfully',
    data: null,
  });
});

const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Profile fetched',
    data: req.user,
  });
});

const updateMe = asyncHandler(async (req, res) => {
  const user = await authService.updateOwnProfile(req.user, req.body);
  res.status(200).json({
    success: true,
    message: 'Profile updated successfully',
    data: user,
  });
});

const changePassword = asyncHandler(async (req, res) => {
  await authService.changeOwnPassword(req.user, req.body, req.ip);
  res.status(200).json({
    success: true,
    message: 'Password updated successfully',
    data: null,
  });
});

const forgotPassword = asyncHandler(async (req, res) => {
  const result = await authService.requestPasswordReset(req.body, req.ip);
  res.status(200).json({
    success: true,
    message: 'If an approved account matches that email, a password reset link has been sent.',
    data: result,
  });
});

const resetPassword = asyncHandler(async (req, res) => {
  await authService.resetPasswordWithToken(req.body, req.ip);
  res.status(200).json({
    success: true,
    message: 'Password reset successfully. You can now sign in with your new password.',
    data: null,
  });
});

module.exports = {
  register,
  login,
  logout,
  getMe,
  updateMe,
  changePassword,
  forgotPassword,
  resetPassword,
};
