const { getDbStatus } = require('../config/db');
const AppError = require('../utils/AppError');

function requireDb(req, _res, next) {
  if (getDbStatus() !== 'connected') {
    return next(
      new AppError(
        503,
        'DB_UNAVAILABLE',
        'MongoDB Atlas is not connected. Add your real MONGODB_URI to backend/.env and restart the server.'
      )
    );
  }
  return next();
}

module.exports = requireDb;
