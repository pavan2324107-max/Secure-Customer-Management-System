const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { getDbStatus } = require('../config/db');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

function extractToken(req) {
  if (req.cookies?.scms_token) {
    return req.cookies.scms_token;
  }
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return null;
}

const requireAuth = asyncHandler(async (req, _res, next) => {
  if (getDbStatus() !== 'connected') {
    throw new AppError(503, 'DB_UNAVAILABLE', 'Database is not connected. Configure MONGODB_URI in backend/.env.');
  }

  const token = extractToken(req);
  if (!token) {
    throw new AppError(401, 'UNAUTHORIZED', 'Authentication required');
  }

  if (!env.jwtSecret) {
    throw new AppError(500, 'CONFIG_ERROR', 'JWT_SECRET is not configured on the server');
  }

  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret);
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      throw new AppError(401, 'TOKEN_EXPIRED', 'Session expired. Please log in again.');
    }
    throw new AppError(401, 'UNAUTHORIZED', 'Invalid authentication token');
  }

  // Live DB lookup ensures deactivated users & role updates apply immediately
  const user = await User.findById(payload.sub)
    .select('name email role managerId isActive approvalStatus mustChangePassword phone lastLoginAt')
    .lean();
  if (!user) {
    throw new AppError(401, 'UNAUTHORIZED', 'User account no longer exists');
  }
  if (!user.isActive) {
    throw new AppError(403, 'ACCOUNT_DISABLED', 'Your account has been deactivated');
  }

  req.user = user;
  next();
});

module.exports = requireAuth;
