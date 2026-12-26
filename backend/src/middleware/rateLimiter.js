const { rateLimit } = require('express-rate-limit');
const env = require('../config/env');

const isProd = env.nodeEnv === 'production';

const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  // Stricter in production; roomier during local React StrictMode testing
  max: isProd ? 200 : 1000,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.path === '/health',
  message: {
    success: false,
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many requests. Please try again later.',
      details: [],
    },
  },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isProd ? 15 : 50,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many authentication attempts. Please wait 15 minutes and try again.',
      details: [],
    },
  },
});

module.exports = { globalLimiter, authLimiter };
