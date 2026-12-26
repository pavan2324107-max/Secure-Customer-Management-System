const env = require('../config/env');
const { logError } = require('../utils/logger');

function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: `Route ${req.method} ${req.originalUrl} not found`,
      details: [],
    },
  });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, _next) {
  let statusCode = err.statusCode || 500;
  let code = err.code || 'INTERNAL_ERROR';
  let message = err.message || 'An unexpected server error occurred';
  let details = Array.isArray(err.details) ? err.details : [];

  // Normalize Mongoose / Multer / CORS errors
  if (err.name === 'CastError') {
    statusCode = 400;
    code = 'INVALID_ID';
    message = `Invalid ${err.path || 'identifier'} format`;
  } else if (err.name === 'ValidationError' && err.errors) {
    statusCode = 400;
    code = 'VALIDATION_ERROR';
    message = 'Database validation failed';
    details = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
  } else if (err.code === 11000) {
    statusCode = 409;
    code = 'DUPLICATE_RECORD';
    const field = Object.keys(err.keyPattern || err.keyValue || {})[0] || 'field';
    message = `A record with this ${field} already exists`;
  } else if (err.code === 'LIMIT_FILE_SIZE') {
    statusCode = 413;
    code = 'FILE_TOO_LARGE';
    message = 'Uploaded file exceeds the maximum allowed size';
  } else if (err.message?.includes('not allowed by CORS')) {
    statusCode = 403;
    code = 'FORBIDDEN';
  }

  if (statusCode >= 500) {
    logError(`${req.method} ${req.originalUrl} -> ${statusCode} ${code}: ${message}`, {
      stack: env.nodeEnv !== 'production' ? err.stack : undefined,
    });
  }

  res.status(statusCode).json({
    success: false,
    error: {
      code,
      message: statusCode >= 500 && env.nodeEnv === 'production'
        ? 'An unexpected server error occurred'
        : message,
      details,
    },
  });
}

module.exports = { notFoundHandler, errorHandler };
