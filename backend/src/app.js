const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const corsOptions = require('./config/cors');
const { globalLimiter } = require('./middleware/rateLimiter');
const sanitizeInput = require('./middleware/sanitize');
const requestLogger = require('./middleware/requestLogger');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');
const apiRoutes = require('./routes');

const app = express();

// Trust first reverse proxy (required on Render for express-rate-limit & req.ip)
app.set('trust proxy', 1);

// Disable ETags on dynamic authenticated JSON APIs
app.set('etag', false);

// 1. Security headers
app.use(helmet());

// 2. Strict CORS allowlist
app.use(cors(corsOptions));

// 3. Global rate limiter
app.use('/api', globalLimiter);

// 4. Bounded body parsing & cookies
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(cookieParser());

// 5. Input sanitization (NoSQL operators & prototype keys)
app.use(sanitizeInput);

// 6. Sanitized HTTP access logger
app.use(requestLogger);

// 7. API routes
app.use('/api', apiRoutes);

// 8. 404 & centralized error handler
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
