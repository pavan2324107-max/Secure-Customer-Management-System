const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const env = require('./config/env');
const corsOptions = require('./config/cors');
const apiRoutes = require('./routes');

const app = express();

// 1. Security headers
app.use(helmet());

// 2. Strict CORS allowlist
app.use(cors(corsOptions));

// 3. Bounded request body parsing
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// 4. API routes
app.use('/api', apiRoutes);

// 5. 404 handler (standard error envelope)
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: `Route ${req.method} ${req.originalUrl} not found`,
      details: [],
    },
  });
});

// 6. Centralized error handler (never leaks stack traces in production)
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  const statusCode = err.statusCode || (err.message?.includes('CORS') ? 403 : 500);
  const code = err.code || (statusCode === 403 ? 'FORBIDDEN' : 'INTERNAL_ERROR');

  if (env.nodeEnv !== 'production') {
    console.error(`[ERROR] ${req.method} ${req.originalUrl}:`, err.message);
  }

  res.status(statusCode).json({
    success: false,
    error: {
      code,
      message: statusCode === 500 && env.nodeEnv === 'production'
        ? 'An unexpected server error occurred'
        : err.message || 'An unexpected server error occurred',
      details: Array.isArray(err.details) ? err.details : [],
    },
  });
});

module.exports = app;
